import { copyFile, mkdir, readdir } from 'node:fs/promises'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { webRoutes } from '../server/routes.mjs'

const dist = new URL('../dist/', import.meta.url)
const output = fileURLToPath(new URL('../web-dist/', import.meta.url))
const assets = new Map(Array.from(webRoutes).flatMap(([route, [source]]) =>
  route === '/' ? [] : [[route.slice(1), source]],
))
await mkdir(output, { recursive: true })
// Avoid publishing unrelated or stale files, including from earlier builds.
for (const entry of await readdir(output, { recursive: true, withFileTypes: true })) {
  if (entry.isDirectory()) continue
  const path = relative(output, join(entry.parentPath, entry.name))
  if (!entry.isFile() || !assets.has(path)) {
    throw new Error(`Unexpected file in web-dist: ${path}. Move it out before building.`)
  }
}
await Promise.all(Array.from(assets, async ([route, source]) => {
  const target = join(output, route)
  await mkdir(dirname(target), { recursive: true })
  await copyFile(new URL(source, dist), target)
}))
console.log(`Tutorial site generated in ${output}`)
