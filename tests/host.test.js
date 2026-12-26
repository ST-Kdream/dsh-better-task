import test from 'node:test'
import assert from 'node:assert/strict'
import { promises as fsp } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { apply } from '../src/index.js'
import { HANDBOOK_RELATIVE, readSettings } from '../src/handbook.js'
import { readContextSettings, readDrafts } from '../src/task-optimizer.js'

process.env.DSH_BETTER_TASK_DISABLE_SERVICE = '1'

async function temporaryWorkspace(t) {
  const dir = await fsp.mkdtemp(path.join(os.tmpdir(), 'dsh-better-task-host-'))
  t.after(() => fsp.rm(dir, { recursive: true, force: true }))
  return dir
}

function harness(cwd) {
  const session = {
    id: 'test-session',
    header: { cwd },
    events: [{ type: 'turn/start', data: { turn: 1 }, seq: 1 }],
    snapshotEvents() { return this.events },
  }
  const state = {}
  const tools = new Map()
  const guards = []
  const commands = new Map()
  const ctx = {
    tools: {
      register(tool) { tools.set(tool.name, tool); state.tool = tools.get('env_handbook'); return () => {} },
      guard(fn) { guards.push(fn); return () => {} },
      getAll() { return [{ name: 'ask_user_question' }] },
    },
    systemPrompt: {
      section(section) {
        if (section.name === 'dsh-better-task:environment-handbook') state.section = section
        return () => {}
      },
    },
    commands: {
      register(command) { commands.set(command.name, command); return () => {} },
    },
    on() { return () => {} },
    get() { return undefined },
    sessions: { get(id) { return id === session.id ? session : undefined } },
    workingDirectory: { get() { return cwd } },
    logger: { warn() {} },
  }
  apply(ctx)
  state.commands = commands
  const call = (name, args) => tools.get('env_handbook').execute(args, { agent: { id: session.id }, name })
  const guard = (name, args = {}) => {
    for (const check of guards) {
      const result = check({ name, arguments: args, agent: { id: session.id } })
      if (result !== undefined) return result
    }
    return undefined
  }
  const command = (rawInput, name = 'handbook') => commands.get(name).handler({ agent: { id: session.id }, rawInput })
  const nextTurn = () => session.events.push({
    type: 'turn/start',
    data: { turn: session.events.filter(event => event.type === 'turn/start').length + 1 },
    seq: session.events.length + 1,
  })
  return { state, session, call, guard, command, nextTurn }
}

async function seedHandbook(dir) {
  const root = path.join(dir, HANDBOOK_RELATIVE)
  await fsp.mkdir(path.join(root, 'powershell'), { recursive: true })
  await fsp.writeFile(path.join(root, 'README.md'), '# 索引\n\nPowerShell 请看 powershell/README.md。\n', 'utf8')
  await fsp.writeFile(path.join(root, 'powershell', 'README.md'), '# PowerShell\n\n先确认编码。\n', 'utf8')
}

async function withHandbook(dir, h, { enforce = false } = {}) {
  await seedHandbook(dir)
  await h.command('enable on')
  if (enforce) await h.command('enforce on')
  await h.command('capture on')
}

test('the live tool object exposes the schema DSH expects', async (t) => {
  const dir = await temporaryWorkspace(t)
  const h = harness(dir)
  assert.equal(h.state.tool.name, 'env_handbook')
  assert.equal(h.state.tool.host, 'independent')
  assert.deepEqual(h.state.tool.parameters.required, ['action'])
  assert.deepEqual(h.state.tool.parameters.properties.action.enum, ['index', 'read', 'record'])
  assert.deepEqual(h.state.tool.output.schema.required, ['ok', 'action', 'text'])
  assert.equal(typeof h.state.tool.execute, 'function')
  assert.equal(typeof h.state.tool.output.render, 'function')
  assert.equal(h.state.commands.has('handbook'), true)
  assert.equal(h.state.commands.has('better-task'), true)
  assert.equal(typeof h.state.section.text, 'function')
})

