# oto architecture and change map

## Runtime

The browser loads authored native ES modules from `dist/`. The transport, score, basic and ornament parts, pads, keyboard, reference controls, and dialogs use the local Vue runtime. Audio timing and score state live in the existing engine. No bundle build, database, external fonts, remote LLM, or remote sample fetch is needed. Tone.js is a local, lazy-loaded synthesis dependency (about 340 KiB); keep its existing promise deduplication. Replacing it would change the instruments and has no measured justification.

`app.js` composes controls, instruments, progression, and Otto. Musical events use the AudioContext clock and look-ahead scheduling. Visual work must never become the audio clock. The reference track uses the same AudioContext, starts at the scheduled backing bar time plus a shared source offset, and uses the part mixer for volume, mute, and solo. Large reference analysis belongs off the UI thread; worker output is accepted only for the current file/selection.

チュートリアル単体版は `npm run build:web` で `web-dist/` へ出力する。通常のWeb開発サーバーも同じチュートリアル用ファイル一覧を使う。GitHub Pages用の `pages-dist/` にはOttoのトップ、ジャンル研究、実験室、ブラウザー版Studioも含まれる。Tauriはネイティブ版Studioを起動する。

OttoStudioではメロディ・コード進行・伴奏パートを編集できる。伴奏再生とOttoとのセッションは編集中のスタイルの試聴に使う。Webのチュートリアルでは、お手本を聴いて演奏や作曲を練習できる。

## Ownership

