// Chords are voiced above the bass. Bass positions use eighth notes; the
// melody and backing use quarter-note beats, as in lab-style-sample.js.
/** @type {Record<string, [number,number[]]>} */
const harmony = {
  C:[36,[60,64,67]], Dm:[38,[57,62,65]], Em:[40,[59,64,67]],
  F:[41,[57,60,65]], G:[43,[55,59,62]], Am:[45,[57,60,64]],
  Bb:[46,[58,62,65]], A7:[45,[57,61,64,67]],
  Abmaj7:[44,[56,60,63,67]], Bb7:[46,[58,62,65,68]], Gm7:[43,[55,58,62,65]],
  Cm7:[36,[55,58,60,63]], Fm7:[41,[56,60,63,65]], Eb:[39,[55,58,63]],
  E7:[40,[56,59,62,64]], G7:[43,[55,59,62,65]],
}

/** A zero pitch is an explicit rest. @param {number[][][]} score */
function sing(score) {
  return score.map(bar => {
    let beat = 0
    /** @type {import('./lab-phrase-arrange.js').Note[]} */
    const notes = []
    for (const [pitch, duration, velocity = .82] of bar) {
      if (pitch) notes.push([beat,pitch,duration,false,velocity])
      beat += duration
    }
    return notes
  })
}

/** @param {string} label @param {string} url @param {string} description */
const link = (label,url,description) => ({label,url,description})
/** @param {string[]} body @param {ReturnType<typeof link>[]} tracks
 * @param {ReturnType<typeof link>[]} origins @param {ReturnType<typeof link>[]} developments
 * @param {ReturnType<typeof link>[]} artists */
function column(body,tracks,origins,developments,artists) {
  const titles = ['生まれた時代背景','このジャンルの特徴','その後の発展']
  return {sections:body.map((text,i)=>({title:titles[i],body:text})), tracks, origins, developments, artists, sources:[...origins,...artists]}
}
/** @param {string} label @param {string} symbols */
const variation = (label,symbols) => ({label,chords:symbols.split(' ')})
/** @param {string} id @param {string} title @param {number} bpm @param {string} symbols
 * @param {ReturnType<typeof variation>[]} alternatives @param {string[]} instruments
 * @param {import('./lab-improv.js').ImprovSettings} improv @param {[string,number[]][]} cells
 * @param {number[][][]} tune @param {number[][][]} backing @param {number[][][]} bass
 * @param {number[][]} kicks @param {number[][]} snares @param {ReturnType<typeof column>} article */
function study(id,title,bpm,symbols,alternatives,instruments,improv,cells,tune,backing,bass,kicks,snares,article) {
  const chords = symbols.split(' ')
  const [voice,keys,low,drums] = instruments
  return {
    id,title,column:article,chords,improv,
    voices:{voice,backing:keys,bass:low,drums,drumFeel:'straight',backingFeel:'straight',bassFeel:'straight'},
    variants:alternatives.map((variant,i)=>({...variant,id:'variation-'+(i+1)})),
    motifs:cells.map(([label,durations])=>({label,durations,tieBefore:false})),
    pattern:{
      label:title,bpm,chords:chords.map(c=>harmony[c][1]),roots:chords.map(c=>harmony[c][0]),
      melody:sing(tune),backing:backing[0],bass:bass[0],kicks:kicks[0],snares:snares[0],
      backingByBar:chords.map((_,i)=>backing[i%backing.length]),
      bassByBar:chords.map((_,i)=>bass[i%bass.length]),
      kicksByBar:chords.map((_,i)=>kicks[i%kicks.length]),snaresByBar:chords.map((_,i)=>snares[i%snares.length]),
    }
  }
}

const mosaicLive = 'https://www.mosaicwav.com/archives/1017530714.html'
const tera = 'https://www.mosaicwav.com/archives/1017531003.html'
const cherry = 'https://www.kotoko.asia/posts/pages/vvtjhn'
const face = 'https://www.kotoko.asia/posts/pages/atxnvm'
const bible = 'https://www.youtube.com/watch?v=EkSPlkCXDtU'
const haruhi = 'https://www.haruhi.tv/fanclub/goods_cd.html'
const keion = 'https://www.tbs.co.jp/anime/k-on/k-on_tv/disc/cd_1.html'
const live = 'https://www.tbs.co.jp/tbs-ch/item/a0373/'
const yuuhei = 'https://www.yuuhei-satellite.jp/wp/310'
const synchronica = 'https://bandainamco-am.co.jp/am/vg/Synchronica/playList/'
const supercell = 'https://www.sonymusic.co.jp/Music/Info/supercell/biography.html'
const repackage = 'https://www.jvcmusic.co.jp/-/Discography/A021844/VICL-62928.html'

