# oto 開発引き継ぎ

更新日 2026-12-04。このファイルは引き継ぎ時点の案内です。作業開始時には実装とGitの状態も確認し、変更したらこの内容を更新してください。

12月3日の整理では、旧ミキサーのコードパッド用iframeがすでに生成されていないことを確認し、専用のイベント購読・通知・試聴分岐を削除した。現行の譜面上のコード入力は `dist/score-pad.js` が担当する。型チェック・全517テスト通過。ブラウザーでの試聴は未確認。次にこの差分を扱う場合は、Studioの譜面上でコードを選択し、試聴とバッキング編集を確認する。

## 最初に読むもの

1. このディレクトリの `AGENTS.md`（親の研究アプリとは別の、oto専用ルール）
2. `README.md`、`docs/ARCHITECTURE.md`、`docs/RELEASE_STRATEGY.md`。UIを変更する際は `docs/DESIGN_SYSTEM.md` も読む。
3. `git status --short` と、依頼対象のコード・テスト。未コミット変更はユーザーの作業として保持する。
4. ジャンル研究の横展開では [otto-genre-research スキル](.agents/skills/otto-genre-research/SKILL.md) から始める。記事の手順と試奏の制作手順はスキルからたどれる。

READMEのチュートリアルの節には、現在の画面分けや交代の仕様と異なる記述があるため、現行コードを優先して確認すること。

## 起動・検証

Node.js 22以降。Webチュートリアルは `npm run dev` で起動し、`http://localhost:4175/` を開く。この環境で監視起動が `EMFILE` になる場合は `node server.mjs` で起動できる。Studioは `npm run desktop:dev` で起動する。チュートリアル単体の配信用出力は `npm run build:web` で `web-dist/` に生成する。GitHub Pages用は `npm run build:pages` で `pages-dist/` に生成し、トップからチュートリアル、ジャンル研究、作曲の実験室、ブラウザー版Studioを開ける。部品カタログの起動と新画面の進め方は `docs/UI_WORKFLOW.md` を参照。

`dist/` は生成物ではなく編集対象のソース。影響箇所の `node --test tests/<対象>.test.mjs`、統合時は `npm run typecheck` と `npm test` を実行する。UI・音声の変更はブラウザーで実際の操作を確認し、未確認は明記する。実際のユーザーデータをテストで変更しない。

## 現在の方向性

- 開発の基準はローカルの OttoStudio。公開Webの対象はチュートリアル。専用のWeb入口と配信ビルドがあり、旧ライブ画面の削除はコミット済み。
- 独立リポジトリのブランチは `main`、HEADは `773f85e`「Refine tutorial menu artwork and home link」。12月4日時点で未コミットの変更は `HANDOFF.md` と旧ミキサーの整理に関わる `dist/app.js`、`dist/quick-mixer.js`、`dist/skins-mixer.css`。着手前に `git status --short` と対象差分を確認する。
- OttoStudio はメロディ・コード・ベース・バッキング・ドラムの譜面範囲をシートとして共有する。新規ソングは8小節のシート「A」。左端の一覧で切り替え、設定を引き継いで追加、ドラッグで並べ替え、前後の小節を増減できる。コード画面にはバッキングのリズムと編集操作が統合されている。
- デスクトップ版の「ソング → MIDI 書き出し」は、既存の再生スケジューラーを使ってパート別のノートを取得し、範囲を切り出す。保存ダイアログとファイル書き込みはTauriが担当する。macOSの開発起動は `npm run desktop:dev`。
- Studioのメロディ画面は五線譜とピアノロールでシート・音符・編集履歴を共有する。ピアノロールは `dist/piano-roll.js`、譜面側の連携は `dist/melody-arrange.js`。
- 作曲の実験室は `experiments/composition-lab.html`、ジャンル研究は `experiments/genre-research.html`。ジャンルの試聴から案Dへの連携は `experiments/genre-samples.js` が担当する。確認手順は `docs/ARCHITECTURE.md` と `docs/UI_WORKFLOW.md` を参照。 実験室の続きに着手する場合は、ポート4180の手順でジャンル研究の試聴から案Dへの遷移とベース音色を確認する。
- ブラウザーでのローカル入口は `experiments/otto-home.html`。Studioへの入口は `dist/index.html?studio=1`。実験室から未保存ソングを開く処理は `dist/studio-lab-song.js`、ソング形式と復元順は `dist/studio-project.js` が担当する。ジャンル研究を更新した場合は `npm run style:research` でStudio用カタログとジャンル索引を再生成する。
- StudioのPhysiGuitarの音色調整はソングJSONに保存される。
- ドラム・ベースの残作業の詳細や優先順位は未確定。該当パートの編集と再生を確認し、ユーザーの次の依頼に沿って着手する。

