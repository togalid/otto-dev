import { vocalStudy } from './vocal-j-rnb-chorus.js'
import {study, voices, motif} from './research-study.js'
// Original eight-bar studies. Melody and key positions are in beats. Bass and drum
// positions are in eighth-note pulses. All gates are in beats.
/** @typedef {{label:string,url:string,description:string}} Link */
/** @param {string} label @param {string} url @param {string} description @returns {Link} */
const link = (label,url,description) => ({label,url,description})
/** @param {string[]} text @param {Link[]} tracks @param {Link[]} origins @param {Link[]} developments @param {Link[]} artists */
function column(text, tracks, origins, developments, artists) {
  const titles = ['生まれた時代背景','このジャンルの特徴','その後の発展']
  return {sections:text.map((body,i) => ({title:titles[i],body})),tracks,origins,developments,artists,sources:[...origins,...developments,...artists]}
}

const automatic = 'https://www.utadahikaru.jp/music/shcx__bss1z/'
const firstLove = 'https://www.utadahikaru.jp/music/s3wh8daae6q/'
const utada = 'https://www.utadahikaru.jp/profile/'
const distance = 'https://www.utadahikaru.jp/music/coyf5s9wpw9c/'
const smooth = 'https://www.sonymusic.co.jp/Music/Info/smooth/sm01/main.html'
const gospellers = 'https://www.sonymusic.co.jp/artist/Gospellers/profile/'
const gospellersClips = 'https://www.sonymusic.co.jp/Music/Info/TheGospellers/disco/v03.html'
const chemistry = 'https://www.sonymusic.co.jp/Music/Info/Chemistry/bio_old/'
const chemistryNotes = 'https://www.sonymusic.co.jp/Music/Info/Chemistry/2ndalbum/notes.html'
const kiss = 'https://www.sonymusic.co.jp/Music/Arch/DF/KenHirai/download/d5.html'
const again = 'https://www.youtube.com/watch?v=RNBiaZbFGII'
const ukg = 'https://www.bonafidemag.com/dj-ez-interview/'
const ayu = 'https://avexnet.jp/column/1000038'
const whatever = 'https://avex.jp/ayu/discography/detail.php?id=1003282'
const globe = 'https://avex.jp/globe/profile/'
const ayuTrance = 'https://avex.jp/ayu/discography/detail.php?id=1003345'
const ayuEuro = 'https://avex.jp/ayu/discography/detail.php?id=1003346'
const maxEuro = 'https://avex.jp/max/discography/detail.php?id=1000377'

