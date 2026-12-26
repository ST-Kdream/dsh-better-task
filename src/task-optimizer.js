/**
 * Workspace storage for the opt-in task-optimization patches.
 *
 * Everything here is workspace-local and contains no model/provider logic.
 * The environment handbook keeps its own state; these files belong to the
 * context/relay patch and Quick Input drafts.
 */
import fs from 'node:fs'
import { promises as fsp } from 'node:fs'
import path from 'node:path'
import { randomUUID } from 'node:crypto'

export const TASK_DIR_REL = '.dsh/better-task'
export const DRAFTS_REL = `${TASK_DIR_REL}/drafts.json`
export const CONTEXT_REL = `${TASK_DIR_REL}/context.json`
export const HANDOFFS_REL = `${TASK_DIR_REL}/handoffs`

export const DEFAULTS = Object.freeze({
  context: Object.freeze({ version: 1, enabled: false, thresholdPercent: 60, mode: 'ask', userChoice: 'relay' }),
  drafts: Object.freeze({ version: 1, drafts: Object.freeze([]) }),
})

const queues = new Map()
const MAX_PAYLOAD_BYTES = 512 * 1024

/** Failure with an actionable message for the UI or model-facing tool. */
export class TaskStoreError extends Error {
  constructor(message) {
    super(message)
    this.name = 'TaskStoreError'
  }
}

function isWithin(root, target) {
  const rel = path.relative(root, target)
  return rel === '' || (rel !== '..' && !rel.startsWith(`..${path.sep}`) && !path.isAbsolute(rel))
}

function cleanText(value) {
  return String(value ?? '').replace(/\r\n?/g, '\n')
}

function finiteText(value, max, label) {
  const text = cleanText(value)
  if (text.length > max) throw new TaskStoreError(`${label} is too long (max ${max} characters).`)
  return text
}

async function workspaceRoot(cwd) {
  if (typeof cwd !== 'string' || cwd.trim() === '') throw new TaskStoreError('No workspace directory is available.')
  return fsp.realpath(cwd)
}

async function taskDirectory(workspace, create) {
  const dir = path.join(workspace, '.dsh', 'better-task')
  if (create) await fsp.mkdir(dir, { recursive: true })
  let real
  try {
    real = await fsp.realpath(dir)
  } catch (error) {
    if (error?.code === 'ENOENT' && !create) return undefined
    throw error
  }
  if (!isWithin(workspace, real)) throw new TaskStoreError('The task-optimization directory resolves outside the workspace.')
  return real
}

function serialize(key, task) {
  const previous = queues.get(key) ?? Promise.resolve()
  const next = previous.catch(() => {}).then(task)
  const tracked = next.finally(() => {
    if (queues.get(key) === tracked) queues.delete(key)
  })
  queues.set(key, tracked)
  return next
}

async function writeJson(workspace, relative, value) {
  const target = path.join(workspace, ...relative.split('/'))
  const dir = await taskDirectory(workspace, true)
  await fsp.mkdir(path.dirname(target), { recursive: true })
  const realDir = await fsp.realpath(path.dirname(target))
  if (!isWithin(workspace, realDir)) throw new TaskStoreError('The state directory resolves outside the workspace.')
  const temp = path.join(realDir, `.${path.basename(target)}.${process.pid}.${Date.now()}.tmp`)
  await fsp.writeFile(temp, `${JSON.stringify(value, null, 2)}\n`, 'utf8')
  try {
    await fsp.rename(temp, target)
  } catch (error) {
    await fsp.rm(temp, { force: true }).catch(() => {})
    throw error
  }
}

async function readJson(workspace, relative) {
  const target = path.join(workspace, ...relative.split('/'))
  let real
  try {
    real = await fsp.realpath(target)
  } catch (error) {
    if (error?.code === 'ENOENT') return undefined
    throw error
  }
  if (!isWithin(workspace, real)) throw new TaskStoreError('The state file resolves outside the workspace.')
  return JSON.parse(await fsp.readFile(real, 'utf8'))
}

