const yamaarashi = 'https://yamaarashi.asia/biography/'
const factory = 'https://www.fujitv.co.jp/FACTORY/CS0087/0005pro.html'
const rize = 'https://www.sonymusic.co.jp/Music/Info/RIZE-ON/disco/review/s1/index.html'

const tracks = [
  {label:'山嵐「BOXER’S ROAD」', url:'https://www.youtube.com/watch?v=DuPbiZUwxcA', description:'公式MV。二人の声が受け渡すところで、低音リフを口ずさみ続けられるか聴いてみよう。'},
  {label:'Dragon Ash「陽はまたのぼりくりかえす」', url:'https://www.youtube.com/watch?v=5ok06tb3NGU', description:'1998年のシングル。公式MVで、語る声から歌う声へ移ると、一息で届く音の長さがどう変わるかを聴く。'},
  {label:'RIZE「カミナリ」', url:'https://www.youtube.com/watch?v=kNtFqiBA3rk', description:'2000年発売のデビュー盤。歌、ベース、ドラムのアクセントが同時に着地する箇所を探す。'},
]
export const column = {
  sections:[
    {title:"生まれた時代背景", body:"1990年代後半、日本ではバンドがヒップホップのラップやビートを取り入れ、ギターや生ドラムと組み合わせる例が出てきた。湘南の山嵐は二人のMCを擁し、1997年に最初の作品を発表。Dragon Ashは1998年に「陽はまたのぼりくりかえす」を出し、同年の「Under Age’s Song」では伴奏の音数を絞ってヒップホップの手法をさらに試した。ここでは、この時期の日本語ラップを軸にしたバンドを取り上げる。"},
    {title:"このジャンルの特徴", body:"聴きどころは、ラップの言葉とバンドのリズムがどこで重なるか。山嵐の「BOXER’S ROAD」では、二人の声が交代する間もギターとベースの低いリフが曲の軸になる。Dragon Ashの「陽はまたのぼりくりかえす」では、言葉を詰める部分と音を伸ばして歌う部分で、声の乗り方が変わる。リフの反復で声を支える方法と、声の切り替わりで曲に区切りをつける方法を聴き比べられる。"},
    {title:"その後の発展", body:"2000年に「カミナリ」でデビューしたRIZEは、ヒップホップの声の乗せ方にハードコアやロックンロールの演奏を重ねた。一方、Dragon Ashは「Grateful Days」などでもラップとメロディを組み合わせた。歪んだリフを押し出す方向と、歌やビートの組み合わせを広げる方向が、同時期に並んでいた。"},
  ],
  origins:[
    {label:'ヒップホップのMC',url:yamaarashi,description:'湘南のバンド山嵐の出発点。二人のMCがいる編成と、言葉を受け渡す感覚に注目。'},
    {label:'ハードコアとロックンロール',url:rize,description:'RIZEのレーベルによる楽曲解説から、リフとラップの接点をたどる。'},
  ],
  developments:[
    {label:'2000年代のラウドロック',url:rize,description:'RIZE「カミナリ」で、バンドの打撃と声を一緒に押し出す方向へ。'},
    {label:'Dragon Ash「Under Age’s Song」',url:'https://www.jvcmusic.co.jp/-/Discography/A008570/VICL-35031.html',description:'1998年のシングル。ビクターの解説では、前作からさらに音数を絞ったヒップホップのアプローチを紹介。'},
  ],
  artists:[
    {label:'山嵐',url:yamaarashi,description:'湘南で結成。ツインMCと重いリフを組み合わせる。'},
    {label:'Dragon Ash',url:factory,description:'オルタナティブロックとヒップホップを横断し、ラップとメロディを行き来する。'},
    {label:'RIZE',url:rize,description:'ヒップホップとハードコアをバンドのアンサンブルに取り込む。'},
  ],
  tracks,
  sources:[
    {label:'山嵐 公式作品年表',url:'https://yamaarashi.asia/release/',description:'1997年の『山嵐』と1999年の『未体験ゾーン』、その後の作品を確認できる。'},
    {label:'フジテレビ FACTORY／Dragon Ash',url:factory,description:'番組による当時のバンド紹介と作品の年表。'},
    {label:'Sony Music／RIZE「カミナリ」解説',url:rize,description:'2000年のデビュー曲で交差する音楽について。'},
  ],
}