| Change | Read first | Focused tests |
| --- | --- | --- |
| 作曲編 2 のジャンル選択 | `scripts/sync-studio-research-styles.mjs` がジャンル一覧と伴奏譜を生成する。作曲編 2 は `studio-research-genres.js` から一覧を読み、ジャンル伴奏の試聴時に `tutorial-band.js` が実験室の演奏モジュールを読み込む | `node --test tests/studio-research-styles.test.mjs`、作曲編 2 の伴奏ジャンル選択と試聴 |
| ローカル版のトップとナビゲーション | `experiments/otto-home.html` がチュートリアル、ジャンル研究、実験室、Studioの共通入口。チュートリアルと同じ選択部品を使い、トップでMIDI接続と外観を設定する。許可済みのMIDI入力は同一オリジンの各演奏画面で復帰する。研究からは記事の試奏を実験室に渡し、実験室からは適用中の研究スタイルの記事へ戻る。東方の試奏IDは `touhou`、記事IDは `touhou-early-windows` | トップの4つの入口、研究 → 実験室 → 同じ記事、実験室でプリセットを切り替えたあとのリンクを確認 |
| 実験室のジャンル研究 | `experiments/genre-research.js` が研究資料とコラムを表示。記事IDをブラウザーに保存し、通常の入口では前回の記事を開く。記事や出典への直接リンクではURLを優先する。`genre-reports.json` に表示年代、コラム、人物プロフィールと比較試奏の選択肢、`research-styles.js` に登録した各ジャンルの定義に試奏用のコラム・出典・8小節の譜面、`genre-samples.js` に試聴と案Dへの引き継ぎを置く。`research-study.js` は試奏用の和音をボイシングに変換する。拍の途中で和音が変わる場合は `pattern.chordChanges` に小節・拍・コード名と発音用の音高を持ち、試奏と案Dの編集初期値で共有する。両画面は `lab-style-sample.js` の譜面、`lab-bar-events.js` の打点・強弱・音価処理、`lab-chorus.js` のコーラスを共有する | 90年代後半・2000年代のグループ化したコラムでは、旧スタイル側にコラムが残る場合も、記事データの追加曲と番号付き出典を表示する。人物名からプロフィールを開き、本文の出典番号から該当資料へ移動する。A/Bの切り替え → 選んだ試奏を案Dに引き継ぐ。東方選択 → 案Dに東方スタイルと冒頭の音価2枠を引き継ぐ → 枠の入れ替え・取り外し・タイを試聴 |
| Public Web entry and publication | `tutorial-web.html`, `tutorial-web.js`, `server/routes.mjs` (`webRoutes`), `scripts/build-web.mjs` | Public preview, static output |
| 開発用のギター音源の聴き比べ（ローカル直接アクセス） | `experiments/guitar-comparison.js` が現行Greenと実演素材を同じ譜面でオフライン描画し、平均レベルを揃えて試聴する。実演素材のライセンスと加工は `experiments/samples/backing-guitar/ATTRIBUTION.md` | ストラムとカッティングを選び、現行・実演の再生と切り替えをブラウザーで確認 |
| Tutorial course selection shared by local and Web | `tutorial-course-menu.js`, `selection-stage.js` | Component catalog, start a course in each affected runtime |
| Shared score navigation, pagination for melody, bass, backing, chord and drums, lanes, note rendering and editing adapters | `score-navigation.js`, `tutorial-view.js`, `melody-arrange.js` | `score-navigation`, `tutorial`, browser |
| Tutorial curriculum, eight-bar clock, dedicated lesson UI | `tutorial.js`, `tutorial-view.js`; mode lifecycle in `tutorial-web.js` | `tests/tutorial.test.mjs`, browser |
| Drum tutorial, mirrored Beat course, staged rhythm practice and sessions | `drum-tutorial.js`; category navigation in `tutorial-web.js` | `drum-tutorial`, browser |
| Studio tutorial, two-bar study and Studio handoff | `studio-tutorial.js` mounts from the tutorial menu, uses Studio rhythm buttons and shared staff notation, and passes the finished study through the existing same-tab Studio import on the full site | Browser: choose durations, pitches, chords and genre, then open Studio or finish on the standalone tutorial site |
| Two-bar composition tutorial, genre accompaniment, completion and export | `composition-tutorial.js` owns editing and loop playback, `composition-accompaniment.js` plans backing events, for built-in styles and MIDI export. For research genres, composition, harmony and Studio tutorials use `tutorial-band.js` to pass lesson notes and chords to the genre preview renderer in `experiments/genre-samples.js`. The Web and desktop builds package its modules and samples with `scripts/research-audio-assets.mjs`, `tutorial-view.js` provides the shared header and Otto companion, `composition-export.js` writes MIDI with the shared encoder and captures one playback pass for MP3, `tutorial-web.js` owns course navigation | browser |
| Shared tutorial score, stamp and count label | `tutorial-view.js`; count sound in `tutorial.js` | `tests/tutorial.test.mjs`, browser |
| Instrument and chord choice menus | `choice-menu.js`, `part-steppers.js` | browser |
| Melody arrangement octave control | `part-steppers.js` (`octaveControl`), `melody-arrange.js` | browser |
| Score grid and part pattern controls | `chord-grid.js`, `backing-detail.js`, `part-steppers.js` | browser |
| Harmony, chord labels | `chord-harmony.js`, `music.js`, `presets.js` | `music`, `presets` |
| MIDI voicing registration from score palette options | `chord-pad.js` owns the dialog, `app.js` routes MIDI while it is open, and the saved chord ID carries its label and pitches | `chord-voicing`, browser |
| Chord register, voice leading and Pad voicings | `chord-voicing.js` | `chord-voicing`, `chord-pad-voicing` |
| Transport display and playback | `transport-view.js`, `progression.js` | `progression` |
| Drum grid and chord monitor | `drum-grid.js`, `chord-monitor.js` | browser |
| Otto phrase planning | `otto-phrases.js`, `otto-style.js` | `otto-characterization`, `otto-lab`, `buddy` |
| Otto interaction and scheduling | `buddy.js` | `buddy-render`, browser |
| Mobile timing guide | `melody-view.js`, `app.js` scheduling hook, `keyboard.js` | browser, `app-settings` |
| Melody pad feedback | `melody-view.js`, relevant `app.js` handler | `melody-view` |
| Synth/mono/timbre | `audio.js`, `tone-engine.js`, `timbres.js` | `mono-line`, `tone-engine`, timbre tests |
| Basic accompaniment | `backing.js`, `groove.js`, `rhythm.js` | matching tests |
| Ornament arrangement | `ornaments.js`, `ornament-audio.js`, `style-ornaments.js` | matching tests |
| Accompaniment IDs and chord progression controls | `arrangement-selects.js`, arrangement handlers in `app.js` | browser |
| Studio melody, bass, backing and drum editor mounting, step entry and playback | `studio-editors.js`, `melody-arrange.js`, `progression.js` | `melody-arrange`, `progression`, browser |
| Studio MIDI export | `studio-midi.js` runs the progression scheduler with silent voices, crops section ranges, and encodes per-part MIDI. Tauri owns the save dialog and file write. | `studio-midi`; Studio → ソング → MIDI 書き出し |
| Studio electric bass and shared tone controls | `tone-engine.js` schedules PhysiGuitar through the bass meter; `bass-detail.js` supplies the controls shared by Studio and the loop; Studio song JSON stores the settings | `tone-engine`, `studio-style`; Studio: open こだわる, adjust while playing, save and reopen |
| PhysiGuitar bass sound and rhythm audition | `physiguitar-bass.js` ports the CC0 DSP and applies per-note parallel drive and compression; the loop player and bass rhythm audition schedule its buffers | Browser: switch bass to PhysiGuitar while playing and audition a bass rhythm |
| Studio melody and bass rhythm patterns, button notation and score preview glyphs | `studio-rhythm.js`, editor state and insertion in `melody-arrange.js` | `melody-arrange`, browser |
| Studio style envelope and shared pitch bounds | `studio-style.js`; apply order in `app.js` | `studio-style`, `app-settings` |
| Basic parts, section knobs and reference header | `main-controls.js` | browser |
| Phone tempo entry and shared knob handling | `main-controls.js`, `reference-timing-view.js` | `tempo-entry`, browser |
| Quick mixer, accompaniment pads and shared choice fields | `quick-mixer.js`, `part-steppers.js` | `part-steppers`, browser |
| Reference waveform, timing and key assistance | `reference-timing-view.js` | `reference-timing-view`, browser |
| Mobile score editor | `score-pad.js`, mobile toolbar in `chord-grid.js` | browser |
| Reference audio playback and import lifecycle | `reference-player.js` | `reference-player`, browser |
| Reference import processing and PCM encoding | `reference-import.js`, analysis worker modules | `reference-import`, `reference-player` |
| Static Web serving and package assembly | `server.mjs`, `server/routes.mjs`, `scripts/copy-static-assets.mjs` | server tests, both static builds |
| Appearance | `appearance-dialog.js`, `skins.js`, `style.css`; `skins.css` loads foundation, mixer, tutorial, shared Studio controls and the Studio workspace in cascade order. The tutorial HTML links the first four directly | browser |
| Portable settings | `arrangement-file.js`, browser control rules and events in `arrangement-controls.js`, application order in `app.js`, legacy section migration and defaults in `song-score.js` | `arrangement-file`, `app-settings`, `song-score` |
| Score MIDI encoding and download | `score-midi.js`, download wiring in `melody-arrange.js` | `score-midi` |

