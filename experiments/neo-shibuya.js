const furniture = 'https://www.yamahamusic.co.jp/s/ymc/discography/112'
const lounge = 'https://www.yamahamusic.co.jp/s/ymc/discography/108'
const fruits = 'https://www.yamahamusic.co.jp/s/ymc/discography/106'
const roundSingle = 'https://www.jvcmusic.co.jp/flyingdog/-/Discography/A016988/VICL-35372.html'
const roundProfile = 'https://www.jvcmusic.co.jp/flyingdog/-/Profile/A016988.html'
const interview = 'https://e.usen.com/archive/sub-archive/21434.html'

const tracks = [
  {label:'Super Scooter Happy', url:'https://www.youtube.com/watch?v=wRGo0B33WKY', description:'capsule（2004）。歌の短いひとかたまりを覚えたら、同じ言葉が戻る直前の伴奏に耳を移してみよう。'},
  {label:'Let Me Be With You', url:'https://www.youtube.com/watch?v=IoPsb0pfKDE', description:'ROUND TABLE featuring Nino（2002）。繰り返す歌のフックと、その下を別の長さで進む低音を追う。'},
  {label:"Groovin’ Magic", url:'https://www.youtube.com/watch?v=xrZeY6CAvMY', description:'ROUND TABLE featuring Nino（2005）。同じ歌い手のまま、リズム隊の押し出しがどう変わるかを聴き比べる。'},
  {label:'レトロメモリー', url:'https://www.youtube.com/watch?v=4ObjOmq51SQ', description:'capsule（2004）。柔らかく伸びる歌の後ろで、短い音が句読点を打つ場所を探す。'},
  {label:'ストーリー', url:'https://www.youtube.com/watch?v=Z2Zkun6K7m8', description:'南波志帆（2008）。デビュー盤の冒頭曲。短い言葉のあとに伴奏が返事をする場所を追う。'},
  {label:'ポータブル空港', url:'https://www.youtube.com/watch?v=_xfDQXSyHCQ', description:'capsule（2004）。作品リストの3曲目。空港という舞台を音の切り替わりから想像してみよう。'},
  {label:'空飛ぶ都市計画', url:'https://www.youtube.com/watch?v=elwpOIVbOjk', description:'capsule（2005）。百瀬義行との短編映像シリーズに結びついた作品。'},
  {label:'jelly（album-edit）', url:'https://www.youtube.com/watch?v=OIIV8Jzk7MA', description:'capsule（2006）。後続作品の比較用。歌の反復とダンスビートに注目。'},
]