function normalizeContext(value) {
  const threshold = Number.isInteger(value?.thresholdPercent) && value.thresholdPercent >= 1 && value.thresholdPercent <= 99
    ? value.thresholdPercent
    : DEFAULTS.context.thresholdPercent
  const mode = value?.mode === 'model' || value?.mode === 'user' || value?.mode === 'ask' ? value.mode : DEFAULTS.context.mode
  const userChoice = value?.userChoice === 'compact' ? 'compact' : 'relay'
  return { version: 1, enabled: value?.enabled === true, thresholdPercent: threshold, mode, userChoice }
}

/** Read context settings leniently; a missing or malformed file behaves as disabled defaults. */
export async function readContextSettings(cwd) {
  try {
    const workspace = await workspaceRoot(cwd)
    const value = await readJson(workspace, CONTEXT_REL)
    return value === undefined ? { ...DEFAULTS.context } : normalizeContext(value)
  } catch (error) {
    if (error instanceof SyntaxError || error?.code === 'EACCES' || error?.code === 'EPERM') {
      return { ...DEFAULTS.context }
    }
    if (error instanceof TaskStoreError) return { ...DEFAULTS.context }
    throw error
  }
}

/** Synchronous read used by the synchronous tool guard. */
export function readContextSettingsSync(cwd) {
  try {
    const workspace = fs.realpathSync(cwd)
    const target = path.join(workspace, ...CONTEXT_REL.split('/'))
    return normalizeContext(JSON.parse(fs.readFileSync(target, 'utf8')))
  } catch {
    return { ...DEFAULTS.context }
  }
}

/** Strictly validate and persist settings changed by the user interface. */
export async function writeContextSettings(cwd, input) {
  const value = input && typeof input === 'object' ? input : {}
  if (typeof value.enabled !== 'boolean') throw new TaskStoreError('enabled must be a boolean.')
  if (!Number.isInteger(value.thresholdPercent) || value.thresholdPercent < 1 || value.thresholdPercent > 99) {
    throw new TaskStoreError('thresholdPercent must be an integer from 1 to 99.')
  }
  if (value.mode !== 'ask' && value.mode !== 'model' && value.mode !== 'user') {
    throw new TaskStoreError('mode must be ask, model, or user.')
  }
  if (value.userChoice !== 'compact' && value.userChoice !== 'relay') {
    throw new TaskStoreError('userChoice must be compact or relay.')
  }
  const next = normalizeContext(value)
  const workspace = await workspaceRoot(cwd)
  return serialize(`context:${workspace}`, async () => {
    await writeJson(workspace, CONTEXT_REL, next)
    return next
  })
}

function cleanStringList(value, label) {
  if (!Array.isArray(value)) throw new TaskStoreError(`${label} must be an array.`)
  if (value.length > 200) throw new TaskStoreError(`${label} has too many entries.`)
  return value.map((item, index) => finiteText(item, 20_000, `${label}[${index}]`))
}

function normalizeStructuredState(state) {
  const input = state && typeof state === 'object' ? state : {}
  const tasks = Array.isArray(input.tasks) ? input.tasks : []
  if (tasks.length > 200) throw new TaskStoreError('tasks has too many entries.')
  return {
    background: finiteText(input.background, 20_000, 'background'),
    tasks: tasks.map((task, index) => ({
      text: finiteText(task?.text, 20_000, `tasks[${index}].text`),
      core: task?.core === true,
    })),
    constraints: cleanStringList(input.constraints ?? [], 'constraints'),
    questions: cleanStringList(input.questions ?? [], 'questions'),
    nextSteps: cleanStringList(input.nextSteps ?? [], 'nextSteps'),
    hints: finiteText(input.hints, 20_000, 'hints'),
  }
}

function normalizeDraft(value) {
  if (!value || typeof value !== 'object') return undefined
  if (typeof value.id !== 'string' || !/^[A-Za-z0-9_-]{6,100}$/.test(value.id)) return undefined
  if (value.kind !== 'structured' && value.kind !== 'relay') return undefined
  const title = cleanText(value.title).replace(/\s+/g, ' ').trim().slice(0, 120) || '未命名草稿'
  const createdAt = typeof value.createdAt === 'string' ? value.createdAt : new Date().toISOString()
  const updatedAt = typeof value.updatedAt === 'string' ? value.updatedAt : createdAt
  if (value.kind === 'relay') {
    return {
      id: value.id,
      kind: 'relay',
      title,
      text: cleanText(value.text).slice(0, 60_000),
      ...(typeof value.handoffPath === 'string' && value.handoffPath !== '' ? { handoffPath: value.handoffPath } : {}),
      createdAt,
      updatedAt,
    }
  }
  try {
    return {
      id: value.id,
      kind: 'structured',
      title,
      template: value.template === 'handoff' ? 'handoff' : 'task',
      state: normalizeStructuredState(value.state),
      createdAt,
      updatedAt,
    }
  } catch {
    return undefined
  }
}