const earlyKeys = [[0,1.27,.71],[1.75,.33,.53],[2.75,.67,.64]]
const lateKeys = [[.5,1.15,.69],[2,.35,.6],[3.25,.31,.49]]
const late90sShaker = Array.from({length:8}, () => [0,1,2,3,4,5,6,7].map(p => ({pulse:p, sound:'shaker', velocity:p % 2 ? .24 : .42, duration:.05})))
const late90sBase = study({
  id:'late-90s-j-rnb',title:'J-R&B',bpm:94,
  chords:['Am9','Fmaj9','Cmaj9','G7','Am9','Dm9','Fmaj9','G7'],
  variants:[['明るい循環','Cmaj9 Am9 Dm9 G7 Cmaj9 Am9 Fmaj9 G7'],['短調に寄せる','Am9 Am7 Dm9 E7 Am9 Fmaj7 Dm9 E7']],
  voices:voices('lead-round','electric','electric','electronic'),
  improv:{scale:'c-major',count:5,timing:'offbeat'},
  motifs:[motif('8分休符・8分・4分',[-.5,.5,1]),motif('付点4分・8分',[1.5,.5])],
  backing:[earlyKeys,lateKeys,earlyKeys,lateKeys.slice(0,2),earlyKeys,lateKeys,[[0,1.43,.71],[1.75,.24,.57,3],[2.75,.62,.65]],[[.5,1.15,.67],[2,.4,.58],[3.25,.3,.48,2]]],
  bass:[
    [[0,0,.7],[2.5,0,.43],[5,7,.47],[7,12,.26]],[[0,0,1.05],[3.5,7,.38],[6,0,.54]],
    [[0,0,.7],[2.5,0,.43],[5,7,.47],[7,12,.26]],[[0,0,.7],[3,7,.43],[5.5,0,.62]],
    [[0,0,.7],[2.5,0,.43],[5,7,.47],[7,12,.26]],[[0,0,1.15],[3,0,1.52,.74]],
    [[0,0,.7],[2.5,0,.43],[5,7,.47],[7,12,.26]],[[0,0,.7],[3,7,.43],[5.5,0,.62]],
  ],
  kicks:[[0,2.5,5],[0,3,5.5]],
  hats:[[0,1,2,3.5,4,5,6,7.5],[0,1,2,3,4.5,5,6,7]],openHats:[[7.5],[]],
  percussion:late90sShaker,
  score:[
    [[.5,72,.36,.75],[1,76,.68,.85],[1.75,74,.18,.55],[2,72,.76,.78],[3.25,69,.4,.65]],
    [[.25,69,.37],[.75,72,.44],[1.5,76,1.08],[3,74,.31],[3.5,72,.35]],
    [[0,71,.72],[1,74,.45],[1.5,76,.68],[2.75,79,.4],[3.25,76,.55]],
    [[.5,77,.58],[1.25,74,.32],[1.75,71,1.05],[3.5,69,.36]],
    [[.5,72,.33],[1,76,.58],[1.75,79,.20],[2,81,.89],[3.25,79,.48]],
    [[.25,77,.41,.82],[.75,76,.39,.67],[1.5,74,.91,.78],[3,72,.29,.64],[3.5,69,.28,.6]],
    [[0,72,.62],[1,76,.39],[1.5,79,1.30],[3,76,.34]],
    [[.5,74,.54],[1.25,71,.34],[1.75,67,1.23],[3.5,69,.35]],
  ],
  column:column([
    '1998年末に宇多田ヒカルが「Automatic / time will tell」でデビューし、翌年に『First Love』を発表した。90年代後半には、打ち込みのビートやソウルに由来する歌い回しを取り入れた日本語の歌が、シングルやアルバムのヒットを通じて広く聴かれるようになった。ここではその広がりを、宇多田ヒカルのデビュー期と、同時期のDOUBLEを入り口にたどる。',
    '「Automatic」で聴きたいのは、同じビートが続く中で、歌い出しや言葉の区切りが拍の前後を行き来するところ。細かい音を続けたあとに一音を長く伸ばすと、同じ伴奏の上でも歌の勢いが変わる。「time will tell」と「First Love」も並べると、ビートに細かく乗る歌と、長い音で和音の変化を聴かせる歌を比べられる。試奏はエレピの和音を残し、その隙間に短い低音と歌の受け答えを置いた。',
    '2001年の『Distance』にも、ビートを細かく聴かせる曲とバラードの両方が入っている。同時期のJ-R&Bは歌い手や編成も広がり、2002年の松尾潔監修盤『SMOOTH』にはCHEMISTRY、平井堅、DOUBLE、Crystal Kay、m-floなどが並んだ。',
  ],[
    link('宇多田ヒカル「Automatic / time will tell」（1998年）',automatic,'公式ディスコグラフィーの第1・2曲。2曲の歌い出しとリズムの関係を比べる。'),
    link('宇多田ヒカル『First Love』（1999年）',firstLove,'第4曲のタイトル曲では旋律の長い音と和音の移り変わりに注目。'),
    link('DOUBLE「BED」（1998年）',smooth,'松尾潔監修の選曲にも収録。歌の短い区切りとコーラスが入る位置を聴く。'),
  ],[
    link('松尾潔監修『SMOOTH』収録曲',smooth,'久保田利伸「Love Reborn」も収録。90年代以前からの日本語ソウルとの接点を聴く。'),
  ],[
    link('宇多田ヒカル『Distance』（2001年）',distance,'第1曲「Wait & See〜リスク〜」、第3曲「DISTANCE」、第6曲「Eternally」を聞き比べられる。'),
  ],[link('宇多田ヒカル 公式プロフィール',utada,'デビューと『First Love』までの経緯。')]),
})
const late90s = {
  ...late90sBase,
  pattern:{
    ...late90sBase.pattern,
    stringsByBar:[
      [[0,3.6,.14]],[[0,3.6,.14]],[[0,3.6,.16]],[[0,3.2,.16]],
      [[0,3.6,.26]],[[0,3.6,.28]],[[0,3.6,.30]],[[0,2.8,.24]],
    ],
  },
}

