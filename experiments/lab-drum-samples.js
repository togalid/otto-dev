export const sampledKits = [
  {id:'house-core', label:'Octal house-core', directory:'house-core'},
  {id:'virtuosity', label:'Virtuosity Drums'},
  {id:'black-pearl', label:'Otto Pearl Preview（AVL Black Pearl）'},
  {id:'red-zeppelin', label:'Otto Zeppelin Preview（AVL Red Zeppelin）'},
]

/** @param {AudioContext} context @param {string} directory */
export async function loadLabDrumSamples(context, directory) {
  const entries = await Promise.all(['kick', 'snare', 'hat', 'open-hat'].map(async (name, index) => {
    const response = await fetch(new URL(`./samples/${directory}/${name}.wav`, import.meta.url))
    if (!response.ok) throw new Error('ドラム音源を読み込めませんでした。')
    return /** @type {const} */ ([index, await context.decodeAudioData(await response.arrayBuffer())])
  }))
  return new Map(entries)
}
