// Original eight-bar sketches. Melody rhythm is written in quarter-note beats;
// negative values leave silence. Bass and drum positions use eighth-note pulses.
/** @type {Record<string,[number,number[]]>} */
const harmony = {
  C:[36,[55,60,64]], Cmaj7:[36,[59,64,67,72]], Dm7:[38,[57,60,62,65]],
  G:[43,[55,59,62]], G7:[43,[59,62,65,67]], Em:[40,[55,59,64]], Em7:[40,[55,59,62,64]],
  Am:[45,[57,60,64]], Am7:[45,[55,57,60,64]], F:[41,[57,60,65]], Fmaj7:[41,[57,60,64,65]],
  E:[40,[56,59,64]], E7:[40,[56,59,62,64]], Dm:[38,[57,62,65]],
  Cm:[36,[55,60,63]], Ab:[44,[56,60,63]], Eb:[39,[55,58,63]], Bb:[46,[58,62,65]],
  Gm:[43,[55,58,62]], Fm:[41,[56,60,65]],
}

/** @param {number[]} durations @param {number[]} pitches @param {number} gate
 * @returns {import('./lab-phrase-arrange.js').Note[]} */
function phrase(durations, pitches, gate) {
  let beat = 0, index = 0
  /** @type {import('./lab-phrase-arrange.js').Note[]} */
  const notes = []
  for (const duration of durations) {
    if (duration > 0) {
      notes.push([beat,pitches[index++],duration * gate,false,beat % 1 === 0 ? .89 : .73])
    }
    beat += Math.abs(duration)
  }
  return notes
}

/** @param {string} label @param {string} url @param {string} description */
function link(label,url,description) { return {label,url,description} }

/** @param {string[]} bodies @param {ReturnType<typeof link>[]} origins
 * @param {ReturnType<typeof link>[]} developments @param {ReturnType<typeof link>[]} artists
 * @param {ReturnType<typeof link>[]} tracks */
function column(bodies,origins,developments,artists,tracks) {
  return {
    sections:['生まれた時代背景','このジャンルの特徴','その後の発展'].map((title,i)=>({title,body:bodies[i]})),
    origins, developments, artists, tracks, sources:[origins[0], ...developments],
  }
}

const perfume = 'https://www.perfume-web.jp/profile/'
const capsule = 'https://www.yamahamusic.co.jp/s/ymc/discography/106?ima=0000&link=ROBO004'
const house = 'https://www.universal-music.co.jp/daishidance/biography/'
const matsuri = 'https://matsuridigital.bandcamp.com/album/goa-trance-forever-vol-1-compiled-by-tsuyoshi-suzuki'
const samsara = 'https://matsuridigital.bandcamp.com/track/samsara'
const ayu = 'https://avex.jp/ayu/discography/detail.php?id=1003345'
const elt = 'https://avex.jp/elt/discography/detail.php?id=1002330'
const ayu2 = 'https://www.avex.jp/ayu/news/detail.php?id=1095214'
const hime = 'https://www.dancemania-ex.com/dancemania/tocp64288.html'
const hime3 = 'https://www.dancemania-ex.com/dancemania/tocp64350.html'
const genki = 'https://linkco.re/xSMPMptq?lang=ja'

