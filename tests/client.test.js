import test from 'node:test'
import assert from 'node:assert/strict'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

const clientPath = pathToFileURL(path.resolve(import.meta.dirname, '..', 'src', 'client.js')).href

let loaded
globalThis.window = {
  __ModuleLoader__: {
    load(definition) {
      loaded = definition
    },
  },
}
await import(clientPath)
const reactStub = {
  Component: class Component {},
  createElement() {},
  useEffect() {},
  useMemo() {},
  useRef() {},
  useState() {},
  useId() {},
}
const client = loaded.factory(name => {
  assert.equal(name, 'react')
  return reactStub
})
const { formatPrompt, parseStatus } = client.__test

test('formats all present sections in the fixed order and groups core tasks first', () => {
  const text = formatPrompt({
    background: '已有实现：\r\n旧脚本在桌面。',
    tasks: [
      { text: '导出报告', core: false },
      { text: '修复编码\n保留原始换行', core: true },
      { text: '   ', core: false },
      { text: '补充测试', core: true },
    ],
    constraints: ['不要修改数据库', '', '删除走回收站'],
    hints: '先看 powershell/README.md\n最后跑测试。',
  })
  assert.equal(text, [
    '## 背景\n\n已有实现：\n旧脚本在桌面。',
    '## 核心任务\n\n- 修复编码\n  保留原始换行\n- 补充测试',
    '## 其他任务\n\n- 导出报告',
    '## 约束\n\n- 不要修改数据库\n- 删除走回收站',
    '## 提示\n\n先看 powershell/README.md\n最后跑测试。',
  ].join('\n\n'))
  assert.equal(text.includes('\r'), false)
})

test('uses plain task heading without a star, and omits empty optional blocks', () => {
  assert.equal(formatPrompt({
    background: '',
    tasks: [{ text: '只做这一件事', core: false }, { text: '', core: true }],
    constraints: ['', '  '],
    hints: '',
  }), '## 任务\n\n- 只做这一件事')
  assert.equal(formatPrompt({
    tasks: [{ text: '核心一', core: true }, { text: '核心二', core: true }],
    constraints: [],
  }), '## 核心任务\n\n- 核心一\n- 核心二')
})

test('blank forms do not produce a message', () => {
  assert.equal(formatPrompt({ tasks: [] }), '')
  assert.equal(formatPrompt({ background: '只有背景', tasks: [{ text: '   ', core: true }], hints: '提示' }), '')
})

test('the handoff template formats progress, numbered questions, next steps, and hints', () => {
  const text = formatPrompt({
    template: 'handoff',
    background: '已完成第一轮排查。\r\n现在等待决定。',
    questions: ['是否保留旧接口？', '两种方案选哪个？\n需要说明理由', '', '   '],
    nextSteps: ['整理结论', '补充测试\n并重新验证', '   '],
    hints: '先读 docs/architecture.md',
  })
  assert.equal(text, [
    '## 背景与当前进展\n\n已完成第一轮排查。\n现在等待决定。',
    '## 需要反馈的问题\n\n1. 是否保留旧接口？\n2. 两种方案选哪个？\n   需要说明理由',
    '## 接下来要做的事\n\n- 整理结论\n- 补充测试\n  并重新验证',
    '## 提示\n\n先读 docs/architecture.md',
  ].join('\n\n'))
  assert.equal(text.includes('\r'), false)
})

test('the handoff template accepts questions alone and requires at least one question or next step', () => {
  assert.equal(formatPrompt({
    template: 'handoff',
    background: '',
    questions: ['这一项需要你确认吗？'],
    nextSteps: [''],
    hints: '',
  }), '## 需要反馈的问题\n\n1. 这一项需要你确认吗？')
  assert.equal(formatPrompt({
    template: 'handoff',
    background: '只有背景和提示',
    questions: ['  '],
    nextSteps: [],
    hints: '不足以发送',
  }), '')
  assert.equal(formatPrompt({
    template: 'task',
    questions: ['不会进入任务模板'],
    nextSteps: ['不会进入任务模板'],
    tasks: [],
  }), '')
})

test('the client parses the human-readable command status', () => {
  const parsed = parseStatus('已启用。\n\n环境手册\n启用：是\n强制预检：否\n记录：否\n索引：已就绪\n位置：.dsh/environments\n未复核记录：3\n环境：powershell\n环境：msvc')
  assert.deepEqual(parsed, {
    enabled: true, enforce: false, capture: false, available: true, path: '.dsh/environments',
    observationCount: 3, environments: ['powershell', 'msvc'],
  })
  assert.equal(parseStatus('not a handbook response'), null)
})
