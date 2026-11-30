import {mountSelectionStage} from '../dist/selection-stage.js'

const rooms = [
  {id:'tutorial',title:'チュートリアル',subtitle:'Ottoのお手本に合わせて弾く',description:'鍵盤でメロディを弾いたり、パッドでビートを刻んだり。好きなレッスンから始めよう。',icon:'keys',badge:'',href:'../dist/tutorial-web.html'},
  {id:'library',title:'ジャンル研究',subtitle:'音楽の書架をめぐる',description:'年代別の本棚から気になるジャンルを選んで、曲の成り立ちとアレンジを聴き比べよう。',icon:'books',badge:'',href:'./genre-research.html'},
  {id:'lab',title:'実験室',subtitle:'音源を重ねてアレンジする',description:'ラックから音色や奏法を選んで、ループを鳴らしながら自分の伴奏を作ろう。',icon:'racks',badge:'',href:'./composition-lab.html'},
  {id:'studio',title:'作曲スタジオ',subtitle:'譜面を編集して曲に仕上げる',description:'メロディやコードを譜面に書いて、パートを重ねよう。実験室で作ったループからも始められるよ。',icon:'drums',badge:'',href:'../dist/index.html?studio=1'},
]

const host = document.querySelector('#mode-selection')
if (host) mountSelectionStage(host, rooms, id => {
  const room = rooms.find(item => item.id === id)
  if (room) window.location.assign(room.href)
}, {listLabel:'行き先を選ぶ', startLabel:'ここであそぶ'})