/** Read and sanitize the workspace draft store. */
export async function readDrafts(cwd) {
  const workspace = await workspaceRoot(cwd)
  const raw = await readJson(workspace, DRAFTS_REL)
  if (raw === undefined) return { version: 1, drafts: [] }
  if (!raw || raw.version !== 1 || !Array.isArray(raw.drafts)) throw new TaskStoreError('The draft file has an unsupported format.')
  return { version: 1, drafts: raw.drafts.map(normalizeDraft).filter(Boolean) }
}

function draftTitle(input, template) {
  const explicit = cleanText(input.title).replace(/\s+/g, ' ').trim()
  if (explicit !== '') return explicit.slice(0, 120)
  const state = input.state || {}
  const candidates = [
    ...(state.tasks || []).map(task => task?.text),
    ...(state.questions || []),
    ...(state.nextSteps || []),
    state.background,
    state.hints,
  ]
  const first = candidates.map(cleanText).map(text => text.replace(/\s+/g, ' ').trim()).find(Boolean)
  return (first || (template === 'handoff' ? '接续与反馈草稿' : '任务说明草稿')).slice(0, 60)
}

/**
 * Create or update one Quick Input draft. The caller supplies a stable id for
 * an existing draft; an absent id creates a new draft.
 */
export async function saveDraft(cwd, input, now = new Date()) {
  if (!input || typeof input !== 'object') throw new TaskStoreError('A draft object is required.')
  if (Buffer.byteLength(JSON.stringify(input), 'utf8') > MAX_PAYLOAD_BYTES) throw new TaskStoreError('The draft is too large.')
  if (input.kind !== 'structured' && input.kind !== 'relay') throw new TaskStoreError('kind must be structured or relay.')
  let id = typeof input.id === 'string' && input.id !== '' ? input.id : `draft-${randomUUID()}`
  if (!/^[A-Za-z0-9_-]{6,100}$/.test(id)) throw new TaskStoreError('The draft id is invalid.')
  const workspace = await workspaceRoot(cwd)
  const stamp = now.toISOString()
  return serialize(`drafts:${workspace}`, async () => {
    const store = await readDrafts(workspace)
    const existing = store.drafts.find(draft => draft.id === id)
    const base = { id, kind: input.kind, createdAt: existing?.createdAt ?? stamp, updatedAt: stamp }
    let draft
    if (input.kind === 'relay') {
      const text = cleanText(input.text)
      if (text.length === 0) throw new TaskStoreError('A relay draft needs a prompt.')
      if (text.length > 60_000) throw new TaskStoreError('The relay prompt is too long.')
      const title = draftTitle({ ...input, title: input.title || existing?.title }, 'relay')
      draft = { ...base, title, text }
      const handoffPath = input.handoffPath ?? existing?.handoffPath
      if (typeof handoffPath === 'string' && handoffPath !== '') draft.handoffPath = handoffPath
    } else {
      if (input.template !== 'task' && input.template !== 'handoff') throw new TaskStoreError('template must be task or handoff.')
      const state = normalizeStructuredState(input.state)
      draft = { ...base, title: draftTitle({ ...input, state }, input.template), template: input.template, state }
    }
    const drafts = existing ? store.drafts.map(item => item.id === id ? draft : item) : [...store.drafts, draft]
    await writeJson(workspace, DRAFTS_REL, { version: 1, drafts })
    return draft
  })
}

/** Delete one draft; a missing id is reported because another window may have deleted it. */
export async function deleteDraft(cwd, id) {
  const workspace = await workspaceRoot(cwd)
  return serialize(`drafts:${workspace}`, async () => {
    const store = await readDrafts(workspace)
    const drafts = store.drafts.filter(draft => draft.id !== id)
    if (drafts.length === store.drafts.length) return false
    await writeJson(workspace, DRAFTS_REL, { version: 1, drafts })
    return true
  })
}