Test names are `tests/<name>.test.mjs`. Sources referenced above live under `dist/` unless noted. Keep public analysis exports compatible with existing consumers.

## Costs and invalidation

- A melody note updates feedback; pad labels/palette change only when key/chord changes. The view retains one current palette, not an accumulating cache.
- Quality choices regenerate only when their original/current chord ids change, rather than allocating and serializing all choices to discover no change.
- Otto candidate evaluation can share scores inside one phrase computation; never carry harmony-sensitive results across score/style changes without a full key.
- Static assets use browser revalidation; changed files must still become visible immediately. Stem responses must never enter the public asset cache.
- Audio buffers and separated stems remain in memory for the selected reference. Replacement and stale results must release references. Do not persist or log uploaded audio.
- Local Demucs is the expensive AI computation. It runs on explicit user analysis, not render, playback, startup, or tests. There is no paid inference API in the app. Coding-agent cost is reduced by this change map, narrow reads, and focused checks, not by deleting correctness tests.

## Compatibility and remaining boundaries

Version-1 settings retain control IDs and musical IDs. UI labels may change independently. No dependency migration or musical preset rewrite is part of the performance refactor.

`app.js` owns initialization, musical commands, settings restoration and cross-module event wiring. Screen rendering belongs to the Vue view modules; it no longer mounts inline Vue apps. `melody-view.js` also owns melody layout/pad presentation and visual feedback, while `transport-view.js` owns the playhead controls. Keep seek/restart decisions in the application and audio scheduling in the engine. CSS has historical overrides: removing them needs computed-style comparison across skins and screen sizes. Audio-node counts and real-device latency still require browser profiling; unit timing is not a latency guarantee.