const vocal = {
  ...vocalStudy,
  column:column([
    '2000年、ゴスペラーズは「永遠に」と『Soul Serenade』で広く知られるようになった。翌年にはテレビのオーディション企画から生まれたCHEMISTRYが「PIECES OF A DREAM」でデビューした。米国のR&Bの編曲や歌い回しを取り入れた日本語のラブソングが、グループやデュオの声を通してチャートに届いた時期だ。',
    '主旋律を一人が歌い、別の声が語尾を受けたり、伸ばした音の下に重なったりする。どの声が入るかで、同じ和音でも厚みが変わる。「永遠に」のシングル版はBryan-Michael Coxが編曲し、「告白」はK-Mutoが編曲した。「ひとり」は伴奏のないアカペラで、声が低音と和音をどう支えるかも聴ける。試奏では長い音の下に二つの声を加え、短い経過音を一声でつないだ。',
    'ゴスペラーズは「星屑の街」や「ミモザ」へとレパートリーを広げた。CHEMISTRYの『Second to None』では、松尾潔の制作ノートを手掛かりに、二人の声を別々の編成や曲調でどう使ったかをたどれる。',
  ],[
    link('ゴスペラーズ「永遠に」「告白」（2000年）、「ひとり」（2001年）',gospellersClips,'公式映像集の第3〜5曲。編曲クレジットを確認できる。リードとコーラスの出入りを比べる。'),
    link('CHEMISTRY「PIECES OF A DREAM」「Point of No Return」（2001年）',chemistry,'公式年表。二人が交互に歌う箇所と声が重なる箇所を聴く。'),
  ],[
    link('Bryan-Michael Coxの編曲クレジット',gospellersClips,'「永遠に」のシングル版で日本のボーカルグループと米国R&Bの制作が交差した例。'),
  ],[
    link('CHEMISTRY『Second to None』（2003年）',chemistryNotes,'松尾潔による制作ノート。曲ごとに二人の歌をどう生かしたかをたどる。'),
  ],[link('ゴスペラーズ 公式プロフィール',gospellers,'アカペラ・サークルでの結成から2000年代のヒットまで。')]),
}

