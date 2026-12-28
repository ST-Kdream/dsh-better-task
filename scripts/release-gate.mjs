#!/usr/bin/env node
/**
 * Release gate for tag-triggered publishing.
 *
 * Checks that the pushed tag exists, agrees with package.json, is newer than
 * the latest GitHub Release, and has release notes for exactly this version.
 * Writes `publish`, `version`, and `prerelease` to GITHUB_OUTPUT for the
 * release workflow.
 */
import { appendFile, readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const VERSION_RE = /^(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?$/
const RELEASE_NOTE_SECTIONS = ['新增内容', '修改与优化', '修复问题']

/** Parse a release version into comparable components. */
export function parseVersion(value) {
  const match = VERSION_RE.exec(String(value ?? '').replace(/^v/, ''))
  if (match === null) throw new Error(`Invalid release version: ${JSON.stringify(value)}`)
  return {
    major: Number(match[1]), minor: Number(match[2]), patch: Number(match[3]),
    prerelease: match[4] === undefined ? [] : match[4].split('.'),
  }
}

function compareIdentifiers(left, right) {
  const leftNumeric = /^\d+$/.test(left)
  const rightNumeric = /^\d+$/.test(right)
  if (leftNumeric && rightNumeric) return Number(left) - Number(right)
  if (leftNumeric !== rightNumeric) return leftNumeric ? -1 : 1
  return left < right ? -1 : left > right ? 1 : 0
}

/** SemVer 2.0 precedence comparison: negative, zero, or positive. */
export function compareVersions(left, right) {
  const a = parseVersion(left)
  const b = parseVersion(right)
  for (const [x, y] of [[a.major, b.major], [a.minor, b.minor], [a.patch, b.patch]]) {
    if (x !== y) return x - y
  }
  if (a.prerelease.length === 0 || b.prerelease.length === 0) {
    return a.prerelease.length === b.prerelease.length ? 0 : a.prerelease.length === 0 ? 1 : -1
  }
  for (let index = 0; index < Math.max(a.prerelease.length, b.prerelease.length); index += 1) {
    if (a.prerelease[index] === undefined) return -1
    if (b.prerelease[index] === undefined) return 1
    const result = compareIdentifiers(a.prerelease[index], b.prerelease[index])
    if (result !== 0) return result
  }
  return 0
}

/**
 * Validate the current-only release notes file. The workflow passes this file
 * verbatim as the GitHub Release body, so missing or stale sections are errors.
 */
export function validateReleaseNotes(text, version) {
  const errors = []
  const lines = String(text ?? '').replace(/\r\n?/g, '\n').split('\n')
  const first = lines.findIndex(line => line.trim() !== '')
  if (first < 0) return ['Release notes are empty.']
  if (lines[first].trim() !== `# ${version}`) errors.push(`Release notes must start with "# ${version}".`)

  const sections = []
  for (let index = 0; index < lines.length; index += 1) {
    const match = /^##\s+(.+?)\s*$/.exec(lines[index])
    if (match !== null) sections.push({ title: match[1], line: index })
  }
  if (sections.length !== RELEASE_NOTE_SECTIONS.length
    || sections.some((section, index) => section.title !== RELEASE_NOTE_SECTIONS[index])) {
    errors.push(`Release notes must contain exactly these sections in order: ${RELEASE_NOTE_SECTIONS.map(title => `## ${title}`).join(', ')}.`)
  }
  for (let index = 0; index < sections.length; index += 1) {
    const start = sections[index].line + 1
    const end = sections[index + 1]?.line ?? lines.length
    const content = lines.slice(start, end).map(line => line.trim()).filter(Boolean)
    if (content.length === 0) errors.push(`Section "## ${sections[index].title}" is empty.`)
  }
  return errors
}

async function fetchJson(url, token) {
  const headers = {
    accept: 'application/vnd.github+json',
    'x-github-api-version': '2022-11-28',
    'user-agent': 'dsh-better-task-release-gate',
  }
  if (token) headers.authorization = `Bearer ${token}`
  const response = await fetch(url, { headers })
  const body = await response.text()
  let value
  try { value = body === '' ? undefined : JSON.parse(body) } catch { value = undefined }
  return { status: response.status, value, text: body }
}

async function latestPublishedVersion(repository, token) {
  const versions = []
  for (let page = 1; page <= 20; page += 1) {
    const count = 100
    const response = await fetchJson(`https://api.github.com/repos/${repository}/releases?per_page=${count}&page=${page}`, token)
    if (response.status !== 200 || !Array.isArray(response.value)) {
      throw new Error(`Could not read GitHub Releases for ${repository}: HTTP ${response.status} ${response.text}`)
    }
    for (const release of response.value) {
      if (release.draft === true || typeof release.tag_name !== 'string' || !release.tag_name.startsWith('v')) continue
      try { parseVersion(release.tag_name); versions.push(release.tag_name.slice(1)) } catch {
        // Non-release tags are not part of this gate.
      }
    }
    if (response.value.length < count) break
  }
  return versions.sort(compareVersions).at(-1)
}

async function main() {
  const tag = process.env.GITHUB_REF_NAME || process.argv[2]
  if (typeof tag !== 'string' || !tag.startsWith('v')) throw new Error('A v-prefixed tag is required.')
  const version = tag.slice(1)
  parseVersion(version)
  if (process.env.GITHUB_REF_TYPE && process.env.GITHUB_REF_TYPE !== 'tag') {
    throw new Error('Release publishing only accepts tag refs.')
  }

  const manifest = JSON.parse(await readFile(path.join(root, 'package.json'), 'utf8'))
  if (manifest.version !== version) {
    throw new Error(`Tag ${tag} does not match package.json version ${manifest.version}.`)
  }

  const repository = process.env.GITHUB_REPOSITORY || 'ST-Kdream/dsh-better-task'
  const token = process.env.GITHUB_TOKEN
  const tagResponse = await fetchJson(`https://api.github.com/repos/${repository}/git/ref/tags/${encodeURIComponent(tag)}`, token)
  if (tagResponse.status !== 200) throw new Error(`Tag ${tag} does not exist on ${repository} (HTTP ${tagResponse.status}).`)

  const latest = await latestPublishedVersion(repository, token)
  const publish = latest === undefined || compareVersions(version, latest) > 0
  console.log(`${tag}: latest release is ${latest ? `v${latest}` : 'none'}; ${publish ? 'newer, eligible to publish' : 'not newer, skipping'}.`)
  const output = process.env.GITHUB_OUTPUT
  if (output) {
    await appendFile(output, `publish=${publish}\nversion=${version}\nprerelease=${version.includes('-')}\n`)
  }
  if (!publish) return

  const notes = await readFile(path.join(root, 'docs', 'release-notes.md'), 'utf8')
  const errors = validateReleaseNotes(notes, version)
  if (errors.length > 0) throw new Error(`docs/release-notes.md is not valid for ${version}:\n- ${errors.join('\n- ')}`)
  console.log('Release notes are valid for this version.')
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await main()
}
