import {ref} from './vendor/vue.runtime.esm-browser.prod.js'

/** @typedef {{beat:number,length:number,midi:number,role?:'R',backingTechnique?:'hold'|'strumUp'|'strumDown'|'arpeggio'|'arpeggioDown',unpitched?:boolean,notationSplit?:number,tuplet?:3|5|6|7|9|11,tupletRest?:number,tupletPitches?:Array<number|null>}} ArrangeNote */
/** @typedef {{notes:ArrangeNote[],cursor:number|null,selected:number,selection:number[],tupletSlot:number,page:number,swingStep:number,bassTechniques:Record<number,string>,backingPageInheritance?:{detached:number[]}}} EditSnapshot */

/** @param {ArrangeNote[]} source @param {number} start @param {number} end */
export function notesInBeatRange(source, start, end) {
  return source.flatMap(note => {
    const beat = Math.max(start, note.beat)
    const length = Math.min(end, note.beat + note.length) - beat
    return length > 0 ? [{...note, beat, length}] : []
  })
}

/** @param {ArrangeNote[]} source @param {number} start @param {number} end @param {ArrangeNote[]} replacement */
export function replaceBeatRange(source, start, end, replacement) {
  const retained = source.flatMap(note => {
    const noteEnd = note.beat + note.length
    if (noteEnd <= start || note.beat >= end) return [note]
    return [note.beat < start ? {...note, length:start - note.beat} : null, noteEnd > end ? {...note, beat:end, length:noteEnd - end} : null].filter(note => note !== null)
  })
  return [...retained, ...replacement].sort((a,b) => a.beat - b.beat)
}

/** @param {ArrangeNote[]} notes @param {number} start @param {number} end */
export function copyNotePage(notes, start, end) {
  return {length:end - start, notes:notesInBeatRange(notes, start, end).map(note => ({...note, beat:note.beat - start}))}
}

/** @param {ArrangeNote[]} notes @param {number} start @param {number} end @param {ReturnType<typeof copyNotePage>} page */
export function pasteNotePage(notes, start, end, page) {
  const targetEnd = Math.min(end, start + page.length)
  const pasted = page.notes.flatMap(note => {
    const beat = start + note.beat
    return beat < targetEnd ? [{...note, beat, length:Math.min(note.length, targetEnd - beat)}] : []
  })
  return replaceBeatRange(notes, start, targetEnd, pasted)
}

/** @param {()=>EditSnapshot} capture @param {(snapshot:EditSnapshot)=>void} restore */
export function createScoreEditHistory(capture, restore) {
  const history = ref(/** @type {EditSnapshot[]} */ ([]))
  const redoHistory = /** @type {EditSnapshot[]} */ ([])
  return {
    get length() { return history.value.length },
    /** @param {Pick<EditSnapshot,'cursor'|'selected'|'selection'|'tupletSlot'>} [priorSelection] */
    remember(priorSelection) {
      history.value.push({...capture(), ...priorSelection})
      if (history.value.length > 100) history.value.shift()
      redoHistory.length = 0
    },
    undo() {
      const previous = history.value.pop()
      if (!previous) return false
      redoHistory.push(capture())
      restore(previous)
      return true
    },
    redo() {
      const next = redoHistory.pop()
      if (!next) return
      history.value.push(capture())
      restore(next)
    },
    clear() {
      history.value = []
      redoHistory.length = 0
    },
  }
}
