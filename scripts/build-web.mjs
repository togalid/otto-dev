import { fileURLToPath } from 'node:url'
import {readFile, readlink, symlink, unlink, writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import { webRoutes } from '../server/routes.mjs'

import { copyStaticAssets } from './copy-static-assets.mjs'

const dist = fileURLToPath(new URL('../dist/', import.meta.url))
const output = fileURLToPath(new URL('../web-dist/', import.meta.url))
const assets = new Map(Array.from(webRoutes).flatMap(([route, [source]]) =>
  route === '/' ? [] : [[route.slice(1), source]],
))
// An opt-in local preview mounts only the existing, curated Pages output.
const mount = join(output, 'otto-preview')
const target = '../pages-dist'
try {
  if (await readlink(mount) !== target) throw new Error('Unexpected Studio preview link')
  await unlink(mount)
} catch (error) {
  if (error.code !== 'ENOENT') throw error
}
await copyStaticAssets(dist, output, assets)
if (process.argv.includes('--with-studio')) {
  await import('./build-pages.mjs')
  await symlink(target, mount, 'dir')
  const entry = join(output, 'index.html')
  const html = await readFile(entry, 'utf8')
  await writeFile(entry, html.replace('<head>', '<head>\n  <meta name="otto-home" content="./otto-preview/experiments/otto-home.html">\n  <meta name="otto-studio" content="./otto-preview/dist/index.html">'))
}
console.log(`Tutorial site generated in ${output}`)
