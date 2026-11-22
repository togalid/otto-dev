import { createServer } from 'node:http'
import { pathToFileURL } from 'node:url'
import { createStaticHandler } from './server/static.mjs'

export function createAppServer() {
  return createServer(createStaticHandler())
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = process.argv.includes('--free') ? 4176 : 4175
  const host = '127.0.0.1'
  createAppServer().listen(port, host, () => console.log(`Tutorial: http://${host}:${port}`))
}