## Source-derived eight-bar sections

`reference-song-analysis.js` groups non-silent eight-bar windows from the selected downbeat (up to 512 bars), collapses repeated harmonic trajectories, and emits at most four chronological representatives. It directly infers half-bar chord IDs, not preset matches. `reference-performance.js` extracts quantized drum onsets and monophonic bass sketches; isolated stems are optional. The worker runs these pure analyses and cancellation prevents stale file/head/style work from being applied.

Sections optionally carry `performance: {key, drums?, bass?}`. Undefined part arrays use normal accompaniment; empty arrays intentionally stay silent. Version-1 files preserve these bounded, validated optional events. Original-source offsets remain transient in the reference player. The current import does not invoke this legacy transcription path; existing arrangement performance data remains compatible. This does not perform semantic verse/chorus recognition, automatic downbeat correction, or rich-chord transcription.

## Score Pad prototype

Selecting the unified chord-name button or an empty beat opens the bottom Pad dock (`score-pad.js`); native button Enter/Space activation is supported. Root and quality selects remain internal label/state adapters, outside keyboard focus and the accessibility tree. Studio uses the same `melody-arrange.js` notation renderer for editable melody and the inert, faded chord reference mounted by `chord-melody-overlay.js`. Melody and chord share an eight-bar page state and page breaks; a page change moves an out-of-page melody input cursor to the new page start, preserving the current cursor when it remains visible; their right-hand tool column contains rhythm choices or chord choices. Chord writes remain owned by `score-pad.js`, while reference notes are excluded from focus and pointer input. This layout applies to Web and desktop. OttoStudio keeps the same Pad beside the score, with one row per chromatic root and the main chord followed by its four options. In OttoStudio, choosing a score cell moves the chord input target; choosing the pink bar header sets the playback start. The palette advances by one beat, two beats, or one bar, aligned to that bar’s first beat. Paging resets the input target if it is no longer visible. The dock embeds the same-origin `chord-pad.html?embedded=1` audition surface. The score and its same-origin Pad exchange DOM events, including under the desktop custom URL scheme. A short tap commits a chord, and saving a custom voicing commits it to the score. Score writes use the existing custom-preset and harmony refresh path. Studio uses the embedded sequential palette on Web and desktop; its duration selector determines the input span up to the next existing chord. In the desktop melody view, double-click a beat in the chord strip or activate it with the keyboard to open the chord view at that beat. Double-click the staff below the chord strip to return to melody editing. In the desktop chord view, `app.js` groups MIDI note-ons at the selected chord cell. `music.js` matches supported chord shapes and preserves the played voicing; `score-pad.js` writes the chord through the score history. To verify, select a chord cell, play E–G♯–B–D♯ on a MIDI keyboard, and check the symbol and undo in a temporary song. Live transport recording is not part of this prototype.

## Shared reference audio

`analyzeSharedReference` runs worker tempo/key estimates and local Demucs separation over the complete source. Ninety-second upload chunks respect the server limit and are assembled at absolute sample offsets into four full-length buffers. These processing chunks are independent of arrangement sections. All A–D entries share the same buffers and zero base start; timing edits fill all section offsets together. The source loops from the shared head to the file end. Section transitions never restart the reference; explicit transport starts add the selected bar offset. Tempo/key application stops transport but preserves chord progressions and part settings.

Results commit only after separation and analysis complete and the import is still active. Cancellation terminates worker/server work; failures leave the previously loaded reference intact. Success enables MP3 solo and opens its detail panel. The panel owns shared timing/precision/waveform controls outside the Vue-rendered file header, and removal clears MP3 solo.

