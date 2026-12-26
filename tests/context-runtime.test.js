import test from 'node:test'
import assert from 'node:assert/strict'
import { promises as fsp } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { installContextOptimizer, ASK_TOOL, CONTEXT_SOURCE_KIND } from '../src/context-runtime.js'
import { readDrafts, writeContextSettings } from '../src/task-optimizer.js'

async function workspace(t) {
  const dir = await fsp.mkdtemp(path.join(os.tmpdir(), 'dsh-better-task-context-'))
  t.after(() => fsp.rm(dir, { recursive: true, force: true }))
  return dir
}

function harness(cwd, { askAvailable = true } = {}) {
  const agent = {
    id: 'session-context-test',
    injected: [],
    inject(message) { this.injected.push(message) },
  }
  const session = { id: agent.id, header: { cwd }, snapshotEvents: () => [] }
  const listeners = {}
  const state = { guards: [], tools: [], tokens: 70, window: 100 }
  const ctx = {
    tools: {
      register(tool) { state.tools.push(tool); return () => {} },
      guard(fn) { state.guards.push(fn); return () => {} },
      getAll() { return askAvailable ? [{ name: ASK_TOOL }] : [] },
    },
    sessions: { get(id) { return id === session.id ? session : undefined } },
    workingDirectory: { get() { return cwd } },
    get(name) {
      if (name !== 'tokenMeter') return undefined
      return { contextPressure() { return { pressureTokens: state.tokens, contextWindow: state.window } } }
    },
    on(event, listener) { listeners[event] = listener },
    logger: { warn() {} },
  }
  installContextOptimizer(ctx)
  const preStep = async () => {
    const handler = listeners['agent/pre-step']
    if (handler === undefined) return { kind: 'enter', messages: [] }
    return handler({ agent, turn: 1, step: 1 }, async () => ({ kind: 'enter', messages: [] }))
  }
  const claim = message => listeners['agent/inbox/claimed']({ agent, message })
  const guard = name => {
    for (const check of state.guards) {
      const answer = check({ name, arguments: {}, agent })
      if (answer !== undefined) return answer
    }
    return undefined
  }
  const askResult = (isError = false) => listeners['tools/result']({ name: ASK_TOOL, agent }, { isError })
  const tool = name => state.tools.find(item => item.name === name)
  return { agent, state, preStep, claim, guard, askResult, tool }
}

test('an enabled reminder is injected once at the threshold and resets after pressure falls', async (t) => {
  const dir = await workspace(t)
  const h = harness(dir)
  await writeContextSettings(dir, { enabled: false, thresholdPercent: 60, mode: 'ask', userChoice: 'relay' })
  await h.preStep()
  assert.equal(h.agent.injected.length, 0)

  await writeContextSettings(dir, { enabled: true, thresholdPercent: 60, mode: 'model', userChoice: 'relay' })
  await h.preStep()
  assert.equal(h.agent.injected.length, 1)
  assert.equal(h.agent.injected[0].role, 'user')
  assert.equal(h.agent.injected[0].source.kind, CONTEXT_SOURCE_KIND)
  assert.match(h.agent.injected[0].content[0].text, /70%/)
  await h.preStep()
  assert.equal(h.agent.injected.length, 1, 'stays quiet until it falls below and crosses again')

  h.state.tokens = 40
  await h.preStep()
  h.state.tokens = 65
  await h.preStep()
  assert.equal(h.agent.injected.length, 2)
})

test('ask mode holds other tools after delivery until ask_user_question succeeds', async (t) => {
  const dir = await workspace(t)
  const h = harness(dir)
  await writeContextSettings(dir, { enabled: true, thresholdPercent: 60, mode: 'ask', userChoice: 'relay' })
  await h.preStep()
  assert.equal(h.agent.injected.length, 1)
  assert.equal(h.guard('pwsh'), undefined, 'not blocked until the reminder is actually claimed')

  h.claim(h.agent.injected[0])
  assert.match(h.guard('pwsh'), /ask_user_question/)
  assert.match(h.guard('save_handoff'), /ask_user_question/)
  assert.equal(h.guard(ASK_TOOL), undefined)

  h.askResult(true)
  assert.match(h.guard('pwsh'), /ask_user_question/, 'an errored question does not satisfy the requirement')
  h.askResult(false)
  assert.equal(h.guard('pwsh'), undefined)
})

test('model and user modes do not install the ask-first hold', async (t) => {
  const dir = await workspace(t)
  const h = harness(dir)
  await writeContextSettings(dir, { enabled: true, thresholdPercent: 60, mode: 'model', userChoice: 'relay' })
  await h.preStep()
  h.claim(h.agent.injected[0])
  assert.equal(h.guard('pwsh'), undefined)
  assert.match(h.agent.injected[0].content[0].text, /自主判断/)
})

test('without the question tool the reminder does not deadlock tools', async (t) => {
  const dir = await workspace(t)
  const h = harness(dir, { askAvailable: false })
  await writeContextSettings(dir, { enabled: true, thresholdPercent: 60, mode: 'ask', userChoice: 'relay' })
  await h.preStep()
  h.claim(h.agent.injected[0])
  assert.equal(h.guard('pwsh'), undefined)
})

test('save_handoff writes the handoff document and a relay draft', async (t) => {
  const dir = await workspace(t)
  const h = harness(dir)
  const tool = h.tool('save_handoff')
  assert.equal(typeof tool.output.render, 'function')
  assert.deepEqual(tool.parameters.required, ['title', 'handoff', 'prompt'])
  let result = await tool.execute({ title: 't', handoff: 'h', prompt: 'p' }, { agent: h.agent })
  assert.equal(result.ok, false, 'disabled until the user enables the patch')
  await writeContextSettings(dir, { enabled: true, thresholdPercent: 60, mode: 'model', userChoice: 'relay' })
  result = await tool.execute({
    title: '继续任务',
    handoff: '目标：继续。\n进展：已完成文件写入。',
    prompt: '请继续当前任务，先读交接文档再动手。',
  }, { agent: h.agent })
  assert.equal(result.ok, true)
  assert.match(result.text, /No new session was created/)
  assert.equal((await readDrafts(dir)).drafts.length, 1)
})
