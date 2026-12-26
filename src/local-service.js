#!/usr/bin/env node
/**
 * Detached local service for the task center and background DSH tasks.
 *
 * It uses only Node built-ins and stays alive after the DSH client closes.
 * Loopback HTTP is the browser bridge because a root-scoped DSH page may have
 * no session to carry a command. Every route requires a custom header and a
 * loopback Origin (or no Origin for local tooling).
 */
import http from 'node:http'
import fs from 'node:fs'
import { promises as fsp } from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import { randomUUID } from 'node:crypto'
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'

export const SERVICE_PORT = 17645
export const SERVICE_HEADER = 'x-dsh-better-task'
const MAX_BODY = 8 * 1024 * 1024
const MAX_FILE = 2 * 1024 * 1024
const MAX_FILES = 100
const FINAL_TEXT_LIMIT = 12_000

export function defaultHome() {
  return path.join(process.env.DSH_HOME || path.join(os.homedir(), '.dsh'), 'better-task')
}

function now() {
  return new Date().toISOString()
}

function assertText(value, name, max, required = false) {
  const text = String(value ?? '').replace(/\r\n?/g, '\n')
  if (required && text.trim() === '') throw new Error(`${name} is required.`)
  if (text.length > max) throw new Error(`${name} is too long.`)
  return text
}

function safeId(value, name) {
  if (typeof value !== 'string' || !/^[A-Za-z0-9_-]{1,120}$/.test(value)) throw new Error(`${name} is invalid.`)
  return value
}

