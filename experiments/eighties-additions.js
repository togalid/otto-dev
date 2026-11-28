import {sharedMelody} from './sample-melody.js'
import {motif, study, voices} from './research-study.js'

const eighths = [0,1,2,3,4,5,6,7]
const cuts = [[.5,.19,.71],[1.75,.11,.45],[2.5,.24,.76],[3.5,.17,.60]]
const cityBass = [[0,0,.62,.9],[1.5,7,.19,.64],[3,12,.29,.76],[4,0,.67,.85],[6,7,.38,.72]]
const city = study({
  id:'japan-city-pop-1980s',title:'80年代のシティ・ポップ',bpm:112,
  chords:'Cmaj9 Cmaj7/E F6 Fm7 Am9 Am7/C Dm9 Em7'.split(' '),
  variants:[],
  chordChanges:[{bar:0,beat:2,symbol:'Gsus4'},{bar:6,beat:2,symbol:'Gsus4'},{bar:7,beat:2,symbol:'G'}],
  voices:voices('lead-round','green','big-little','black-pearl'),improv:{scale:'c-major',timing:'offbeat',count:4},
  motifs:[motif('裏から長いミへ',[-.5,.5,.5,1.5]),motif('二打で返す',[-1,.5,-.5,1])],
  backingTechnique:'city-pop-cut',
  backing:[cuts,cuts,[[.5,.21,.7],[2.5,.27,.75]],cuts.slice(0,3),cuts,cuts,[[.5,.18,.65],[1.75,.11,.44],[2.5,.28,.73]],[[.5,.19,.7],[2,.55,.74]]],
  bass:[cityBass,cityBass,cityBass,cityBass.slice(0,4),cityBass,cityBass,cityBass,[[0,0,.8,.9],[3,7,.35,.71],[4,0,1.05,.88]]],
  kicks:[[0,3,4],[0,4,7],[0,3,4],[0,4]],hats:[eighths,eighths,eighths,eighths.slice(0,7)],openHats:[[],[7],[],[]],
  score:sharedMelody,
})

const blips = [[0,.15,.71,0],[.75,.12,.53,2],[1.5,.18,.72,1],[2,.15,.65,0],[2.75,.12,.55,2],[3.5,.17,.72,1]]
const synthBass = [[0,0,.23,.9],[1,12,.15,.57],[3,7,.21,.68],[4,0,.27,.9],[5,12,.15,.57],[7,7,.21,.68]]
const techno = study({
  id:'japan-technopop-1980s',title:'日本のテクノポップ',bpm:134,
  chords:'Am Em Am7 Dm7 Am C Gsus2 Dsus4'.split(' '),
  variants:[],
  chordChanges:[{bar:0,beat:2,symbol:'Gsus4'},{bar:2,beat:3,symbol:'Dm7'}],
  voices:voices('lead-pulse','pulse-stack','synth','electronic'),improv:{scale:'a-minor',timing:'straight',count:4},
  motifs:[motif('短く三つ刻む',[.25,.25,-.5,.5]),motif('同音を切って伸ばす',[.25,-.25,.25,-.25,1.5])],
  backing:[blips,blips,blips,blips.slice(0,4),blips,blips,blips,[[0,.16,.75,0],[.75,.12,.54,2],[1.5,.18,.73,1]]],
  bass:[synthBass,synthBass,synthBass,synthBass.slice(0,4),synthBass,synthBass,synthBass,synthBass.slice(0,3)],
  kicks:[[0,4],[0,4,7],[0,4],[0,4],[0,4],[0,4,7],[0,4],[0]],hats:[eighths,eighths,eighths,[0,1,2,3,4],eighths,eighths,eighths,[0,1,2,3]],
  snares:[[2,6],[2,6],[2,6],[2,6],[2,6],[2,6],[2,6],[2]],
  score:sharedMelody,
})

const down = [[0,.28,.84],[.5,.14,.55],[1.5,.29,.74],[2,.38,.81],[3,.23,.72],[3.5,.15,.55]]
const open = [[0,.81,.89],[1.5,.32,.76],[2,1.24,.88],[3.5,.27,.7]]
const drivingBass = eighths.map(pulse => [pulse,0,pulse%2 ? .28 : .43,pulse%2 ? .68 : .9])
const band = study({
  id:'japan-band-boom-1980s',title:'80年代後半のバンドブーム',bpm:154,
  chords:'Am Em F C C Dsus2 Dm Gsus4'.split(' '),
  variants:[],
  chordChanges:[{bar:0,beat:2,symbol:'G'},{bar:5,beat:1,symbol:'C'},{bar:6,beat:2,symbol:'C'}],
  voices:voices('lead-reed','recorded-strums','big-little','black-pearl'),
  backingTechnique:'power-chord',improv:{scale:'c-major',timing:'anticipate',count:4},
  motifs:[motif('早く入って長く伸ばす',[-.5,.5,.5,1.5]),motif('サビ頭の跳躍',[1.5,.5,1,-1])],
  backing:[down,down,down,down.slice(0,4),open,open,open,[[0,.64,.86],[1,.3,.68],[2,.81,.88]]],
  bass:[drivingBass,drivingBass,drivingBass,drivingBass.slice(0,5),drivingBass,drivingBass,drivingBass,[[0,0,.44,.88],[1,0,.28,.67],[2,7,.72,.8],[4,0,.87,.91]]],
  kicks:[[0,4,5],[0,3,4],[0,4,5],[0,3,4]],hats:[eighths,eighths,eighths,eighths.slice(0,6)],openHats:[[],[],[],[],[0],[],[0],[]],
  score:sharedMelody,
})
export const styles = [city,techno,band]
