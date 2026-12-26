import test from 'node:test'
import assert from 'node:assert/strict'
import { promises as fsp } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { readTaskStateSync, createTaskDaemon } from '../src/local-service.js'

async function setup(t, extra = {}) {
  const homeDir = await fsp.mkdtemp(path.join(os.tmpdir(), 'dsh-better-task-service-'))
  t.after(() => fsp.rm(homeDir, { recursive: true, force: true }))
  const workspacePath = path.join(homeDir, 'workspace')
  await fsp.mkdir(workspacePath)
  const daemon = createTaskDaemon({ homeDir, port: 0, apiKey: '', ...extra })
  await daemon.listen()
  t.after(() => daemon.close())
  return { homeDir, workspacePath, daemon }
}

test('the local task service manages tasks, workspaces, sessions, and shared content', async (t) => {
  const { homeDir, workspacePath, daemon } = await setup(t)
  const task = await daemon.rpc('task.create', { title: '构建发布', description: '统一管理这个任务的会话。' })
  assert.match(task.id, /^task-/)
  assert.equal((await daemon.rpc('list')).tasks.length, 1)
  assert.equal(readTaskStateSync(homeDir).tasks[0].title, '构建发布')

  const workspace = await daemon.rpc('workspace.add', { taskId: task.id, path: workspacePath, name: '主工程', preset: 'read-only' })
  assert.equal(workspace.path, await fsp.realpath(workspacePath))
  assert.equal(workspace.preset, 'read-only')
  await assert.rejects(() => daemon.rpc('workspace.add', { taskId: task.id, path: workspacePath }), /already/)

  await daemon.rpc('session.add', { taskId: task.id, workspaceId: workspace.id, sessionId: 'session-one', title: '主会话', source: 'linked' })
  assert.equal((await daemon.rpc('list')).tasks[0].sessions[0].title, '主会话')

  await daemon.rpc('shared.saveNotes', { taskId: task.id, notes: '# 共享\n\n当前决策：先做长任务。' })
  await daemon.rpc('shared.upload', { taskId: task.id, name: 'spec.txt', base64: Buffer.from('规格内容').toString('base64') })
  const shared = await daemon.rpc('shared.get', { taskId: task.id })
  assert.match(shared.notes, /先做长任务/)
  assert.deepEqual(shared.files.map(file => file.path), ['spec.txt'])
  await daemon.rpc('shared.deleteFile', { taskId: task.id, path: 'spec.txt' })
  assert.equal((await daemon.rpc('shared.get', { taskId: task.id })).files.length, 0)

  await daemon.rpc('session.remove', { taskId: task.id, sessionId: 'session-one' })
  await daemon.rpc('workspace.remove', { taskId: task.id, workspaceId: workspace.id })
  const deleted = await daemon.rpc('task.delete', { taskId: task.id })
  assert.equal(deleted.deleted, task.id)
  assert.equal(deleted.sharedDirectoryKept, true)
  assert.equal((await daemon.rpc('list')).tasks.length, 0)
})

test('a background DSH job records its session, result, log, and optional delivery', async (t) => {
  const root = await fsp.mkdtemp(path.join(os.tmpdir(), 'dsh-better-task-fakecli-'))
  t.after(() => fsp.rm(root, { recursive: true, force: true }))
  const fakeCli = path.join(root, 'fake-cli.mjs')
  await fsp.writeFile(fakeCli, [
    "console.log(JSON.stringify({ type: 'session', sessionId: 'session-background-test', cwd: process.cwd() }))",
    "console.log(JSON.stringify({ type: 'status', phase: 'turn_start', turn: 1 }))",
    "console.log(JSON.stringify({ type: 'text', text: '后台处理完成' }))",
    "console.log(JSON.stringify({ type: 'final', text: '后台处理完成', reason: { kind: 'completed' } }))",
    "console.error('harmless provider listing information')",
  ].join('\n'))
  const { homeDir, workspacePath, daemon } = await setup(t, { apiKey: 'test-key', runtimeExe: process.execPath, cliBin: fakeCli })
  const task = await daemon.rpc('task.create', { title: '长任务', description: '' })
  const workspace = await daemon.rpc('workspace.add', { taskId: task.id, path: workspacePath })
  await daemon.rpc('session.add', { taskId: task.id, workspaceId: workspace.id, sessionId: 'session-target', title: '接收会话' })
  await daemon.rpc('shared.saveNotes', { taskId: task.id, notes: '共享说明：必须保留。' })
  const job = await daemon.rpc('job.submit', {
    taskId: task.id, workspaceId: workspace.id, title: '夜里跑分析', prompt: '分析数据', autoSend: true, targetSessionId: 'session-target',
  })
  assert.equal(job.status === 'queued' || job.status === 'running' || job.status === 'completed', true)

  for (let attempt = 0; attempt < 200; attempt += 1) {
    if (daemon.state().jobs[0].status === 'completed') break
    await new Promise(resolve => setTimeout(resolve, 20))
  }
  const finished = daemon.state().jobs[0]
  assert.equal(finished.status, 'completed', `${finished.error ?? ''}\n${(await daemon.rpc('job.log', { id: job.id })).text}`)
  assert.equal(finished.result, '后台处理完成')
  assert.equal(finished.sessionId, 'session-background-test')
  assert.equal(daemon.state().tasks[0].sessions.length, 2)
  assert.equal(daemon.state().tasks[0].sessions[1].source, 'long-task')
  assert.match((await daemon.rpc('job.log', { id: job.id })).text, /后台处理完成/)
  assert.equal((await daemon.rpc('deliver.pending')).length, 1)
  await daemon.rpc('deliver.ack', { jobId: job.id })
  assert.equal((await daemon.rpc('deliver.pending')).length, 0)
  assert.equal(readTaskStateSync(homeDir).jobs[0].deliveryAckAt !== undefined, true)
  const removed = await daemon.rpc('task.delete', { taskId: task.id })
  assert.equal(removed.removedJobs, 1)
  assert.equal((await daemon.rpc('list')).jobs.length, 0)
})
