// All five sketches are original. Bass and drum positions use eighth-note pulses;
// backing and melody positions and all gates use quarter-note beats.
/** @param {number[][][]} bars @returns {import('./lab-phrase-arrange.js').Note[][]} */
function phrase(bars) {
  return bars.map(bar => bar.map(([beat, pitch, gate, velocity = .83]) => [beat, pitch, gate, false, velocity]))
}

/** @param {number[]} durations @param {string} label */
const motif = (durations, label) => ({durations,label,tieBefore:false})
/** @param {string} id @param {string} label @param {string} symbols */
const variant = (id,label,symbols) => ({id,label,chords:symbols.split(' ')})
/** @param {string} voice @param {string} backing @param {string} bass @param {string} drums */
const voices = (voice,backing,bass,drums) => ({voice,backing,bass,drums,drumFeel:'straight',bassFeel:'straight',backingFeel:'straight'})
const hats = [0,1,2,3,4,5,6,7]
const kickFour = [0,2,4,6]
const jcoreStabs = [[.5,.18,.76],[1.5,.17,.68],[2.5,.18,.76],[3.25,.14,.64],[3.5,.18,.72]]
const jcoreSub = [[1,0,.31],[3,0,.30],[5,0,.31],[7,7,.25]]
const clippedSub = [[1,0,.31,.88],[3,0,.16,.61],[5,0,.29,.83],[7,7,.21,.72]]
const octavePickup = [[1,0,.29,.86],[3,0,.24,.74],[5,0,.31,.85],[7,7,.15,.69],[7.5,12,.15,.58]]
const jcore = {
  id:'j-core', title:'J-CORE',
  chords:['Am','F','C','G','Am','F','G','E7'],
  variants:[variant('lift','長調に抜ける','C G Am F C G F G'),variant('pedal','短調の足踏み','Am Am F G Am Am G E7')],
  voices:voices('lead-supersaw','akwf','synth','house-core'),
  improv:/** @type {const} */ ({scale:'a-minor',count:6,timing:'straight'}),
  motifs:[motif([.5,.25,.25,1],'8分・16分2つ・4分'),motif([-.5,.5,1],'8分休符・8分・4分')],
  pattern:{label:'J-CORE',bpm:176,roots:[45,41,36,43,45,41,43,40],
    chords:[[57,60,64],[57,60,65],[55,60,64],[55,59,62],[57,60,64],[57,60,65],[55,59,62],[56,59,62,64]],
    backing:jcoreStabs,bass:jcoreSub,kicks:kickFour,snares:[2,6],
    backingByBar:[jcoreStabs,jcoreStabs,jcoreStabs,[[0,.7,.8],[1,.6,.75]],jcoreStabs,jcoreStabs,jcoreStabs,[[.5,.16,.78],[1.5,.17,.75],[2,.26,.9]]],
    bassByBar:[jcoreSub,clippedSub,octavePickup,[[1,0,.3],[3,0,.22]],jcoreSub,octavePickup,clippedSub,[[1,0,.32],[3,0,.32],[4,0,.29],[7,4,.22,.69]]],
    kicksByBar:[kickFour,kickFour,kickFour,[0,2],kickFour,kickFour,kickFour,[0,2,4]],
    snaresByBar:[[2,6],[2,6],[2,6],[2,4,5,6,6.5,7,7.5],[2,6],[2,6],[2,6],[2,6,7,7.5]],
    melody:phrase([
      [[0,76,.43],[.5,76,.2],[.75,79,.19,.72],[1,81,.9,.97],[2.5,79,.42],[3,76,.8]],
      [[0,77,.43],[.5,77,.21],[.75,79,.21],[1,81,.92],[2.5,84,.43],[3,81,.85]],
      [[0,79,1.25],[1.5,76,.43],[2,74,.43],[2.5,76,.43],[3,79,.78]],
      [[0,83,.65],[1,81,.45],[1.5,79,.37]],
      [[0,81,.42],[.5,81,.20],[.75,83,.21],[1,84,.93],[2.5,83,.42],[3,81,.82]],
      [[0,81,.43],[.5,79,.2],[.75,77,.21],[1,77,1.36],[2.5,76,.43],[3,77,.76]],
      [[0,79,.85],[1,83,.88],[2,81,.42],[2.5,79,.41],[3,74,.82]],
      [[0,76,1.32],[1.5,74,.42],[2,68,.72],[3.5,71,.34]],
    ])},
}
const chipArp = Array.from({length:16}, (_, step) => [step / 4,.14,step % 4 === 0 ? .64 : .44,[0,1,2,3,2,1,2,3][step % 8]])
const chipArpAnswer = Array.from({length:16}, (_, step) => [step / 4,.14,step % 4 === 0 ? .66 : .46,[3,2,1,0,1,2,3,2][step % 8]])
const chipArpFill = [...chipArp.slice(0,12), [3,.16,.70,0],[3.25,.16,.72,1],[3.5,.16,.76,2],[3.75,.16,.80,3]]
const chipBass = [[0,0,.28,.90],[1,12,.22,.64],[2,7,.26,.78],[3,12,.22,.64],[4,0,.28,.86],[5,12,.22,.62],[6,7,.26,.76],[7,12,.22,.66]]
const chipBassWalk = [[0,0,.28,.90],[1,12,.22,.64],[2,7,.26,.78],[3,12,.22,.64],[4,0,.28,.86],[5,12,.22,.62],[6,9,.24,.76],[7,11,.24,.78]]
const chip = {
  id:'chiptune',title:'チップチューン',
  chords:['Fmaj7','Dm7','Gm7','C7','Am7','D7','Gm7','Fmaj7'],
  variants:[variant('game','冒険のマイナー','Dm7 Bbmaj7 Gm7 A7 Dm7 Bbmaj7 C7 Dm7'),variant('bounce','渋谷系ターン','Fmaj7 A7 Dm7 F7 Bbmaj7 Am7 Gm7 C7')],
  voices:voices('lead-chip','pulse-stack','synth','chip'),
  improv:/** @type {const} */ ({scale:'d-minor',count:6,timing:'straight'}),
  motifs:[motif([.25,.25,.5,1],'16分2つ・8分・4分'),motif([.5,.5,.5,.5],'8分4つのスキャット')],
  pattern:{label:'チップチューン',bpm:132,roots:[41,38,43,36,45,38,43,41],
    chords:[
      [57,60,64,65],[57,60,62,65],[55,58,62,65],[55,58,60,64],
      [55,57,60,64],[54,57,60,62],[55,58,62,65],[57,60,64,65],
    ],
    chordChanges:[
      {bar:6, beat:2, symbol:'C7', root:36, notes:[55,58,60,64]},
      {bar:7, beat:3, symbol:'C7', root:36, notes:[55,58,60,64]},
    ],
    backing:chipArp,bass:chipBass,kicks:[0,4],snares:[2,6],
    bassByBar:[chipBass,chipBassWalk,chipBass,chipBassWalk,chipBass,chipBassWalk,chipBass,chipBassWalk],
    backingByBar:[chipArp,chipArpAnswer,chipArp,chipArpFill,chipArpAnswer,chipArp,chipArpAnswer,chipArpFill],
    kicksByBar:[[0,4],[0,3,4],[0,4,7],[0,4],[0,4],[0,3,4,7],[0,4,5.5],[0,4]],
    snaresByBar:[[2,6],[2,6],[2,6],[2,6,7],[2,6],[2,6],[2,6],[2]],
    hatsByBar:[hats,[1,3,5,7],hats,[0,1,2,3,4,5],hats,[1,3,5,7],hats,[0,2,4]],
    melody:phrase([
      [[0,76,.40],[.5,77,.20],[.75,79,.20],[1,81,.75],[2,79,.40],[2.5,76,.40],[3,72,.40],[3.5,76,.38]],
      [[0,77,.42],[.5,76,.40],[1,74,.75],[2,72,.40],[2.5,69,.40],[3,72,.40],[3.5,74,.38]],
      [[0,77,.20],[.25,79,.20],[.5,81,.40],[1,82,.72],[2,81,.40],[2.5,79,.40],[3,77,.42],[3.5,74,.38]],
      [[0,76,.75],[1,79,.40],[1.5,82,.42],[2,81,.40],[2.5,79,.40],[3,76,.40],[3.5,79,.38]],
      [[0,81,.20],[.25,83,.20],[.5,84,.40],[1,88,.75],[2,86,.40],[2.5,84,.40],[3,81,.42],[3.5,79,.38]],
      [[0,78,.72],[1,81,.40],[1.5,84,.42],[2,86,.75],[3,84,.40],[3.5,81,.38]],
      [[0,82,.40],[.5,81,.40],[1,79,.40],[1.5,77,.40],[2,76,.42],[2.5,79,.40],[3,82,.42],[3.5,84,.38]],
      [[0,81,.78],[1,79,.40],[1.5,77,.42],[2,76,.75],[3,79,.40],[3.5,76,.38]],
    ])},
}
const rhodesA = [[0,1.34,.79],[1.75,.21,.52],[2.62,.58,.67]]
const rhodesB = [[.62,.45,.65],[1.75,.21,.51],[2,1.48,.78]]
const jazzBass = [[0,0,1.28],[3.25,7,.33],[4,0,.82],[6.5,7,.34]]
const jazz = {
  id:'jazzy-hip-hop', title:'ジャジー・ヒップホップ',
  chords:['Dm7','G7','Cmaj7','Am7','Dm7','G7','Em7','A7'],
  variants:[variant('minor','短調のサイクル','Am7 Dm7 G7 Cmaj7 Fmaj7 Dm7 E7 Am7'),variant('two','二和音の反復','Dm7 Em7 Dm7 Em7 Dm7 Em7 Dm7 A7')],
  voices:voices('lead-flute','electric','big-little','black-pearl'),
  improv:/** @type {const} */ ({scale:'c-pentatonic',count:4,timing:'offbeat'}),
  motifs:[motif([-.5,1,.5],'8分休符・4分・8分'),motif([1.5,-.5],'付点4分・8分休符')],
  pattern:{label:'ジャジー・ヒップホップ',bpm:88,roots:[38,43,36,45,38,43,40,45],
    chords:[[57,60,62,65],[55,59,62,65],[55,59,60,64],[55,57,60,64],[57,60,62,65],[55,59,62,65],[55,59,62,64],[55,57,61,64]],
    backing:rhodesA,backingByBar:[rhodesA,rhodesB,rhodesA,[[0,2.18,.62]],[[.62,1.31,.61],[2.62,.58,.66]],rhodesB,rhodesA,[[0,1.34,.79],[2.62,.58,.67]]],
    bass:jazzBass,bassByBar:[jazzBass,jazzBass,jazzBass,[[0,0,1.35,.77],[4,0,.69,.66]],jazzBass,jazzBass,jazzBass,[[0,0,1.43,.78],[4,7,.91,.64],[7,-8,.31,.65]]],
    kicks:[0,3.25,4,7],snares:[2,6],hatsByBar:Array.from({length:8},()=>[0,1.16,2,3.16,4,5.16,6,7.16]),
    melody:phrase([
      [[.5,69,.83],[1.5,72,.42],[2,74,1.25]],[[.5,74,.83],[1.5,72,.42],[2,71,.94],[3.5,69,.26]],
      [[.5,67,.8],[1.5,71,.42],[2,72,1.28]],[[.5,72,.82,.72],[1.5,69,.4,.63],[2,67,.59,.70]],
      [[.5,69,.83],[1.5,72,.42],[2,77,1.3]],[[.58,77,.76,.74],[1.56,76,.36,.66],[2.08,74,1.22,.8]],
      [[0,71,1.28],[1.5,74,.42],[2,76,.87]],[[.5,76,.43],[1,73,.9],[2.5,72,.39],[3,69,.6]],
    ])},
}
const powerChops = hats.map(pulse => [pulse / 2,pulse % 2 ? .22 : .30,pulse % 2 ? .63 : .84])
const openChords = [[0,1.38,.89],[1.5,.32,.7],[2,.85,.87],[3,.4,.76],[3.5,.4,.7]]
const punkBass = hats.map(pulse => [pulse,0,pulse % 2 ? .35 : .42])
const chorusBass = [[0,0,1.36,.89],[3,12,.3,.66],[4,0,.85,.83],[6,0,.36,.77],[7,0,.34,.68]]
const punk = {
  id:'seishun-punk',title:'青春パンク',
  chords:['C','G','Am','F','C','F','G','C'],
  variants:[variant('wistful','切ない歌頭','Am F C G Am F G C'),variant('answer','サブドミナントで応答','F G C Am F G G C')],
  voices:voices('lead-reed','black','big-little','black-pearl'),
  improv:/** @type {const} */ ({scale:'c-pentatonic',count:5,timing:'straight'}),
  motifs:[motif([.5,.5,.5,.5],'8分4つ'),motif([1.5,.5],'付点4分・8分')],
  pattern:{label:'青春パンク',bpm:184,roots:[36,43,45,41,36,41,43,36],
    chords:[[48,55,60],[55,62,67],[57,64,69],[53,60,65],[48,55,60],[53,60,65],[55,62,67],[48,55,60]],
    backing:powerChops,backingByBar:[powerChops,powerChops,powerChops,powerChops.slice(0,6),openChords,openChords,openChords,[[0,1.89,.91],[2,.34,.85],[2.5,.35,.7]]],
    bass:punkBass,bassByBar:[punkBass,punkBass,punkBass,punkBass.slice(0,6),[[0,0,1.22,.91],[3,12,.34,.73],[4,7,.72,.79],[6,0,.41,.77],[7,5,.37,.68]],chorusBass,chorusBass,[[0,0,1.7],[4,0,.36],[5,7,.34]]],
    kicks:[0,3,4,7],snares:[2,6],snaresByBar:[[2,6],[2,6],[2,6],[2,6,7],[2,6],[2,6],[2,6],[2,6,7,7.5]],
    melody:phrase([
      [[0,67,.42],[.5,67,.4],[1,69,.43],[1.5,72,.41],[2,71,.84],[3,67,.75]],
      [[0,67,.41],[.5,67,.4],[1,69,.43],[1.5,71,.41],[2,74,1.5]],
      [[0,72,.43],[.5,72,.42],[1,71,.44],[1.5,69,.43],[2,67,.82],[3,69,.83]],
      [[0,69,1.3],[1.5,67,.42],[2,65,.66]],
      [[0,72,1.37,.96],[1.5,71,.36,.71],[2,72,.88,.87],[3,76,.83,.94]],
      [[0,77,1.37],[1.5,76,.42],[2,72,.9],[3,69,.8]],
      [[0,71,.84],[1,74,.84],[2,72,.42],[2.5,71,.42],[3,69,.83]],
      [[0,67,.85],[1,69,.42],[1.5,71,.42],[2,72,1.34]],
    ])},
}
const pianoVerse = [[0,.91,.56,0],[.96,.42,.47,1],[1.52,.8,.58,2],[3.25,.26,.47,1]]
const popBass = [[0,0,1.46,.76],[4,0,1.23,.68],[7,7,.33,.56]]
const pop = {
  id:'chakuuta-jpop',title:'着うた系J-POP',
  chords:['F','G','Em','Am','F','G','C','C'],
  variants:[variant('minor','短調のサビ','Am F G C Dm Am E7 Am'),variant('return','ベースが巡るサビ','C G Am Em F C Dm G')],
  voices:voices('lead-bowed','salamander','electric','electronic'),
  improv:/** @type {const} */ ({scale:'c-major',count:4,timing:'anticipate'}),
  motifs:[motif([.5,.5,.5,.5],'同じ言葉を呼ぶ'),motif([1.5,-.5],'伸ばして息を継ぐ')],
  pattern:{label:'着うた系J-POP',bpm:84,roots:[41,43,40,45,41,43,36,36],
    chords:[[57,60,65],[55,59,62],[55,59,64],[57,60,64],[57,60,65],[55,59,62],[55,60,64],[55,60,64]],
    backing:pianoVerse,backingByBar:[
      pianoVerse,[[0,.87,.55,0],[.75,.35,.49,1],[3,.31,.56,2],[3.5,.23,.46,1]],
      [[0,.58,.52,0],[.75,.52,.48,1],[1.5,.96,.58,2],[3.5,.23,.48,0]],
      [[0,1.64,.62],[2.5,.32,.47,2]],
      [[0,1.56,.74],[1.75,.2,.50,1],[2,1.41,.67],[3.62,.22,.46,2]],
      [[.08,1.12,.65],[1.5,.32,.47,1],[2,1.28,.61],[3.5,.28,.54,2]],
      [[0,1.72,.68],[2.28,.48,.44,1],[3.25,.42,.52,2]],
      [[0,2.48,.63],[3,.46,.49,2]],
    ],
    bass:popBass,bassByBar:[
      popBass,[[0,0,1.91,.73],[4,0,1.21,.69],[7,7,.33,.59]],
      [[0,0,1.4,.69],[4,7,.83,.6],[6,0,.65,.62]],[[0,0,1.92,.71],[4,0,.59,.61]],
      [[0,0,1.78,.81],[4,0,1.29,.76],[7,12,.32,.61]],popBass,
      [[0,0,1.84,.73],[4,7,1.3,.62]],[[0,0,2.18,.68],[6,0,.55,.55]],
    ],
    kicks:[0,3.5,4],kicksByBar:[[0,3.5,4],[0,4],[0,3,4],[0,4],[0,3.5,4],[0,4,5.5],[0,4],[0]],
    snares:[2,6],snaresByBar:[[2,6],[2,6],[2,6],[2],[2,6],[2,6],[2,6],[]],
    hatsByBar:[[0,2,3,4,6],[0,2,4,6,7],[0,1,2,4,6],[0,2,4],hats,hats,[0,2,3,4,6,7],[0,2]],
    openHatsByBar:[[],[],[],[],[0],[],[],[]],
    melody:phrase([
      [[0,72,.39,.82],[.5,72,.31,.69],[1,74,.38,.74],[1.5,76,1.36,.83],[3,74,.61,.65]],
      [[.25,71,.62,.73],[1,74,1.69,.82]],
      [[.5,71,.47,.72],[1.25,69,.29,.62],[1.75,67,1.16,.7],[3.25,71,.45,.61]],
      [[0,72,.87,.76],[1,71,.41,.66],[1.5,69,1.05,.63]],
      [[0,72,.4,.83],[.5,72,.31,.72],[1,77,.78,.81],[2,81,1.68,.89]],
      [[0,79,.76,.79],[1,76,.41,.72],[1.5,74,.83,.7],[2.75,71,.79,.62]],
      [[0,72,.65,.76],[.75,74,.34,.69],[1.5,79,.41,.82],[2,76,1.59,.78]],
      [[0,72,2.61,.76]],
    ])},
}