const stepOdd = [[.5,.27,.72],[1.75,.22,.58],[2.5,.56,.74]]
const stepEven = [[.75,.29,.65],[1.5,.27,.72],[2.75,.35,.73],[3.75,.18,.52]]
const stepRoot = [[0,0,.41,.82],[3.5,0,.46,.76],[5,0,.55,.78],[7,7,.27,.57]]
const stepAnswer = [[0,0,.47,.82],[3,7,.26,.66],[5.5,0,.55,.77],[7.5,12,.18,.54]]
const twoStep = study({
  id:'j-pop-2step',title:'歌もの2ステップ',bpm:130,
  chords:['Am9','Fmaj9','Dm9','G7','Am9','Fmaj9','Dm9','E7'],
  variants:[['少し明るく','Cmaj9 Fmaj9 Dm9 G7 Am9 Fmaj9 Dm9 G7'],['短調を長く','Am9 Am9 Dm9 G7 Am9 Am9 Dm9 E7']],
  voices:voices('lead-round','electric','synth','house-core'),
  improv:{scale:'a-minor',count:5,timing:'offbeat'},
  motifs:[motif('8分休符・8分3つ',[-.5,.5,.5,.5]),motif('4分・16分2つ・8分',[1,.25,.25,.5])],
  backing:[stepOdd,stepEven,stepOdd,stepEven.slice(0,-1),[[.5,.27,.72],[1.75,.2,.56],[2.5,.68,.73]],stepEven,stepOdd,stepEven.slice(0,-1)],
  bass:[stepRoot,stepAnswer,stepRoot,stepAnswer,stepRoot,stepAnswer,stepRoot,[[0,0,.47,.82],[3,7,.26,.66],[5.5,0,.35,.71],[7.5,7,.18,.63]]],
  kicks:[[0,3.5,5],[0,5.5],[0,3.5,5],[0,5.5,7.5]],
  hats:[[1,1.58,3,4.58,5,7,7.58],[1,2.58,3,5,6.58,7]],
  openHats:[[3,7],[3]],snares:[[2,6],[2,6],[2,6],[2,6,7]],
  score:[
    [[.5,72,.38,.72],[1,76,1.23,.83],[2.75,74,.31,.61],[3.25,72,.5,.71]],
    [[0,69,.58],[1.25,72,.34],[1.75,76,1.36]],
    [[.25,77,.4],[.75,76,.35],[1.25,74,.94],[2.75,72,.57]],
    [[.5,71,.42],[1,74,.83],[2.75,67,.42],[3.25,69,.38]],
    [[.5,72,.20],[.75,74,.20],[1,76,.42],[1.5,79,.33],[2,81,1.52,.88]],
    [[0,79,.72,.82],[1.25,76,1.39,.75],[3.25,72,.49,.65]],
    [[.25,77,.47],[.75,76,.42],[1.25,74,1.12],[2.75,72,.66]],
    [[0,71,.56],[1,68,1.12],[3.25,69,.58]],
  ],
  column:column([
    '90年代末の英国では、クラブや海賊ラジオで広がったUKガラージから、キックの位置をずらした2ステップが育った。日本では2001年に平井堅「KISS OF LIFE」が月9ドラマの主題歌として出て、ソニーも当時の紹介で2STEPのビートに触れている。同じ年のm-flo「come again」では、その跳ねが歌とラップを運ぶ。',
    '2拍目と4拍目にスネアを置くと、キックが拍の裏側に回っても拍を見失いにくい。キックが空けた場所に、少し後ろへずらした細かいハットや短いベースが入る。上で歌が長く伸びている間も足元は跳ね続ける。試奏では小節ごとにキックの位置を変え、四つ打ちのダンスポップやミドルテンポのJ-R&Bと聴き比べやすくした。',
    '2002年の『SMOOTH』は「come again」を、ミドルテンポの曲やバラードと同じ盤に収録した。当時のJ-R&Bの広がりの中で、歌や和声とクラブ由来のリズムがどう組み合わされたかを聞き比べられる。',
  ],[
    link('平井堅「KISS OF LIFE」（2001年）',kiss,'ソニーの当時の紹介が2STEPのビートと明記。歌が伸びる間のキックとハットに注目。'),
    link('m-flo「come again」（2001年）',again,'公式MV。歌からラップに移っても伴奏がどのように跳ねを保つかを聴く。'),
  ],[
    link('DJ EZ インタビュー',ukg,'UKガラージと海賊ラジオで活動したDJへの取材。英国のシーンをたどる入り口。'),
  ],[
    link('松尾潔監修『SMOOTH』（2002年）',smooth,'「come again」と同時代のJ-R&Bを一枚で聴き比べる。'),
  ],[link('m-flo「come again」発売情報', 'https://avexnet.jp/release/1009338','エイベックスによる2001年のシングル情報。')]),
})