## ジャンル研究をAstraに引き継ぐ

- 記事の参照実装は `experiments/genre-reports.json` の `singer-songwriter-pop-90s`。現時点でこの誌面構成を使う記事は1件。背景、代表曲3曲の特徴、当時の聴かれ方とその後、追加7曲、出典がある。曲名は録音へのリンク、人物名は右側プロフィール、本文の番号はページ内の出典へ移動する。Charaのプロフィールはデビューから映画出演、当時の服装やライフスタイルへの反響まで記載済み。
- 試奏の標準は、2020年代の項目を密度の目安に「Ottoの材料」を作ってから、代表曲の分析と統合するCの手法。参照記事のA/B/Cは聴き比べ用に残っていて、初期選択は記事IDと同じA。ユーザーはCを最も高く評価した。Cの試奏IDは `singer-songwriter-pop-90s-combined`。
- 次は依頼されたジャンルを一件ずつ、[記事・リンク・プロフィールの手順](.agents/skills/otto-genre-research/references/editorial.md) と [サンプル制作手順](docs/GENRE_SAMPLE_WORKFLOW.md) に沿って整える。既存のジャンルID、資料、譜面を確認してから、依頼範囲に応じて更新する。年代順が指定されていればその順序で進める。
- ローカル確認は `sound-playground` で `python3 -m http.server 4180 --bind 127.0.0.1`。基準記事は [ジャンル研究](http://127.0.0.1:4180/experiments/genre-research.html#singer-songwriter-pop-90s)。試奏を変更したら、対象の一周と折り返し、作曲の実験室への引き継ぎを確認する。

## チュートリアルの引き継ぎ事項

コース選択の表示を確認済み。個別レッスンの記述は従来の引き継ぎに基づく。

- 最初の選択画面は音楽ゲームらしい親しみやすい見た目。スマホ対応を大切にし、既存のMilk UI／スキンを維持する。
- 現行のWeb入口には「メロディ編 1」「メロディ編 2」「ビート編」「作曲編 1」「作曲編 2」「Studio編」が並ぶ。コース定義は `dist/tutorial-course-menu.js`、入口は `dist/tutorial-web.html` と `dist/tutorial-web.js`。
- 応用編は No.1「ちょうちょう」、No.2「歓喜の歌」、No.3「メリーさんのひつじ」、No.4「ハッピー・バースデー」、No.5「春の小川」、No.6「さくら さくら」、No.7「グリーンスリーブス」。「聖者の行進」と「ふるさと」は収録から除外。Ottoと交代で弾く8小節の練習譜で、ナビゲーションは2段（ト音記号なし）。鍵盤はスマホ縦画面で1オクターブ、横画面で2オクターブ。
- No.5以降は2小節ずつOttoと交代する構成。No.6・7の伴奏は FM7 → G → Em7 → Am7 → Dm7 → G → C → CM7、各1小節。No.6・7はスライド、No.7の音符は4つずつの連桁。
- アドリブ編No.8は音を自由に選ぶ練習。五線譜や音名で指定せず、タイミングと長さをバーで示す。白鍵から選べる説明を表示する。
- 鍵盤はモード間で操作・見た目を揃える方針。タッチ、スライド、MIDI入力、押鍵時の赤いグラデーションに注意。iOSで鍵盤ラベルが選択されないようにする。
- 8分音符などの短い音と四分音符は、適切なタイミングで弾けば黄色く埋まる。2分音符は押している長さを使い、少し早いリリースを許容する。変更時は表示と成功判定の両方を確認する。
- チュートリアルの五線譜は固定の5本線を音符に重ねる。音符の形、符頭の傾き、加線、線の重なりはユーザーと調整済み。ナビは2段。

## 主な実装場所

- `dist/melody-arrange.js`、`dist/app.js`、`dist/progression.js`: スタジオの譜面編集、アプリ連携、再生。対応テストは `tests/melody-arrange.test.mjs`、`tests/progression.test.mjs`。
- `dist/score-pad.js` はコード入力、`dist/song-score.js` は旧譜面からシートへの移行、`dist/studio-bar-edit.js` は小節・シート編集を担当。小節メニューは `dist/studio-page-menu.js`。
- `dist/studio-midi.js`、`src-tauri/src/studio.rs` はMIDI生成とネイティブ保存を担当。対応テストは `tests/studio-midi.test.mjs`。
- `dist/melody-view.js`: モード・チュートリアル選択画面と遷移。
- `dist/tutorial.js`: レッスンデータ、演奏・伴奏スケジュール、判定。
- `dist/tutorial-view.js`: メロディのチュートリアル画面、入力、ナビ表示。
- `dist/skins.css`: 共通スキン、鍵盤、チュートリアルと選択画面のスタイル。
- `dist/keyboard.js`: 共通の鍵盤入力補助。
- `tests/tutorial.test.mjs`: チュートリアルの音符、進行、判定のテスト。

## 直近の状態・注意

- 2026-12-04はGitの状態と起動手順を確認し、`npm run dev` で起動した `http://localhost:4175/` をCodexの内蔵ブラウザーで開き、6コースの選択画面を確認した。今回は型チェック、テスト、個別レッスンの操作と音声、ジャンル試奏、TauriでのStudio操作は未実施。

- 2026-12-02はGitの状態と起動手順を確認。稼働中の4175番は `skins-foundation.css` と `composition-accompaniment.js` が404で、コース一覧が描画されなかった。既存プロセスを維持し、現行コードを `node server.mjs --free` で4176番に起動して、Codex内蔵ブラウザーでコース一覧を確認した。型チェック、テスト、レッスン操作・音声、ジャンル試奏、Tauriの動作確認は今回未実施。

- 2026-11-28の引き継ぎでは、ブランチとHEAD、未コミット差分、起動コマンドを確認した。ポート4175に `npm run dev` で起動し、ChromeでWebチュートリアルのコース選択を確認した。Codexのインアプリブラウザーは利用できなかった。今回は型チェック、テスト、個別レッスンの操作・音声、ジャンルの試奏、Studioの動作確認は行っていない。
- 2026-11-28の手順見直しでは、スキルのYAMLと文書内のローカルリンク、基準記事の代表3曲・追加7曲・プロフィール・出典番号、A/B/Cの8小節と案Dへのリンクをデータ上で確認した。`node --test tests/research-styles.test.mjs`は67件通過。今回は文書の更新で、外部リンクの再生とサンプルの再試聴は行っていない。
- 2026-11-24の引き継ぎでは、Gitの状態、起動手順、差分の主な対象と未追跡モジュールの参照元を確認した。稼働中のローカルサーバーを再利用し、CodexのインアプリブラウザーでWebチュートリアルのコース選択画面を確認した。型チェック、テスト、個別レッスンの操作・音声、作曲の実験室、Tauriとスマホ実機での動作確認は今回未実施。
- シート導入時は型チェック、テスト、Chromeでのシート切り替え・追加・小節増減・ドラッグによる並べ替えを確認した。Tauri実機での編集・保存とスマホ実機での操作は未確認。保存操作の検証には一時データを使う。