test('enabled reminder mode never blocks tools and does not require an index read first', async (t) => {
  const dir = await temporaryWorkspace(t)
  const h = harness(dir)
  await withHandbook(dir, h)
  assert.deepEqual(await readSettings(dir), { version: 2, enabled: true, enforce: false, capture: true })

  assert.equal(h.guard('pwsh'), undefined)
  const prompt = h.state.section.text({ session: h.session })
  assert.match(prompt, /optional aid, not a hard constraint/)
  assert.doesNotMatch(prompt, /strict-preflight switch is ON/)

  const read = await h.call('read', { action: 'read', path: 'powershell/README.md' })
  assert.equal(read.ok, true)
  assert.match(read.text, /先确认编码/)
  const args = {
    action: 'record', environment: 'powershell', kind: 'pitfall',
    title: '默认模式可以先记录', details: '未读索引也不应被拦截。', evidence: '测试中直接调用 record 成功。',
  }
  assert.equal((await h.call('record', args)).ok, true)
})

test('the optional strict gate denies work until index succeeds, then resets on a new turn', async (t) => {
  const dir = await temporaryWorkspace(t)
  const h = harness(dir)
  await withHandbook(dir, h, { enforce: true })
  assert.match(h.state.section.text({ session: h.session }), /strict-preflight switch is ON/)

  const denied = h.guard('pwsh')
  assert.match(denied, /preflight/)
  assert.equal(h.guard('env_handbook', { action: 'read' }), undefined, 'the handbook tool itself must remain reachable')
  assert.equal((await h.call('read', { action: 'read', path: 'powershell/README.md' })).ok, false)

  const index = await h.call('index', { action: 'index' })
  assert.equal(index.ok, true)
  assert.match(index.text, /PowerShell 请看/)
  assert.equal(h.guard('pwsh'), undefined)
  const read = await h.call('read', { action: 'read', path: 'powershell/README.md' })
  assert.equal(read.ok, true)
  assert.match(read.text, /先确认编码/)

  h.nextTurn()
  assert.match(h.guard('pwsh'), /preflight/)
  assert.equal((await h.call('read', { action: 'read', path: 'powershell/README.md' })).ok, false)
  assert.equal((await h.call('index', { action: 'index' })).ok, true)
  assert.equal(h.guard('pwsh'), undefined)
})

test('missing and broken handbooks never lock tools, even when strict preflight is requested', async (t) => {
  const dir = await temporaryWorkspace(t)
  const h = harness(dir)

  assert.equal(h.guard('pwsh'), undefined, 'off by default')
  assert.equal(h.state.section.text({ session: h.session }), '')
  await h.command('enable on')
  await h.command('enforce on')
  assert.equal(h.guard('pwsh'), undefined, 'enabled but no handbook')
  assert.equal(h.state.section.text({ session: h.session }), '')

  const root = path.join(dir, HANDBOOK_RELATIVE)
  await fsp.mkdir(root, { recursive: true })
  await fsp.writeFile(path.join(root, 'README.md'), Buffer.from([0x23, 0x00, 0x23]))
  assert.equal(h.guard('pwsh'), undefined, 'unreadable index must not lock the user out')
  assert.equal(h.state.section.text({ session: h.session }), '')

  await fsp.rm(path.join(root, 'README.md'))
  await fsp.writeFile(path.join(root, 'README.md'), '# 可用\n')
  assert.match(h.state.section.text({ session: h.session }), /strict-preflight switch is ON/)
  assert.match(h.guard('pwsh'), /preflight/)
})