export const chords = ['Am','Am','G','Am','F','G','Am','Am']
export const variants = [
  {id:'mixture-pedal',label:'低音を据えて最後に動く',chords:['Am','Am','Am','Am','Am','Am','G','Am']},
  {id:'mixture-hook',label:'フックで長調へ開く',chords:['Am','Am','G','Am','F','C','G','Am']},
]
export const voices = {voice:'lead-reed',backing:'black',bass:'big-little',drums:'black-pearl',drumFeel:'straight',bassFeel:'straight',backingFeel:'straight'}
/** @type {import('./lab-improv.js').ImprovSettings} */
export const improv = {scale:'a-blues',timing:'offbeat',count:6}
export const motifs = [
  {durations:[.5,.5,.5,.5],label:'8分音符を4つ',tieBefore:false},
  {durations:[-.5,.5,.5,.5],label:'8分休符から3音',tieBefore:false},
]
const roots = [45,45,43,45,41,43,45,45]
export const pattern = {
  bpm:100, roots, chords:roots.map(root => [root,root+7,root+12]),
  backing:[],
  bass:[],
  kicks:[], snares:[2,6],
  backingByBar:[
    [[0,.22,.94],[.5,.12,.73],[1.5,.24,.91],[2,.27,.96],[2.5,.16,.76]],
    [[0,.22,.94],[.5,.12,.73],[1.5,.24,.91],[2,.27,.96],[3.5,.19,.81]],
    [[0,.22,.94],[.5,.12,.73],[1.5,.24,.91],[2,.27,.96],[2.5,.16,.76]],
    [[0,.22,.94],[.5,.12,.73],[1.5,.24,.91],[2,.46,.96]],
    [[0,1.45,.92],[1.5,.31,.81],[2,1.40,.93],[3.5,.23,.73]],
    [[0,1.22,.92],[1.5,.35,.79],[2,1.67,.91]],
    [[0,1.45,.92],[1.5,.31,.81],[2,1.40,.93],[3.5,.23,.73]],
    [[0,1.42,.91],[1.5,.28,.77],[2,.71,.9]],
  ],
  bassByBar:[
    [[0,0,.34,.91],[1,0,.14,.48],[3,0,.27,.85],[4,0,.42,.92],[5,7,.18,.72]],
    [[0,0,.34],[1,0,.14],[3,0,.27],[4,0,.42],[7,7,.25]],
    [[0,0,.34,.91],[1,0,.14,.48],[3,0,.27,.85],[4,0,.42,.92],[5,7,.18,.72]],
    [[0,0,.34],[1,0,.14],[3,0,.27],[4,0,.64]],
    [[0,0,1.18],[3,7,.27],[4,0,1.1],[7,7,.29]],
    [[0,0,.86],[2.5,7,.46,.73],[4,0,1.76,.88]],
    [[0,0,1.18],[3,7,.27],[4,0,1.1],[7,12,.29]],
    [[0,0,1.15],[3,7,.27],[4,0,.82],[7,7,.19]],
  ],
  kicksByBar:[[0,3,4,5],[0,3,4,7],[0,3,4,5],[0,3,4],
    [0,3,4,7],[0,3,4],[0,3,4,7],[0,3,4,7]],
  hatsByBar:[[0,1,2,3,4,5,6],[0,1,2,3,4,5,6,7],[0,1,2,3,4,5,6],[0,1,2,3,4],
    [0,1,2,3,4,5,6,7],[0,1,2,3,4,5,6,7],[0,1,2,3,4,5,6,7],[0,1,2,3,4,5,6,7]],
  snaresByBar:[[2,6],[2,6],[2,6],[2],[2,6],[2,6],[2,6],[2,6]],
  openHatsByBar:[[],[],[],[],[0,3,7],[3,7],[0,3,7],[3,7]],
  melody: /** @type {import('./lab-phrase-arrange.js').Note[][]} */ ([
    [[0,57,.33,false,.93],[.5,57,.21,false,.63],[1,57,.27,false,.77],[1.5,60,.28,false,.88],[2.5,60,.22,false,.73],[3,57,.24,false,.82],[3.5,55,.24,false,.68]],
    [[0,57,.45,false,.94],[.75,57,.17,false,.61],[1.5,60,.31,false,.83],[2,62,.43,false,.89],[3,60,.22,false,.72]],
    [[0,55,.32,false,.9],[.5,55,.17,false,.65],[1,55,.22,false,.77],[1.5,57,.29,false,.86],[2.5,63,.17,false,.65],[2.75,64,.27,false,.82],[3.5,57,.23,false,.71]],
    [[0,57,.45,false,.91],[.75,57,.17,false,.62],[1.5,60,.29,false,.84],[2,57,.68,false,.91]],
    [[0,72,1.4,false,.95],[1.5,69,.42,false,.8],[2,67,.87,false,.86],[3.5,69,.44,false,.76]],
    [[0,71,.93,false,.91],[1,69,.43,false,.78],[1.5,67,1.45,false,.94],[3.5,64,.42,false,.79]],
    [[0,69,.94,false,.93],[1,72,.43,false,.84],[1.5,74,.43,false,.79],[2,76,1.45,false,.96]],
    [[0,72,.91,false,.9],[1,69,.47,false,.81],[1.5,67,.43,false,.75],[2,69,.79,false,.94],[3.5,57,.24,false,.7]],
  ]),
}

export const title = "ミクスチャーロック"