## Stem CPU measurement

The Demucs child process defaults OMP/MKL thread counts to at most four, respecting explicit operator environment values and smaller CPU allocations. On the local 10-CPU machine, full CLI separation of synthetic 12-second audio took 7.878 s at eight threads versus 7.248 s at four; 36-second audio took 17.507 s versus 16.141 s (about 8% faster). Two threads were slower. These timings include process/model startup and output writing; throughput depends on hardware and audio length. Model, overlap, shifts, and output format remain unchanged.

### Whole-song workspace views

The `楽器ミキサー` / `コード進行` segmented switch changes presentation only; the transport and audio components remain mounted. The mixer edits the selected range's style, absolute key, meter and BPM. Baseline version-1 controls remain mounted but hidden, so reference analysis and old arrangement files retain their fallback values. Section knobs write range metadata rather than changing those fallbacks. Changing a range's style preserves the shared song score; choosing a score preset remains an explicit score operation.

Studio's sheet rail selects one range of the continuous, numbered score. A new song starts with sheet A and eight bars. A sheet's style, BPM and part controls are stored on its existing version-1 `Section` range and take effect when playback reaches it. Missing keys inherit the song key. Key lookup and voicing cache signatures include the range key so previews and scheduled accompaniment agree.

Studio chord headings edit optional per-bar BPM, meter changes and absolute key overrides. Meter and BPM changes carry forward until the next explicit change. Version-1 JSON stores them in the top-level `barSettings` object, keyed by zero-based bar number. Playback and seeks resolve overrides before the inherited range and song settings.

### Progressive reference import

Decoded original audio and its waveform are published before analysis and separation. The import opens the MP3 detail and stops the previous arrangement once. Original-audio tempo/key analysis may initialize settings only before any user interaction and while playback is stopped; final stem analysis never replaces manual settings. Background progress stays in the MP3 detail without disabling tuning, playback, or removal. Cancellation and separation failure retain the playable original. Finished stem buffers are installed immediately when idle or after the current playback stops, preserving the shared timing offsets. Removing/replacing a file aborts the import; every asynchronous result is checked against its abort signal before publication.

### Otto melody experiment panel

The melody workspace switches between manual playing and Otto's continuous automatic mode. `ottoLabPhrase` in `buddy.js` generates complete deterministic monophonic two/four-bar phrases from the current harmony palette. Its experiment settings cover pentatonic restriction, chromatic ornaments, tension/avoid preference, melodic motion and register, attack density, pickups, syncopation, articulation, rests, variation, contrast, and two/four-bar phrase structure. New values apply when the next phrase is planned; currently scheduled notes are not rescheduled. The same Web Audio scheduler plays the result and the master transport starts/stops automatic mode. These experimental controls are session-local and are not yet part of arrangement JSON. Percentages are generator preferences/probabilities, not a musical quality score.

Automatic Otto selection takes precedence over section-restored melody modes. Section transitions retain continuous generation; four-bar phrases share one plan and resolve in their final bar.

## 作曲の実験室の伴奏

作曲の実験室は音源ラックを標準表示し、ジャンル研究の `?sample=` リンクも同じ画面を開く。コード進行の編集欄は再生操作の下で開閉する。`lab-rack.js` が既存の音色・奏法・音量の入力を前面に配置し、各パートの残りの設定を同じ行のダイアログへ移す。ソロとミュートはミキサーの出力レベルに適用する。ラックのメーターは音量調整後のパート別出力からピークを読み取り、OFFのパートは液晶を暗くする。音量と音源の連続値はStudioと同じノブ操作を使う。ブラウザーではシンセをソロにして、音源詳細のアンプADSR、カットオフ、レゾナンスを変更し、サンプル音色への切り替えも確認する。スタイルの切り替え、ソロ解除時の音量、Escで閉じたあとのフォーカスをブラウザーで確認する。