const denpaArp = [
  [0,.14,.74,0],[.25,.14,.56,1],[.5,.14,.72,2],[.75,.14,.60,3],
  [1,.14,.74,2],[1.25,.14,.56,1],[1.5,.14,.72,2],[1.75,.14,.62,3],
  [2,.14,.76,0],[2.25,.14,.58,1],[2.5,.14,.74,2],[2.75,.14,.62,3],
  [3,.14,.76,2],[3.25,.14,.58,1],[3.5,.16,.78,2],[3.75,.16,.68,3],
]
const denpaArpBreak = [...denpaArp.slice(0,8)]
const denpaBassOct = [
  [0,0,.22,.88],[1,12,.22,.74],[2,0,.22,.88],[3,12,.22,.74],
  [4,0,.22,.90],[5,12,.22,.76],[6,0,.22,.88],[7,12,.22,.76],
]
const denpaBassFill = [
  [0,0,.22,.88],[1,12,.22,.74],[2,0,.22,.88],[3,12,.22,.74],
  [4,0,.22,.90],[5,7,.20,.78],[6,10,.20,.82],[7,12,.22,.84],
]
const denpaBassBreak = [[0,0,.24,.88],[1,12,.22,.74],[2,0,.24,.88],[3,12,.22,.74]]
const denpaGuitarCut = [
  [.5,.16,.44,2],[1.5,.16,.44,3],[2.5,.16,.46,2],[3.25,.14,.38,1],[3.5,.16,.46,3],
]
const denpa = study('akiba-denpa','秋葉系・電波ソング',165,'Abmaj7 Bb7 G7 Cm7 Fm7 Bb7 Eb Bb7',[
  variation('王道ポップ','Abmaj7 Bb7 Gm7 Cm7 Fm7 Bb7 Eb Eb'),variation('マイナー寄り','Cm7 Abmaj7 Bb7 Eb Fm7 G7 Cm7 G7'),
],['lead-chip','pulse-stack','synth','electronic'],{scale:'eb-major',count:6,timing:'anticipate'},[
  ['早口16分コール',[.25,.25,.25,.25,1]],['裏入り掛け合い',[-.5,.5,.5,.5]],
],[
  [[79,.25,.88],[79,.25,.76],[80,.25,.84],[82,.25,.92],[84,1,.96],[0,.5],[82,.25,.82],[80,.25,.80],[79,.5,.86],[75,.5,.84]],
  [[77,.25,.86],[77,.25,.74],[79,.25,.82],[80,.25,.88],[82,1,.94],[0,.5],[80,.25,.80],[79,.25,.78],[77,.5,.84],[74,.5,.82]],
  [[74,.25,.86],[74,.25,.76],[77,.25,.84],[79,.25,.90],[83,1,.98],[0,.5],[82,.25,.84],[79,.25,.80],[77,.5,.86],[74,.5,.82]],
  [[75,.5,.92],[79,.5,.90],[84,1,.98],[0,.5],[79,.25,.88],[82,.25,.92],[84,.5,.96],[86,.5,.98]],
  [[80,.5,.92],[80,.25,.80],[82,.25,.86],[84,1,.98],[82,.5,.86],[80,.5,.84],[79,.5,.88],[77,.5,.84]],
  [[77,.5,.90],[77,.25,.78],[79,.25,.84],[82,1,.96],[80,.5,.84],[79,.5,.82],[77,.5,.86],[74,.5,.82]],
  [[75,.5,.90],[79,.5,.92],[82,.5,.94],[87,1,.98],[86,.5,.88],[82,.5,.86],[79,.5,.88]],
  [[77,.5,.90],[79,.5,.92],[82,1,.96],[0,.5],[79,.25,.86],[82,.25,.90],[86,.5,.94],[87,.5,.98]],
],[
  denpaArp,denpaArp,denpaArp,denpaArpBreak,
  denpaArp,denpaArp,denpaArp,denpaArpBreak,
],[
  denpaBassOct,denpaBassFill,denpaBassOct,denpaBassBreak,
  denpaBassOct,denpaBassFill,denpaBassOct,denpaBassBreak,
],[
  [0,3,4,7],[0,2.5,4,6],[0,3,4,7],[0,4],
  [0,2,4,6],[0,3,4,6],[0,2,4,6],[0,4,6],
],[
  [2,6],[2,6],[2,6],[2],
  [2,6],[2,6],[2,6],[2],
],column([
  "2000年代のPCゲームでは、作品のキャラクターや設定を、主題歌の台詞や掛け声でも伝える曲があった。KOTOKOの「さくらんぼキッス！」は2003年のゲームOP。MOSAIC.WAVは2005年にパソコン用語を題材にした「キミは何テラバイト？」を発表し、こうした歌をAKIBA-POPと呼んだ。ゲームの主題歌と、秋葉原の文化を題材にした自主制作曲の双方から広がった音楽だ。",
  "歌詞を音程に乗せるだけでなく、台詞、声色の切り替え、掛け声をリズムに組み込む。「ガチャガチャきゅ～と・ふぃぎゅ@メイト」では題名を呼ぶ言葉の刻みを、「さくらんぼキッス！」では台詞に近い節とサビの歌い方の違いを聴く。言葉を速く詰めるところと、語尾を伸ばしたり間を取ったりするところの差が、掛け合いを作る。",
  "MOSAIC.WAVはライブでもゲーム曲とパソコンを題材にした曲を同じ公演で演奏した。KOTOKOは2022年にも電波ソングのアルバムを発表し、新曲にはAiobahnやD.wattらも参加した。ゲームに付いていた歌が、ライブや新しい作家との制作でも聴かれるようになった。",
],[
  link('MOSAIC.WAV — ガチャガチャきゅ～と・ふぃぎゅ@メイト','https://www.youtube.com/watch?v=CSq9z9qUxgQ','公式配信。タイトルを呼ぶ箇所で、誰が返事を受け持つかを追う。'),
  link('KOTOKO — さくらんぼキッス！～爆発だも～ん～',cherry,'2003年のゲームOP。説明口調とサビの声量の落差を比べる。'),
  link('MOSAIC.WAV — キミは何テラバイト？',tera,'シングル1曲目と4曲目の歌なし版で言葉のリズムを比較。'),
  link('MOSAIC.WAV — マスターアップ！グレィトアキバトラー',tera,'同盤2曲目。合いの手を入れられる位置を探す。'),
  ...['電気の恋人','洗脳・搾取・虎の巻','ぱんちゅありー','SPACE! WAVE! AKIBA-POP!!'].map(name=>link('MOSAIC.WAV — '+name,mosaicLive,'秋葉原イベントの公式演目。ゲームの外でも演奏された楽曲。')),
],[link('PCゲームのオープニング',cherry,'作品名、発売日、作編曲クレジット。')],[link('インターネット発の電子ポップとの交差','https://www.kotoko.asia/posts/news/hsnnrm','電波ソング新作の参加作家にAiobahn、D.watt。')],[link('MOSAIC.WAV',tera,'AKIBA-POPを掲げるユニットの自主レーベル作品。'),link('KOTOKO / C.G mix',cherry,'歌い手、作編曲の組み合わせ。')]))

