import { fileURLToPath } from 'node:url'
import { webRoutes } from '../server/routes.mjs'

import { copyStaticAssets } from './copy-static-assets.mjs'

const dist = fileURLToPath(new URL('../dist/', import.meta.url))
const output = fileURLToPath(new URL('../web-dist/', import.meta.url))
const assets = new Map(Array.from(webRoutes).flatMap(([route, [source]]) =>
  route === '/' ? [] : [[route.slice(1), source]],
))
await copyStaticAssets(dist, output, assets)
console.log(`Tutorial site generated in ${output}`)
