import { mountMidiInput } from './keyboard.js'
import { mountMelodyEditor } from './melody-arrange.js'

try {
  const skin = localStorage.getItem('oto-skin')
  document.documentElement.dataset.skin = ['milk', 'toy', 'soda'].includes(skin ?? '') ? (skin ?? 'milk') : 'milk'
} catch { document.documentElement.dataset.skin = 'milk' }

const host = document.getElementById('rhythm-test-editor')
if (host) {
  const editor = mountMelodyEditor(host, {empty:true, rhythmPalette:true, rhythmNotationSpacing:30, barCount:()=>4})
  mountMidiInput({
    ready:editor.readyForMidi,
    attack:editor.midiAttack,
    release:editor.midiRelease,
  }, document.getElementById('rhythm-test-midi'))
}
