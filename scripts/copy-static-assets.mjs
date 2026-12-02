import {copyFile, mkdir, readdir} from 'node:fs/promises'
import {dirname, join, relative} from 'node:path'

// Refuse stale or unrelated files so only the declared assets can be shipped.
export async function copyStaticAssets(source, output, assets) {
  await mkdir(output, {recursive:true})
  for (const entry of await readdir(output, {recursive:true, withFileTypes:true})) {
    if (entry.isDirectory()) continue
    const path = relative(output, join(entry.parentPath, entry.name))
    if (!entry.isFile() || !assets.has(path)) throw new Error(`Unexpected file in ${output}: ${path}`)
  }
  await Promise.all(Array.from(assets, async ([target, file]) => {
    const destination = join(output, target)
    await mkdir(dirname(destination), {recursive:true})
    await copyFile(join(source, file), destination)
  }))
}