const technoColumn = column([
  '2000年代半ば、中田ヤスタカはcapsuleでクラブ向けのエレクトロを制作しながら、Perfumeの楽曲も手掛けていた。capsuleの『FRUITS CLiPPER』（2006年）にはフィルター・ハウスやエレクトロ・ディスコの要素が入り、Perfumeは「ポリリズム」（2007年）で広く知られるようになった。クラブで使われていた電子音や反復が、歌と振付を伴うポップスにも届いた時期だ。',
  'この時期のPerfumeでは、加工した声がシンセやドラムと同じように、曲のリズムを形作る。「チョコレイト・ディスコ」では題名を歌う短いフレーズの反復を、「ポリリズム」では声の繰り返しと伴奏の拍がずれて重なる間奏を聴くと、その使い方が分かる。「マカロニ」では歌を伸ばす余地があり、同じ作り手でも曲によって声と伴奏の密度が変わる。',
  'Perfumeは電子音と振付を組み合わせたステージを続け、2019年にCoachella、2023年にPrimavera Soundに出演した。短い歌の反復や機械的なビートは、会場では三人のそろった動きと一緒に楽しむものにもなった。',
], [link('capsuleのクラブ・ポップ',capsule,'ヤマハの『FRUITS CLiPPER』作品資料。')], [link('フェスでのステージ表現',perfume,'Perfumeの活動歴。')],
[link('Perfume',perfume,'歌とダンスを一体化した3人組。'),link('capsule',capsule,'中田ヤスタカとこしじまとしこの制作。')],
[link('ポリリズム','https://www.youtube.com/watch?v=KbiSxunJatM','公式MV。歌が止まっても残る拍を追う。'),link('ポリリズム（Original Instrumental）','https://www.youtube.com/watch?v=FTAlakZIxTo','シングル収録のインスト版。歌の位置を思い浮かべて伴奏を聴く。'),link('チョコレイト・ディスコ','https://www.youtube.com/watch?v=1WTy2yqKI4w','『GAME』5曲目。題名を歌う短句の反復が手掛かり。'),link('GAME','https://www.youtube.com/watch?v=aGLoLSG4PrI','3曲目。歌とシンセの前後関係を比較。'),link('マカロニ','https://www.youtube.com/watch?v=seESL1hsPas','6曲目。歌の長さと伴奏の空き方を比べる対照例。'),link('capsule — jelly (album-edit)',capsule,'『FRUITS CLiPPER』3曲目。声の反復とフィルターのかかった伴奏を聴く。')])

const houseColumn = column([
  '2000年代の日本では、クラブでDJをする作り手が、フロアで使う曲をアルバムとしても発表していた。札幌のPRECIOUS HALLで長時間のセットを続けたDAISHI DANCEは、2006年に『the P.I.A.N.O. set』を発表。ピアノとストリングスを中心に据えたハウスを作った。同時期には東京のSTUDIO APARTMENTも「Flight」でMonique Binghamを迎えており、国内のハウスには歌を前に出す作り方もあった。',
  'ピアノハウスでは、キックが毎拍の頭を支え、その上でピアノが旋律や和音を受け持つ。和音を短く打つと拍の間にアクセントが生まれ、伸ばせば歌の下で響きが残る。「LOVE, TRUST, BELIEVE」ではLori Fineの歌が伸びるところで鍵盤がどう動くか、「P.I.A.N.O.」ではピアノそのものが旋律を担うところに耳を向けたい。',
  'DAISHI DANCEは『theジブリset』で映画音楽をハウスに編曲し、2010年には→Pia-no-jaC←と『PIANO project.』を発表した。2012年にはビートを外したピアノ作品集も出している。四つ打ちの中で聴かせていたピアノを、別の編成や聴き方へ広げた例だ。',
], [link('札幌のハウス・パーティー',house,'活動拠点とロングセットの記録。')], [link('PIANO project. とビートレス作品',house,'2010年以降の共同制作と作品歴。')],
[link('DAISHI DANCE',house,'ピアノやストリングスを中心に置くDJ・作り手。')],
[link('LOVE, TRUST, BELIEVE','https://www.youtube.com/watch?v=QBALXIVaUlc','公式配信。Lori Fineの声が伸びる所の伴奏に注目。'),link('LET LIFE LOOSE (Re-Edit)','https://www.youtube.com/watch?v=oAtKXC898fs','公式配信。歌と鍵盤のフレーズの長さを比べる。'),link('MOON GARDEN','https://www.youtube.com/watch?v=y8N9b2lVfV8','公式配信。インストで旋律を担う音色を追う。'),link('DAISHI DANCE — P.I.A.N.O.','https://www.youtube.com/watch?v=Wjs-RKFo18Y','ピアノの旋律と四つ打ちの役割を聴き比べる。'),link('STUDIO APARTMENT feat. Monique Bingham — Flight','https://www.studioapartment.jp/posts/487001/','2004年の『WORLD LINE』収録。歌を前に出した同時期の国内ハウスの比較例。')])

