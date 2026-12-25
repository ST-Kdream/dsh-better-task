import test from 'node:test'
import assert from 'node:assert/strict'
import { promises as fsp } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {
  HANDBOOK_RELATIVE,
  hasUsableIndexSync,
  initializeHandbook,
  inspectHandbook,
  readDocument,
  readIndex,
  readSettings,
  readSettingsSync,
  recordObservation,
  writeSettings,
} from '../src/handbook.js'

async function workspace(t) {
  const dir = await fsp.mkdtemp(path.join(os.tmpdir(), 'dsh-better-task-'))
  t.after(() => fsp.rm(dir, { recursive: true, force: true }))
  return dir
}

async function seedIndex(dir) {
  const root = path.join(dir, HANDBOOK_RELATIVE)
  await fsp.mkdir(path.join(root, 'powershell'), { recursive: true })
  await fsp.mkdir(path.join(root, 'msvc'), { recursive: true })
  await fsp.writeFile(path.join(root, 'README.md'), '# 本机环境\n\n- PowerShell：先读 powershell/README.md\n', 'utf8')
  await fsp.writeFile(path.join(root, 'powershell', 'README.md'), '# PowerShell\n\n编码、引用与退出码先看这里。\n', 'utf8')
  await fsp.writeFile(path.join(root, 'powershell', 'encoding.md'), '# 编码\n\n这是一个专题文件。\n', 'utf8')
  await fsp.writeFile(path.join(root, 'msvc', 'README.md'), '# MSVC\n\n编译器路径和环境初始化。\n', 'utf8')
}

test('settings default off and round-trip without touching the docs', async (t) => {
  const dir = await workspace(t)
  assert.deepEqual(await readSettings(dir), { version: 2, enabled: false, enforce: false, capture: false })
  assert.deepEqual(readSettingsSync(dir), { version: 2, enabled: false, enforce: false, capture: false })
  assert.equal(hasUsableIndexSync(dir), false)

  const next = await writeSettings(dir, { enabled: true })
  assert.deepEqual(next, { version: 2, enabled: true, enforce: false, capture: false })
  assert.deepEqual(await readSettings(dir), next)
  assert.deepEqual(readSettingsSync(dir), next)
  assert.equal(hasUsableIndexSync(dir), false, 'settings do not create an index')

  await writeSettings(dir, { capture: true })
  assert.deepEqual(await readSettings(dir), { version: 2, enabled: true, enforce: false, capture: true })

  await writeSettings(dir, { enforce: true })
  assert.deepEqual(await readSettings(dir), { version: 2, enabled: true, enforce: true, capture: true })

  // The two refinements are meaningless without the base reminder.
  await writeSettings(dir, { enabled: false })
  assert.deepEqual(await readSettings(dir), { version: 2, enabled: false, enforce: false, capture: false })

  // A settings file from the unversioned prototype still loads with safe defaults.
  await fsp.writeFile(path.join(dir, '.dsh', 'better-task.json'), '{"version":1,"enabled":true,"capture":true}')
  assert.deepEqual(await readSettings(dir), { version: 2, enabled: true, enforce: false, capture: true })
})

test('initialize creates one safe index template and never overwrites it', async (t) => {
  const dir = await workspace(t)
  const first = await initializeHandbook(dir)
  assert.equal(first.ok, true)
  assert.equal(first.created, true)
  const file = path.join(dir, HANDBOOK_RELATIVE, 'README.md')
  const original = await fsp.readFile(file, 'utf8')
  assert.match(original, /工作区环境手册/)
  assert.equal(hasUsableIndexSync(dir), true)

  const second = await initializeHandbook(dir)
  assert.equal(second.ok, true)
  assert.equal(second.created, false)
  assert.equal(await fsp.readFile(file, 'utf8'), original)
})

test('index and document reads expose the routes without leaving the handbook', async (t) => {
  const dir = await workspace(t)
  await seedIndex(dir)
  const inspected = await inspectHandbook(dir)
  assert.equal(inspected.available, true)
  assert.deepEqual(inspected.environments.map(env => env.name), ['msvc', 'powershell'])
  assert.equal(inspected.environments.find(env => env.name === 'powershell').title, 'PowerShell')

  const index = await readIndex(dir)
  assert.equal(index.ok, true)
  assert.match(index.text, /Environment folders:/)
  assert.match(index.text, /powershell\/README\.md/)
  assert.match(index.text, /先读 powershell/)

  const topic = await readDocument(dir, 'powershell/encoding.md')
  assert.equal(topic.ok, true)
  assert.match(topic.text, /专题文件/)
  assert.equal(topic.truncated, false)

  assert.equal((await readDocument(dir, '../outside.md')).code, 'bad-path')
  assert.equal((await readDocument(dir, 'powershell/missing.md')).code, 'not-found')
  assert.equal((await readDocument(dir, path.join(dir, 'README.md'))).code, 'bad-path')
})

