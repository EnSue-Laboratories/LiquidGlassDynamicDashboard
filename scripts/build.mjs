#!/usr/bin/env node
// Builds a loadable unpacked extension: the static dashboard plus the liquid glass island.
//
//   npm run build           → dist/           (Chromium: load dist/ unpacked)
//   npm run build:firefox   → build/firefox/  (firefox-manifest.json as its manifest.json)
//
// The dashboard itself has no build step and is copied as it is. The island (glass/) is built
// by Vite into <out>/glass/, and the copied index.html gets its two tags: the stylesheet right
// after css/main.css (it must come after the app's CSS) and the module script right before
// src/main.js. The source index.html is left untouched, so the unbuilt tree still runs, with
// the dashboard's own CSS look and no request for a bundle that is not there.
import { cp, mkdir, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

import { build } from 'vite'

const repo = join(dirname(fileURLToPath(import.meta.url)), '..')
const firefox = process.argv.includes('--firefox')
const out = join(repo, firefox ? 'build/firefox' : 'dist')

/** What the extension is made of; everything else in the repository is not shipped. */
const STATIC = ['index.html', 'privacy-policy.html', 'LICENSE', 'css', 'src', 'assets']
/** Pictures for the README and the store listing (about 40 MB), which no page of the extension uses. */
const NOT_SHIPPED = ['assets/promo', 'assets/the-showcase']

const fail = (message) => {
  console.error(`build: ${message}`)
  process.exit(1)
}

await rm(out, { recursive: true, force: true })
await mkdir(out, { recursive: true })

const shipped = (path) => NOT_SHIPPED.every((skip) => relative(join(repo, skip), path).startsWith('..'))
for (const entry of STATIC) await cp(join(repo, entry), join(out, entry), { recursive: true, filter: shipped })
if (firefox) await cp(join(repo, 'firefox-manifest.json'), join(out, 'manifest.json'))
else {
  await cp(join(repo, 'manifest.json'), join(out, 'manifest.json'))
  // Kept beside it, as in the repository, for whoever packages the Firefox build from dist/.
  await cp(join(repo, 'firefox-manifest.json'), join(out, 'firefox-manifest.json'))
}

await build({ configFile: join(repo, 'glass/vite.config.ts'), logLevel: 'warn', build: { outDir: join(out, 'glass'), emptyOutDir: true } })

// The island's two tags, in the copied index.html only.
const indexPath = join(out, 'index.html')
let html = await readFile(indexPath, 'utf8')
const cssAnchor = /(<link rel="stylesheet" href="css\/main\.css"\s*\/?>)/
const jsAnchor = /(\n(\s*)<script type="module" src="src\/main\.js"><\/script>)/
if (!cssAnchor.test(html) || !jsAnchor.test(html)) fail('index.html no longer has the css/main.css link or the src/main.js script the glass tags go next to.')
html = html
  .replace(cssAnchor, '$1\n    <link rel="stylesheet" href="glass/glass.css" />')
  .replace(jsAnchor, '\n$2<script type="module" src="glass/glass.js"></script>$1')
await writeFile(indexPath, html)

// What the bundle is made of keeps its licences: the kit, React, React DOM and its scheduler
// (Tailwind's notice stays at the top of glass.css).
const notices = [
  ['Liquid Glass UI (glass/src/components/liquid-glass), https://github.com/bilalgursen/liquid-glass', 'glass/LICENSE-liquid-glass'],
  ['react', 'node_modules/react/LICENSE'],
  ['react-dom', 'node_modules/react-dom/LICENSE'],
  ['scheduler', 'node_modules/scheduler/LICENSE'],
]
let licences = 'Third-party software bundled in glass.js:\n'
for (const [name, file] of notices) licences += `\n${'='.repeat(72)}\n${name}\n${'='.repeat(72)}\n\n${(await readFile(join(repo, file), 'utf8')).trim()}\n`
await writeFile(join(out, 'glass/THIRD_PARTY_LICENSES.txt'), licences)

// An extension page runs under `script-src 'self'`: the bundle must not evaluate strings or load
// code from elsewhere. (A check of what was emitted, not a proof.)
const js = await readFile(join(out, 'glass/glass.js'), 'utf8')
for (const [what, pattern] of [
  ['eval()', /\beval\s*\(/],
  ['new Function()', /\bnew\s+Function\s*\(/],
  ['a remote import', /\bimport\s*\(\s*["'`]https?:/],
]) {
  if (pattern.test(js)) fail(`glass.js contains ${what}.`)
}
const emitted = await readdir(join(out, 'glass'))
for (const file of ['glass.js', 'glass.css']) if (!emitted.includes(file)) fail(`glass/${file} was not emitted.`)

const size = async (file) => `${((await stat(join(out, 'glass', file))).size / 1024).toFixed(0)} KB`
console.log(`build: ${relative(repo, out)}/ ready (glass.js ${await size('glass.js')}, glass.css ${await size('glass.css')}). Load it unpacked.`)