const psyColumn = column([
  '1990年代のゴアトランスは、インドのゴアに由来するパーティー文化と、各国のDJや制作者の活動を通じて広がった。日本出身のTsuyoshi Suzukiはロンドンで活動した時期にPranaの曲を制作している。Matsuri DigitalのコンピレーションにはPranaのほか、The Infinity ProjectやTotal Eclipseも収録されており、国をまたいだ当時の音を聴き比べられる。',
  '一定のキックと低音を土台に、短いシンセの音型を重ね、音色や入る位置を少しずつ変えて展開を作る。「Geomantik」では繰り返す音型の下で低音がどう続くか、「Noises from the Darkness」ではリズムの奥でどんな音が出入りするかを聴きたい。試奏は、各拍の頭にキックを置き、残る三つの16分音符を短いベースで刻むサイケデリックトランスの一例。',
  'ゴア期の録音は、後の制作者にも素材として受け継がれた。2021年の「Samsara」では、Tsuyoshi Suzukiが90年代のPranaの音をサンプリングし、イスラエルのSkizologicが編曲を加えた。Matsuri Digitalは、日本の制作者による「Nu Goa from Japan」シリーズも発表している。',
], [link('90年代のゴア・トランス',matsuri,'Tsuyoshi Suzuki選曲の8曲。'),link('Pranaのロンドン時代','https://matsuridigital.bandcamp.com/album/solar-plexus-ep','1994年の制作素材を使った再制作盤の解説。')], [link('ゴアと現行プロダクションの接点',samsara,'PranaとSkizologicによる共作。')],
[link('Tsuyoshi Suzuki / Prana',matsuri,'選曲者で、Prana名義でも参加。'),link('Skizologic',samsara,'後年の共作を通じて音作りの変化を辿る。')],
[link('Prana — Geomantik','https://matsuridigital.bandcamp.com/track/geomantik-original-mix','1曲目。短い音型が続く間の低域を追う。'),link('The Infinity Project — Noises from the Darkness','https://matsuridigital.bandcamp.com/track/noises-from-the-darkness-original-mix','2曲目。空間を使う音とリズムの役割を比べる。'),link('Prana — Scarab','https://matsuridigital.bandcamp.com/track/scarab-original-mix','6曲目。上声の入り替わりを聴く。'),link('Total Eclipse — Aliens','https://matsuridigital.bandcamp.com/track/aliens-original-mix','7曲目。別の制作陣による対照例。')])

const cyberColumn = column([
  '2000年代初頭、avexは日本の歌手の既発曲をトランスに編曲したCDをCyber TRANCEの名で発売した。2001年の浜崎あゆみ盤にはSvenson & GielenやSystem F、2002年のEvery Little Thing盤にはAirwaveらが参加した。親しみのあるJ-POPの歌を入口に、海外の制作者によるクラブ向けの編曲をCDで聴けた。',
  '歌の旋律を残しながら、四つ打ちやシンセを加え、伴奏の出し入れで盛り上がりを作る。「Depend on you」のSvenson & Gielen版では、歌が伸びる間にキックやシンセがどこで入るかを聴きたい。「kanariya」とEvery Little Thingの「For the moment」はどちらもSystem Fの編曲なので、原曲が変わると歌とシンセの分担がどう変わるか比べられる。',
  '海外の制作者との仕事は既発曲のリミックスから新曲にも広がった。浜崎あゆみの「Connected」では、System F名義でも活動したFerry Corstenが作曲・編曲を担当した。',
], [link('欧州トランスと国内歌もの',ayu,'2001年盤の原曲と制作陣。')], [link('共同制作曲 Connected',ayu2,'avexによる制作クレジットと作品の由来。')],
[link('浜崎あゆみ / Ferry Corsten',ayu2,'歌手とSystem F名義でも活動する制作者。'),link('Every Little Thing',elt,'2002年のCyber TRANCE盤。')],
[link('Depend on you (Svenson & Gielen Mix)','https://www.youtube.com/watch?v=6yqDQZ0KXeY','1曲目。旋律とキックが重なる瞬間を聴く。'),link('kanariya (system F remix)','https://www.youtube.com/watch?v=bWjHhRpPpr8','10曲目。シンセの持続と歌の間を比較。'),link('fragile (Airwave remix)','https://www.youtube.com/watch?v=2uKY7fzeNoM','3曲目。別の作家による空間の取り方。'),link('For the moment (system F remix)','https://www.youtube.com/watch?v=cTGahPBaBrQ','10曲目。作り手が同じで原曲の歌手が異なる比較例。')])

