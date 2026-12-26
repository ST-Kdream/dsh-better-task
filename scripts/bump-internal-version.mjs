#!/usr/bin/env node
/**
 * Advance the maintainer-only development sequence.
 *
 * The number is deliberately kept in docs/internal/, which is ignored by Git.
 * It is never written to package.json, public documentation, release tags, or
 * commit messages. Use ordinary SemVer in those public places.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const internalDir = path.join(root, 'docs', 'internal')
const internalPath = path.join(internalDir, 'version.json')

let current = 0
try {
  const state = JSON.parse(await readFile(internalPath, 'utf8'))
  if (!Number.isSafeInteger(state.internalVersion) || state.internalVersion < 1) {
    throw new Error('docs/internal/version.json must have a positive integer internalVersion')
  }
  current = state.internalVersion
} catch (error) {
  if (error?.code !== 'ENOENT') throw error
}

let next
const args = process.argv.slice(2)
if (args.length === 0) {
  next = current + 1
} else if (args.length === 2 && args[0] === '--set') {
  next = Number(args[1])
  if (!Number.isSafeInteger(next) || next < 1) throw new Error('--set expects a positive integer')
} else {
  throw new Error('Usage: npm run version:dev [-- --set <positive-integer>]')
}

const manifest = JSON.parse(await readFile(path.join(root, 'package.json'), 'utf8'))
if (typeof manifest.version !== 'string' || !/^\d+\.\d+\.\d+(?:-[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?$/.test(manifest.version)) {
  throw new Error('package.json version must be standard SemVer with optional prerelease suffix')
}

await mkdir(internalDir, { recursive: true })
await writeFile(internalPath, `${JSON.stringify({
  internalVersion: next,
  updatedAt: new Date().toISOString(),
}, null, 2)}\n`, 'utf8')
console.log(`Internal development sequence: ${current} -> ${next} for package ${manifest.version}`)
console.log('This record is in ignored docs/internal/. Keep it out of commits, tags, and public docs.')
