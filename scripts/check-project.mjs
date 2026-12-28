#!/usr/bin/env node
/** Check the public manifest, docs, and version references for consistency. */
import { access, readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const problems = []

async function exists(relative) {
  try {
    await access(path.join(root, relative))
    return true
  } catch {
    return false
  }
}

async function read(relative) {
  return readFile(path.join(root, relative), 'utf8')
}

const manifest = JSON.parse(await read('package.json'))
const version = manifest.version
const PUBLIC_VERSION = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?$/

if (manifest.name !== 'dsh-better-task') problems.push('package.json name must be dsh-better-task')
if (manifest.private !== false) problems.push('package.json must be publishable (private: false)')
if (typeof version !== 'string' || !PUBLIC_VERSION.test(version)) {
  problems.push('package.json version must be MAJOR.MINOR.PATCH with an optional semver prerelease suffix')
}
if (manifest.dshBetterTask?.internalVersion !== undefined) {
  problems.push('internal development numbers must not live in package.json')
}
if (manifest.license !== 'MIT') problems.push('package.json license must be MIT')
if (!manifest.engines?.dsh) problems.push('package.json must declare engines.dsh')
if (typeof manifest.engines?.dsh === 'string' && !/^>=\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/.test(manifest.engines.dsh)) {
  problems.push('engines.dsh must be a floor-only range (for example >=0.4.0-rc.1); do not add an upper bound')
}
if (!manifest.dsh?.bundle?.patch) problems.push('package.json must declare dsh.bundle.patch')
if (!manifest.dsh?.client) problems.push('package.json must declare dsh.client')
if (manifest.repository?.url !== 'git+https://github.com/ST-Kdream/dsh-better-task.git') {
  problems.push('package.json repository.url must point at the public GitHub repository')
}

for (const target of Object.values(manifest.exports ?? {})) {
  if (target.includes('*')) continue
  if (!(await exists(target))) problems.push(`missing export target: ${target}`)
}
for (const entry of manifest.files ?? []) {
  if (entry.includes('*')) continue
  if (!(await exists(entry))) problems.push(`missing published file or directory: ${entry}`)
}

for (const required of ['README.md', 'CHANGELOG.md', 'LICENSE', 'CONTRIBUTING.md', 'docs/principles.md', 'docs/architecture.md', 'docs/configuration.md', 'docs/versioning.md', 'docs/releasing.md', 'docs/release-notes.md', '.github/workflows/ci.yml', '.github/workflows/release.yml']) {
  if (!(await exists(required))) problems.push(`missing project document: ${required}`)
}

if ((await exists('.gitignore')) && !(await read('.gitignore')).split(/\r?\n/).includes('docs/internal/')) {
  problems.push('.gitignore must exclude docs/internal/')
}
if ((await exists('LICENSE')) && !(await read('LICENSE')).includes('MIT License')) {
  problems.push('LICENSE is not the MIT license text')
}
if ((await exists('cordis.patch.yml')) && !(await read('cordis.patch.yml')).includes('name: dsh-better-task')) {
  problems.push('cordis.patch.yml must insert the dsh-better-task package')
}
if ((await exists('src/client.js')) && !(await read('src/client.js')).includes("id: 'dsh-better-task'")) {
  problems.push('the Client module id must match the package name')
}
for (const locale of ['zh', 'en']) {
  const file = `locale/${locale}.json`
  if (!(await exists(file))) continue
  const value = JSON.parse(await read(file))
  if (!value.meta?.title || !value.meta?.description) problems.push(`${file} needs meta.title and meta.description`)
}

if (typeof version === 'string' && PUBLIC_VERSION.test(version)) {
  if ((await exists('README.md')) && !(await read('README.md')).includes(`当前版本：**${version}**`)) {
    problems.push(`README.md does not state the current package version ${version}`)
  }
  if ((await exists('CHANGELOG.md')) && !(await read('CHANGELOG.md')).includes(`## ${version} `)) {
    problems.push(`CHANGELOG.md has no section for ${version}`)
  }
  if ((await exists('docs/versioning.md')) && !(await read('docs/versioning.md')).includes(`**${version}**`)) {
    problems.push(`docs/versioning.md does not state the current public version ${version}`)
  }
  if ((await exists('docs/release-notes.md')) && !(await read('docs/release-notes.md')).split(/\r?\n/)[0]?.trim().startsWith(`# ${version}`)) {
    problems.push(`docs/release-notes.md must start with the current version heading # ${version}`)
  }
}

// Internal development metadata (including a fourth version component) must
// stay out of all tracked, user-facing files.
for (const file of ['README.md', 'CHANGELOG.md', 'CONTRIBUTING.md', 'package.json', 'docs/principles.md', 'docs/architecture.md', 'docs/configuration.md', 'docs/versioning.md', 'docs/releasing.md', 'docs/release-notes.md']) {
  if (!(await exists(file))) continue
  if (/\bv?\d+\.\d+\.\d+\.\d+\b/.test(await read(file))) {
    problems.push(`${file} must not contain an internal fourth version component`)
  }
}

if (problems.length > 0) {
  console.error('Project check failed:')
  for (const problem of problems) console.error(`- ${problem}`)
  process.exitCode = 1
} else {
  console.log(`dsh-better-task ${version} — project check passed`)
}