const himeColumn = column([
  '2006年、東芝EMIからコンピレーションCD『姫トランス』が出た。『吉宗』のサウンドトラック曲、日本の歌い手TSUKASA、海外のダンス・ポップを歌うSmile.dkやMe & Myが同じ盤に並ぶ。「姫トラ」は、出自の異なる曲を日本のリスナーが一枚のCDで聴く入口になった。',
  'この盤で聴き比べたいのは、速い四つ打ちの上でも口ずさめる歌の作り方。「In My Heart」のHEAVENS WiRE版では伸ばす歌と伴奏の刻みを、「Butterfly」のDELACTION版では短いサビの反復を聴く。同じようにビートが進んでいても、歌が音を伸ばすか短い言葉を重ねるかで、サビの勢いは変わる。',
  '後年の同人クラブ音楽にも、歌を前に出したトランスのコンピレーションがある。DJ Genkiの『PRINCESS OF TRANCE #02』にはNhatoやyukaccoらが参加した。2006年の企画盤と並べると、歌の旋律を速いビートに乗せる発想を、別の作り手がどう使ったか聴き比べられる。',
], [link('東芝EMIの2006年盤『姫トランス』','https://ndlsearch.ndl.go.jp/books/R100000002-I000008133195','国立国会図書館の書誌。発売元・年・収録曲を確認できる。')], [link('同人クラブ音楽での新作',genki,'DJ Genkiの2018年コンピレーション。')],
[link('TSUKASA / HEAVENS WiRE',hime,'初期盤に参加した歌い手と制作者。'),link('4 SKIPS',hime3,'姫トランス3の収録アーティスト。')],
[link('TSUKASA — In My Heart (HEAVENS WiRE Remix)',hime,'歌の長音の前後で伴奏が空ける隙間を聴く。'),link('Smile.dk — Butterfly (Delaction Remix)',hime,'フックの反復を比べる対照曲。'),link('TSUKASA — Prologue (SPACEY vs. garamonn Remix)',hime3,'シリーズ3。歌の呼吸とキックの関係を比較。')])

/** @template T @param {T[]} cells */
const eightBars = cells => Array.from({length:8}, (_,bar)=>cells[bar % cells.length])
/** @param {string} id @param {string} label @param {string} sequence */
const variant = (id,label,sequence) => ({id,label,chords:sequence.split(' ')})
/** @param {number[]} durations @param {string} label */
const motif = (durations,label) => ({durations,label,tieBefore:false})
/** @param {string} voice @param {string} backing @param {string} bass @param {string} drums */
const palette = (voice,backing,bass,drums) => ({voice,backing,bass,drums,drumFeel:'straight',backingFeel:'straight',bassFeel:'straight'})

const quarterKicks = [0,2,4,6]
const allEighths = [0,1,2,3,4,5,6,7]
const offHats = [1,3,5,7]
const technoRhythm = [.5,.25,.25,-.5,.5,.5,-.5,1]
const houseRhythm = [-.5,.5,1.5,.5,1]
const psyRhythm = [.25,.25,-.25,.25,.5,.25,.25,-.5,.25,.25,.5,-.5]
const cyberRhythm = [1.5,.5,1,1]
const himeRhythm = [.5,.5,1.5,-.5,.5,.5]

