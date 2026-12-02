import { mountSelectionStage } from './selection-stage.js'
import { lessons } from './tutorial.js'

/** @param {Element} host @param {(mode:string, index?:number)=>void} open */
export function mountTutorialCourseMenu(host, open) {
  return mountSelectionStage(host, [
    {id:'melody-basic',title:'メロディ編 1',detailTitle:'きほんのそうさ',subtitle:'鍵盤で音とリズムを楽しもう',description:'ひとつの音からスライドまで。Ottoのお手本に合わせて弾いてみよう。',badge:`${lessons.filter(lesson=>(lesson.settings?.course ?? 'basic') === 'basic').length} LESSONS`,icon:'keys'},
    {id:'melody-advanced',look:'fringe',title:'メロディ編 2',detailTitle:'いろんな曲',subtitle:'曲のメロディを弾こう',description:'「ちょうちょう」から、シャープやフラットが出てくる曲まで。',badge:`${lessons.filter(lesson=>lesson.settings?.course === 'songs').length} LESSONS`,icon:'keys'},
    {id:'drum-tutorial',look:'spikes',title:'ビート編',subtitle:'8つのパッドでビートを刻もう',description:'左右の手で、トン、タン。基本のリズムからセッションまで、少しずつステップアップ。',badge:'10 LESSONS',icon:'drums'},
    {id:'composition',look:'beret',title:'作曲編 1',subtitle:'2小節のフレーズを作ろう',description:'リズムと音の高さを決めて、自分のメロディに伴奏をつけよう。',badge:'2小節のフレーズ',icon:'keys'},
    {id:'harmony',look:'bow lashes',title:'作曲編 2',subtitle:'メロディに和音をつけよう',description:'同じメロディを聴き比べて、きみのコードと伴奏を選ぼう。',badge:'4小節のアレンジ',icon:'keys'},
    {id:'studio-study',look:'glasses',title:'Studio編',subtitle:'2小節の曲を作ろう',description:'リズムを作ってタイで音をつなごう。メロディに伴奏をつけたら、曲を保存できるよ。',badge:'5 STEPS',icon:'keys'},
  ], mode => {
    const course = { 'melody-basic':'basic', 'melody-advanced':'songs' }[mode]
    const index = course === undefined ? -1 : lessons.findIndex(lesson => (lesson.settings?.course ?? 'basic') === course)
    if (index >= 0) open('tutorial', index)
    else open(mode)
  })
}