test('recording respects its own switch and the strict gate only when strict preflight is on', async (t) => {
  const dir = await temporaryWorkspace(t)
  const h = harness(dir)
  await withHandbook(dir, h)
  const first = {
    action: 'record', environment: 'powershell', kind: 'pitfall',
    title: '先用 UTF-8', details: '读取文件前显式确认编码。', evidence: '同一文件在显式编码后可读。',
  }
  assert.equal((await h.call('record', first)).ok, true, 'reminder mode needs no grant')
  assert.equal((await h.call('record', first)).ok, true, 'duplicates are accepted as idempotent')

  await h.command('capture off')
  const blocked = await h.call('record', { ...first, title: '记录开关关闭' })
  assert.equal(blocked.ok, false)
  assert.match(blocked.text, /disabled/)
  await h.command('capture on')

  await h.command('enforce on')
  const denied = await h.call('record', { ...first, title: '严格模式需要预检' })
  assert.equal(denied.ok, false)
  assert.match(denied.text, /Strict preflight/)
  assert.equal((await h.call('index', { action: 'index' })).ok, true)
  assert.equal((await h.call('record', { ...first, title: '严格模式预检后可记' })).ok, true)

  await h.command('enable off')
  assert.deepEqual(await readSettings(dir), { version: 2, enabled: false, enforce: false, capture: false })
  assert.equal(h.guard('pwsh'), undefined)
})

test('the user command toggles persisted state and returns a parseable view', async (t) => {
  const dir = await temporaryWorkspace(t)
  const h = harness(dir)
  const initial = await h.command('status')
  assert.equal(initial.kind, 'success')
  assert.match(initial.text, /^环境手册\n启用：否\n强制预检：否\n记录：否\n索引：未创建/m)
  assert.match(initial.text, /位置：\.dsh\/environments/)

  const enforceTooEarly = await h.command('enforce on')
  assert.equal(enforceTooEarly.kind, 'error', 'strict preflight cannot run without the reminder feature')
  const enabled = await h.command('enable on')
  assert.equal(enabled.kind, 'success')
  assert.match(enabled.text, /启用：是\n强制预检：否\n记录：否/)
  const enforced = await h.command('enforce on')
  assert.equal(enforced.kind, 'success')
  assert.match(enforced.text, /强制预检：是/)
  assert.equal((await h.command('capture on')).kind, 'success')
  assert.equal((await h.command('enable maybe')).kind, 'error')
  assert.deepEqual(await readSettings(dir), { version: 2, enabled: true, enforce: true, capture: true })

  const off = await h.command('enable off')
  assert.match(off.text, /记录：否/)
  assert.match(off.text, /强制预检：否/)
  assert.deepEqual(await readSettings(dir), { version: 2, enabled: false, enforce: false, capture: false })
})

test('the better-task command persists drafts and context settings from encoded payloads', async (t) => {
  const dir = await temporaryWorkspace(t)
  const h = harness(dir)
  const encode = value => Buffer.from(JSON.stringify(value), 'utf8').toString('base64url')
  const draft = {
    id: 'draft-command-test', kind: 'structured', template: 'task',
    state: { background: '', tasks: [{ text: '测试保存', core: true }], constraints: [], questions: [], nextSteps: [], hints: '' },
  }
  const saved = await h.command(`draft-save ${encode(draft)}`, 'better-task')
  assert.equal(saved.kind, 'success')
  assert.match(saved.text, /草稿已保存/)
  assert.equal((await readDrafts(dir)).drafts[0].id, draft.id)
  assert.equal((await readDrafts(dir)).drafts[0].state.tasks[0].core, true)

  const context = { enabled: true, thresholdPercent: 65, mode: 'model', userChoice: 'relay' }
  const configured = await h.command(`context-save ${encode(context)}`, 'better-task')
  assert.equal(configured.kind, 'success')
  assert.deepEqual(await readContextSettings(dir), { version: 1, ...context })

  const deleted = await h.command(`draft-delete ${draft.id}`, 'better-task')
  assert.equal(deleted.kind, 'success')
  assert.equal((await readDrafts(dir)).drafts.length, 0)
  assert.equal((await h.command('draft-save not-base64!', 'better-task')).kind, 'error')
})
