// Keep the lab as the source of the tutorial's audio modules and licensed samples.
import {readFile, writeFile, mkdir, readdir, copyFile} from 'node:fs/promises'
import {dirname} from 'node:path'
const source = new URL('../experiments/', import.meta.url)
const output = new URL('../dist/research-audio/', import.meta.url)
export const audioAssets = new Map()
async function addModule(name) {
  if (audioAssets.has(name)) return
  audioAssets.set(name,'text/javascript')
  const code = await readFile(new URL(name,source),'utf8')
  await writeFile(new URL(name,output),code.replaceAll('../dist/', '../'))
  for (const match of code.matchAll(/^import .*?from '\.\/(.+?\.js)'/gm)) await addModule(match[1])
}
await mkdir(output,{recursive:true})
await addModule('genre-samples.js')
for (const path of await readdir(new URL('samples/',source),{recursive:true})) {
  if (!/(?:\.(?:wav|mp3|txt|md)|LICENSE)$/i.test(path)) continue
  const name = 'samples/'+path
  await mkdir(new URL(dirname(name)+'/',output),{recursive:true})
  await copyFile(new URL(name,source),new URL(name,output))
  audioAssets.set(name,path.endsWith('.wav')?'audio/wav':path.endsWith('.mp3')?'audio/mpeg':'text/plain')
}
