const seikoCatalog = 'https://www.seikomatsuda.co.jp/discography/detail/21'
const blueLagoon = 'https://sp.universal-music.co.jp/matsuda-seiko/40th/'
const akinaFilms = 'https://wmg.jp/akina/news/89381'
const session = 'https://www.fujitv.co.jp/otogumi/kikchyfactory/sanspo125.html'
const seventies = 'https://www.sonymusic.co.jp/artist/Compilation/discography/buy/MHCL-80'

export const column = {
  sections:[
    {title:"生まれた時代背景", body:"1970年代後半から80年代前半の女性ソロアイドルは、シングル盤とテレビの歌番組を通じて、新曲ごとに違う表情を見せた。山口百恵の「横須賀ストーリー」では阿木燿子と宇崎竜童が詞と曲を担当し、松田聖子の「青い珊瑚礁」では三浦徳子・小田裕一郎・大村雅朗が詞・曲・編曲を分担した。歌手の声やイメージを手掛かりに、作家が曲ごとの人物像や情景を作る分業が、この時期の歌謡曲を支えていた。"},
    {title:"このジャンルの特徴", body:"同じ歌手でも、曲によって歌い出しや語尾、伴奏との距離が変わる。中森明菜の「スローモーション」と「セカンド・ラブ」では、一息でつなぐ旋律に耳を向けたい。「少女A」では、短く区切る言葉と強い拍の組み合わせが前に出る。松田聖子の「青い珊瑚礁」の開放的なサビも並べると、アイドル歌謡の中に明るいポップス、バラード、ロック寄りの歌謡曲があったことが分かる。"},
    {title:"その後の発展", body:"1980年代半ばには、テレビのバラエティ番組からグループを送り出す形も広がった。1985年に始まった「夕やけニャンニャン」では、おニャン子クラブのメンバーが番組に出演し、河合その子のソロ活動やうしろゆびさされ組の歌番組出演も紹介された。グループ、ユニット、ソロを行き来する展開が見える。"},
  ],
  origins:[
    {label:'1970年代のスター歌謡', url:seventies, description:'1976年のレコードに戻り、山口百恵「横須賀ストーリー」の語尾と伴奏の応答を聴く。'},
  ],
  developments:[
    {label:'おニャン子クラブと「夕やけニャンニャン」', url:'https://www.ponycanyon.co.jp/music/PCBC000050706', description:'1985年秋の放送記録。メンバーのソロ活動やユニットでの活動も収録。'},
  ],
  artists:[
    {label:'松田聖子／三浦徳子・小田裕一郎・大村雅朗', url:blueLagoon, description:'「青い珊瑚礁」の歌・詞・曲・編曲。録音を一人の表現にまとめた制作チーム。'},
    {label:'中森明菜', url:akinaFilms, description:'バラードとロック歌謡の間で発声と語尾を変える。初期シングル三作の公式映像。'},
    {label:'松任谷正隆', url:session, description:'編曲家・鍵盤奏者。「赤いスイートピー」などの再演と松田聖子との録音を振り返っている。'},
  ],
  tracks:[
    {label:'松田聖子「青い珊瑚礁」', url:'https://www.youtube.com/watch?v=DVOgvzl395w', description:'まずサビを口ずさみ、息を取る隙間で伴奏を聴く。リンク先の映像は2021年の本人による再録。'},
    {label:'中森明菜「スローモーション」', url:'https://youtu.be/HAh_Z4Uq0UM', description:'言葉の密度が下がる場所に注目。声を伸ばすと、後ろで動く和音が聞こえてくる。'},
    {label:'中森明菜「少女A」', url:'https://youtu.be/pNNn0izjwDI', description:'歌の出足と短い語尾を追う。同じ歌手の「スローモーション」と拍の押し方を比べる。'},
    {label:'中森明菜「セカンド・ラブ」', url:'https://youtu.be/i5U93W19Ays', description:'旋律の長い弧と息継ぎを聴く。伴奏が拍を示している間、歌がどこまで待てるか。'},
  ],
  sources:[
    {label:'松田聖子公式作品目録', url:seikoCatalog, description:'『Seiko・index』収録曲。初期シングルの表情を聴き比べる入口。'},
    {label:'ワーナーミュージック・ジャパン', url:akinaFilms, description:'「はじめまして」収録映像と各曲の公式公開先。'},
    {label:'フジテレビの番組制作記録', url:session, description:'制作スタッフによる松田聖子・松任谷正隆の収録記。'},
  ],
}

