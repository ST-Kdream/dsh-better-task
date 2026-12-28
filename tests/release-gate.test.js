import test from 'node:test'
import assert from 'node:assert/strict'
import { compareVersions, parseVersion, validateReleaseNotes } from '../scripts/release-gate.mjs'

test('release versions use SemVer precedence including prereleases', () => {
  assert.deepEqual(parseVersion('v0.1.0-beta.2'), {
    major: 0, minor: 1, patch: 0, prerelease: ['beta', '2'],
  })
  assert.equal(compareVersions('0.1.0-beta.2', '0.1.0-beta.1') > 0, true)
  assert.equal(compareVersions('0.1.0-beta.10', '0.1.0-beta.2') > 0, true)
  assert.equal(compareVersions('0.1.0-rc.1', '0.1.0-beta.9') > 0, true)
  assert.equal(compareVersions('0.1.0', '0.1.0-rc.1') > 0, true)
  assert.equal(compareVersions('0.2.0-alpha.1', '0.1.0') > 0, true)
  assert.equal(compareVersions('0.1.0-beta.2', '0.1.0-beta.2'), 0)
  assert.throws(() => parseVersion('0.1'))
})

test('release notes must be for this version and use the three current-release sections', () => {
  const valid = [
    '# 0.1.0-beta.2', '',
    '## 新增内容', '', '- 发布流水线。', '',
    '## 修改与优化', '', '- 放宽 DSH 兼容声明。', '',
    '## 修复问题', '', '- 修复 DSH 0.4 的读取兼容。', '',
  ].join('\n')
  assert.deepEqual(validateReleaseNotes(valid, '0.1.0-beta.2'), [])
  assert.equal(validateReleaseNotes(valid, '0.1.0-beta.3').some(error => error.includes('must start')), true)
  assert.equal(validateReleaseNotes(valid.replace('## 修改与优化', '## 优化'), '0.1.0-beta.2').some(error => error.includes('exactly these sections')), true)
  assert.equal(validateReleaseNotes(valid.replace('- 发布流水线。', ''), '0.1.0-beta.2').some(error => error.includes('is empty')), true)
})
