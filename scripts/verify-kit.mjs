#!/usr/bin/env node
// Checks that the vendored Liquid Glass UI kit is still byte for byte what was copied from
// upstream (glass/VENDORED.md): every file's SHA-256 against glass/liquid-glass.sha256, and no
// file added or missing. The kit's rule is that its files are never edited.
//
//   npm run verify:kit                      check against the recorded checksums
//   npm run verify:kit -- --write           record them again (only after a deliberate update)
import { createHash } from 'node:crypto'
import { readdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const repo = join(dirname(fileURLToPath(import.meta.url)), '..')
const kit = join(repo, 'glass/src/components/liquid-glass')
const record = join(repo, 'glass/liquid-glass.sha256')

async function files(dir) {
  const out = []
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) out.push(...(await files(path)))
    else out.push(path)
  }
  return out
}

const now = new Map()
for (const path of (await files(kit)).sort()) {
  now.set(relative(kit, path), createHash('sha256').update(await readFile(path)).digest('hex'))
}

if (process.argv.includes('--write')) {
  await writeFile(record, [...now].map(([path, hash]) => `${hash}  ${path}\n`).join(''))
  console.log(`verify:kit: recorded ${now.size} files in ${relative(repo, record)}`)
  process.exit(0)
}

const recorded = new Map(
  (await readFile(record, 'utf8'))
    .split('\n')
    .filter(Boolean)
    .map((line) => {
      const [hash, path] = line.split(/\s+/)
      return [path, hash]
    }),
)
const problems = []
for (const [path, hash] of recorded) {
  if (!now.has(path)) problems.push(`missing: ${path}`)
  else if (now.get(path) !== hash) problems.push(`changed: ${path}`)
}
for (const path of now.keys()) if (!recorded.has(path)) problems.push(`added: ${path}`)
if (problems.length) {
  console.error(`verify:kit: the vendored kit differs from upstream:\n  ${problems.join('\n  ')}`)
  process.exit(1)
}
console.log(`verify:kit: ${now.size} files identical to the recorded upstream copy.`)