案Dの鍵盤とギターは同じ小節・コードを読み、音色、奏法、音量、再生のオン・オフをそれぞれ持つ。従来のスタイルでギターをバッキングに指定していた譜面は、ギター側で同じフレーズを再生する。鍵盤にギターを重ねるスタイルは `ResearchPattern.guitar` に音色と小節ごとの打点を記述できる。`lab-band-parts.js` が奏法の打点を作り、実験室とジャンル試奏が共有する。パーカッションはドラムと再生クロックを共有し、それぞれの音量と停止処理を持つ。ストリングスとブラスは実験室の任意パート。スタイルに小節別の弦の打点がある場合は、ジャンル試奏と案Dが共有する。

論理小節は `lab-bar-planner.js` が組み立て、実験室の再生とStudioへの引き継ぎで共有する。 `lab-rack.js` はラック操作と並べ替え、`lab-recording.js` は録音入力・取り消し、`lab-playback-clock.js` はオーディオクロックによる小節予約の間隔と停止を担当する。 `composition-idea-d.js` は各部品と音源をつなぐ。

ブラウザーでは実験室を開き、鍵盤のみ、ギターのみ、両方の順に切り替える。ドラムをオフにしてシェーカー、コンガ、ウインドチャイムを選び、打楽器が単独で出ることを確認する。J-R&Bでは、研究ページの試奏と案Dでエレピ、三声、シェーカーと4・8小節目の休符を照合する。

## View composition contract

- Free and Full use these same modules. Edition selection remains in `features.js`; do not duplicate views for previews.
- `selectStepperView` in `part-steppers.js` is the shared tone/pattern picker. Preserve the existing native source select IDs and events: version-1 settings, score menus and musical commands rely on them. Hidden baseline controls are compatibility adapters, not dead components.
- Vue owns generated controls in the quick mixer and reference timing view. Keep native inputs stable through reactive updates so focus and pointer capture survive. `mountAccompanimentPlay` returns an explicit unmount function; call it before replacing a part view.
- Use existing Milk classes and DOM parent structure. Do not reparent Vue-owned descendants; compose the mounted root or a dedicated host instead.
- High-frequency waveform cursor movement and note flashes use direct visual updates. They never schedule audio. Vue does not own AudioContext nodes, transport clocks, source buffers or arrangement domain state.
- The unused `mobile-chord-editor.js` and its exclusive CSS were removed; desktop and mobile score input both use Score Pad.

The view refactor is validated by checked JSDoc, the full Node suite, real Vue/jsdom regressions for shared selectors and reference timing, and browser smoke checks. There is still no bundling step or new runtime dependency.

## Domain boundaries and remaining refactor priorities

Pure computation is intentionally outside Vue. `music.js` remains a compatible entry point while `chord-harmony.js` owns chord identity/pitch rules and `chord-voicing.js` owns register/voice leading. `buddy.js` re-exports its historical phrase APIs from `otto-phrases.js`; UI and clock behavior remain in the controller. `reference-import.js` accepts analysis, separation and buffer allocation as inputs and has no DOM or global audio context.

The uncalled legacy `chooseCrop` dialog workflow and its preview state were removed. The hidden reference dialog's status/removal adapters still have callers; do not delete them by appearance alone. Current timing editing remains in `reference-timing-view.js`.

Prioritize further work by coupling, not line count:

1. The mounted reference lifecycle is covered by `reference-lifecycle.test.mjs`: replacement during decode, cancellation, removal, and deferred Stem activation. Tests use a fake audio context; real decoding and Demucs are outside their scope.
2. Chord backing attacks are planned in `backing.js` and authored bass pulses in `groove.js`. `Progression.tick` owns the single look-ahead clock, scheduling and cancellation. Live chord-pad overrides are still resolved just before bass playback. Use these boundaries when extracting further part planning.
3. `buddy-view.js` owns the session view, lab controls, and phrase history, including export and audition. `buddy.js` supplies capture metadata and handles session scheduling.
4. Removed legacy Buddy selectors and a superseded session spacing declaration. For broader CSS consolidation, compare computed styles across skins, selection states and viewport widths because historical overrides are order-sensitive.

