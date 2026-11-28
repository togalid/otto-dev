import {sharedMelody} from './sample-melody.js'
import {study, voices, motif} from './research-study.js'

const eighths = [0,1,2,3,4,5,6,7]
const gs = study({
  id:'group-sounds-1960s',title:'グループ・サウンズ',bpm:122,
  chords:'C C Dm Am C Am Gsus4 G'.split(' '),
  variants:[],
  chordChanges:[{bar:0,beat:2,symbol:'Gsus4'},{bar:5,beat:2,symbol:'Dm7'}],
  voices:voices('lead-reed','green','big-little','acoustic'),
  improv:{scale:'c-major',count:5,timing:'straight'},
  motifs:[motif('弱起から語尾を伸ばす',[-.5,.5,.5,1.5]),motif('歌の返事',[.5,.5,1,-1])],
  backing:[[[0,.35,.62,0],[.5,.35,.55,1],[1,.65,.7,2],[2.5,.38,.57,1],[3,.6,.65,2]],
    [[0,.38,.65,0],[.5,.32,.51,1],[1,.67,.68,2],[3,.42,.59]],[[0,.44,.63],[1.5,.26,.53],[2,.6,.7],[3.5,.22,.48]],
    [[0,.44,.68],[1.5,.28,.55],[2,.44,.7]]],
  bass:[[[0,0,1.34,.83],[4,7,.88,.7],[6,0,.65,.73]],[[0,0,1.6,.84],[4,7,1.3,.71]]],
  kicks:[[0,4],[0,4,7]],hats:[eighths],snares:[[2,6]],
  score:sharedMelody,
})

const motown = study({
  id:'motown-soul-1960s',title:'モータウン・ソウル',bpm:116,
  chords:'Am C7 F Fm C Am7 Bb G'.split(' '),
  variants:[],
  chordChanges:[{bar:0,beat:2,symbol:'G'},{bar:6,beat:2,symbol:'Gsus4'}],
  voices:voices('lead-romantic-brass','green','big-little','black-pearl'),
  improv:{scale:'c-major',count:6,timing:'offbeat'},
  motifs:[motif('短く呼んで待つ',[-.5,.5,.5,1,-1.5]),motif('語尾を押し上げる',[.5,.5,2])],
  backing:[[[1,.18,.77],[1.5,.12,.5],[3,.18,.78]],[[1,.19,.75],[3,.21,.8],[3.5,.12,.47]]],
  bass:[[[0,0,.81,.9],[2,3,.36,.72],[3,7,.39,.75],[4,7,.68,.82],[6,7,.37,.74],[7,4,.39,.66]],
    [[0,0,.83,.88],[2,4,.38,.74],[3,7,.34,.69],[4,12,.87,.82],[7,4,.4,.69]],
    [[0,0,.86,.88],[2,4,.38,.7],[3,7,.34,.72],[4,9,.82,.8],[7,2,.36,.64]],
    [[0,0,.89,.91],[2,7,.45,.74],[4,0,1.19,.85],[7,2,.39,.69]],
    [[0,0,.78,.89],[2,4,.39,.7],[3,7,.38,.71],[4,12,.85,.83],[7,7,.37,.67]],
    [[0,0,.78,.9],[2,3,.4,.74],[3,7,.41,.74],[4,9,.8,.81],[7,1,.35,.68]],
    [[0,0,.81,.9],[2,4,.35,.74],[3,7,.36,.75],[4,0,.81,.83],[7,4,.37,.69]],
    [[0,0,1.35,.92],[4,7,.48,.76],[6,0,.8,.83]]],
  kicks:[[0,4],[0,3,4]],hats:[eighths],snares:[[2,6]],
  score:sharedMelody,
})

/** @param {number} beat @param {number} tone */
const pick = (beat,tone) => [0,.25,.5,.75].map((offset,i) => [beat+offset,.18,i%2 ? .61 : .85,tone])
const surf = study({
  id:'surf-instrumental-1960s',title:'サーフ・インストゥルメンタル',bpm:154,
  chords:'Am Em7 Dm Am Am C Gsus4 Dm'.split(' '),
  variants:[],
  chordChanges:[{bar:0,beat:2,symbol:'Dsus4'}],
  voices:voices('lead-glass','black','electric','black-pearl'),
  improv:{scale:'a-minor',count:6,timing:'straight'},
  motifs:[motif('同音を一拍刻む',[.25,.25,.25,.25]),motif('ドラムに渡す',[.5,.5,-2])],
  backing:[
    [[.5,.18,.51,0],[1.5,.18,.47,1],[3,.2,.50,1]],
    [...pick(0,0),[1,.39,.69,2],[2,.34,.59,0],[3,.56,.69,1]],
    [[.5,.18,.55,0],[1.5,.18,.51,1],[3,.23,.59,2]],
    [...pick(0,0),[1,.35,.67,1],[1.5,.32,.54,2]],
    [[.5,.18,.55,0],[1.5,.17,.48,1],[2.5,.2,.57,2]],
    [[1.5,.31,.55,0],...pick(2,1),[3,.41,.67,0]],
    [[.5,.18,.54,0],[1.5,.18,.50,1],[3,.23,.60,0]],
    [...pick(0,0),[1,.43,.63,1],[1.5,.29,.56,0]],
  ],
  bass:[[[0,0,.55,.9],[2,7,.37,.76],[4,0,.6,.88],[6,7,.38,.71]],
    [[0,0,.55,.86],[2,7,.38,.72],[4,12,.59,.84],[6,7,.39,.74]]],
  kicks:[[0,4],[0,4,7]],hats:[eighths],snares:[[2,6],[2,6],[2,6],[2,4,4.5,5,5.5,6,7]],
  score:sharedMelody,
})
export const styles = [gs,motown,surf]
