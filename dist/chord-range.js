/** Plan a duration in quarter-note beats over chord slots and bar boundaries.
 * @param {number} bar @param {number} beat @param {number} duration
 * @param {number} bars @param {(bar:number)=>number} beats @param {(bar:number)=>number} beatLength
 * @param {(bar:number,beat:number)=>boolean} [hasChord] */
export function chordRange(bar, beat, duration, bars, beats, beatLength, hasChord) {
 const cells=[]
 let remaining=duration
 while(bar<bars && remaining>1e-8){
  if(cells.length && hasChord?.(bar,beat))break
  const length=beatLength(bar)
  cells.push({bar,beat})
  remaining-=length
  if(++beat>=beats(bar)){bar++;beat=0}
 }
 return {cells,end:bar<bars?{bar,beat}:null}
}