export const chords = ['Am','G6','F6','A♭maj7','Am7','Am7/E','B♭maj7','E7']
/** @type {{id:string,label:string,chords:string[]}[]} */
export const variants = []
export const improv = /** @type {const} */ ({scale:'a-minor',timing:'straight',count:4})
export const motifs = [
  {durations:[-.5,.5,1], label:'8分休符・8分・4分', tieBefore:false},
  {durations:[2], label:'2分音符', tieBefore:false},
]
export const voices = {voice:'lead-bowed', backing:'electric', drums:'black-pearl', bass:'big-little', drumFeel:'straight', backingFeel:'straight', bassFeel:'straight'}
const verseKeys = [[0,.63,.72],[1.5,.24,.65],[2.75,.19,.56],[3.5,.26,.75]]
const bassEighths = [[0,0,.42,.9],[1,0,.25,.61],[2,0,.38,.81],[3,12,.29,.73],
  [4,0,.42,.89],[5,0,.25,.63],[6,7,.33,.77],[7,0,.36,.69]]
/** @type {{fixedMelody?:boolean,chordChanges?:{bar:number,beat:number,symbol:string,root:number,notes:number[]}[],backingByBar?:number[][][],bassByBar?:number[][][],kicksByBar?:number[][],hatsByBar?:number[][],openHatsByBar?:number[][]}} */
const sections = {
  chordChanges:[{bar:0,beat:2,symbol:'Dm7',root:38,notes:[57,60,62]}],
  backingByBar:[verseKeys,[[0,.69,.7],[1.75,.22,.61],[2.25,.44,.64],[3.5,.32,.8,2]],
    verseKeys,[[0,.55,.72],[1.75,.23,.61],[2.5,.42,.64]],
    [[0,.58,.71],[1.5,.53,.74],[2.5,.38,.66],[3.5,.21,.72]],
    [[0,.58,.68],[1.75,.48,.74],[2.75,.33,.68],[3.5,.23,.7]],
    [[0,.83,.78],[1.75,.34,.66],[2.75,.58,.71]],[[0,.67,.76],[1.25,.3,.68],[2.5,.58,.7]]],
  bassByBar:[bassEighths,bassEighths,bassEighths,bassEighths.slice(0,7),
    bassEighths,bassEighths.map(([pulse,interval,gate,level]) =>
      [pulse,interval === 7 ? 3 : interval,gate,level]),bassEighths,bassEighths.slice(0,7)],
  kicksByBar:[[0,3,4,7],[0,3,4],[0,3,4,7],[0,3],[0,3,4,7],[0,3,4],[0,4,7],[0,3,4]],
  hatsByBar:Array(8).fill([0,1,2,3,4,5,6,7]),openHatsByBar:[[],[],[],[],[7],[],[7],[]],
}
export const pattern = {
  ...sections,
  bpm:110,
  chords:[
    [57,60,64], [55,59,62,64], [53,57,60,62], [55,60,63,68],
    [55,57,60,64], [55,57,60,64], [53,57,62,65], [50,56,59],
  ],
  roots:[45,43,41,44,45,40,46,40],
  backing:[[0,.64,.76],[1.5,.24,.67],[2,.63,.74],[2.75,.16,.54],[3.5,.29,.81]],
  bass:[[0,0,.42],[1,0,.25],[2,0,.38],[3,12,.29],[4,0,.42],[5,0,.25],[6,7,.33],[7,0,.36]],
  kicks:[0,3,4,7], snares:[2,6],
  melody:[
    [[.5,64,.36,.82],[1,67,.39,.87],[1.5,69,.43,.9],[2,72,.82,.92],[3,69,.61,.88]],
    [[0,67,.72,.91],[1,71,.42,.84],[1.5,74,.42,.88],[2,76,.88,.93],[3,74,.62,.87]],
    [[.5,69,.36,.81],[1,72,.43,.88],[1.5,74,.42,.91],[2,77,.8,.96],[3,74,.57,.86]],
    [[0,75,.87,.93],[1,72,.37,.83],[2,68,.45,.91],[2.75,72,.57,.87]],
    [[0,76,.78,.95],[1,76,.39,.83],[1.5,79,.39,.91],[2,81,.99,.96],[3.5,76,.32,.85]],
    [[0,76,.67,.94],[1,72,.39,.83],[1.5,79,.74,.94],[2.5,76,.43,.87],[3,72,.63,.9]],
    [[0,77,.77,.95],[1,77,.38,.83],[1.5,81,.37,.91],[2,82,.94,.96],[3.5,77,.32,.83]],
    [[0,76,.72,.93],[1,74,.42,.86],[1.5,71,.34,.84],[2,68,.82,.95],[3,71,.61,.88]],
  ].map(bar => bar.map(([beat,pitch,gate,velocity]) =>
    /** @type {import('./lab-phrase-arrange.js').Note} */ ([beat,pitch,gate,false,velocity]))),
}

export const title = "アイドル歌謡"
