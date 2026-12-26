import test from 'node:test'
import assert from 'node:assert/strict'
import { promises as fsp } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createTaskDaemon } from '../src/local-service.js'
import { installTaskContext } from '../src/task-context.js'

test('task context exposes shared content and enforces the bound workspace preset', async (t) => {
  const homeDir = await fsp.mkdtemp(path.join(os.tmpdir(), 'dsh-better-task-context-'))
  t.after(() => fsp.rm(homeDir, { recursive: true, force: true }))
  const workspacePath = path.join(homeDir, 'workspace')
  await fsp.mkdir(workspacePath)
  const daemon = createTaskDaemon({ homeDir, port: 0, apiKey: '' })
  await daemon.listen()
  t.after(() => daemon.close())
  const task = await daemon.rpc('task.create', { title: '共享空间验收', description: '' })
  const workspace = await daemon.rpc('workspace.add', { taskId: task.id, path: workspacePath, preset: 'workspace-write' })
  await daemon.rpc('session.add', { taskId: task.id, workspaceId: workspace.id, sessionId: 'session-context-test', title: '上下文测试' })
  await daemon.rpc('shared.saveNotes', { taskId: task.id, notes: '共享约定：先验证，再改动。' })
  await daemon.rpc('shared.upload', { taskId: task.id, name: 'notes-extra.txt', base64: Buffer.from('补充资料').toString('base64') })

  const sections = []
  const handlers = {}
  const permissions = { current: () => 'read-only', set: (_session, name) => { permissions.applied = name } }
  let registeredTool
  const ctx = {
    systemPrompt: { section(section) { sections.push(section) } },
    tools: { register(tool) { registeredTool = tool } },
    sessions: { get: id => ({ id }) },
    get(name) { return name === 'permissionPresets' ? permissions : undefined },
    on(name, handler) { handlers[name] = handler },
    logger: { warn() {} },
  }
  installTaskContext(ctx, { homeDir })
  const sharedSection = sections.find(section => section.name === 'dsh-better-task:task-shared')
  assert.ok(sharedSection)
  const prompt = sharedSection.text({ session: { id: 'session-context-test' } })
  assert.match(prompt, /共享空间验收/)
  assert.match(prompt, /共享约定/)
  assert.match(prompt, /notes-extra\.txt/)
  assert.equal(sharedSection.text({ session: { id: 'session-not-in-task' } }), '')
  assert.ok(registeredTool)
  let nextCalled = false
  await handlers['agent/pre-step']({ agent: { id: 'session-context-test' } }, async () => { nextCalled = true })
  assert.equal(permissions.applied, 'workspace-write')
  assert.equal(nextCalled, true)
})

test('task_shared reads notes and files, writes when allowed, and refuses a read-only workspace', async (t) => {
  const homeDir = await fsp.mkdtemp(path.join(os.tmpdir(), 'dsh-better-task-context-tool-'))
  t.after(() => fsp.rm(homeDir, { recursive: true, force: true }))
  const workspacePath = path.join(homeDir, 'workspace')
  await fsp.mkdir(workspacePath)
  const daemon = createTaskDaemon({ homeDir, port: 0, apiKey: '' })
  await daemon.listen()
  t.after(() => daemon.close())
  const task = await daemon.rpc('task.create', { title: '工具验收', description: '' })
  const workspace = await daemon.rpc('workspace.add', { taskId: task.id, path: workspacePath, preset: 'workspace-write' })
  await daemon.rpc('session.add', { taskId: task.id, workspaceId: workspace.id, sessionId: 'session-tool-test', title: '工具测试' })
  await daemon.rpc('shared.saveNotes', { taskId: task.id, notes: '初始笔记' })
  let tool
  const ctx = {
    systemPrompt: { section() {} },
    tools: { register(value) { tool = value } },
    sessions: { get: () => ({}) },
    get: () => undefined,
    on() {},
  }
  installTaskContext(ctx, { homeDir })
  assert.ok(tool)
  assert.equal((await tool.execute({ action: 'read', path: 'notes.md' }, { agent: { id: 'session-tool-test' } })).text, '初始笔记')
  assert.equal((await tool.execute({ action: 'write_notes', text: '模型更新后的笔记' }, { agent: { id: 'session-tool-test' } })).ok, true)
  assert.equal((await daemon.rpc('shared.get', { taskId: task.id })).notes, '模型更新后的笔记')
  assert.equal((await tool.execute({ action: 'write_file', path: 'analysis.txt', text: '分析结果' }, { agent: { id: 'session-tool-test' } })).ok, true)
  assert.equal((await tool.execute({ action: 'read', path: 'analysis.txt' }, { agent: { id: 'session-tool-test' } })).text, '分析结果')
  await daemon.rpc('workspace.update', { taskId: task.id, id: workspace.id, preset: 'read-only' })
  const denied = await tool.execute({ action: 'write_notes', text: '不应写入' }, { agent: { id: 'session-tool-test' } })
  assert.equal(denied.ok, false)
  assert.match(denied.text, /read-only/)
  assert.equal((await daemon.rpc('shared.get', { taskId: task.id })).notes, '模型更新后的笔记')
  assert.equal((await tool.execute({ action: 'read', path: 'analysis.txt' }, { agent: { id: 'session-not-in-task' } })).ok, false)
})