function handoffFileName(now, id) {
  return `handoff-${now.toISOString().replace(/[-:.TZ]/g, '')}-${id.slice(-8)}.md`
}

/**
 * Persist a continuation document and its sending prompt as a workspace draft.
 * The caller can review/edit the draft; this function never creates a session.
 */
export async function writeRelayDraft(cwd, input, now = new Date()) {
  const title = cleanText(input?.title).replace(/\s+/g, ' ').trim().slice(0, 120)
  const handoff = cleanText(input?.handoff).trim()
  const prompt = cleanText(input?.prompt).trim()
  if (title === '') throw new TaskStoreError('A handoff title is required.')
  if (handoff === '') throw new TaskStoreError('Handoff content is required.')
  if (handoff.length > 200_000) throw new TaskStoreError('The handoff document is too long.')
  if (prompt === '') throw new TaskStoreError('A continuation prompt is required.')
  if (prompt.length > 60_000) throw new TaskStoreError('The continuation prompt is too long.')
  const workspace = await workspaceRoot(cwd)
  const dir = await taskDirectory(workspace, true)
  const handoffDir = path.join(dir, 'handoffs')
  await fsp.mkdir(handoffDir, { recursive: true })
  const realHandoffDir = await fsp.realpath(handoffDir)
  if (!isWithin(workspace, realHandoffDir)) throw new TaskStoreError('The handoff directory resolves outside the workspace.')
  const id = `draft-${randomUUID()}`
  const fileName = handoffFileName(now, id)
  const target = path.join(realHandoffDir, fileName)
  await fsp.writeFile(target, `# ${title}\n\n${handoff}\n`, { encoding: 'utf8', flag: 'wx' })
  try {
    const draft = await saveDraft(workspace, {
      id, kind: 'relay', title, text: prompt, handoffPath: `${HANDOFFS_REL}/${fileName}`,
    }, now)
    return { draft, handoffPath: `${HANDOFFS_REL}/${fileName}` }
  } catch (error) {
    await fsp.rm(target, { force: true }).catch(() => {})
    throw error
  }
}

/** Build the model-facing notice injected when context usage crosses the threshold. */
export function buildContextNotice(settings, percent) {
  const options = [
    '1. 压缩上下文：如果当前会话有可用的上下文压缩能力（DSH 自带的，或你安装的其他插件提供的），可以使用它。本插件不提供压缩工具，也不会替你压缩。若只能由用户执行 /compact，请如实告诉用户。',
    '2. 对话接力：使用 save_handoff 工具保存交接文档，并生成一条接力的快捷输入草稿（参数：title、handoff、prompt）。不要自行新建会话；用户会在新会话中查看和编辑草稿后发送。',
  ]
  let decision
  if (settings.mode === 'ask') {
    decision = '用户选择了“使用前询问”模式。在调用其他工具或执行任一选项之前，你必须调用 ask_user_question，让用户在以上两项中明确选择；得到回答前不得继续其他工具或擅自执行任一项。'
  } else if (settings.mode === 'user') {
    decision = settings.userChoice === 'compact'
      ? '用户已经直接指定：压缩上下文。不要再询问，直接按选项 1 处理；如果没有可用压缩能力，明确告诉用户需要自己执行 /compact，不得假装已经压缩。'
      : '用户已经直接指定：对话接力。不要再询问，直接按选项 2 处理，调用 save_handoff 保存交接文档和接力草稿。'
  } else {
    decision = '由你自主判断选择其中一项，也可以向用户说明当前为什么不立刻处理。若选择压缩，必须确实有可用能力，不得假装已经压缩；若选择接力，保存前先回顾清楚当前目标、进展和下一步。'
  }
  return [
    '[任务优化补丁 · 上下文提醒]',
    `当前上下文约占 ${percent}%，已达到用户设定的 ${settings.thresholdPercent}% 提醒阈值。这是一条可选补丁的上下文注入，不是硬性规则，也不会自动压缩上下文。`,
    '',
    '可选做法：',
    ...options,
    '',
    decision,
  ].join('\n')
}
