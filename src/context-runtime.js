/**
 * Optional context-utilization patch.
 *
 * It never compacts or edits message history itself. At the configured
 * pressure it injects a reminder and, when the strict ask-first mode is on,
 * keeps the agent from using other tools until it has asked the user.
 */
import { randomUUID } from 'node:crypto'
import {
  buildContextNotice,
  readContextSettings,
  readContextSettingsSync,
  writeRelayDraft,
} from './task-optimizer.js'

export const CONTEXT_SOURCE_KIND = 'better-task-context'
export const ASK_TOOL = 'ask_user_question'
const HANDOFF_TOOL = 'save_handoff'

const HANDOFF_OUTPUT = {
  type: 'object',
  additionalProperties: false,
  properties: {
    ok: { type: 'boolean' },
    text: { type: 'string' },
  },
  required: ['ok', 'text'],
}

function pressurePercent(pressure) {
  if (!pressure) return undefined
  const used = pressure.projectedTokens ?? pressure.pressureTokens
  if (!Number.isFinite(used) || !Number.isFinite(pressure.contextWindow) || pressure.contextWindow <= 0) return undefined
  return Math.min(100, Math.round(used / pressure.contextWindow * 100))
}

function contextMessage(text) {
  return Object.freeze({
    id: randomUUID(),
    role: 'user',
    content: Object.freeze([Object.freeze({ type: 'text', text })]),
    source: Object.freeze({ kind: CONTEXT_SOURCE_KIND }),
  })
}

function askToolAvailable(ctx, agent) {
  try {
    return ctx.tools.getAll(agent).some(tool => tool.name === ASK_TOOL)
  } catch {
    return true
  }
}

/**
 * Wire the context reminder, optional ask-first guard, and the handoff tool.
 * @param ctx - DSH Host plugin context.
 */
export function installContextOptimizer(ctx) {
  const tokenMeter = ctx.get('tokenMeter')
  const sessions = new Map()
  const logWarn = message => ctx.logger?.warn?.('dsh-better-task: %s', message)

  const stateOf = id => {
    let state = sessions.get(id)
    if (state === undefined) {
      state = { noticed: false, waiting: false, mode: undefined, pendingId: undefined }
      sessions.set(id, state)
    }
    return state
  }

  const resetDecision = (state) => {
    state.noticed = false
    state.waiting = false
    state.pendingId = undefined
    state.mode = undefined
  }

  if (tokenMeter !== undefined) {
    ctx.on('agent/pre-step', async (payload, next) => {
      const decision = await next()
      try {
        if (decision.kind !== 'enter') return decision
        const { agent } = payload
        const session = ctx.sessions.get(agent.id)
        if (session === undefined || session.header?.origin === 'subagent') return decision
        const cwd = ctx.workingDirectory.get(session)
        if (cwd === undefined) return decision
        const settings = await readContextSettings(cwd)
        const state = stateOf(agent.id)
        if (!settings.enabled) {
          resetDecision(state)
          return decision
        }
        const percent = pressurePercent(tokenMeter.contextPressure(session))
        if (percent === undefined) return decision
        if (percent < settings.thresholdPercent) {
          resetDecision(state)
          return decision
        }
        if (state.noticed) return decision
        const message = contextMessage(buildContextNotice(settings, percent))
        agent.inject(message)
        state.noticed = true
        state.pendingId = message.id
        state.mode = settings.mode
        state.waiting = false
      } catch (error) {
        logWarn(`context reminder failed: ${error?.message ?? String(error)}`)
      }
      return decision
    })
  }

  ctx.on('agent/inbox/claimed', (payload) => {
    try {
      const state = sessions.get(payload.agent.id)
      if (state === undefined || state.pendingId !== payload.message.id) return
      state.pendingId = undefined
      state.waiting = state.mode === 'ask' && askToolAvailable(ctx, payload.agent)
    } catch {
      // An observation failure must never break the agent loop.
    }
  })

  ctx.on('tools/result', (exec, result) => {
    try {
      if (exec.name !== ASK_TOOL || exec.agent === undefined || result.isError === true) return
      const state = sessions.get(exec.agent.id)
      if (state !== undefined) state.waiting = false
    } catch {
      // An observation failure must never break tool dispatch.
    }
  })

  ctx.on('agent/disposed', (payload) => {
    sessions.delete(payload.agent.id)
  })

  ctx.tools.guard((exec) => {
    try {
      if (exec.name === ASK_TOOL) return undefined
      const agent = exec.agent
      if (agent === undefined) return undefined
      const state = sessions.get(agent.id)
      if (state === undefined || !state.waiting) return undefined
      const session = ctx.sessions.get(agent.id)
      if (session === undefined) return undefined
      const cwd = ctx.workingDirectory.get(session)
      const settings = cwd === undefined ? undefined : readContextSettingsSync(cwd)
      if (settings === undefined || !settings.enabled || settings.mode !== 'ask' || state.mode !== 'ask') {
        state.waiting = false
        return undefined
      }
      return '上下文提醒已经送达，但你还没有征求用户对处理方式的选择。在调用任何其他工具之前，必须先调用 ask_user_question，让用户在“压缩上下文”和“对话接力”之间明确选择。请先完成询问。'
    } catch {
      return undefined
    }
  })

  ctx.tools.register({
    name: HANDOFF_TOOL,
    host: 'independent',
    description: 'Save a handoff document to this workspace and add its continuation prompt to the workspace Quick Input drafts. Use when the conversation-utilization patch tells you to start a conversation relay, or when the user explicitly asks for a handoff. This tool does not create or switch sessions. The user will review and send the saved draft in a new conversation.',
    parameters: {
      type: 'object',
      additionalProperties: false,
      required: ['title', 'handoff', 'prompt'],
      properties: {
        title: { type: 'string', description: 'A short descriptive title for the handoff document and draft.' },
        handoff: { type: 'string', description: 'The complete Markdown handoff: goal, progress, decisions, evidence, files, open questions, and next steps.' },
        prompt: { type: 'string', description: 'The self-contained prompt the user can review and send in the new conversation.' },
      },
    },
    output: {
      schema: HANDOFF_OUTPUT,
      render(_args, value) {
        return [{ type: 'text', text: value.text }]
      },
    },
    async execute(args, exec) {
      try {
        if (exec.agent === undefined) return { ok: false, text: 'No session is attached to this tool call.' }
        const session = ctx.sessions.get(exec.agent.id)
        if (session === undefined) return { ok: false, text: 'The current session is not available.' }
        const cwd = ctx.workingDirectory.get(session)
        if (cwd === undefined) return { ok: false, text: 'The current session has no workspace directory.' }
        const settings = await readContextSettings(cwd)
        if (!settings.enabled) {
          return { ok: false, text: 'The context-utilization patch is disabled for this workspace. Do not create a handoff unless the user explicitly asks for one.' }
        }
        const result = await writeRelayDraft(cwd, args)
        return {
          ok: true,
          text: `Saved handoff document: ${result.handoffPath}\nAdded a Quick Input draft titled "${result.draft.title}" (id: ${result.draft.id}). No new session was created. Tell the user they can open a new conversation, open Quick Input → Drafts, review or edit the prompt, and send it.`,
        }
      } catch (error) {
        return { ok: false, text: error instanceof Error ? error.message : 'Could not save the handoff.' }
      }
    },
  })
}
