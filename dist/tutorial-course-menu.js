import { mountSelectionStage } from './selection-stage.js'
import { lessons } from './tutorial.js'

/** @param {Element} host @param {(mode:string, index?:number)=>void} open */
export function mountTutorialCourseMenu(host, open) {
  return mountSelectionStage(host, [
    {id:'melody-basic',title:'メロディ編 1',detailTitle:'きほんのそうさ',subtitle:'鍵盤で音とリズムを楽しもう',description:'ひとつの音からスライドまで。Ottoのお手本に合わせて弾いてみよう。',badge:`${lessons.filter(lesson=>(lesson.settings?.course ?? 'basic') === 'basic').length} LESSONS`,icon:'keys'},
    {id:'melody-advanced',title:'メロディ編 2',detailTitle:'いろんな曲',subtitle:'曲のメロディを弾こう',description:'「ちょうちょう」から、シャープやフラットが出てくる曲まで。',badge:`${lessons.filter(lesson=>lesson.settings?.course === 'songs').length} LESSONS`,icon:'keys'},
    {id:'drum-tutorial',title:'ビート編',subtitle:'8つのパッドでビートを刻もう',description:'左右の手で、トン、タン。基本のリズムからセッションまで、少しずつステップアップ。',badge:'10 LESSONS',icon:'drums'},
    {id:'composition',title:'作曲編',subtitle:'2小節のフレーズを作ろう',description:'音符の長さを選んでリズムを作り、鍵盤で音の高さをつけよう。',badge:'2小節のフレーズ',icon:'keys'},
    {id:'bass',title:'ベース編',subtitle:'',description:'',badge:'',icon:'keys',disabled:true},
    {id:'chords',title:'コード編',subtitle:'',description:'',badge:'',icon:'keys',disabled:true},
  ], mode => {
    const course = { 'melody-basic':'basic', 'melody-advanced':'songs' }[mode]
    const index = course === undefined ? -1 : lessons.findIndex(lesson => (lesson.settings?.course ?? 'basic') === course)
    if (index >= 0) open('tutorial', index)
    else open(mode)
  })
}