Object.assign(denpa.pattern, {
  hatsByBar:[[0,1,2,3,4,5,6,7],[1,3,5,7],[0,1,2,3,4,5,6,7],[0,2],[0,1,2,3,4,5,6,7],[1,3,5,7],[0,1,2,3,4,5,6,7],[0,2]],
  openHatsByBar:[[],[7],[],[],[],[7],[],[]],
  stringsByBar:[
    [],[],[],[],
    [[0,1.8,.34],[2,1.8,.36]],[[0,1.8,.34],[2,1.8,.36]],
    [[0,1.8,.38],[2,1.8,.40]],[[0,1.8,.34]],
  ],
  guitar:{
    voice:'black',
    byBar:[
      denpaGuitarCut,denpaGuitarCut,denpaGuitarCut,denpaGuitarCut.slice(0,2),
      denpaGuitarCut,denpaGuitarCut,denpaGuitarCut,denpaGuitarCut.slice(0,2),
    ],
  },
})

const iveTranceArp = [
  [0,.18,.78,0],[.25,.16,.56,1],[.5,.20,.76,2],[.75,.16,.58,1],
  [1,.18,.76,0],[1.25,.16,.56,2],[1.5,.20,.78,1],[1.75,.16,.58,2],
  [2,.18,.80,0],[2.25,.16,.58,1],[2.5,.20,.78,2],[2.75,.16,.60,1],
  [3,.18,.78,0],[3.25,.16,.58,2],[3.5,.20,.80,1],[3.75,.16,.62,2],
]
const iveTranceBreak = [...iveTranceArp.slice(0,12)]
const iveBassDrive = [[1,0,.28,.86],[1.5,12,.18,.68],[3,0,.28,.86],[3.5,12,.18,.68],[5,0,.28,.88],[5.5,12,.18,.70],[7,0,.26,.86],[7.5,12,.18,.72]]
const iveBassRoll = [[1,0,.28,.86],[1.5,12,.18,.68],[3,0,.28,.86],[3.5,12,.18,.68],[5,0,.28,.88],[5.5,12,.18,.70],[6.5,7,.16,.68],[7,12,.22,.78],[7.5,10,.16,.70]]
const iveBassBreak = [[1,0,.28,.86],[1.5,12,.18,.68],[3,0,.28,.86],[3.5,12,.18,.68],[5,0,.28,.88]]
const iveGuitarChug = [
  [0,.18,.48,0],[.25,.16,.38,0],[.5,.22,.56,2],[1,.18,.48,0],[1.25,.16,.38,0],[1.5,.22,.56,2],
  [2,.18,.50,0],[2.25,.16,.40,0],[2.5,.22,.58,2],[3,.18,.50,0],[3.25,.16,.40,0],[3.5,.22,.58,2],
]
const ive = study('ive-game-song',"美少女ゲーム主題歌（I've系）",142,'Bb C Dm Dm Bb C F A7',[
 variation('王道マイナー','Dm Bb C Dm Bb C F A7'),variation('Fから駆け上がる','F C Dm Bb Gm C F A7'),
],['lead-supersaw','pulse-stack','synth','house-core'],{scale:'d-minor',timing:'straight',count:4},[
 ['付点4分音符・8分音符',[1.5,.5]],['8分音符2つ・4分音符',[.5,.5,1]],
],[
 [[0,.5],[74,1,.84],[77,.5,.86],[81,1,.92],[79,.5,.84],[77,.5,.86]],
 [[79,1.5,.92],[76,.5,.82],[72,1,.84],[76,.5,.82],[79,.5,.88]],
 [[81,2,.96],[79,.5,.82],[77,.5,.84],[74,1,.88]],
 [[76,.5,.82],[77,1,.88],[79,.5,.84],[81,1.5,.94],[0,.5]],
 [[82,1.5,.96],[81,.5,.86],[79,.5,.84],[77,1,.90],[74,.5,.84]],
 [[84,1.5,.98],[82,.5,.86],[81,.5,.88],[79,1.5,.92]],
 [[81,1,.94],[84,.5,.92],[86,1.5,.98],[84,.5,.88],[81,.5,.86]],
 [[81,1,.94],[79,.5,.86],[76,.5,.84],[73,1,.92],[0,1]],
],[
 iveTranceArp,iveTranceArp,iveTranceArp,iveTranceArp,
 iveTranceArp,iveTranceArp,iveTranceArp,iveTranceBreak,
],[
 iveBassDrive,iveBassRoll,iveBassDrive,iveBassRoll,
 iveBassDrive,iveBassRoll,iveBassDrive,iveBassBreak,
],[
 [0,2,4,6],[0,2,4,6],[0,2,4,6],[0,2,4],
 [0,2,4,6],[0,2,4,6,7.5],[0,2,4,6],[0,2,4],
],[
 [2,6],[2,6],[2,6],[2,6],
 [2,6],[2,6],[2,6],[2],
],column([
  '1990年代末から2000年代前半にかけて、PC向けの美少女ゲームでは、オープニングに流れる歌が、物語の雰囲気を最初に伝える役割を担った。札幌の音楽制作チームI’veは、複数のゲームに曲を提供し、それらを作品の枠を越えてコンピレーションにまとめた。2002年の『BALDR FORCE』を開くKOTOKOの「Face of Fact」も、翌年の『LAMENT』に収録され、島みやえい子や川田まみ、MELLらの歌と一枚のアルバムに並んだ。',
  'ここで取り上げるのは、「Face of Fact」のように、トランスやダンス音楽の刻みに、切なさのある歌を重ねたタイプ。キックが四分音符を刻み、その合間に短いベースが入る。シンセは和音を一音ずつ刻み、歌はその上で音を長く伸ばす。歌が音を伸ばす間も、キックは一定の間隔を保ち、ベースとシンセがその間を埋める。川田まみの「IMMORAL」でも、まず歌の下でシンセや低音がどう動くかに耳を向けると、「Face of Fact」と聴き比べやすい。「Leaf ticket」や島みやえい子の「SNOW」まで聴くと、I’veの主題歌には幅があることがわかる。',
  'ゲームと並行して、KOTOKOは2002年にTVアニメ『おねがい☆ティーチャー』のOP「Shooting Star」も歌った。ゲーム以外でも歌声が聴かれるようになり、2020年の「The Bible」ツアーではゲーム主題歌がまとまって披露された。「Face of Fact」は横浜公演の本編最後を飾った。',
],[
 link('KOTOKO — Face of Fact',face,'『BALDR FORCE』OP。歌い出しと伴奏の刻みを比較。'),
 link('KOTOKO — jihad','https://www.kotoko.asia/posts/pages/xlrpjp','終盤へ引っ張る歌と機械的な低音を比べたい曲。'),
 link('KOTOKO — 原罪のレクイエム','https://www.kotoko.asia/posts/pages/tpsgvq','別のゲームOP。フレーズを長く伸ばす場面の比較用。'),
 link('KOTOKO — Leaf ticket','https://www.kotoko.asia/posts/pages/pvlcum','ゲーム曲の明るい側の比較例。'),
 link("川田まみ — IMMORAL","https://ive-sound.jp/media/?id=94","『COLLECTIVE』3曲目。作詞KOTOKO、作編曲は中沢伴行。歌が伸びる間のシンセと低音の動きを「Face of Fact」と比べる。"),
 link("川田まみ — eclipse","https://ive-sound.jp/media/?id=94","『COLLECTIVE』12曲目の川田まみ歌唱版。「IMMORAL」と歌い出しからサビへの運びを比べる。"),
 link("島みやえい子 — SNOW -Album Mix-","https://ive-sound.jp/media/?id=90","『LAMENT』2曲目のアルバム版。作編曲は高瀬一矢。同じ盤の「Face of Fact」と歌と伴奏のバランスを比べる。"),
 link("SHIHO — birthday eve","https://ive-sound.jp/media/?id=44","『Disintegration』11曲目。作詞は元長柾木、作編曲は高瀬一矢。歌の区切りで伴奏がどう動くかを聴く。"),
 link("MELL — 美しく生きたい","https://ive-sound.jp/media/?id=51","『regret』6曲目。初期のI’veで、歌と電子音がどう重なるかを聴く。"),
 link("彩菜 — Last regrets","https://ive-sound.jp/media/?id=51","『regret』2曲目。『Kanon』の主題歌で、作曲はKey、編曲は高瀬一矢。メロディと伴奏の密度を比べる。"),
],[link('I’ve GIRL’s COMPILATION vol.4 LAMENT','https://ive-sound.jp/media/?id=90','I’ve公式の収録曲案内。「Face of Fact」を収録。')],[link('テレビアニメの電子ポップOP','https://www.kotoko.asia/posts/discography/vxqvpc','「Shooting Star」「Re-sublimity」を辿る。')],[link('KOTOKO、C.G mix、FISH TONE',face,'ゲーム版の役割がわかる公式クレジット。'),link('川田まみ','https://ive-sound.jp/biography/?artist_id=7','I’ve公式プロフィール。デビュー曲と「IMMORAL」「eclipse」に言及。'),link('KOTOKO ゲーム曲集ダイジェスト',bible,'多数のゲーム曲を横断する公式映像。')]))
Object.assign(ive.pattern, {
  hatsByBar:[[0,2,4,6],[0,2,4,6],[0,2,4,6],[0,2,4],[0,2,4,6],[0,2,4,6],[0,2,4,6],[0,2]],
  openHatsByBar:[[1,3,5,7],[1,3,5,7],[1,3,5,7],[1,3,5],[1,3,5,7],[1,3,5,7],[1,3,5,7],[1,3]],
  stringsByBar:[
    [[0,3.8,.32]],[[0,3.8,.34]],[[0,3.8,.36]],[[0,3.4,.32]],
    [[0,3.8,.42]],[[0,3.8,.44]],[[0,3.8,.48]],[[0,2.8,.40]],
  ],
  guitar:{
    voice:'black',
    byBar:[
      iveGuitarChug,iveGuitarChug,iveGuitarChug,iveGuitarChug.slice(0,9),
      iveGuitarChug,iveGuitarChug,iveGuitarChug,iveGuitarChug.slice(0,9),
    ],
  },
})