test('document reads reject binary, invalid UTF-8, and oversized files', async (t) => {
  const dir = await workspace(t)
  await seedIndex(dir)
  const root = path.join(dir, HANDBOOK_RELATIVE)
  await fsp.writeFile(path.join(root, 'powershell', 'binary.md'), Buffer.from([0x23, 0x00, 0x41]))
  await fsp.writeFile(path.join(root, 'powershell', 'invalid.md'), Buffer.from([0xff, 0xfe, 0xfd]))
  await fsp.writeFile(path.join(root, 'powershell', 'huge.md'), 'x'.repeat(300 * 1024))
  assert.equal((await readDocument(dir, 'powershell/binary.md')).code, 'binary')
  assert.equal((await readDocument(dir, 'powershell/invalid.md')).code, 'binary')
  assert.equal((await readDocument(dir, 'powershell/huge.md')).code, 'too-large')
})

test('a large but bounded document reports truncation explicitly', async (t) => {
  const dir = await workspace(t)
  await seedIndex(dir)
  const root = path.join(dir, HANDBOOK_RELATIVE)
  await fsp.writeFile(path.join(root, 'powershell', 'long.md'), 'a'.repeat(30_000))
  const result = await readDocument(dir, 'powershell/long.md')
  assert.equal(result.ok, true)
  assert.equal(result.truncated, true)
  assert.match(result.text, /Document truncated at 24000 characters/)
})

test('recording appends an unreviewed observation, deduplicates, and leaves rules untouched', async (t) => {
  const dir = await workspace(t)
  await seedIndex(dir)
  const root = path.join(dir, HANDBOOK_RELATIVE)
  const before = await fsp.readFile(path.join(root, 'powershell', 'README.md'), 'utf8')
  const fields = {
    environment: 'powershell',
    kind: 'pitfall',
    title: 'Windows PowerShell 5 默认编码不同',
    details: '重定向输出时使用明确的 UTF-8 设置，再用实际读取结果验证。',
    evidence: 'Get-Content 返回乱码；设置编码后同一文件读取正常。',
  }
  const first = await recordObservation(dir, fields, 'session-test', new Date('2026-12-25T00:00:00Z'))
  assert.equal(first.ok, true)
  assert.equal(first.duplicate, false)
  assert.equal(first.path, '.observations/powershell.md')
  const file = path.join(root, first.path)
  const content = await fsp.readFile(file, 'utf8')
  assert.match(content, /易错点（未复核）/)
  assert.match(content, /session-test/)
  assert.match(content, /2026-12-25/)
  assert.match(content, /证据/)

  const duplicate = await recordObservation(dir, fields, 'another-session', new Date('2026-12-25T00:00:00Z'))
  assert.equal(duplicate.ok, true)
  assert.equal(duplicate.duplicate, true)
  assert.equal(await fsp.readFile(file, 'utf8'), content)
  assert.equal(await fsp.readFile(path.join(root, 'powershell', 'README.md'), 'utf8'), before)

  const checked = await inspectHandbook(dir)
  assert.deepEqual(checked.observations, [{ file: '.observations/powershell.md', count: 1 }])
  const index = await readIndex(dir)
  assert.match(index.text, /\.observations\/powershell\.md: 1 record/)
})

test('recording rejects unknown environments, credential-like text, and oversized fields', async (t) => {
  const dir = await workspace(t)
  await seedIndex(dir)
  const base = {
    environment: 'powershell', kind: 'fact', title: '版本',
    details: '已在本机验证版本号。', evidence: 'version 输出',
  }
  assert.equal((await recordObservation(dir, { ...base, environment: 'nope' }, 's')).code, 'unknown-environment')
  assert.equal((await recordObservation(dir, { ...base, details: 'api_key = "sk-1234567890abcdefghijkl"' }, 's')).code, 'credential-like')
  assert.equal((await recordObservation(dir, { ...base, details: 'x'.repeat(4001) }, 's')).code, 'bad-details')
  assert.equal((await recordObservation(dir, { ...base, title: '' }, 's')).code, 'bad-title')

  const general = await recordObservation(dir, { ...base, environment: 'general' }, 's')
  assert.equal(general.ok, true)
  assert.equal(general.path, '.observations/general.md')
  assert.equal((await recordObservation(dir, { ...base, environment: '工具 名称' }, 's')).code, 'unknown-environment')
})

test('unavailable handbooks are reported without making settings or files', async (t) => {
  const dir = await workspace(t)
  assert.equal((await inspectHandbook(dir)).code, 'missing')
  const root = path.join(dir, HANDBOOK_RELATIVE)
  await fsp.mkdir(root, { recursive: true })
  assert.equal((await inspectHandbook(dir)).code, 'no-index')
  assert.equal((await readIndex(dir)).ok, false)
  assert.equal(hasUsableIndexSync(dir), false)
})
