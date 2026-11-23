const originInterview = 'https://www.4gamer.net/specials/shanghai_alice/zone_z.shtml'
const soundInterview = 'https://www.4gamer.net/specials/shanghai_alice/zone_t.shtml'
const arrangerInterview = 'https://realsound.jp/tech/2022/02/post-966010_2.html'
const quartet = 'https://classical.music.apple.com/jp/album/1571300101'

export const touhouColumn = {
  sections: [
    {title:'生まれた時代背景', body:'東方Projectは、1990年代の同人ゲーム制作から始まった。ZUNは自作の曲をゲームで鳴らすため、大学のサークルでPC-98向けのシューティングゲームを制作した。学園祭で発表した作品はコミックマーケットでも頒布され、2002年にはWindows向けの『東方紅魔郷』が登場した。音楽面では、タイトーのZUNTATAがサウンドトラックに詩や物語を添え、ゲームの世界を伝える方法に影響を受けたとZUNは語っている。'},
    {title:'このジャンルの特徴', body:'初期Windows作品では、ステージやボスに合わせた旋律が前に出る。『紅魔郷』『妖々夢』をもとにした今回の試奏では、短調の中で音が跳躍してから下行する旋律と、八分音符で動き続けるピアノを組み合わせた。リードは、編曲者の間でも「ZUNペット」と呼ばれる明るいトランペット系の音を参考にしている。冒頭では、ピアノがFからGへ進むところでブラスが同じドをもう一度吹く。Fの上では落ち着いていたドが、Gに替わると少し浮いて聞こえ、次のシで落ち着く。'},
  ],
  origins: [
    {label:'アーケードのゲーム音楽', url:soundInterview, description:'ZUNが語るZUNTATAからの影響。サウンドトラックの詩や物語がゲームの世界を伝えた。'},
  ],
  developments: [],
  artists: [
    {label:'ZUN（上海アリス幻樂団）', url:'https://touhougarakuta.com/article/specialtaidan_zun_hiroyuki_1/', description:'原作のゲーム音楽。作曲、登場人物、ステージを手掛ける。'},
    {label:'ARM・夕野ヨシミ・miko', url:'https://danmaku.jp/archive/music/m017/', description:'IOSYSの「チルノのパーフェクトさんすう教室」で編曲・作詞・歌をそれぞれ担当。'},
    {label:'TAMUSIC', url:quartet, description:'インストゥルメンタル・アンサンブル。弦楽四重奏による東方アレンジを発表。'},
  ],
  tracks: [
    {label:'おてんば恋娘', url:'https://open.spotify.com/track/5QhPWGxjyZvVHoiIpmIJaK', description:'上海アリス幻樂団 · 『東方紅魔郷』原曲。歌と弦の二つの編曲へ進む前に、旋律を耳に残しておこう。'},
    {label:'チルノのパーフェクトさんすう教室', url:'https://www.youtube.com/watch?v=5ETmrso3Dt8', description:'IOSYS · 公式MV。原曲のどの音型に歌詞が乗り、どこに掛け声が割って入るだろう。'},
    {label:'おてんば恋娘 四重奏 -Quartet-', url:quartet, description:'TAMUSIC · 『東方四重奏』第8曲（2009年）。声を弦に替えても覚えていられる旋律を探す。'},
  ],
  sources: [
    {label:'ZUNインタビュー「シューティングの方法論」第1回', url:originInterview, description:'4Gamer。学園祭、コミケ、音楽CDから『紅魔郷』へ至る制作の経緯。'},
    {label:'ZUNインタビュー「シューティングの方法論」第2回', url:soundInterview, description:'4Gamer。「東方サウンドの原点」で影響を受けた音楽とステージ制作の順序を語る。'},
    {label:'kz × REDALiCE × まろん　東方音楽座談会', url:arrangerInterview, description:'Real Sound。「ZUNペット」の通称と使い方、ボス曲を聴き込んだ編曲者たちの証言。'},
  ],
}
