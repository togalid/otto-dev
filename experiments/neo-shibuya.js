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
  {label:'ストーリー', url:'https://www.youtube.com/watch?v=Z2Zkun6K7m8', description:'南波志帆（2008）。デビュー盤の冒頭曲。声が言葉を置く長さを、木琴に置き換えた試奏と比べてみよう。'},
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
    {label:'フライングドッグ『Let Me Be With You』', url:roundSingle, description:'アニメ、ユニットとリリースの関係。'},
    {label:'ヤマハ『L.D.K. Lounge Designers Killer』', url:lounge, description:'高速ラウンジ、カットアップ、ハウスという当時の作品紹介。'},
    {label:'南波志帆インタビュー', url:interview, description:'呼び名が歌い手にどう届いたかを本人が語る。'},
  ],
}

export const title = "ネオ渋谷系"

export const chords = ['Cmaj7','A7','Dm7','G7','Em7','A7','Dm7','G7']
export const variants = [
  {id:'gentle', label:'ダイアトニックの循環', chords:['Cmaj7','Am7','Dm7','G7','Em7','Am7','Dm7','G7']},
  {id:'lounge', label:'IVから始めるラウンジ', chords:['Fmaj7','Em7','Dm7','G7','Cmaj7','A7','Dm7','G7']},
]
export const voices = {voice:'lead-marimba', backing:'electric', bass:'electric', drums:'electronic', drumFeel:'straight', backingFeel:'straight', bassFeel:'straight'}
export const improv = /** @type {const} */ ({scale:'c-major', timing:'offbeat', count:5})
export const motifs = [
  {durations:[-.5,.5,.5,.5], label:'8分休符・8分音符3つ', tieBefore:false},
  {durations:[1,.5,.5], label:'4分音符・8分音符2つ', tieBefore:false},
]
export const pattern = {
  label:'ネオ渋谷系', bpm:124,
  chords:[[59,60,64,67],[57,61,64,67],[57,60,62,65],[55,59,62,65],
    [55,59,62,64],[57,61,64,67],[57,60,62,65],[55,59,62,65]],
  roots:[36,45,38,43,40,45,38,43],
  backingTechnique:'lounge-comp', backing:[],
  bass:[[0,0,.85],[2.5,7,.22],[3,12,.30],[4.5,0,.64],[6,7,.32]],
  melody: /** @type {import('./lab-phrase-arrange.js').Note[][]} */ ([
    [[.5,76,.42,false,.88],[1,79,.4,false,.76],[1.5,81,.4,false,.82],[2,79,.86,false,.93],[3,76,.42,false,.75],[3.5,74,.36,false,.69]],
    [[.5,73,.43,false,.84],[1,76,.4,false,.74],[1.5,79,.4,false,.78],[2,76,1.25,false,.90],[3.5,73,.4,false,.72]],
    [[0,74,.9,false,.91],[1,77,.4,false,.74],[1.5,76,.4,false,.70],[2,74,.82,false,.84],[3,72,.42,false,.74],[3.5,69,.36,false,.68]],
    [[0,71,.9,false,.82],[1.5,74,.38,false,.71],[2,79,1.3,false,.9]],
    [[.5,79,.41,false,.87],[1,81,.4,false,.75],[1.5,83,.41,false,.83],[2,81,.88,false,.91],[3,79,.42,false,.75],[3.5,76,.38,false,.7]],
    [[.5,76,.42,false,.82],[1,79,.41,false,.76],[1.5,81,.42,false,.8],[2,85,1.25,false,.94],[3.5,81,.38,false,.75]],
    [[0,77,.88,false,.9],[1,76,.41,false,.72],[1.5,74,.4,false,.74],[2,77,.84,false,.85],[3,76,.4,false,.73],[3.5,74,.4,false,.69]],
    [[0,71,.86,false,.85],[1.5,74,.41,false,.72],[2,79,.86,false,.91],[3,74,.4,false,.7]],
  ]),
  kicks:[0,3,4], snares:[2,6],
}