const anime = study('late-night-anime','深夜アニメ主題歌・キャラクターソング',154,'F G Em Am Dm G C G',[
 variation('バンドの明るい循環','C G Am Em F C Dm G'),variation('短調の劇中ステージ','Am F G Em Dm Am E7 Am'),
],['lead-reed','green','big-little','black-pearl'],{scale:'c-major',timing:'anticipate',count:5},[
 ['8分休符・8分音符・4分音符',[-.5,.5,1]],['8分音符2つ・4分音符',[.5,.5,1]],
],[
 [[0,.5],[72,.5,.74],[77,1,.86],[76,.5,.78],[77,.5,.84],[79,1,.89]],[[79,.5,.81],[81,.5,.86],[83,2,.94],[81,.5,.77],[79,.5,.82]],
 [[76,1,.85],[74,.5,.74],[76,.5,.79],[79,1,.88],[83,.5,.83],[81,.5,.77]],[[81,2.5,.93],[76,.5,.76],[0,.5],[79,.5,.71]],
 [[81,.5,.94],[77,.5,.78],[74,1,.85],[77,.5,.78],[79,.5,.82],[81,1,.92]],[[83,1.5,.92],[81,.5,.76],[79,1,.86],[74,1,.78]],
 [[76,1,.84],[79,.5,.76],[81,.5,.82],[84,1.5,.98],[83,.5,.78]],[[79,2,.91],[74,1,.84],[0,.5],[71,.5,.71]],
],[
 [[0,.36,.86],[.5,.18,.58],[1,.31,.74],[1.5,.18,.56],[2,.37,.8],[3,.21,.65],[3.5,.36,.80]],
 [[0,.39,.86],[1,.26,.72],[1.5,.19,.57],[2.5,.27,.72],[3,.2,.59],[3.5,.27,.78]],
 [[0,.68,.83],[1,.21,.60],[1.5,.25,.70],[2,.38,.78],[3,.21,.62],[3.5,.22,.75]],
 [[0,.71,.88],[1.5,.19,.66],[2,.38,.80],[2.5,.25,.64]],
 [[0,1.05,.92],[1.5,.21,.68],[2,.68,.86],[3.5,.32,.75]],
 [[0,.65,.76],[1.5,.16,.59,1],[2,.49,.72],[2.75,.18,.61,2],[3.5,.32,.73]],
 [[0,.86,.89],[1.5,.24,.69],[2,.72,.86],[3,.22,.63],[3.5,.29,.70]],
 [[0,1.24,.85],[1.5,.22,.65],[2,.52,.79],[2.75,.21,.62]],
],[
 [[0,0,.43],[1,0,.32],[2,7,.36],[3,7,.3],[4,0,.40],[5,12,.27],[6,7,.30],[7,0,.33]],
 [[0,0,.80],[2,7,.37],[3,0,.33],[4,12,.7],[6,7,.31],[7,0,.28]],
],[[0,3,4,7],[0,1,4,5]],[[2,6],[2,6],[2,6],[2,6,6.5,7,7.5]],column([
  '2000年代後半の深夜アニメでは、放送で流れた歌をCDで聴き直し、登場人物ごとの歌も楽しめる作品があった。2006年の『涼宮ハルヒの憂鬱』では、OP・EDのほか、学園祭の回で流れた「God knows...」と「Lost my music」がシングルになり、登場人物別のCDも出た。制作陣によると、学園祭の回では演奏シーンの直後のCM枠で、そのシングルを告知したという。',
  'OPやEDは番組の入口や締めくくりを担う。登場人物別のシングルでは、たとえば「パラレル Days」の涼宮ハルヒと「雪、無音、窓辺にて。」の長門有希で、同じ作品の中でも歌が表す人物像が違う。劇中歌では、誰がどんな場面で演奏しているかも曲の一部になる。「God knows...」ではハルヒの歌とエレキギターが学園祭の演奏を引っ張る。『けいおん！』の「ふわふわ時間」は、作中の軽音部が作った曲として登場し、CDでは楽器を一つずつ抜いた版で、歌を支える各パートの役割を聴き比べられる。',
  '2009年放送の『けいおん！』では、キャラクターを演じる声優たちがライブにも出演し、劇中の曲を自分たちで演奏した。作中のバンドを見て覚えた曲を、観客が会場で一緒に楽しめるようになった。',
],[
 link('平野綾 — 冒険でしょでしょ？','https://www.youtube.com/watch?v=i9mi-v4SAPo','オープニング。最初に主人公の世界をどう示すか。'),
 link('平野綾・茅原実里・後藤邑子 — ハレ晴レユカイ','https://www.youtube.com/watch?v=C3S3YJW9-CA','三人が歌うエンディング。同じ作品のソロ歌唱との比較。'),
 link('涼宮ハルヒ — God knows...','https://www.youtube.com/watch?v=YvIsU9kgZz4','劇中歌シングル。ギターと独唱の関係を追う。'),
 link('涼宮ハルヒ — パラレル Days','https://www.youtube.com/watch?v=ZfsQb7qb2WM','キャラクターソングVol.1の1曲目。'),
 link('長門有希 — 雪、無音、窓辺にて。','https://www.youtube.com/watch?v=BZvTSwwyowY','同シリーズで歌い手の人物像が変わる例。'),
 link('桜高軽音部 — Cagayake!GIRLS','https://www.youtube.com/watch?v=ua02dloykJ4','オープニング。歌の下のバンドの動きを追う。'),
 link('桜高軽音部 — ふわふわ時間','https://www.youtube.com/watch?v=ykTShTGnUWU','楽器を一つずつ抜いた公式インスト版も収録。'),
 link('放課後ティータイム — わたしの恋はホッチキス','https://www.youtube.com/watch?v=nq5xZfYm0oo','唯と澪の歌割りがある劇中歌。'),
],[link('「God knows...」の録音と発売','https://www.lantis.jp/haruhi_comp/talk.html','制作陣の対談。学園祭の演奏場面とシングルの告知について。')],[link('声優によるバンドライブ',live,'キャストの生演奏を含む公演記録。')],[link('SOS団の歌い手',haruhi,'役名と声優名、収録曲。'),link('放課後ティータイム',keion,'編成別の演奏と役の歌唱。')]))