export const column = {
  sections:[
    {title:"生まれた時代背景", body:"1990年代の渋谷系に見られた、ボサノヴァやジャズ、ラウンジ音楽をポップスに取り込む発想は、2000年代には電子音やアニメ主題歌とも結びついた。ROUND TABLE featuring Ninoは2002年に「Let Me Be With You」を『ちょびっツ』のOPとして発表。capsuleは2004年の『S.F. sound furniture』で、ボサノヴァやハウスを合成音声や家電のサンプルと並べ、レトロな未来像を描いた。ここでは、この二組を中心に2000年代の展開を扱う。"},
    {title:"このジャンルの特徴", body:"歌の短いフレーズを繰り返しながら、伴奏のリズムや音色で変化をつける。「Super Scooter Happy」では、歌の同じ言葉が戻る前に伴奏がどう切り替わるか。「Let Me Be With You」では、歌が伸びる間にベースがどの長さで動くか。capsuleの電子音の組み合わせと、ROUND TABLE featuring Ninoの歌とリズム隊の掛け合いを比べると、短いフレーズを生かす編曲にも違いが聞こえる。"},
    {title:"その後の発展", body:"capsuleは2005年の『L.D.K. Lounge Designers Killer』を経て、2006年の『FRUITS CLiPPER』ではダンスビートを前に出した。ROUND TABLE featuring Ninoは「Groovin’ Magic」でもアニメ主題歌を手掛け、歌とバンドの組み合わせを続けた。2008年にデビューした南波志帆も活動初期に「ネオ渋谷系」と呼ばれたと振り返っている。この呼び名は、異なる作り手の作品を結びつける言葉としても使われた。"},
  ],
  origins:[
    {label:'90年代の渋谷系から歌ものへ', url:roundProfile, description:'北川勝利と伊藤利恵子によるROUND TABLEの活動歴を辿る。'},
    {label:'ボサノヴァ、ブラジル音楽とラウンジ', url:furniture, description:'ヤマハが初期capsuleのアルバムを解説。昔の音楽と未来の生活音を同じ作品に並べる発想。'},
  ],
  developments:[
    {label:'クラブ向けのエレクトロ', url:fruits, description:'capsule『FRUITS CLiPPER』。初期のラウンジ作品から電子音の比重が増した一例。'},
    {label:'アニメの主題歌', url:'https://round-table.jp/discography.html', description:'ROUND TABLEの公式作品一覧から劇伴・主題歌との接点を辿る。'},
  ],
  artists:[
    {label:'capsule', url:furniture, description:'中田ヤスタカの作編曲とこしじまとしこの歌。初期の電子ラウンジ側の参照点。'},
    {label:'ROUND TABLE featuring Nino', url:roundProfile, description:'北川勝利・伊藤利恵子のユニットとゲストボーカルNino。歌と生演奏側の比較対象。'},
    {label:'南波志帆', url:interview, description:'「ネオ渋谷系」と呼ばれた歌い手自身がデビュー当時を回想。'},
  ],
  tracks,
  sources:[
    {label:'ヤマハ『S.F. sound furniture』', url:furniture, description:'発売年、参加者、音楽的背景と素材。'},
    {label:'ROUND TABLE公式クレジット', url:'https://www.round-table.jp/discography.html', description:'歌とコーラス、鍵盤、ベース、弦とプログラミングの担当。'},
    {label:'フライングドッグ『Let Me Be With You』', url:roundSingle, description:'アニメ、ユニットとリリースの関係。'},
    {label:'ヤマハ『L.D.K. Lounge Designers Killer』', url:lounge, description:'高速ラウンジ、カットアップ、ハウスという当時の作品紹介。'},
    {label:'南波志帆インタビュー', url:interview, description:'呼び名が歌い手にどう届いたかを本人が語る。'},
  ],
}

export const title = "ネオ渋谷系"

export const chords = ['G6','Em7','Cmaj7','D7','Bm7','Em7','Am7','D7']
export const variants = [
  {id:'gentle', label:'トニックから短調へ', chords:['G6','Em7','Cmaj7','D7','G6','Em7','Am7','D7']},
  {id:'lounge', label:'IVから始めるラウンジ', chords:['Cmaj7','Em7','Am7','D7','Bm7','Em7','Am7','D7']},
]
export const voices = {voice:'lead-round', backing:'salamander', bass:'big-little', drums:'electronic', drumFeel:'straight', backingFeel:'straight', bassFeel:'straight'}
export const improv = /** @type {const} */ ({scale:'g-major', timing:'straight', count:4})
export const motifs = [
  {durations:[.5,.5,1], label:'二音で上がって伸ばす', tieBefore:false},
  {durations:[-.5,.5,1], label:'裏拍から二音で返す', tieBefore:false},
]