/** @param {string} label @param {string} url @param {string} description */
const link = (label,url,description) => ({label,url,description})
/** @param {string} era @param {string} sound @param {string} future */
const history = (era,sound,future) => [
  {title:'生まれた時代背景',body:era},{title:'このジャンルの特徴',body:sound},{title:'その後の発展',body:future},
]
const syndrome = 'https://tanoc.bandcamp.com/album/hardcore-syndrome'
const syndrome3 = 'https://tanoc.bandcamp.com/album/hardcore-syndrome-3'
const tano = 'https://www.tano-c.net/release/tanocd-0008/'
const jcoreColumn = {
  sections:history('2000年代の日本では、ハードコアテクノを制作するDJやトラックメイカーが、自分たちのレーベルからコンピレーションを発表した。HARDCORE TANO*Cは2003年に作品を出し、2007年の『HARDCORE SYNDROME』では源屋と野宮あゆみの歌もの、DJ SHIMAMURAやREDALiCEらの曲を一枚に収めた。ここではその初期盤を、国内のハードコアを知る入口にする。',
    '速いキックを土台にしながら、歌やシンセの旋律をどこまで前に出すかは曲によって違う。「BLUE SKY」では野宮あゆみの歌が伸びる部分のビートを、「DOCUMENTAL」ではシンセとドラムで曲の区切りをどうつけるかを聴く。試奏は四つ打ちに裏拍の低音を重ね、短く刻む旋律から伸びる旋律へ切り替えるタイプを扱う。',
    '「HARDCORE SYNDROME」はシリーズ化し、2009年の第3作にもREDALiCEとt+pazoliteが参加した。その後、HARDCORE TANO*Cは音楽ゲームへの楽曲提供にも活動を広げた。制作協力した「WACCA」などでは、CDやクラブイベントに加えて、プレイを通じて曲に触れる機会が生まれた。'),
  origins:[link('HARDCORE TANO*Cの初期作品','https://www.tano-c.net/release/tanocd-0001/','2003年の「QiMAiLLA-8k」。'),link('ハードコア・テクノのコンピレーション',syndrome,'2007年盤でDJによる曲とボーカルトラックを続けて聴ける。')],
  developments:[link('国内ハードコアの作家別サウンド',syndrome3,'2009年のシリーズ第3作。'),link('音楽ゲームへの制作協力','https://www.tano-c.net/about/','WACCAなど、レーベル公式の制作実績。')],
  artists:[link('REDALiCE／HARDCORE TANO*C',tano,'初期シリーズの制作陣。'),link('源屋、野宮あゆみ、DJ SHIMAMURA',syndrome,'歌ものとインストの双方を収録。')],
  tracks:[
    link('源屋 feat. 野宮あゆみ — BLUE SKY','https://tanoc.bandcamp.com/track/blue-sky-original-mix','2007年盤2曲目。歌のフックを支える推進力の比較用。'),
    link('DJ SHIMAMURA — DOCUMENTAL','https://tanoc.bandcamp.com/track/documental-digital-remaster-mix','同3曲目、DIGITAL REMASTER MIX。声がなくても拍を追えるか。'),
    link('DJ CHAMP vs REDALiCE — Warp Attacker','https://tanoc.bandcamp.com/track/warp-attacker','同4曲目。キックに注目する一周と上声に注目する一周を分ける。'),
    link('Joshka — Cascading Emotions','https://tanoc.bandcamp.com/track/cascading-emotions','同1曲目。旋律の長いまとまりを追う。'),
    link('umbrella — Optical Force','https://tanoc.bandcamp.com/track/optical-force','同10曲目。低音を基準に上の音の密度を比べる。'),
    link('Alabaster — Forgotten Ancient','https://tanoc.bandcamp.com/track/forgotten-ancient','同12曲目。曲の展開と反復の境目に注目。'),
    link('REDALiCE — Remm','https://tanoc.bandcamp.com/track/remm','2009年盤。初期盤と音の輪郭を比べる。'),
    link('t+pazolite — tsugihagi Construction','https://tanoc.bandcamp.com/track/tsugihagi-construction','同盤。短い単位での場面転換の比較対象。'),
  ],sources:[link('HARDCORE SYNDROME',tano,'制作元の発売日、収録作家、曲順。')],
}
const music = 'https://ymck.net/archives/album/family-music'
const racing = 'https://ymck.net/archives/album/family-racing'
const plug = 'https://ymck.net/app/magical-8bit-plug-en/'
const chipColumn = {
  sections:history("家庭用ゲームが普及した1980年代、作曲者はゲーム機の限られた音数で、メロディ、低音、効果音を鳴らし分けた。2000年代には、こうした音色をゲームの外で使う音楽も広がった。YMCKは2004年の『ファミリーミュージック』で、レトロゲームを思わせる電子音にささやくような歌声を重ね、アルバムとして発表した。",
    "パルス波の輪郭がはっきりした音や、打楽器に使う短いノイズが目印。和音の音を一度に鳴らさず、細かく順番に鳴らすと、ひとつの声部でも和音の響きを出せる。「Magical 8bit Tour」では、歌の音が伸びる間に後ろの電子音がどう動くかを聴く。試奏も、旋律と細かい分散和音を別の声部に置いた。",
    "次作『ファミリーレーシング』では同じ8ビット風の音色で、スウィングやロックンロールまで演奏した。YMCKはMagical 8bit Plugも公開し、パルス波やノイズなどをパソコンでの作曲に使えるようにした。ゲーム機の音を思わせる手法が、異なるリズムの曲や新しい制作環境にも移っていった。"),
  origins:[link('ゲーム機の波形と擬似多声',plug,'開発者による波形と発音方式の解説。')],
  developments:[link('8bitスウィングとロックンロール',racing,'同じ音源語彙を別のダンスリズムに持ち込んだ作品。')],
  artists:[link('YMCK',music,'ささやく歌声とゲーム機風電子音を合わせた国内の一例。')],
  tracks:[
    link('Magical 8bit Tour','https://www.youtube.com/watch?v=qtSuMMDAnew','2004年盤2曲目、公式MV付き。歌と電子音の役割を比べる。'),
    link('パステル・キャンディーは悪魔のささやき',music,'同3曲目。歌の柔らかさと伴奏の輪郭に注目。'),
    link('Synchronicity',music,'同8曲目。フレーズを受け渡す場所を探す。'),
    link('Your Quest is Over',music,'同12曲目。歌の長音と電子音の関係を追う。'),
    link('パニックレーサー005','https://www.youtube.com/watch?v=1QAfvYPAuhc','2005年盤2曲目。進行感の強い例。'),
    link('Go YMCK, Go！','https://www.youtube.com/watch?v=5JVgS9ViwW8','同3曲目。公式MVで音と絵の同期を確認できる。'),
    link('カモン！ スウィングオールスターズ',racing,'同4曲目。一定グリッドに収まらない枝の比較用。'),
    link('ロッケンロールランデブー featuring 高橋名人',racing,'同5曲目。8bitという音色とロックンロールの共存。'),
  ],sources:[link('YMCKによる初作の作品紹介',music,'発売年、ウィスパーボイスとレトロゲームサウンド。'),link('Magical 8bit Plug',plug,'パルス、ノイズ、アルペジエーターの仕様。')],
}
const modal = 'https://open.spotify.com/album/6b08FpNaFFTjc1dJ9DSWfn'
const departure = 'https://www.jvcmusic.co.jp/flyingdog/-/Discography/A010090/VTCL-60638.html'
const freeform = 'https://rophrecordings.bandcamp.com/album/freeform-jazz'
const jazzColumn = {
  sections:history("2000年代半ばの日本では、ジャズの響きを取り入れたヒップホップが、レコードやCDに加えてテレビアニメでも聴かれた。『サムライチャンプルー』のサウンドトラック『departure』には、NujabesとShing02の「battlecry」、Nujabesの器楽曲、fat jonのビートが並ぶ。Nujabesは『Modal Soul』でも、Shing02やCise Starrらのラップを迎えた曲と器楽曲を一枚に収めた。",
    "ドラムが同じ拍を支える上で、ジャズを思わせる和音や短い器楽フレーズを繰り返す。Nujabesの「aruarian dance」ではギターの反復が曲の中心にあり、「battlecry」では同じように反復する伴奏の上でShing02の言葉が動く。fat jonの「ole」も並べて、上で鳴る音の長さや、ビートの上に残る余白を聴き比べたい。",
    "『Modal Soul』にも参加したUyama Hirotoは、後に『freeform jazz』を自身のレーベルから発表した。例えば「Waltz For Real World」では、拍や反復を追いながら、その上で器楽のフレーズがどう展開するかに耳を向けられる。"),
  origins:[link('MCとビートメイカーの共同制作',modal,'Hydeoutの配信盤に参加MCとインスト曲が同居する。')],
  developments:[link('演奏を前に出したフリーフォーム・ジャズ',freeform,'Uyama Hiroto自身のレーベルが後年の制作を解説。')],
  artists:[link('Nujabes／Shing02',departure,'映像音楽とヒップホップの接点。'),link('Uyama Hiroto',freeform,'ビートと器楽演奏を接続する作家。')],
  tracks:[
    link('Nujabes — aruarian dance','https://www.youtube.com/watch?v=XnFOucmKlXA','FlyingDog公式音源。器楽ループの余白を聴く。'),
    link('Nujabes feat. Shing02 — battlecry','https://www.youtube.com/watch?v=fE3tc9-OWA0','同じ作品のラップ入り。声のための空間を比較。'),
    link('Nujabes — reflection eternal','https://www.youtube.com/watch?v=GLGM8fxL020','2005年盤3曲目。鍵盤が歌のように聴こえる区切りを追う。'),
    link('Nujabes feat. Shing02 — Luv (sic.) pt3','https://www.youtube.com/watch?v=uKjQeuCpHM0','同4曲目。ラップと循環する伴奏を聴く。'),
    link('Nujabes feat. Cise Starr, Akin — Feather','https://www.youtube.com/watch?v=0_M2JX-Olv8','同1曲目。MCが替わっても続く拍に注目。'),
    link('Nujabes — Flowers','https://www.youtube.com/watch?v=8vrTQF2i9Wk','同11曲目。短い反復の中の強弱の比較用。'),
    link('fat jon — ole',departure,'「departure」7曲目。Nujabesの器楽曲と上声や低音の長さを比べる。'),
    link('MINMI — 四季ノ唄',departure,'「departure」17曲目。同じ作品の中でラップと歌の乗り方を比べる。'),
    link('Uyama Hiroto — Waltz For Real World','https://rophrecordings.bandcamp.com/track/waltz-for-real-world','後続例。反復と演奏の関係を比較する。'),
  ],sources:[link('FlyingDog・departure',departure,'参加作家と収録作品。'),link('Hydeout配信・Modal Soul',modal,'発売年、収録曲、参加MC。')],
}
const mongol = 'https://www.mongol800.jp/biography'
const gagaga = 'https://www.sonymusic.co.jp/artist/gagagasp/discography/SRCL-6551'
const live = 'https://www.mongol800.jp/25th/'
const punkColumn = {
  sections:history("1990年代末から2000年代初頭、各地のライブハウスで活動したバンドが、身近な言葉を使った日本語のパンクを全国へ届けた。沖縄のMONGOL800は2001年にインディーズで『MESSAGE』を出し、アルバムはオリコン1位になった。神戸のガガガSPはインディーズでの活動を経て、2002年の『卒業アルバム』に先行シングル「卒業」を収めた。",
    "速いギターとドラムの上に、恋や別れなど身近な出来事を、普段の言葉で歌う。「あなたに」は短い言葉と旋律の反復で、一緒に歌える部分がはっきりしている。「卒業」は言葉を畳みかけるところから、語尾を伸ばして歌うところへ移る。どちらも伴奏の速さを保ったまま、歌の長さを変えて曲に区切りをつける。",
    "MONGOL800は沖縄を拠点に全国のフェスへ出演し、自主企画のイベントも開いた。ガガガSPは2003年、地元の神戸市長田区で震災復興を掲げた無料ライブを開催した。地元で生まれた歌が全国の会場に届く一方で、バンドは各地とのつながりも活動に生かした。"),
  origins:[link('ライブハウスと自主制作のパンク',mongol,'沖縄でのライブと自主ツアーの記録。')],
  developments:[link('MONGOL800のライブ活動',live,'周年公演とライブ映像。'),link('ガガガSPの地元での活動','https://www.sonymusic.co.jp/artist/MaedaandIzumiya/profile/','神戸市長田区での2003年の無料ライブに言及。')],
  artists:[link('MONGOL800',mongol,'沖縄から日本語で歌うバンド。'),link('ガガガSP',gagaga,'神戸のバンドによる語り口の強い歌。')],
  tracks:[
    link('MONGOL800 — あなたに','https://www.youtube.com/watch?v=0jFIrBvuuQ0','2001年盤。短い言葉の反復と伴奏の進み方を比べる。'),
    link('MONGOL800 — 小さな恋のうた',live,'公式掲載の2013年ライブ版。声が重なる箇所の比較用。'),
    link('MONGOL800 — ヨロコビノウタ','https://www.youtube.com/watch?v=fc2d42oQygM','2003年のシングル。語尾を伸ばす間のバンドに注目。'),
    link('ガガガSP — 卒業','https://www.youtube.com/watch?v=whJSQRa0ss4','公式ベスト収録。言葉数の多い箇所と伸ばす箇所を比較。'),
    link('ガガガSP — 線香花火',gagaga,'同盤。メロディが動く間のコードの反復を追う。'),
    link('ガガガSP — 晩秋',gagaga,'同盤。歌が拍をまたぐ場所に注目。'),
    link('ガガガSP — 国道二号線',gagaga,'同盤。語りに近い節から長音へ入る流れを比較。'),
    link('ガガガSP — はじめて君としゃべった',gagaga,'同盤。歌い出しの音域と伴奏の速さの対比。'),
  ],sources:[link('MONGOL800公式年譜',mongol,'MESSAGE発売と自主ツアー、テレビCM。'),link('ガガガSPベストアルバム',gagaga,'初期シングルを含む作品案内。')],
}
const kana = 'https://www.sonymusic.co.jp/Music/Info/kananishino/5thyear/sp/2010.html'
const funky = 'https://20062013.funkymonkeybabys.com/discography/album.html'
const uta = 'https://labelgate.com/information/pdf/LAG_Info_100609.pdf'
const popColumn = {
  sections:history("2000年代後半から2010年ごろ、携帯電話でサビなどの一部を選んで聴ける「着うた」や、1曲を通して聴ける「着うたフル」が普及した。2010年の「うたとも」の集計には、西野カナの「会いたくて 会いたくて」などが登場する。「着うた系」は当時の聴かれ方に由来する呼び名で、ここではその時期のミドルテンポの恋愛曲を取り上げる。",
    "短い区間でも、歌の言葉と旋律がひとまとまりで耳に残る。「会いたくて 会いたくて」は題名の言葉を繰り返すサビ、「Best Friend」は歌が高い音へ向かうところが聴きどころ。FUNKY MONKEY BABYSの「Lovin’ Life」も並べると、ラップから音を長く伸ばす歌に移ったときに、サビの始まりがどう伝わるか比べられる。",
    "携帯への配信と並行して、歌は映画やテレビの場面にも使われた。西野カナは2010年に映画主題歌の「if」とドラマ挿入歌の「君って」を発表。同じ歌い手の曲でも、繰り返しでサビを覚えさせる曲と、映像に合わせて長いフレーズを聴かせる曲を比べられる。"),
  origins:[link('携帯配信とラブソング',uta,'配信事業者による当時の再生動向。'),link('着うたフルの恋歌メドレー','https://dreamusic.co.jp/artist/funky-monkey-babys/6087.html','FUNKY MONKEY BABYSの配信企画。')],
  developments:[link('映像作品のミドルバラード',kana,'「if」「君って」のタイアップと編成。')],
  artists:[link('西野カナ／GIORGIO CANCEMI',kana,'歌い手と作編曲者の組み合わせ。'),link('FUNKY MONKEY BABYS',funky,'男性グループの歌とラップ側の比較対象。')],
  tracks:[
    link('西野カナ — Best Friend','https://www.youtube.com/watch?v=sWjPNmFYRNA','2010年2月シングル。跳ね上がる歌の一音と語尾を比較。'),
    link('西野カナ — 会いたくて 会いたくて',kana,'同年5月。タイトルの言葉を反復するサビに注目。'),
    link('西野カナ — if','https://www.youtube.com/watch?v=MAn9ni-drZw','同年8月。クワイアを含む広がりの比較。'),
    link('西野カナ — 君って','https://www.youtube.com/watch?v=C_c52zHbHm8','同年11月。公式のショート版で、長く歌えるテンポを聴く。'),
    link('FUNKY MONKEY BABYS — 告白','https://www.youtube.com/watch?v=G8jNLth8gP0','2008年シングル。複数の声とサビのまとまり。'),
    link('FUNKY MONKEY BABYS — 桜','https://www.youtube.com/watch?v=ad04TXlA52Y','公式作品集。メロディの反復を男性グループの曲で比較。'),
    link('FUNKY MONKEY BABYS — Lovin’ Life','https://www.youtube.com/watch?v=rdf45-QF-Vw','同作品集。ラップと歌の切り替わりに注目。'),
    link('FUNKY MONKEY BABYS — もう君がいない',funky,'同作品集。恋歌メドレーにも採られた曲。'),
  ],sources:[link('レーベルゲート・2010年6月発表',uta,'携帯電話での再生に基づく調査。'),link('西野カナ2010年の作品',kana,'発売日、制作陣、映像作品との関係。')],
}
export const styles = [
  {...jcore,column:jcoreColumn},{...chip,column:chipColumn},{...jazz,column:jazzColumn},
  {...punk,column:punkColumn},{...pop,column:popColumn},
]
