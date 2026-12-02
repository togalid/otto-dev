import {ottoDrawing} from '../dist/otto-drawing.js'
import {mountSelectionStage} from '../dist/selection-stage.js'

const rooms = [
  {id:'tutorial',look:'bow',title:'チュートリアル',subtitle:'Ottoのお手本に合わせて弾く',description:'鍵盤でメロディを弾いたり、パッドでビートを刻んだり。好きなレッスンから始めよう。',icon:'keys',badge:'',href:'../dist/tutorial-web.html'},
  {id:'library',look:'beret glasses',title:'ジャンル研究',subtitle:'音楽の書架をめぐる',description:'年代別の本棚から気になるジャンルを選んで、曲の成り立ちとアレンジを聴き比べよう。',icon:'books',badge:'',href:'./genre-research.html'},
  {id:'lab',look:'headphones',title:'実験室',subtitle:'音源を重ねてアレンジする',description:'ラックから音色や奏法を選んで、ループを鳴らしながら自分の伴奏を作ろう。',icon:'racks',badge:'',href:'./composition-lab.html'},
  {id:'studio',title:'作曲スタジオ',subtitle:'譜面を編集して曲に仕上げる',description:'譜面に音符を置いて、メロディを作ろう。ベースやドラムを重ねて、自分の曲を聴いてみよう。',icon:'drums',badge:'',href:'../dist/index.html?studio=1'},
]

const host = document.querySelector('#mode-selection')
if (host) mountSelectionStage(host, rooms, id => {
  const room = rooms.find(item => item.id === id)
  if (room?.href) window.location.assign(room.href)
}, {listLabel:'行き先を選ぶ', startLabel:'ここであそぶ'})

const about = document.querySelector('#about-dialog')
if (about instanceof HTMLDialogElement) {
  about.querySelectorAll('.talk-avatar').forEach(avatar => { avatar.innerHTML = ottoDrawing })
  document.querySelector('#mode-about')?.addEventListener('click', () => about.showModal())
}
