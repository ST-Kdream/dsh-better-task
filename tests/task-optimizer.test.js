import test from 'node:test'
import assert from 'node:assert/strict'
import { promises as fsp } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {
  CONTEXT_REL,
  DRAFTS_REL,
  buildContextNotice,
  deleteDraft,
  readContextSettings,
  readDrafts,
  saveDraft,
  writeContextSettings,
  writeRelayDraft,
} from '../src/task-optimizer.js'

async function workspace(t) {
  const dir = await fsp.mkdtemp(path.join(os.tmpdir(), 'dsh-better-task-optimizer-'))
  t.after(() => fsp.rm(dir, { recursive: true, force: true }))
  return dir
}

test('context settings default off, validate strictly, and persist', async (t) => {
  const dir = await workspace(t)
  assert.deepEqual(await readContextSettings(dir), { version: 1, enabled: false, thresholdPercent: 60, mode: 'ask', userChoice: 'relay' })
  const saved = await writeContextSettings(dir, { enabled: true, thresholdPercent: 72, mode: 'user', userChoice: 'compact' })
  assert.deepEqual(saved, { version: 1, enabled: true, thresholdPercent: 72, mode: 'user', userChoice: 'compact' })
  assert.deepEqual(await readContextSettings(dir), saved)
  assert.deepEqual(JSON.parse(await fsp.readFile(path.join(dir, CONTEXT_REL), 'utf8')), saved)
  assert.deepEqual(await readContextSettings(dir), saved)

  await assert.rejects(() => writeContextSettings(dir, { enabled: true, thresholdPercent: 0, mode: 'ask', userChoice: 'relay' }))
  await assert.rejects(() => writeContextSettings(dir, { enabled: true, thresholdPercent: 60, mode: 'other', userChoice: 'relay' }))
  await assert.rejects(() => writeContextSettings(dir, { enabled: 'yes', thresholdPercent: 60, mode: 'ask', userChoice: 'relay' }))
})

test('structured drafts are created, titled, restored, updated, and deleted', async (t) => {
  const dir = await workspace(t)
  const createdAt = new Date('2026-12-26T06:00:00Z')
  const updatedAt = new Date('2026-12-26T06:05:00Z')
  const created = await saveDraft(dir, {
    id: 'draft-test-one',
    kind: 'structured',
    template: 'handoff',
    state: {
      background: '已完成第一轮实现。\r\n准备验证。',
      tasks: [{ text: '', core: false }],
      constraints: [],
      questions: ['是否保留旧接口？', ''],
      nextSteps: ['补充测试'],
      hints: '先看 README。',
    },
  }, createdAt)
  assert.equal(created.id, 'draft-test-one')
  assert.equal(created.title, '是否保留旧接口？')
  assert.equal(created.template, 'handoff')
  assert.equal(created.state.background, '已完成第一轮实现。\n准备验证。')
  assert.equal(created.createdAt, createdAt.toISOString())

  const store = await readDrafts(dir)
  assert.equal(store.drafts.length, 1)
  assert.deepEqual(store.drafts[0], created)
  assert.deepEqual(JSON.parse(await fsp.readFile(path.join(dir, DRAFTS_REL), 'utf8')).drafts[0], created)

  const updated = await saveDraft(dir, {
    id: 'draft-test-one', kind: 'handoff', ...created,
    state: { ...created.state, hints: '已修改。' },
  }, updatedAt)
  assert.equal(updated.createdAt, createdAt.toISOString())
  assert.equal(updated.updatedAt, updatedAt.toISOString())
  assert.equal((await readDrafts(dir)).drafts.length, 1)
  assert.equal((await readDrafts(dir)).drafts[0].state.hints, '已修改。')

  assert.equal(await deleteDraft(dir, 'draft-test-one'), true)
  assert.equal(await deleteDraft(dir, 'draft-test-one'), false)
  assert.deepEqual(await readDrafts(dir), { version: 1, drafts: [] })
})

test('relay handoff writes a Markdown file and a relay draft in the workspace', async (t) => {
  const dir = await workspace(t)
  const now = new Date('2026-12-26T06:30:00Z')
  const result = await writeRelayDraft(dir, {
    title: '继续验证快捷输入',
    handoff: '目标：验证草稿。\n\n已完成：保存成功。',
    prompt: '请继续验证快捷输入草稿，先检查现有改动，不要重做已经完成的部分。',
  }, now)
  assert.equal(result.draft.kind, 'relay')
  assert.equal(result.draft.title, '继续验证快捷输入')
  assert.match(result.draft.text, /请继续验证/)
  assert.equal(result.draft.handoffPath, result.handoffPath)
  assert.match(result.handoffPath, /^\.dsh\/better-task\/handoffs\/handoff-.*\.md$/)
  const document = await fsp.readFile(path.join(dir, result.handoffPath), 'utf8')
  assert.match(document, /^# 继续验证快捷输入/)
  assert.match(document, /已完成：保存成功/)
  assert.equal((await readDrafts(dir)).drafts[0].id, result.draft.id)
})

test('the context notice reflects each decision mode and never claims to compact', () => {
  const base = { enabled: true, thresholdPercent: 60, mode: 'ask', userChoice: 'relay' }
  const ask = buildContextNotice(base, 64)
  assert.match(ask, /64%/)
  assert.match(ask, /60%/)
  assert.match(ask, /ask_user_question/)
  assert.match(ask, /本插件不提供压缩工具/)
  assert.match(ask, /save_handoff/)
  assert.match(buildContextNotice({ ...base, mode: 'model' }, 64), /自主判断/)
  assert.match(buildContextNotice({ ...base, mode: 'user', userChoice: 'compact' }, 64), /\/compact/)
  assert.match(buildContextNotice({ ...base, mode: 'user', userChoice: 'relay' }, 64), /直接按选项 2/)
})