/** @param {number[][][]} bars @returns {import('./lab-phrase-arrange.js').Note[][]} */
const lead = bars => bars.map(bar => bar.map(([beat,pitch,gate,velocity]) => [beat,pitch,gate,false,velocity]))
const piano = [
  [[0,.48,.57],[2,.39,.54],[3.5,.22,.42,2]],
  [[0,.42,.54],[2,.46,.55]],[[0,.44,.56],[2.5,.27,.48,2]],
  [[0,.44,.55],[2,.36,.53]],[[0,.50,.60],[2,.41,.59],[3.5,.23,.44,2]],
  [[0,.42,.56],[2,.42,.56]],[[0,.50,.61],[2.5,.29,.49,2]],
  [[0,.44,.56],[2,.39,.55]],
]
// Pulses are eighth notes. The approach on the last eighth leads into the next root.
const bass = [
  [[0,0,.40,.93],[1,7,.31,.77],[2,12,.42,.90],[3,9,.32,.80],[4,7,.64,.91],[6,4,.34,.81],[7,-2,.35,.78]],
  [[0,0,.66,.91],[2,7,.39,.85],[3,10,.34,.76],[4,12,.68,.9],[6,7,.34,.80],[7,-5,.35,.76]],
  [[0,0,.43,.94],[1,7,.33,.77],[2,12,.40,.91],[3,16,.32,.81],[4,19,.62,.92],[6,7,.35,.82],[7,1,.36,.79]],
  [[0,0,.65,.92],[2,7,.39,.82],[3,4,.34,.77],[4,0,.78,.89],[6,7,.32,.84],[7,8,.3,.68]],
  [[0,0,.42,.95],[1,7,.33,.79],[2,12,.44,.94],[3,10,.31,.83],[4,7,.62,.94],[6,3,.33,.86],[7,4,.34,.79]],
  [[0,0,.66,.91],[2,7,.39,.84],[3,10,.35,.77],[4,12,.67,.92],[6,7,.35,.84],[7,4,.35,.78]],
  [[0,0,.41,.95],[1,7,.33,.80],[2,12,.41,.93],[3,10,.35,.84],[4,7,.67,.92],[6,3,.34,.83],[7,4,.34,.79]],
  [[0,0,.66,.92],[2,7,.40,.84],[3,10,.32,.81],[4,0,.68,.91],[6,4,.34,.84],[7,4,.21,.67]],
]
const flowing = [[0,.31,.57],[.5,.23,.44],[1,.30,.53],[1.5,.24,.47],
  [2,.31,.60],[2.5,.23,.44],[3,.30,.55],[3.5,.23,.48]]
const guitar = {
  voice:'acoustic-guitar',
  release:.035,
  byBar:[flowing,flowing,flowing,flowing.slice(0,7),
    flowing.map(([beat,gate,level]) => [beat,gate,level+.05]),flowing,flowing,flowing.slice(0,7)],
}
const shaker = [1,3,5,7]
const hats = [0,1,2,3,4,5,6,7]
const steadyKick = [0,4]
export const pattern = {
  label:'ネオ渋谷系', bpm:130,
  chords:[[55,59,62,64],[55,59,62,64],[55,59,64,67],[54,57,60,62],
    [54,57,59,62],[55,59,62,64],[55,60,64,67],[54,57,60,62]],
  roots:[43,40,36,38,47,40,45,38],
  backing:piano[0], backingByBar:piano,
  bass:bass[0], bassByBar:bass,
  guitar,
  stringsByBar:[[],[],[],[],[],[[2,.75,.23,3]],[[0,1,.24,3]],[]],
  kicks:steadyKick, kicksByBar:[steadyKick,[0,3,4],steadyKick,steadyKick,steadyKick,[0,3,4],steadyKick,steadyKick],
  snares:[2,6],
  hatsByBar:[hats,hats,hats,hats.slice(0,7),hats,hats,hats,hats.slice(0,7)],
  openHatsByBar:[[]],
  percussionByBar:[[],shaker,shaker,shaker.slice(0,3),shaker,shaker,shaker,shaker.slice(0,3)]
    .map(steps => steps.map(pulse => ({pulse,sound:'shaker',velocity:.34,duration:.045}))),
  melody:lead([
    [[0,71,.32,.81],[.5,74,.30,.78],[1,76,.65,.87],[2,74,.38,.79],[3,71,.55,.76]],
    [[.5,67,.33,.74],[1,71,.58,.83],[2,74,.32,.79],[2.5,71,.68,.82]],
    [[0,72,.35,.80],[.5,76,.32,.78],[1,79,.69,.87],[2,76,.38,.80],[3,72,.54,.77]],
    [[.5,69,.36,.77],[1,66,.55,.79],[2,69,.36,.76],[2.5,74,.55,.84]],
    [[0,74,.32,.82],[.5,78,.31,.79],[1,81,.68,.88],[2,78,.37,.80],[3,74,.53,.77]],
    [[.5,71,.34,.77],[1,76,.61,.85],[2,74,.34,.80],[2.5,71,.67,.83]],
    [[0,72,.34,.81],[.5,76,.31,.80],[1,79,.71,.89],[2,76,.37,.80],[3,72,.52,.77]],
    [[.5,69,.35,.76],[1,66,.54,.78],[2,69,.34,.79],[2.5,74,.54,.85]],
  ]),
}