function safeFileName(value) {
  const name = String(value ?? '').normalize('NFC')
  if (name === '' || name === '.' || name === '..' || /[\\/:*?"<>|\0]/.test(name) || name.length > 160) {
    throw new Error('The file name is not allowed.')
  }
  return name
}

function relativeSafe(value) {
  const rel = String(value ?? '').replaceAll('\\', '/')
  if (rel === '' || rel.startsWith('/') || /^[A-Za-z]:\//.test(rel)
    || rel.split('/').some(part => part === '' || part === '.' || part === '..')) {
    throw new Error('Use a relative path inside the shared files directory.')
  }
  return rel
}

function isWithin(root, target) {
  const rel = path.relative(root, target)
  return rel === '' || (rel !== '..' && !rel.startsWith(`..${path.sep}`) && !path.isAbsolute(rel))
}

async function writeAtomic(target, text) {
  await fsp.mkdir(path.dirname(target), { recursive: true })
  const temp = `${target}.${process.pid}.${Date.now()}.tmp`
  await fsp.writeFile(temp, text, 'utf8')
  try {
    await fsp.rename(temp, target)
  } catch (error) {
    await fsp.rm(temp, { force: true }).catch(() => {})
    throw error
  }
}

async function listFiles(dir, prefix = '') {
  let entries
  try {
    entries = await fsp.readdir(dir, { withFileTypes: true })
  } catch (error) {
    if (error?.code === 'ENOENT') return []
    throw error
  }
  const files = []
  for (const entry of entries) {
    const rel = prefix === '' ? entry.name : `${prefix}/${entry.name}`
    if (entry.isDirectory()) files.push(...await listFiles(path.join(dir, entry.name), rel))
    else if (entry.isFile()) {
      const info = await fsp.stat(path.join(dir, entry.name))
      files.push({ path: rel, bytes: info.size, updatedAt: info.mtime.toISOString() })
    }
    if (files.length > 500) break
  }
  return files
}

function formatEvent(event) {
  switch (event.type) {
    case 'session': return `session ${event.sessionId} (cwd: ${event.cwd ?? ''})`
    case 'status':
      if (event.phase === 'step_end' && event.usage) return `step ${event.step} ended (${event.usage.inputTokens ?? '?'} in / ${event.usage.outputTokens ?? '?'} out)`
      return `status ${event.phase}${event.turn !== undefined ? ` turn=${event.turn}` : ''}${event.step !== undefined ? ` step=${event.step}` : ''}`
    case 'thinking': return event.text ? `[thinking] ${event.text}` : null
    case 'text': return event.text ? `[text] ${event.text}` : null
    case 'tool': return `[tool] ${JSON.stringify(event)}`
    case 'final': return `final: ${event.text ?? ''}${event.reason ? ` (${JSON.stringify(event.reason)})` : ''}`
    default: return JSON.stringify(event)
  }
}

/**
 * Create the stateful service without binding a socket. Useful in tests and
 * when the same process wants to call the API directly.
 */
export function createTaskDaemon(options = {}) {
  const homeDir = options.homeDir ?? defaultHome()
  const stateFile = path.join(homeDir, 'service.json')
  const tasksRoot = path.join(homeDir, 'tasks')
  const jobsRoot = path.join(homeDir, 'jobs')
  const port = options.port ?? Number(process.env.DSH_BETTER_TASK_PORT || SERVICE_PORT)
  const runtime = {
    apiKey: options.apiKey ?? process.env.DEEPSEEK_API_KEY ?? '',
    runtimeExe: options.runtimeExe ?? process.env.DSH_BETTER_TASK_RUNTIME_EXE ?? process.env.DSH_NODE_EXECUTABLE ?? process.execPath,
    cliBin: options.cliBin ?? process.env.DSH_BETTER_TASK_CLI_BIN ?? '',
    headlessProfile: options.headlessProfile ?? process.env.DSH_BETTER_TASK_HEADLESS_PROFILE ?? 'headless',
  }
  let state = { version: 1, tasks: [], jobs: [] }
  let saveChain = Promise.resolve()
  let activeJobId
  let activeChild
  let pumping = false

  const save = () => {
    const snapshot = JSON.stringify(state, null, 2)
    saveChain = saveChain.catch(() => {}).then(() => writeAtomic(stateFile, `${snapshot}\n`))
    return saveChain
  }

  async function load() {
    await fsp.mkdir(homeDir, { recursive: true })
    try {
      const parsed = JSON.parse(await fsp.readFile(stateFile, 'utf8'))
      if (parsed?.version === 1 && Array.isArray(parsed.tasks) && Array.isArray(parsed.jobs)) state = parsed
    } catch (error) {
      if (error?.code !== 'ENOENT' && !(error instanceof SyntaxError)) throw error
    }
    for (const job of state.jobs) {
      if (job.status === 'running') {
        job.status = 'failed'
        job.error = 'The local service stopped while this job was running.'
        job.finishedAt = now()
      }
    }
    await save()
  }

  const findTask = id => state.tasks.find(task => task.id === id)
  const findJob = id => state.jobs.find(job => job.id === id)
  const taskDir = task => path.join(tasksRoot, task.id)
  const sharedDir = task => path.join(taskDir(task), 'shared')
  const sharedFilesDir = task => path.join(sharedDir(task), 'files')
  const notesPath = task => path.join(sharedDir(task), 'notes.md')

  function terminateActiveChild() {
    const child = activeChild
    if (child === undefined) return
    if (process.platform === 'win32' && child.pid !== undefined) {
      const killer = spawn('taskkill', ['/PID', String(child.pid), '/T', '/F'], { windowsHide: true, stdio: 'ignore' })
      killer.on('error', () => { try { child.kill() } catch {} })
    } else {
      try { child.kill() } catch {}
    }
  }

  async function readNotes(task) {
    try {
      return await fsp.readFile(notesPath(task), 'utf8')
    } catch (error) {
      if (error?.code === 'ENOENT') return ''
      throw error
    }
  }

  async function sharedSnapshot(task) {
    return { notes: await readNotes(task), files: await listFiles(sharedFilesDir(task)) }
  }

  function touch(task) {
    task.updatedAt = now()
  }

  async function createTask(payload) {
    const title = assertText(payload.title, 'title', 200, true).trim()
    const description = assertText(payload.description, 'description', 20_000)
    const task = {
      id: `task-${randomUUID()}`, title, description,
      createdAt: now(), updatedAt: now(), workspaces: [], sessions: [],
    }
    state.tasks.push(task)
    await fsp.mkdir(sharedFilesDir(task), { recursive: true })
    if ((await readNotes(task)) === '') await fsp.writeFile(notesPath(task), `# ${title}\n\n`, 'utf8')
    await save()
    return task
  }

  async function updateTask(payload) {
    const task = findTask(payload.taskId ?? payload.id)
    if (task === undefined) throw new Error('Task not found.')
    if (payload.title !== undefined) task.title = assertText(payload.title, 'title', 200, true).trim()
    if (payload.description !== undefined) task.description = assertText(payload.description, 'description', 20_000)
    touch(task)
    await save()
    return task
  }

  async function deleteTask(payload) {
    const task = findTask(payload.taskId ?? payload.id)
    if (task === undefined) throw new Error('Task not found.')
    if (state.jobs.some(job => job.taskId === task.id && ['queued', 'running'].includes(job.status))) {
      throw new Error('Cancel or wait for running background jobs before deleting this task.')
    }
    const removedJobIds = state.jobs.filter(job => job.taskId === task.id).map(job => job.id)
    state.jobs = state.jobs.filter(job => job.taskId !== task.id)
    state.tasks = state.tasks.filter(item => item.id !== task.id)
    await save()
    for (const jobId of removedJobIds) {
      await fsp.rm(path.join(jobsRoot, jobId), { recursive: true, force: true }).catch(() => {})
    }
    return { deleted: task.id, sharedDirectoryKept: true, removedJobs: removedJobIds.length }
  }

  async function addWorkspace(payload) {
    const task = findTask(payload.taskId)
    if (task === undefined) throw new Error('Task not found.')
    if (typeof payload.path !== 'string' || payload.path.trim() === '') throw new Error('A workspace path is required.')
    const real = await fsp.realpath(path.resolve(payload.path))
    if (!(await fsp.stat(real)).isDirectory()) throw new Error('The workspace path is not a directory.')
    if (task.workspaces.some(ws => ws.path.toLowerCase() === real.toLowerCase())) throw new Error('This workspace is already in the task.')
    const workspace = {
      id: `ws-${randomUUID()}`, path: real,
      name: assertText(payload.name || path.basename(real) || real, 'name', 120, true).trim(),
      preset: assertText(payload.preset || 'workspace-write', 'preset', 120, true).trim(),
      ...(typeof payload.dshWorkspaceId === 'string' && payload.dshWorkspaceId !== '' ? { dshWorkspaceId: payload.dshWorkspaceId } : {}),
    }
    task.workspaces.push(workspace)
    touch(task)
    await save()
    return workspace
  }

  async function updateWorkspace(payload) {
    const task = findTask(payload.taskId)
    const workspace = task?.workspaces.find(ws => ws.id === payload.id)
    if (task === undefined || workspace === undefined) throw new Error('Workspace not found.')
    if (payload.name !== undefined) workspace.name = assertText(payload.name, 'name', 120, true).trim()
    if (payload.preset !== undefined) workspace.preset = assertText(payload.preset, 'preset', 120, true).trim()
    if (typeof payload.dshWorkspaceId === 'string' && payload.dshWorkspaceId !== '') workspace.dshWorkspaceId = payload.dshWorkspaceId
    touch(task)
    await save()
    return workspace
  }

  async function removeWorkspace(payload) {
    const task = findTask(payload.taskId)
    if (task === undefined) throw new Error('Task not found.')
    if (task.sessions.some(item => item.workspaceId === payload.id)) throw new Error('Move or remove sessions from this workspace first.')
    task.workspaces = task.workspaces.filter(ws => ws.id !== payload.id)
    touch(task)
    await save()
    return { removed: payload.id }
  }

  async function addSession(payload) {
    const task = findTask(payload.taskId)
    if (task === undefined) throw new Error('Task not found.')
    const workspace = task.workspaces.find(ws => ws.id === payload.workspaceId)
    if (workspace === undefined) throw new Error('Choose a workspace in this task.')
    const sessionId = assertText(payload.sessionId, 'sessionId', 200, true).trim()
    for (const other of state.tasks) {
      if (other.id !== task.id) other.sessions = other.sessions.filter(item => item.sessionId !== sessionId)
    }
    const existing = task.sessions.find(item => item.sessionId === sessionId)
    if (existing !== undefined) {
      existing.workspaceId = workspace.id
      if (payload.title !== undefined) existing.title = assertText(payload.title, 'title', 200).trim() || existing.title
      existing.updatedAt = now()
    } else {
      task.sessions.push({
        sessionId, workspaceId: workspace.id,
        title: assertText(payload.title || sessionId, 'title', 200, true).trim(),
        source: payload.source === 'long-task' ? 'long-task' : 'linked',
        addedAt: now(), updatedAt: now(),
      })
    }
    touch(task)
    await save()
    return task
  }

  async function removeSession(payload) {
    const task = findTask(payload.taskId)
    if (task === undefined) throw new Error('Task not found.')
    task.sessions = task.sessions.filter(item => item.sessionId !== payload.sessionId)
    touch(task)
    await save()
    return { removed: payload.sessionId }
  }

  async function getShared(payload) {
    const task = findTask(payload.taskId)
    if (task === undefined) throw new Error('Task not found.')
    return sharedSnapshot(task)
  }

  async function saveNotes(payload) {
    const task = findTask(payload.taskId)
    if (task === undefined) throw new Error('Task not found.')
    const notes = assertText(payload.notes, 'notes', 200_000)
    await fsp.mkdir(sharedDir(task), { recursive: true })
    await writeAtomic(notesPath(task), notes)
    touch(task)
    await save()
    return { notes }
  }

  async function writeSharedFile(task, relative, text) {
    const rel = relativeSafe(relative)
    const root = sharedFilesDir(task)
    await fsp.mkdir(path.dirname(path.join(root, ...rel.split('/'))), { recursive: true })
    const target = path.join(root, ...rel.split('/'))
    if (!isWithin(root, target)) throw new Error('The file path leaves the shared directory.')
    const realRoot = await fsp.realpath(root)
    const realParent = await fsp.realpath(path.dirname(target))
    if (!isWithin(realRoot, realParent)) throw new Error('The shared file path leaves the shared directory.')
    await writeAtomic(target, text)
    return { path: rel, bytes: Buffer.byteLength(text, 'utf8') }
  }

  async function uploadSharedFile(payload) {
    const task = findTask(payload.taskId)
    if (task === undefined) throw new Error('Task not found.')
    const name = safeFileName(payload.name)
    const bytes = Buffer.from(String(payload.base64 ?? ''), 'base64')
    if (bytes.length > MAX_FILE) throw new Error('Each shared file is limited to 2 MB through the interface.')
    if ((await listFiles(sharedFilesDir(task))).length >= MAX_FILES) throw new Error('The shared file list is full.')
    await fsp.mkdir(sharedFilesDir(task), { recursive: true })
    await fsp.writeFile(path.join(sharedFilesDir(task), name), bytes)
    touch(task)
    await save()
    return { path: name, bytes: bytes.length }
  }

  async function deleteSharedFile(payload) {
    const task = findTask(payload.taskId)
    if (task === undefined) throw new Error('Task not found.')
    const rel = relativeSafe(payload.path)
    const root = await fsp.realpath(sharedFilesDir(task))
    const target = path.join(root, ...rel.split('/'))
    let real
    try { real = await fsp.realpath(target) } catch (error) {
      if (error?.code === 'ENOENT') throw new Error('The shared file does not exist.')
      throw error
    }
    if (!isWithin(root, real)) throw new Error('The shared file path leaves the shared directory.')
    await fsp.rm(real, { force: true })
    return { removed: rel }
  }

  async function submitJob(payload) {
    const task = findTask(payload.taskId)
    if (task === undefined) throw new Error('Task not found.')
    const workspace = task.workspaces.find(ws => ws.id === payload.workspaceId)
    if (workspace === undefined) throw new Error('Choose a workspace for the background task.')
    if (!runtime.apiKey) throw new Error('No model credential is available. Open DSH with this plugin enabled first.')
    if (!runtime.cliBin) throw new Error('The DSH headless runtime is unavailable.')
    const autoSend = payload.autoSend === true
    const targetSessionId = autoSend ? assertText(payload.targetSessionId, 'targetSessionId', 200, true) : undefined
    if (autoSend && !task.sessions.some(item => item.sessionId === targetSessionId)) throw new Error('Choose a session belonging to this task for the completion message.')
    const job = {
      id: `job-${randomUUID()}`, taskId: task.id, title: assertText(payload.title || '后台长任务', 'title', 200, true).trim(),
      prompt: assertText(payload.prompt, 'prompt', 200_000, true), workspaceId: workspace.id,
      autoSend, ...(autoSend ? { targetSessionId } : {}),
      estimatedHours: Number.isFinite(payload.estimatedHours) ? Math.max(0, Math.min(10000, payload.estimatedHours)) : 3,
      status: 'queued', createdAt: now(),
    }
    state.jobs.push(job)
    touch(task)
    await save()
    void pump()
    return job
  }

  async function cancelJob(payload) {
    const job = findJob(payload.id)
    if (job === undefined) throw new Error('Job not found.')
    if (job.status === 'queued') {
      job.status = 'cancelled'
      job.finishedAt = now()
      await save()
      return job
    }
    if (job.status === 'running' && activeJobId === job.id && activeChild) {
      job.cancelRequested = true
      terminateActiveChild()
      return job
    }
    throw new Error('Only queued or running jobs can be cancelled.')
  }

  async function getJobLog(payload) {
    const job = findJob(payload.id)
    if (job === undefined) throw new Error('Job not found.')
    const file = path.join(jobsRoot, job.id, 'job.log')
    try {
      const text = await fsp.readFile(file, 'utf8')
      return { text: text.length > 200_000 ? `[earlier log omitted]\n${text.slice(-200_000)}` : text, status: job.status }
    } catch (error) {
      if (error?.code === 'ENOENT') return { text: '', status: job.status }
      throw error
    }
  }

  function taskForSession(sessionId) {
    return state.tasks.find(task => task.sessions.some(item => item.sessionId === sessionId))
  }

  function pendingDeliveries() {
    return state.jobs.filter(job => job.status === 'completed' || job.status === 'failed')
      .filter(job => job.autoSend === true && job.targetSessionId && !job.deliveryAckAt)
      .map(job => ({
        jobId: job.id, taskId: job.taskId, targetSessionId: job.targetSessionId, title: job.title,
        status: job.status, finalText: job.result ?? '', error: job.error, finishedAt: job.finishedAt,
      }))
  }

  async function ackDelivery(payload) {
    const job = findJob(payload.jobId)
    if (job === undefined) throw new Error('Job not found.')
    job.deliveryAckAt = now()
    job.deliverySentAt = now()
    await save()
    return { jobId: job.id }
  }

  async function runJob(job) {
    const task = findTask(job.taskId)
    const workspace = task?.workspaces.find(ws => ws.id === job.workspaceId)
    if (task === undefined || workspace === undefined) {
      job.status = 'failed'
      job.error = 'The task or workspace no longer exists.'
      job.finishedAt = now()
      await save()
      return
    }
    const jobDir = path.join(jobsRoot, job.id)
    await fsp.mkdir(jobDir, { recursive: true })
    const logPath = path.join(jobDir, 'job.log')
    const rawPath = path.join(jobDir, 'events.jsonl')
    const errPath = path.join(jobDir, 'stderr.log')
    await fsp.writeFile(logPath, '', 'utf8')
    await fsp.writeFile(rawPath, '', 'utf8')
    await fsp.writeFile(errPath, '', 'utf8')
    const log = (line) => { fs.appendFileSync(logPath, `${line}\n`, 'utf8') }
    let notes = await readNotes(task)
    if (notes.length > 6000) notes = `${notes.slice(0, 6000)}\n[shared notes truncated]`
    const files = await listFiles(sharedFilesDir(task))
    const sharedContext = `[Task shared context]\nTask: ${task.title}\nShared notes:\n${notes || '(none)'}\nShared files directory: ${sharedFilesDir(task)}\nFiles: ${files.map(file => file.path).join(', ') || '(none)'}\n\n`
    const prompt = `${sharedContext}${job.prompt}`
    job.status = 'running'
    job.startedAt = now()
    activeJobId = job.id
    await save()
    log(`[${now()}] started in ${workspace.path}`)
    log(`[${now()}] runtime: ${runtime.runtimeExe} (profile ${runtime.headlessProfile})`)
    const env = { ...process.env, ELECTRON_RUN_AS_NODE: '1', DEEPSEEK_API_KEY: runtime.apiKey }
    delete env.DSH_PROFILE_DIR
    env.DSH_PROFILE = runtime.headlessProfile
    let finalText = ''
    let finalFailed = false
    let processedLines = 0
    let consuming = false
    const consumeNewLines = async (final = false) => {
      if (consuming) return
      consuming = true
      try {
        const text = await fsp.readFile(rawPath, 'utf8')
        const lines = text.split(/\r?\n/)
        const complete = text.endsWith('\n') ? lines.slice(0, -1) : final ? lines : lines.slice(0, -1)
        while (processedLines < complete.length) {
          const line = complete[processedLines]
          processedLines += 1
          if (line.trim() === '') continue
          try {
            const event = JSON.parse(line)
            if (event.type === 'session' && typeof event.sessionId === 'string') {
              job.sessionId = event.sessionId
              const exists = task.sessions.some(item => item.sessionId === event.sessionId)
              if (!exists) task.sessions.push({
                sessionId: event.sessionId, workspaceId: workspace.id, title: `${job.title}（后台）`,
                source: 'long-task', addedAt: now(), updatedAt: now(),
              })
              touch(task)
              await save()
              log(`[${now()}] session ${event.sessionId}`)
            }
            if (event.type === 'final') {
              finalText = String(event.text ?? '')
              if (event.reason && event.reason.kind !== 'completed') finalFailed = true
            }
            const formatted = formatEvent(event)
            if (formatted) log(`[${now()}] ${formatted}`)
          } catch {
            log(`[${now()}] ${line}`)
          }
        }
      } finally {
        consuming = false
      }
    }
    try {
      await new Promise((resolve, reject) => {
        const stdoutFd = fs.openSync(rawPath, 'a')
        const stderrFd = fs.openSync(errPath, 'a')
        const child = spawn(runtime.runtimeExe, [runtime.cliBin, '--profile', runtime.headlessProfile, '--json', prompt], {
          cwd: workspace.path, env, windowsHide: true, stdio: ['ignore', stdoutFd, stderrFd],
        })
        activeChild = child
        fs.closeSync(stdoutFd)
        fs.closeSync(stderrFd)
        const timer = setInterval(() => { void consumeNewLines().catch(() => {}) }, 300)
        let settled = false
        child.on('error', (error) => {
          if (settled) return
          settled = true
          clearInterval(timer)
          activeChild = undefined
          activeJobId = undefined
          reject(error)
        })
        child.on('close', (code) => {
          if (settled) return
          settled = true
          void (async () => {
            clearInterval(timer)
            await consumeNewLines(true).catch(() => {})
            const stderrText = await fsp.readFile(errPath, 'utf8').catch(() => '')
            if (stderrText.trim() !== '') log(`[stderr] ${stderrText.trim()}`)
            if (job.cancelRequested) {
              job.status = 'cancelled'
            } else if (code === 0 && !finalFailed) {
              job.status = 'completed'
              job.result = finalText
            } else {
              job.status = 'failed'
              job.error = stderrText.trim() || 'The background agent exited with an error.'
              job.result = finalText
            }
            job.exitCode = code
            job.finishedAt = now()
            activeChild = undefined
            activeJobId = undefined
            await save()
            log(`[${now()}] ${job.status} (exit ${code})`)
            resolve()
          })()
        })
      })
    } catch (error) {
      job.status = 'failed'
      job.error = error instanceof Error ? error.message : String(error)
      job.finishedAt = now()
      activeChild = undefined
      activeJobId = undefined
      await save()
      log(`[${now()}] failed: ${job.error}`)
    }
  }

  async function pump() {
    if (pumping) return
    pumping = true
    try {
      while (true) {
        const job = state.jobs.find(item => item.status === 'queued')
        if (job === undefined) break
        await runJob(job)
      }
    } finally {
      pumping = false
    }
  }

  async function rpc(action, payload = {}) {
    switch (action) {
      case 'list': return { tasks: state.tasks, jobs: state.jobs }
      case 'task.create': return createTask(payload)
      case 'task.update': return updateTask(payload)
      case 'task.delete': return deleteTask(payload)
      case 'workspace.add': return addWorkspace(payload)
      case 'workspace.update': return updateWorkspace(payload)
      case 'workspace.remove': return removeWorkspace(payload)
      case 'session.add': return addSession(payload)
      case 'session.remove': return removeSession(payload)
      case 'shared.get': return getShared(payload)
      case 'shared.saveNotes': return saveNotes(payload)
      case 'shared.upload': return uploadSharedFile(payload)
      case 'shared.deleteFile': return deleteSharedFile(payload)
      case 'job.submit': return submitJob(payload)
      case 'job.cancel': return cancelJob(payload)
      case 'job.log': return getJobLog(payload)
      case 'deliver.pending': return pendingDeliveries()
      case 'deliver.ack': return ackDelivery(payload)
      case 'runtime.configure': {
        if (typeof payload.runtimeExe === 'string' && payload.runtimeExe !== '') runtime.runtimeExe = payload.runtimeExe
        if (typeof payload.cliBin === 'string' && payload.cliBin !== '') runtime.cliBin = payload.cliBin
        if (typeof payload.apiKey === 'string' && payload.apiKey !== '') runtime.apiKey = payload.apiKey
        return { credentialAvailable: runtime.apiKey !== '', runtimeConfigured: runtime.cliBin !== '' }
      }
      default: throw new Error(`Unknown action: ${action}`)
    }
  }

  function originAllowed(origin) {
    if (origin === undefined) return true
    return /^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/i.test(origin)
  }

  const server = http.createServer(async (req, res) => {
    const origin = req.headers.origin
    const allowed = originAllowed(origin)
    if (allowed && origin !== undefined) res.setHeader('Access-Control-Allow-Origin', origin)
    res.setHeader('Vary', 'Origin')
    if (allowed) {
      res.setHeader('Access-Control-Allow-Headers', `content-type, ${SERVICE_HEADER}`)
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
    }
    if (req.method === 'OPTIONS') { res.writeHead(allowed ? 204 : 403); res.end(); return }
    if (!allowed || req.headers[SERVICE_HEADER] !== '1') {
      res.writeHead(403, { 'content-type': 'application/json' })
      res.end(JSON.stringify({ ok: false, error: 'Forbidden' }))
      return
    }
    if (req.method === 'GET' && req.url === '/health') {
      res.writeHead(200, { 'content-type': 'application/json' })
      res.end(JSON.stringify({ ok: true, service: 'dsh-better-task', pid: process.pid, port }))
      return
    }
    if (req.method === 'POST' && req.url === '/rpc') {
      try {
        let body = ''
        for await (const chunk of req) {
          body += chunk
          if (Buffer.byteLength(body) > MAX_BODY) throw new Error('Request body is too large.')
        }
        const request = JSON.parse(body || '{}')
        const result = await rpc(request.action, request.payload ?? {})
        res.writeHead(200, { 'content-type': 'application/json' })
        res.end(JSON.stringify({ ok: true, result }))
      } catch (error) {
        res.writeHead(200, { 'content-type': 'application/json' })
        res.end(JSON.stringify({ ok: false, error: error instanceof Error ? error.message : String(error) }))
      }
      return
    }
    res.writeHead(404, { 'content-type': 'application/json' })
    res.end(JSON.stringify({ ok: false, error: 'Not found' }))
  })

  return {
    homeDir, server, runtime,
    async listen() {
      await load()
      await new Promise((resolve, reject) => {
        server.once('error', reject)
        server.listen(port, '127.0.0.1', () => { server.off('error', reject); resolve() })
      })
      void pump()
      return server.address()
    },
    async close() {
      terminateActiveChild()
      await new Promise(resolve => server.close(resolve))
    },
    setRuntime(payload) {
      if (typeof payload.apiKey === 'string' && payload.apiKey !== '') runtime.apiKey = payload.apiKey
      if (typeof payload.runtimeExe === 'string') runtime.runtimeExe = payload.runtimeExe
      if (typeof payload.cliBin === 'string') runtime.cliBin = payload.cliBin
      return { credentialAvailable: runtime.apiKey !== '', runtimeConfigured: runtime.cliBin !== '' }
    },
    rpc,
    state: () => state,
    save,
    taskForSession,
  }
}

/** Synchronous read used by Host-side task tools and prompt sections. */
export function readTaskStateSync(homeDir = defaultHome()) {
  try {
    const value = JSON.parse(fs.readFileSync(path.join(homeDir, 'service.json'), 'utf8'))
    if (value?.version !== 1 || !Array.isArray(value.tasks)) return { version: 1, tasks: [], jobs: [] }
    return value
  } catch {
    return { version: 1, tasks: [], jobs: [] }
  }
}

/** Shared directory of a task, resolved from the canonical task id. */
export function sharedDirectory(homeDir, taskId) {
  return path.join(homeDir, 'tasks', safeId(taskId, 'taskId'), 'shared')
}

export function readSharedNotesSync(homeDir, taskId) {
  try {
    return fs.readFileSync(path.join(sharedDirectory(homeDir, taskId), 'notes.md'), 'utf8')
  } catch {
    return ''
  }
}

export function listSharedFilesSync(homeDir, taskId, prefix = '') {
  const dir = path.join(sharedDirectory(homeDir, taskId), 'files', ...prefix.split('/').filter(Boolean))
  let entries
  try { entries = fs.readdirSync(dir, { withFileTypes: true }) } catch { return [] }
  const files = []
  for (const entry of entries) {
    const rel = prefix === '' ? entry.name : `${prefix}/${entry.name}`
    if (entry.isDirectory()) files.push(...listSharedFilesSync(homeDir, taskId, rel))
    else if (entry.isFile()) files.push(rel)
  }
  return files
}

/** Write a text file under the shared files directory for a mapped session. */
export async function writeSharedText(homeDir, taskId, relativePath, text) {
  const rel = relativeSafe(relativePath)
  if (text.length > 200_000) throw new Error('The shared file content is too long.')
  const root = path.join(sharedDirectory(homeDir, taskId), 'files')
  await fsp.mkdir(path.join(root, ...rel.split('/').slice(0, -1)), { recursive: true })
  const realRoot = await fsp.realpath(root).catch(async () => { await fsp.mkdir(root, { recursive: true }); return fsp.realpath(root) })
  const target = path.join(realRoot, ...rel.split('/'))
  if (!isWithin(realRoot, target)) throw new Error('The file leaves the shared directory.')
  await writeAtomic(target, text)
}

export async function replaceSharedNotes(homeDir, taskId, text) {
  if (text.length > 200_000) throw new Error('The shared notes are too long.')
  await writeAtomic(path.join(sharedDirectory(homeDir, taskId), 'notes.md'), text)
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const daemon = createTaskDaemon()
  daemon.listen().catch((error) => {
    console.error(error instanceof Error ? error.message : String(error))
    process.exitCode = 1
  })
}
