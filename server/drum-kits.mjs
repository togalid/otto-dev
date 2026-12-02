import { readdir } from 'node:fs/promises'
import { homedir } from 'node:os'
import { join } from 'node:path'

const defaultRoot = join(homedir(), 'Desktop', 'Otto用素材', '電子ドラムサンプル')
const rules = [
  [0, /kick|bass.?drum/i, 'キック'],
  [1, /snare/i, 'スネア'],
  [3, /open.?h(at|h)|o(h|pen.?h)/i, 'オープンHH'],
  [2, /hat|(?:^|[_ -])hh(?:[_ -]|$)/i, 'ハイハット'],
  [4, /808/i, '808'],
  [5, /clap/i, 'クラップ'],
  [6, /block/i, 'ブロック'],
  [7, /perc/i, 'パーカッション'],
]

/** @param {string} root */
export async function discoverDrumKits(root = defaultRoot) {
  let folders
  try { folders = await readdir(root, {withFileTypes:true}) }
  catch (error) { if (error.code === 'ENOENT') return []; throw error }
  const kits = []
  for (const folder of folders.filter(entry => entry.isDirectory()).sort((a,b) => a.name.localeCompare(b.name))) {
    const entries = await readdir(join(root, folder.name), {withFileTypes:true})
    const files = entries.filter(entry => entry.isFile() && /\.wav$/i.test(entry.name)).map(entry => entry.name).sort()
    const assigned = new Map()
    const pending = []
    for (const file of files) {
      const match = rules.find(([id, pattern]) => pattern.test(file) && !assigned.has(id))
      if (match) assigned.set(match[0], {id:match[0], label:match[2], file})
      else pending.push(file)
    }
    for (const file of pending) {
      const slot = [2,3,4,5,6,7,0,1].find(id => !assigned.has(id))
      if (slot === undefined) break
      const label = /hat|(?:^|[_ -])hh(?:[_ -]|$)/i.test(file) ? 'ハイハット2' : file.replace(/\.wav$/i, '')
      assigned.set(slot, {id:slot, label, file})
    }
    if (assigned.size) kits.push({id:folder.name, name:folder.name, samples:[...assigned.values()].sort((a,b)=>a.id-b.id), skipped:Math.max(0, files.length-8)})
  }
  return kits
}
