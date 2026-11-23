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

export const chords = ['Am','G','F','E7','Dm','F','B♭','E7(♭9)']
export const variants = [
  {id:'sunlit',label:'明るい歌謡ポップ',chords:['C△7','E7','Am7','C7','F△7','Fm6','Dm7','G7']},
  {id:'twilight',label:'短調のバラード',chords:['Am','Dm','Am','E7','F','Dm7','B♭','E7']},
]
export const improv = /** @type {const} */ ({scale:'a-minor',timing:'straight',count:4})
export const motifs = [
  {durations:[-.5,.5,1], label:'8分休符・8分・4分', tieBefore:false},
  {durations:[2], label:'2分音符', tieBefore:false},
]
export const voices = {voice:'lead-bowed', backing:'electric', drums:'black-pearl', bass:'electric', drumFeel:'straight', backingFeel:'straight', bassFeel:'straight'}
export const pattern = {
  bpm:110,
  chords:[
    [52,57,60], [50,55,59], [53,57,60], [52,56,62],
    [53,57,62], [53,57,60], [53,58,62], [50,56,59,65],
  ],
  roots:[45,43,41,40,38,41,46,40],
  backing:[[0,.64,.76],[1.5,.24,.67],[2,.63,.74],[2.75,.16,.54],[3.5,.29,.81]],
  bass:[[0,0,.42],[1,0,.25],[2,0,.38],[3,12,.29],[4,0,.42],[5,0,.25],[6,7,.33],[7,0,.36]],
  kicks:[0,3,4,7], snares:[2,6],
  melody: /** @type {import('./lab-phrase-arrange.js').Note[][]} */ ([
    [[.5,69,.5,false,.79],[1,72,1,false,.92],[2,76,1.5,false,.95],[3.5,71,.4,false,.79]],
    [[0,71,1.5,false,.88],[1.5,69,.45,false,.76],[2,67,1.35,false,.85]],
    [[.5,69,.5,false,.78],[1,72,1,false,.93],[2,76,.5,false,.95],[2.5,77,1.35,false,.99]],
    [[0,76,1,false,.94],[1,74,.5,false,.82],[1.5,71,.5,false,.79],[2,68,1.5,false,.94]],
    [[0,69,.5,false,.84],[.5,74,.5,false,.92],[1,77,2,false,1],[3,76,.45,false,.84],[3.5,74,.45,false,.77]],
    [[0,72,.5,false,.88],[.5,76,.5,false,.92],[1,77,2,false,1],[3,76,.5,false,.83],[3.5,74,.45,false,.79]],
    [[0,74,1.5,false,.95],[1.5,72,.5,false,.79],[2,70,1.5,false,.92]],
    [[0,71,.5,false,.86],[.5,74,.5,false,.9],[1,77,.5,false,.93],[1.5,76,.5,false,.88],[2,68,1.5,false,.96]],
  ]),
}

export const title = "アイドル歌謡"