const techno = {
  id:'techno-pop-revival', title:'テクノポップ・リバイバル（中田ヤスタカ系）', column:technoColumn,
  progression:'F G Em Am F G C C', bpm:128,
  variants:[variant('lift','上昇するサビ','Dm G Em Am F G C C'),variant('loop','短調のループ','Am F C G Am F G G')],
  voices:palette('lead-pulse','pulse-stack','synth','electronic'),
  improv:/** @type {const} */ ({scale:'c-major',count:6,timing:'straight'}),
  motifs:[motif([.5,.25,.25,-.5,.5],'短い同音反復'),motif([.5,-.5,1],'休んで伸ばす')],
  melody:[
    phrase(technoRhythm,[76,76,76,77,79,77],.78), phrase(technoRhythm,[74,74,74,76,79,74],.78),
    phrase([1,.5,.5,-.5,.5,1],[76,79,81,79,76],.84), phrase([1.5,.5,.5,.5,-1],[72,74,76,76],.86),
    phrase(technoRhythm,[77,77,77,79,81,79],.78), phrase(technoRhythm,[79,79,79,81,83,79],.78),
    phrase([1,.5,.5,-.5,.5,1],[84,83,81,79,76],.84), phrase([1.5,.5,.5,.5,-1],[74,72,72,72],.86),
  ],
  backingByBar:[
    [[.75,.15,.6],[1.5,.22,.73],[2.75,.14,.59],[3.5,.22,.7]],
    [[0,.35,.73],[1.5,.21,.7],[2.25,.15,.57],[3.5,.23,.74]],
    [[.75,.13,.57],[1.5,.23,.72],[2.75,.14,.59],[3.5,.24,.72]],
    [[0,.31,.69],[1.5,.19,.68],[2.5,.22,.61]],
    [[1.25,.14,.68,1],[1.75,.18,.76],[2.75,.14,.64],[3.5,.22,.74]],
    [[0,.18,.8],[.75,.14,.59,2],[1.5,.22,.73],[3.5,.22,.7]],
    [[.5,.26,.68],[1.5,.22,.73],[2.75,.14,.61],[3.5,.23,.72]],
    [[0,.38,.75],[1.5,.21,.7],[2.5,.25,.68]],
  ],
  bassByBar:eightBars([
    [[0,0,.30,.9],[1.5,12,.15,.56],[3,0,.42,.78],[4,0,.30,.88],[5.5,7,.15,.62],[7,12,.23,.7]],
    [[0,0,.3,.9],[1.5,12,.15,.58],[3,7,.28,.78],[4,0,.35,.85],[6,0,.26,.74],[7,7,.18,.6]],
    [[0,0,.31,.89],[1.5,12,.16,.59],[3,0,.4,.77],[4,0,.33,.88],[5.5,7,.14,.62],[7,12,.21,.69]],
    [[0,0,.32,.9],[1.5,12,.16,.58],[3,7,.28,.78],[4,0,.35,.85],[5.5,7,.18,.63]],
  ]),
  kicksByBar:eightBars([quarterKicks]),snaresByBar:eightBars([[2,6]]),hatsByBar:eightBars([allEighths]),openHatsByBar:eightBars([[],[7]]),
}

const pianoHouse = {
  id:'japanese-piano-house',title:'ジャパニーズ・ハウス（ピアノハウス）',column:houseColumn,
  progression:'Fmaj7 Em7 Am7 Am7 Dm7 G7 Cmaj7 Cmaj7', bpm:126,
  variants:[variant('minor','短調から広げる','Am7 Em7 Fmaj7 G7 Am7 Em7 Dm7 G7'),variant('turn','ツーファイブの帰着','Dm7 G7 Cmaj7 Am7 Fmaj7 Em7 Dm7 G7')],
  voices:palette('lead-glass','salamander','synth','house-core'),
  improv:/** @type {const} */ ({scale:'c-pentatonic',count:4,timing:'offbeat'}),
  motifs:[motif([-.5,.5,1],'裏から歌い出す'),motif([1.5,.5],'長音と拾い')],
  melody:[
    phrase(houseRhythm,[76,79,77,76],.94),phrase([1.5,.5,-.5,.5,1],[74,71,74,76],.96),
    phrase(houseRhythm,[76,81,79,76],.94),phrase([2,-1,.5,.5],[72,72,74],.96),
    phrase(houseRhythm,[77,81,79,77],.94),phrase([1.5,.5,-.5,.5,1],[74,77,79,83],.96),
    phrase([2,.5,.5,1],[84,83,79,76],.96),phrase([1.5,.5,1,-1],[74,72,72],.96),
  ],
  backingByBar:[
    [[0,.45,.85],[.75,.19,.66],[1.5,.51,.82],[2.75,.2,.72],[3.5,.32,.78]],
    [[.5,.74,.78],[1.75,.23,.68],[2.5,1.18,.8]],[[0,.47,.84],[1.5,.49,.79],[2.75,.27,.7],[3.5,.35,.76]],
    [[.5,1.4,.85],[2.5,.78,.75],[3.75,.16,.66]],[[0,.51,.83],[.75,.19,.61],[1.5,.57,.77],[3.5,.35,.72]],
    [[.5,.76,.73],[1.75,.24,.66],[2.5,1.12,.8]],[[.5,.43,.78],[1.5,.38,.68],[2.75,.24,.72],[3.5,.32,.74]],
    [[0,1.28,.83],[1.75,.22,.64],[2.5,.71,.74],[3.5,.42,.61]],
  ],
  bassByBar:eightBars([[[0,0,.74,.85],[2.5,7,.36,.64],[4,12,.55,.79],[5.5,7,.3,.64],[7,0,.34,.7]],
    [[0,0,1.12,.84],[3,7,.39,.67],[4.5,12,.63,.78],[6.5,7,.45,.68]]]),
  kicksByBar:eightBars([quarterKicks]),snaresByBar:eightBars([[2,6]]),hatsByBar:eightBars([offHats]),openHatsByBar:eightBars([[3,7],[1,5,7]]),
}

