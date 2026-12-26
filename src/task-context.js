/** Host-side task membership context and the read/write shared-space tool. */
import fs from 'node:fs'
import { promises as fsp } from 'node:fs'
import path from 'node:path'
import {
  defaultHome,
  listSharedFilesSync,
  readSharedNotesSync,
  readTaskStateSync,
  replaceSharedNotes,
  sharedDirectory,
  writeSharedText,
} from './local-service.js'

const TOOL_NAME = 'task_shared'
const OUTPUT = {
  type: 'object', additionalProperties: false,
  properties: { ok: { type: 'boolean' }, text: { type: 'string' } },
  required: ['ok', 'text'],
}

function membership(homeDir, sessionId) {
  const state = readTaskStateSync(homeDir)
  for (const task of state.tasks) {
    const session = task.sessions.find(item => item.sessionId === sessionId)
    if (session === undefined) continue
    const workspace = task.workspaces.find(item => item.id === session.workspaceId)
    return { task, session, workspace }
  }
  return undefined
}

function canWrite(ctx, workspace) {
  const preset = String(workspace?.preset ?? '').toLowerCase()
  if (preset === '' || preset === 'read-only' || preset === 'readonly') return false
  try {
    const sandbox = ctx.get('permissionPresets')?.resolve?.(preset)?.sandbox
    if (sandbox === 'read-only') return false
  } catch {
    // An unknown preset is handled by the permission service elsewhere.
  }
  return true
}

function safeInside(root, target) {
  const rel = path.relative(root, target)
  return rel === '' || (rel !== '..' && !rel.startsWith(`..${path.sep}`) && !path.isAbsolute(rel))
}

async function readSharedText(homeDir, taskId, relative) {
  const rel = String(relative ?? '').replaceAll('\\', '/').trim()
  if (rel === 'notes.md' || rel === 'notes') return readSharedNotesSync(homeDir, taskId)
  if (rel === '' || rel.startsWith('/') || /^[A-Za-z]:\//.test(rel) || rel.split('/').some(part => part === '' || part === '.' || part === '..')) {
    throw new Error('Use a relative path inside this task\'s shared content.')
  }
  const root = path.join(sharedDirectory(homeDir, taskId), 'files')
  const realRoot = await fsp.realpath(root)
  const candidate = path.join(realRoot, ...rel.split('/'))
  if (!safeInside(realRoot, candidate)) throw new Error('That path leaves the shared files directory.')
  const real = await fsp.realpath(candidate)
  if (!safeInside(realRoot, real)) throw new Error('That path leaves the shared files directory.')
  const info = await fsp.stat(real)
  if (!info.isFile()) throw new Error('That path is not a file.')
  if (info.size > 200_000) throw new Error('This shared file is too large to read through the tool.')
  const bytes = await fsp.readFile(real)
  if (bytes.includes(0)) throw new Error('This shared file is binary and cannot be read as text.')
  return bytes.toString('utf8')
}

export function installTaskContext(ctx, options = {}) {
  const homeDir = options.homeDir ?? defaultHome()
  const permissionPresets = ctx.get('permissionPresets')
  const applyTaskPermission = (agent) => {
    try {
      if (permissionPresets === undefined) return
      const found = membership(homeDir, agent.id)
      const session = ctx.sessions.get(agent.id)
      if (found === undefined || session === undefined) return
      if (permissionPresets.current(session) === found.workspace.preset) return
      permissionPresets.set(session, found.workspace.preset)
    } catch (error) {
      ctx.logger?.warn?.('dsh-better-task: could not apply task workspace preset: %s', error?.message ?? String(error))
    }
  }
  ctx.on('agent/created', ({ agent }) => { applyTaskPermission(agent) })
  ctx.on('agent/pre-step', async (payload, next) => {
    applyTaskPermission(payload.agent)
    return next()
  })

  ctx.systemPrompt.section({
    name: 'dsh-better-task:task-shared',
    order: 905,
    text(context) {
      try {
        const session = context.session
        if (session === undefined) return ''
        const found = membership(homeDir, session.id)
        if (found === undefined) return ''
        let notes = readSharedNotesSync(homeDir, found.task.id).trim()
        if (notes.length > 1800) notes = `${notes.slice(0, 1800)}\n[notes excerpt truncated]`
        const files = listSharedFilesSync(homeDir, found.task.id).slice(0, 60)
        return [
          '## Task shared space',
          `This conversation is in task "${found.task.title}". All sessions in the task share one notes area and file folder.`,
          `Use the task_shared tool to list/read shared content, and to write shared notes or text files when the bound workspace permission allows it.`,
          '',
          'Shared notes:',
          notes || '(empty)',
          '',
          `Shared files: ${files.join(', ') || '(none)'}`,
        ].join('\n')
      } catch {
        return ''
      }
    },
  })

  ctx.tools.register({
    name: TOOL_NAME,
    host: 'independent',
    description: 'Read or write the shared notes and files of the task this conversation belongs to. Only available when the session is assigned to a task. Actions: list (notes preview and file list), read (path, e.g. notes.md or a shared file path), write_notes (text), write_file (path and text). Writing is refused when the session\'s bound workspace permission is read-only.',
    parameters: {
      type: 'object', additionalProperties: false, required: ['action'],
      properties: {
        action: { type: 'string', enum: ['list', 'read', 'write_notes', 'write_file'] },
        path: { type: 'string', description: 'For read or write_file: a relative path inside the shared area. For read, notes.md reads the notes.' },
        text: { type: 'string', description: 'For write_notes or write_file: complete replacement text.' },
      },
    },
    output: {
      schema: OUTPUT,
      render(_args, value) { return [{ type: 'text', text: value.text }] },
    },
    async execute(args, exec) {
      try {
        if (exec.agent === undefined) return { ok: false, text: 'No session is attached to this tool call.' }
        const found = membership(homeDir, exec.agent.id)
        if (found === undefined) return { ok: false, text: 'This conversation is not assigned to any task. Do not call task_shared here.' }
        if (args.action === 'list') {
          const notes = readSharedNotesSync(homeDir, found.task.id)
          const files = listSharedFilesSync(homeDir, found.task.id)
          return { ok: true, text: `Task: ${found.task.title}\nShared notes:\n${notes || '(empty)'}\nShared files:\n${files.join('\n') || '(none)'}` }
        }
        if (args.action === 'read') {
          return { ok: true, text: await readSharedText(homeDir, found.task.id, args.path) }
        }
        if (args.action === 'write_notes' || args.action === 'write_file') {
          if (!canWrite(ctx, found.workspace)) {
            return { ok: false, text: 'This session is bound to a read-only workspace; shared content is read-only here.' }
          }
          if (typeof args.text !== 'string') return { ok: false, text: 'text is required.' }
          if (args.action === 'write_notes') {
            await replaceSharedNotes(homeDir, found.task.id, args.text)
            return { ok: true, text: 'Shared task notes were updated.' }
          }
          if (typeof args.path !== 'string' || args.path.trim() === '') return { ok: false, text: 'path is required for write_file.' }
          await writeSharedText(homeDir, found.task.id, args.path, args.text)
          return { ok: true, text: `Shared file written: ${args.path}` }
        }
        return { ok: false, text: 'Unknown task_shared action.' }
      } catch (error) {
        return { ok: false, text: error instanceof Error ? error.message : 'The shared-space operation failed.' }
      }
    },
  })
}