The Studio editor mounting, style envelope validation and scheduling now have separate entry points. Edited melody and bass still have distinct meter conversions: melody clips the four-beat grid to the current meter, while bass scales that grid across the bar. Empty edited bass means silence. Preserve both contracts when changing scheduling.

Version-1 control rules are read from the current browser controls before decoding. The application still applies style, controls, mixer and score in the existing order. Score MIDI encoding is independent of the browser download; the MIDI reader verifies pickups and note boundaries. The score input dock uses its later shared CSS rules. Broader CSS consolidation needs computed-style comparison across skins and viewport sizes.

Large preset/timbre tables are mostly data and are lower priority. Do not migrate frameworks, introduce global state infrastructure, or split data files solely to reduce line counts. Free/Full still share one implementation.

## Selection lobby

The home screen links directly to the browser Studio at `dist/index.html?studio=1`. The workspace starts hidden in the HTML. `studio-entry.js` reveals it after the song and editor have initialized, including any startup restore, and displays a startup message when a module fails to load. The lab can also start an unsaved Studio song. It resolves its current controls and harmony using the same bar planners as playback, writes the score and rack settings under a unique same-tab sessionStorage key, and passes the key in the URL. `studio-lab-song.js` maps the snapshot onto Studio’s four editable parts and the version-1 song format. Studio consumes the key after a successful import and reports sound substitutions or lab-only layers. The browser uses the Studio layout with browser MIDI and file APIs. Native commands remain specific to Tauri.

The Web tutorial uses the shared Vue selector in `selection-stage.js`. Browsing changes the course preview, and a separate confirmation starts the selected course. Course entries live in `tutorial-course-menu.js`.

`arrangement-selects.js` owns the internal accompaniment selection and chord progression controls. `studio-genres.js` adds the research styles to the existing Studio selector, including saved sheet settings. Run `npm run style:research` after updating genre research to regenerate the Studio catalog and the ID/period index. The Lab loads `genre-index.json` for its style picker. The library loads the article material from `genre-reports.json`. Both browser pages use `research-import-map.js` for shared module versions. Studio uses the sheet’s existing harmony and authored notes. For generated parts, compare two research styles from different eras, then save and reopen the song to check the selected style. `studio-songs.js` owns Studio song actions, unsaved-change confirmation, and session restore. `studio-song-files.js` stores the folder handle in IndexedDB and keeps song, source audio, and session files in that folder. Studio songs retain chord notation and the optional numeric degree overlay; session metadata remembers the selected chord notation and the backing view when it is active, while older session files retain the default view. The legacy settings dialog still imports and exports arrangement-only JSON. `studio-project.js` owns the version-1 song envelope and restore order and connects that dialog and the Lab transfer to the Studio song APIs. `studio-timbre-fallbacks.js` maps Lab sounds to Studio voices and retains the context-specific lead defaults for style presets and draft imports.

スタイルのメロディプリセットは `scripts/set-melody-preset.mjs` でMIDIから登録し、`dist/melody-presets.js` のノートを `progression.js` が伴奏と一緒に予約します。

The shared chord score renders backing note-end handles and previews note moves before committing them at a free destination. It sends pointer and keyboard events with the visible staff scale to the backing editor, which owns the duration, timing bounds, and undo history.

On desktop, the Studio drum editor in `melody-arrange.js` uses the shared score rows with one pattern block per bar and a basic, variation, or fill palette. Applying a pattern replaces that bar’s hits through the full-song notes and undo history. The block label follows the stored hits. The 16-step editor with eight pad rows opens under the score on demand and remains the main editor on Web. Existing off-grid notes are preserved and reported. The Studio places part settings and pickup above the shared score and accompaniment pads below the entry controls. Studio backing and drum pads write into the shared four-beat score grid. Backing stores the voiced pitches at each step and drums store the pad index. Recorded tracks replace their generated patterns during playback, and the optional `studioAccompaniment` field carries both tracks in version-1 arrangement files.

The Studio drum kit UI lives in `quick-mixer.js`. `DrumSynth` in `rhythm.js` owns the eight decoded WAV slots and uses the existing drum mixer and audio clock. Slots are session-only; version-1 arrangements retain pad indices. Unassigned pads use the synthesized sound.