const doujin = study('touhou-doujin-arrange','東方同人アレンジ',134,'Am G F Em Dm F E7 Am',[
 variation('サビの上昇','F G Am Am Dm F G Am'),variation('歌の陰りを保つ','Am Em F G Dm Am E7 Am'),
],['lead-glass','electric','electric','electronic'],{scale:'a-minor',timing:'offbeat',count:5},[
 ['4分音符・8分音符2つ',[1,.5,.5]],['付点4分音符・8分音符',[1.5,.5]],
],[
 [[76,1,.84],[77,.5,.74],[79,.5,.8],[81,1.5,.92],[79,.5,.78]],[[79,1,.87],[77,.5,.76],[76,.5,.73],[74,1,.82],[71,1,.78]],
 [[72,1,.82],[74,.5,.73],[76,.5,.78],[77,1.5,.88],[76,.5,.76]],[[76,1,.85],[74,.5,.76],[71,.5,.72],[67,1,.8],[0,.5],[71,.25,.64],[74,.25,.74]],
 [[77,1,.88],[79,.5,.77],[81,.5,.84],[84,1.5,.98],[83,.5,.81]],[[81,1,.93],[79,.5,.78],[77,.5,.74],[76,1,.82],[72,1,.79]],
 [[71,.5,.75],[74,.5,.81],[76,1,.86],[80,1,.93],[83,.5,.87],[80,.5,.78]],[[81,2.5,.97],[76,.5,.76],[72,.5,.72],[0,.5]],
],[
 [[.5,.29,.79],[1.5,.29,.70],[2.5,.29,.80],[3.5,.25,.72]],
 [[.5,.26,.77],[1.5,.26,.69],[2.5,.26,.77],[3.25,.12,.60,1],[3.5,.28,.75,2]],
 [[.5,.29,.73],[1.5,.23,.67],[2.5,.28,.82],[3.5,.23,.72]],
 [[.5,.26,.75],[1.5,.22,.65],[2.5,.26,.76],[3.25,.13,.60,1],[3.5,.22,.73,2]],
],[
 [[0,0,.16],[1,0,.34],[3,0,.34],[5,12,.30],[7,7,.27]],
 [[1,0,.33],[3,0,.33],[5,7,.29],[6.5,12,.13],[7,7,.25]],
],[[0,2,4,6]],[[2,6],[2,6],[2,6],[2,6,7]],column([
  "2000年代、東方Projectのゲーム音楽を題材にした同人CDが、即売会などで頒布された。Alstroemeria Recordsは「Bad Apple!!」に歌詞とnomicoの歌を加え、幽閉サテライトは2010年の初アルバムに原曲名と歌唱・作詞・編曲の担当を記した。ゲームで知った旋律を手掛かりに、サークルごとの編曲を追えるようになった。",
  "原曲のどの旋律を残し、何を新しく加えるかが聴きどころ。「色は匂へど 散りぬるを」では「神々が恋した幻想郷」の旋律が歌詞を持つ歌になり、「チルノのパーフェクトさんすう教室」では台詞や掛け声も曲のリズムを作る。原作の一部で聴けるトランペット系の「ZUNペット」のように音色で原作を思い出させる手もある。今回の試奏は、歌に見立てた旋律とダンス伴奏の関係を扱う。",
  "同人CDの外でも、動画やアーケードの音楽ゲームで聴ける曲が増えた。IOSYSの「チルノのパーフェクトさんすう教室」は、⑨周年版が「SOUND VOLTEX」や「maimai」などに収録された。原作、同人アレンジ、音楽ゲーム版と、同じ旋律に別の場で出会えるようになった。",
],[
 link('Alstroemeria Records / nomico — Bad Apple!!','https://www.youtube.com/watch?v=zHbvww287jk','Lovelight版の公式配信。歌の輪郭とリズム隊を比較。'),
 link('幽閉サテライト — 色は匂へど 散りぬるを','https://www.youtube.com/watch?v=NpgaGhAW9So','初アルバム1曲目。原曲「神々が恋した幻想郷」と歌の関係。'),
 link('幽閉サテライト — 感情ケミストリー','https://www.youtube.com/watch?v=I16srl2yhw0','同盤2曲目。原曲は「感情の摩天楼」。'),
 link('幽閉サテライト — 零れ桜','https://www.youtube.com/watch?v=-YfnMEJSnEk','同盤4曲目。同じサークル内の別の原曲と歌を比較。'),
 link('幽閉サテライト — 孤独月','https://www.youtube.com/watch?v=BObhC4qT8IY','同盤6曲目。原曲・歌・編曲を曲ごとに追える。'),
 link('ビートまりお — ナイト・オブ・ナイツ',synchronica,'歌詞を持たない高速アレンジの比較対象。'),
 link('IOSYS — チルノのパーフェクトさんすう教室','https://www.youtube.com/watch?v=5ETmrso3Dt8','公式MV。掛け声を主役にする方向。'),
 link('IOSYS — 魔理沙は大変なものを盗んでいきました','https://www.youtube.com/watch?v=XyymOq1ZEJg','公式MV。言葉の刻みが器楽的に聞こえる例。'),
],[link('上海アリス幻樂団の原曲',yuuhei,'初アルバム全曲に原曲名を併記。')],[link('アーケード音楽ゲームへのオリジナル曲提供','https://www.iosysos.com/works.html','編曲者の活動先を追う。')],[link('Alstroemeria Records','https://alst.net/licensing/','原作曲・編曲・歌詞と音源に関するサークルの案内。'),link('幽閉サテライト','https://www.yuuhei-satellite.jp/yuuhei-satellite/about','歌ものを中心とするサークルの自己紹介。')]))