const rollingBass = [0,1,2,3].flatMap(beat => [[beat*2+.5,0,.14,.64],[beat*2+1,0,.19,.86],[beat*2+1.5,0,.13,.73]])
const psy = {
  id:'psychedelic-trance',title:'サイケデリックトランス',column:psyColumn,
  progression:'Am Am Am Am F Am E Am',bpm:144,
  variants:[variant('pedal','主音のペダル','Am Am Am Am Am Am E Am'),variant('minor','短調の対比','Am Am F Am Dm Am E Am')],
  voices:palette('lead-supersaw','akwf','synth','house-core'),
  improv:/** @type {const} */ ({scale:'a-minor',count:8,timing:'straight'}),
  motifs:[motif([.25,.25,-.25,.25,.5,.25,.25],'16分の切れ目'),motif([-.5,.25,.25,.5,-.5],'裏の三音')],
  melody:[
    phrase(psyRhythm,[69,70,69,76,74,72,71,70,69],.69),phrase(psyRhythm,[69,70,69,76,74,72,71,74,72],.69),
    phrase(psyRhythm,[76,77,76,81,79,76,74,72,69],.66),phrase([.5,.25,.25,-1,.5,.5,-1],[76,74,72,70,69],.72),
    phrase(psyRhythm,[77,76,77,81,79,77,76,72,69],.74),phrase(psyRhythm,[76,77,76,81,79,76,74,72,71],.74),
    phrase(psyRhythm,[71,72,71,80,76,74,72,71,68],.74),phrase([.5,.25,.25,.5,-.5,.5,.5,-1],[69,72,71,69,70,69],.70),
  ],
  backingByBar:[
    [[.75,.13,.45,2],[2.25,.14,.51,1]],[[1.25,.13,.48,1],[2.75,.13,.53,2],[3.5,.12,.5,0]],
    [[1.75,.14,.52,1],[2.25,.12,.55,2],[3.75,.15,.5,0]],[[.75,.13,.47,2],[1.75,.16,.52,1]],
    [[0,.48,.57,1],[1.5,.14,.48,2],[2.75,.13,.5,0]],[[1.25,.13,.5,1],[2.75,.13,.55,2],[3.5,.13,.48,0]],
    [[.75,.14,.5,0],[1.75,.16,.55,2]],[[.75,.13,.49,2],[2.25,.15,.51,1]],
  ],
  bassByBar:eightBars([rollingBass,rollingBass,rollingBass,rollingBass.slice(0,10)]),
  kicksByBar:eightBars([quarterKicks]),snaresByBar:eightBars([[2,6]]),
  hatsByBar:[offHats,[1,3,5,6.5,7,7.5],offHats,[1,3,5,6.5],offHats,[1,3,5,6.5,7,7.5],[1,3,5],[1,3,5,7]],
  openHatsByBar:eightBars([[],[5]]),
}

const risingArp = [0,.5,1,1.5,2,2.5,3,3.5].map((beat,i)=>[beat,.32,i%2 ? .52:.65,[0,1,2,1][i%4]])
const offBass = offHats.map(pulse=>[pulse,0,.31])
const cyber = {
  id:'cyber-trance',title:'サイバートランス',column:cyberColumn,
  progression:'Cm Ab Eb Bb Cm Ab Fm G',bpm:138,
  variants:[variant('anthem','長調側へ開く','Eb Bb Cm Ab Eb Bb Ab Bb'),variant('suspense','短調で折り返す','Cm Ab Fm G Cm Bb Ab G')],
  voices:palette('lead-supersaw','akwf','synth','house-core'),
  improv:/** @type {const} */ ({scale:'c-minor',count:4,timing:'straight'}),
  motifs:[motif([1.5,.5],'長く呼んで拾う'),motif([1,1],'四分の応答')],
  melody:[
    phrase(cyberRhythm,[75,74,72,67],.97),phrase([2,1,.5,.5],[68,72,75,77],.96),
    phrase(cyberRhythm,[79,77,75,74],.97),phrase([2.5,.5,1],[77,75,74],.97),
    phrase(cyberRhythm,[84,82,79,75],.97),phrase([2,1,.5,.5],[80,79,77,75],.96),
    phrase(cyberRhythm,[77,79,80,77],.97),phrase([2,.5,.5,1],[79,77,74,71],.95),
  ],
  backingByBar:[risingArp,risingArp,risingArp,risingArp.slice(0,4),
    risingArp.slice(1),risingArp.map(([beat,gate,level,tone])=>[beat,gate,level,2-tone]),risingArp,risingArp.slice(0,7)],
  bassByBar:[offBass,offBass,offBass,offBass.slice(0,2),offBass,offBass,offBass,[...offBass.slice(0,3),[7,4,.24,.72]]],
  kicksByBar:[quarterKicks,quarterKicks,quarterKicks,[0,2],quarterKicks,quarterKicks,quarterKicks,quarterKicks],
  snaresByBar:eightBars([[2,6],[2,6],[2,6],[2,6,6.5,7,7.5]]),hatsByBar:eightBars([offHats]),openHatsByBar:eightBars([[3,7]]),
}