Studio drum display order and WAV slot labels share the layout in `rhythm.js`. Display positions are separate from the pad IDs stored in version-1 scores.

Bundled drum kits are listed in `dist/drum-kit-manifest.js` and ship with Tauri and GitHub Pages under `dist/samples/`. `npm run drum:kits` discovers kit folders using `server/drum-kits.mjs`, copies the WAVs, and regenerates the manifest. Tauri independently discovers local kits under `~/Desktop/Otto用素材/電子ドラムサンプル/` and serves them through native commands. The existing drum timbre control selects a kit. `app.js` loads and decodes the files together, with a generation guard for changes while loading. Arrangement settings store the folder name, not audio files; static hosting only exposes bundled kits.


## Desktop host

`src-tauri` embeds the same `dist/` as the Web server. `desktop-platform.js` connects the shared MIDI input flow to the native MIDI worker, and `desktop-audio.js` selects native audio commands or the existing Web API. The native Studio adapter in `studio-song-files.js` uses folder IDs and the same on-disk song format as the browser. Only the selected folder path is remembered in the desktop app's data directory.

### OttoStudioのSuno連携

設定の「Suno連携」から、Studioの演奏を先頭から一度再生し、各パートの出力をステレオWAVにまとめる。参照MP3はミックスに含めない。Tauriは保存先の選択とWAVの書き込みを担当する。WAVの添付、Sunoへのログイン、Cover／Extendの実行はSuno MCPに接続したチャットが担当する。

Melody, chord, bass, backing and drums share the saved sheet ranges. The song envelope uses `studioSheets: true` to distinguish authored ranges from older display breaks. `song-score.js` migrates legacy `scorePageBreaks` and settings boundaries, including bar overrides inherited across newly added boundaries. `studio-bar-edit.js` handles score mutations. `studio-page-menu.js` opens the bar-number menu on long press, context menu, or Shift+F10. The chord preset picker applies a progression to the active sheet through the same undo history as chord edits in `score-pad.js`.

Studio’s chord view overlays the written backing rhythm on the melody grid. The backing palette is teleported from the backing editor so clicking the shared grid sets that editor’s cursor and rhythm edits use its existing history and saved score. `studio-editors.js` connects the backing editor’s notes and technique picker to the chord view. The chord view’s technique picker applies to the visible score page, including custom page breaks. Existing files retain their original four-bar technique metadata; edited notes use the existing note format. `quick-mixer.js` places the shared backing sound controls above the score while the chord view is open.

### Studio transport deadlines and seek

Studio stops through the normal transport shutdown when a bar scheduling deadline
is missed by more than 150 ms. This cancels queued accompaniment and stops the
reference source, score playhead and Otto. The next Play is an explicit start;
there is no automatic relocation of the audio clock. Deferred live bass attacks
more than 30 ms overdue are discarded. Pad requests check the transport generation
after audio readiness, and drum pads read the clock after their kit is ready.
Passive chord and drum previews only accept the latest pending request.

For seek, the accompaniment grid has two beats in 2/4 and four in other meters.
Melody still uses its own clipping rule. Notes that started before the seek
position are not retriggered. Reference offsets count original source bars,
including skipped measures; arrangement playback omits those measures. A
continuous source is not spliced when the arrangement skips a bar.

Studio voicing cache signatures use the base meter used for resolving missing
bar settings. A change to the currently sounding meter does not invalidate
the whole phrase. The signature still detects score, meter and harmony edits.

Otto starts from the bar and beat resolved by the transport, including a start
redirected past a skipped bar. Its opening phrase looks up harmony from that
bar and only schedules attacks at or after the start time.

Studio sheets reuse the first sheet’s style until another style is chosen for that sheet. Selecting the first sheet’s style again restores inheritance. Sheet-local score data and bar overrides are stored with their sheet.

The Studio melody editor uses staff notation through `melody-arrange.js`. `studio-score-edit.js` owns note-range transforms, clipboard and edit history. `studio-score-tuplet.js` renders tuplets. The UI catalog still demonstrates `piano-roll.js`.