const vocal = study('early-niconico-vocaloid','ボカロ曲（初期ニコニコ動画系）',146,'C Em F G Am Em F G7',[
 variation('少し翳る歌い出し','Am F C G Am Dm F G'),variation('上昇するサビ','F G Em Am Dm G C C'),
],['lead-pulse','salamander','electric','acoustic'],{scale:'c-major',timing:'anticipate',count:6},[
 ['8分音符・8分休符の反復',[.5,-.5,.5,-.5]],['8分音符・4分音符・8分音符',[.5,1,.5]],
],[
 [[72,.5,.69],[74,.5,.78],[76,.5,.86],[0,.5],[76,.5,.79],[79,1,.91],[76,.5,.75]],[[74,.5,.72],[76,.5,.77],[79,.5,.88],[0,.5],[79,.5,.81],[83,1,.93],[81,.5,.8]],
 [[81,.5,.89],[79,.5,.76],[77,.5,.8],[76,.5,.73],[72,1,.85],[74,.5,.74],[77,.5,.81]],[[79,1.5,.91],[74,.5,.74],[71,1,.83],[0,.5],[74,.25,.66],[74,.25,.78]],
 [[76,.5,.72],[79,.5,.8],[81,.5,.9],[0,.5],[81,.5,.83],[84,1,.98],[83,.5,.82]],[[79,.5,.86],[77,.5,.75],[76,1,.82],[74,.5,.74],[71,1,.84],[74,.5,.76]],
 [[77,.5,.82],[79,.5,.77],[81,1,.88],[84,.5,.96],[81,1,.83],[79,.5,.77]],[[79,1,.86],[77,.5,.78],[74,.5,.75],[71,1.5,.88],[0,.5]],
],[
 [[0,.5,.74,0],[.5,.33,.59,2],[1,.40,.67,1],[1.5,.26,.58,2],[2,.62,.77],[3,.25,.61,1],[3.5,.38,.70,2]],
 [[0,.79,.76],[1.5,.31,.69,1],[2,.40,.75,2],[2.5,.31,.61,1],[3,.73,.71]],
 [[0,.52,.79,0],[.5,.28,.60,2],[1,.37,.71,1],[1.5,.24,.64,2],[2,.65,.78],[3.25,.22,.63,1],[3.5,.32,.73,2]],
 [[0,.77,.76],[1.5,.29,.67,1],[2,.38,.74,2],[3,.53,.68],[3.5,.25,.56,1]],
],[
 [[0,0,.70],[2,7,.32],[3,12,.28],[4,0,.72],[6,7,.60]],
 [[0,0,.74],[2,7,.70],[4,0,.40],[5,7,.29],[6,12,.38],[7,7,.32]],
],[[0,3,4],[0,3,4,7]],[[2,6],[2,6],[2,6],[2,6,7.5]],column([
  "2007年に初音ミクが発売されると、自宅で作った曲に合成歌声を入れ、ニコニコ動画などに投稿する作り手が増えた。ryoの「メルト」は同年の投稿。作曲に加え、イラストや動画を制作する人も関われる場が育った。2008年には、ネットで聴かれた「Packaged」を収録したlivetuneの『Re:Package』がCDで発売された。",
  "同じ初音ミクの声でも、伴奏と歌わせ方で曲の印象は変わる。「メルト」はピアノやバンドの上で歌が高い音へ向かうところ、「恋は戦争」はギターの強い音と声が重なるところが聴きどころ。「Packaged」では、歌声と電子音が同じビートの中でどう重なるかを聴ける。初期の投稿曲には、バンドを土台にした歌ものと電子ダンス音楽の双方があった。",
  "ネットで発表した曲は、CDやアニメにもつながった。livetuneは「初音ミク」を歌い手として掲げた作品を発表し、supercellはnagiが歌う「君の知らない物語」でテレビアニメの主題歌を手掛けた。投稿をきっかけに、作り手が別の歌い手や発表の場に出会った例だ。",
],[
 link('ryo — メルト','https://www.nicovideo.jp/watch/sm1715919','2007年の作者投稿。歌の高点と伴奏の動きを比較。'),
 link('supercell — 恋は戦争','https://www.youtube.com/watch?v=jDop41Bxq2A','supercellの投稿。初音ミクの声とギターの対比を聴く。'),
 link('supercell — ワールドイズマイン','https://www.youtube.com/watch?v=jhl5afLEKdo','初音ミク公式チャンネル。歌の言葉と拍の関係に注目。'),
 link('supercell — ブラック★ロックシューター','https://www.nicovideo.jp/watch/sm3645817','ニコニコ動画の原投稿。歌と絵の組み合わせにも注目。'),
 link('supercell — 初めての恋が終わる時','https://www.nicovideo.jp/watch/sm5524166','ニコニコ動画の原投稿。歌の長さと伴奏の密度を比べる。'),
 link('livetune — 02 Packaged','https://www.youtube.com/watch?v=od-UmuK01vs','2008年盤2曲目。声とビートの距離を聴く。'),
 link('livetune — 07 Light Song','https://www.youtube.com/watch?v=cTQqqXmeN40','同7曲目。長い旋律を支える拍に注目。'),
 link('livetune — 10 ファインダー','https://www.youtube.com/watch?v=w5K6HGO5Ob8','同10曲目。歌とシンセの重なりを聴く。'),
 link('livetune — 13 Last Night, Good Night','https://www.youtube.com/watch?v=DS1UvDjX-qo','同13曲目。伸びる声と余韻を聴く。'),
],[link('初音ミクの発売とネット投稿','https://www.crypton.co.jp/cfm/?media_dl=95','発売元による2007年の発売と投稿の広がりの説明。'),link('DTMと投稿サイトでの共同制作',supercell,'曲ごとにイラストや動画の担当者を記録。')],[link('投稿作家からテレビアニメの主題歌へ',supercell,'nagiがボーカルを担当した「君の知らない物語」。')],[link('supercell / ryo',supercell,'歌と絵を組み合わせた制作チーム。'),link('livetune feat. 初音ミク',repackage,'ハウス、テクノ、エレクトロ側の作品。')]))

export const styles = [denpa,ive,anime,doujin,vocal]