const dancePop = study({
  id:'avex-dance-pop',title:'avex系ダンスポップ',bpm:138,
  chords:['Am','Fadd9','C','G','Fadd9','G','Am','E7'],
  variants:[['長調に抜ける','C G Am F C G F G'],['短調のサビ','Am F Dm7 E7 Am F G E7']],
  voices:voices('lead-saw','pulse-stack','synth','house-core'),
  improv:{scale:'a-minor',count:5,timing:'straight'},
  motifs:[motif('8分2つ・4分',[.5,.5,1]),motif('付点4分・8分',[1.5,.5])],
  backing:[
    [[.5,.24,.65],[1.5,.24,.58],[2.5,.26,.68],[3.5,.22,.63]],
    [[.5,.24,.67],[1.5,.24,.59],[2.5,.26,.72],[3.5,.22,.58]],
    [[0,1.15,.72],[1.5,.25,.62],[2.5,.27,.74],[3.5,.22,.62]],
    [[.5,.25,.71],[1.5,.25,.63],[2.5,.30,.73]],
    [[0,1.34,.77],[1.5,.23,.61],[2.5,.29,.72],[3.5,.22,.61]],
    [[.5,.27,.67],[1.5,.22,.58],[2.5,.31,.72],[3.5,.22,.61]],
    [[0,1.21,.74],[1.5,.21,.61],[2.5,.33,.73],[3.5,.24,.64]],
    [[.5,.23,.7],[1.5,.25,.61],[2.5,.25,.68]],
  ],
  bass:[
    [[1,0,.28],[3,0,.29],[5,0,.28],[7,7,.28]],
    [[1,0,.28],[3,0,.30],[5,12,.27],[7,0,.28]],
    [[1,0,.29],[3,7,.28],[5,0,.30],[7,0,.28]],
    [[1,0,.30],[3,0,.28],[5,0,.33],[7,12,.23,.70]],
  ],
  kicks:[[0,2,4,6],[0,2,4,6],[0,2,4,6],[0,2,4,6],[0,2,4,6],[0,2,4,6],[0,2,4,6],[0,2,4,6]],
  hats:[[1,3,5,7],[1,3,5,7],[1,3,5,7],[1,3,5,6.5,7],[1,3,5,7],[1,3,5,7],[1,3,5,7],[1,3,5]],
  openHats:[[3,7],[3,7],[3,7],[3]],
  snares:[[2,6],[2,6],[2,6],[2,6],[2,6],[2,6],[2,6],[2]],
  score:[
    [[.5,69,.42],[1,72,.42],[1.5,76,.85],[2.5,74,.42],[3,72,.77]],
    [[0,72,1.22],[1.5,69,.44],[2,72,.82],[3,77,.74]],
    [[0,76,.81],[1,79,.42],[1.5,76,.41],[2,74,.82],[3,72,.71]],
    [[0,71,1.16,.77],[1.5,74,.4,.69],[2,79,1.16,.82],[3.5,76,.27,.6]],
    [[0,77,1.43,.84],[1.5,79,.37,.72],[2,81,1.57,.87]],
    [[0,79,1.4],[1.5,74,.43],[2,76,.41],[2.5,79,1.15]],
    [[0,81,.84,.79],[1,84,1.38,.88],[2.5,81,.31,.68],[3,76,.72,.72]],
    [[0,76,1.26],[1.5,74,.39],[2,71,.68],[3,68,.72]],
  ],
  column:column([
    'avexでは、90年代半ばにglobeが「Feel Like dance」でデビューするなど、クラブのビートを使った歌ものが大きな市場に届いていた。浜崎あゆみは1998年にavexからデビュー。1999年の「WHATEVER」は一枚のシングルに二つのバージョンを収め、2001年には同じ歌のレパートリーがユーロビート盤とトランス盤にもなった。ここでは、浜崎あゆみの曲を中心に、90年代末から2000年代初頭にかけて歌が別のダンス編曲へ持ち越された時期を取り上げる。',
    '耳に残るのは、速いビートの上でサビの音が長く伸びるところ。伴奏はキックで拍を刻み、裏拍のベースやシンセで隙間を埋める。同じ歌でも、シンセの刻みや音の残り方が変わると、サビへ向かう勢いが違って聞こえる。「WHATEVER」のVersion MとVersion Jを比べると、その違いを歌の旋律を手掛かりに追いやすい。試奏では短調から始め、後半で歌を高く長く伸ばした。',
    '2000年にMAXの『HYPER EURO MAX』、2001年には浜崎あゆみの『ayu-ro mix 2』と『ayu trance』が発売された。「evolution」は浜崎の両リミックス盤で聴けるので、同じ曲がユーロビートとトランスの編曲でどう変わるか比べられる。',
  ],[
    link('浜崎あゆみ「WHATEVER」Version M / Version J（1999年）',whatever,'公式シングルの第1・2曲。同じ歌に対する伴奏の違いを比較する。'),
    link('浜崎あゆみ「evolution」Original Mix（2001年）','https://avex.jp/ayu/discography/detail.php?id=1003329','シングルの第1曲。歌とギターの勢いを聴いてから、下のリミックス2曲と比べる。'),
    link('浜崎あゆみ「evolution」Time Is Pop Mix（2001年）',ayuEuro,'『ayu-ro mix 2』第2曲。歌の長音の下で続く刻みに注目。'),
    link('浜崎あゆみ「evolution」Goldenscan remix（2001年）',ayuTrance,'『ayu trance』第9曲。ユーロビート版とシンセの余韻や展開を比較する。'),
  ],[
    link('globe「Feel Like dance」（1995年）',globe,'公式プロフィール。90年代半ばのavexのダンスポップをたどる入り口。'),
  ],[
    link('MAX『SUPER EUROBEAT presents HYPER EURO MAX』（2000年）',maxEuro,'MAXの既発曲をユーロビートに編曲した別の例。'),
  ],[link('浜崎あゆみのデビューからの作品史',ayu,'エイベックス公式コラム。1998年のデビューと1999年のアルバム、リミックス盤の展開。')]),
})

export const styles = [late90s,vocal,twoStep,dancePop]