const himeStyle = {
  id:'hime-trance',title:'姫トラ（ギャルトランス）',column:himeColumn,
  progression:'F G Em Am F G C C',bpm:148,
  variants:[variant('happy','明るいサビ','C G Am F C G F G'),variant('bittersweet','せつない歌い出し','Am F G Em F G Em Am')],
  voices:palette('lead-pulse','akwf','synth','electronic'),
  improv:/** @type {const} */ ({scale:'c-major',count:5,timing:'straight'}),
  motifs:[motif([.5,.5,1],'歌の頭の八分ふたつ'),motif([-1,.5,.5],'返事の二音')],
  melody:[
    phrase(himeRhythm,[77,79,81,79,77],.90),phrase(himeRhythm,[79,81,83,81,79],.90),
    phrase([.5,.5,1,.5,.5,1],[79,77,76,74,76,79],.9),phrase([2,-1,.5,.5],[81,76,79],.95),
    phrase(himeRhythm,[81,83,84,81,79],.90),phrase(himeRhythm,[79,81,83,86,83],.90),
    phrase([1.5,.5,.5,.5,1],[84,83,81,79,76],.94),phrase([2,-.5,.5,.5,-.5],[72,76,79],.94),
  ],
  backingByBar:[
    [[.5,.19,.64],[1.5,.20,.71],[2.5,.34,.81]],[[.5,.2,.65],[1.5,.2,.68],[2.5,.18,.8],[2.75,.15,.6]],
    [[.5,.20,.69],[1.5,.20,.76],[2.5,.20,.71],[3.5,.20,.75]],[[0,1.1,.79],[2,.26,.82],[2.5,.26,.73]],
    [[1.5,.21,.72],[2.5,.32,.78],[3.5,.2,.68]],[[.5,.2,.65],[1.5,.2,.71],[2.5,.16,.78],[2.75,.16,.65]],
    [[.5,.21,.65],[1.5,.2,.72],[2.5,.22,.69],[3.5,.2,.75]],[[0,1.21,.77],[2,.24,.71],[2.5,.19,.65]],
  ],
  bassByBar:eightBars([offBass,offBass,offBass,[[1,0,.3],[3,0,.3],[5,7,.25],[7,12,.24]]]),
  kicksByBar:eightBars([quarterKicks]),snaresByBar:eightBars([[2,6],[2,6],[2,6],[2,6,7,7.5]]),hatsByBar:eightBars([allEighths]),openHatsByBar:eightBars([[1,5],[3,7]]),
}

export const styles = [techno,pianoHouse,psy,cyber,himeStyle].map(style => {
  const chords = style.progression.split(' ')
  return {
    ...style,chords,
    pattern:{
      label:style.title,bpm:style.bpm,melody:style.melody,
      chords:chords.map(symbol=>harmony[symbol][1]),roots:chords.map(symbol=>harmony[symbol][0]),
      backing:style.backingByBar[0],backingByBar:style.backingByBar,
      bass:style.bassByBar[0],bassByBar:style.bassByBar,
      kicks:quarterKicks,snares:[2,6],kicksByBar:style.kicksByBar,snaresByBar:style.snaresByBar,
      hatsByBar:style.hatsByBar,openHatsByBar:style.openHatsByBar,
    },
  }
})
