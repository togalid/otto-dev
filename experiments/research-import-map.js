// Both research and the Lab use this map before their entry modules load.
{
  const map = document.createElement('script')
  map.type = 'importmap'
  map.textContent = JSON.stringify({imports: {
    "../dist/audio.js": "../dist/audio.js?labVoices=2",
    "../dist/groove.js": "../dist/groove.js?bassFilter=3",
    "../dist/music.js": "../dist/music.js?labChord=2",
    "../dist/rhythm.js": "../dist/rhythm.js?percussion=2",
    "../dist/score-pad.js": "../dist/score-pad.js?labChord=5",
    "../dist/timbres.js": "../dist/timbres.js?labVoices=1",
    "../dist/tone-engine.js": "../dist/tone-engine.js?percussion=3",
    "./backing-effects.js": "./backing-effects.js?mix=2",
    "./composition-idea-d.js": "./composition-idea-d.js?style=33",
    "./dance-genres.js": "./dance-genres.js?bassFilter=3",
    "./classic-studies.js": "./classic-studies.js?titles=1",
    "./early-nineties-additions.js": "./early-nineties-additions.js?titles=1",
    "./eighties-additions.js": "./eighties-additions.js?titles=1",
    "./nineties-studies.js": "./nineties-studies.js?titles=1",
    "./recent-studies.js": "./recent-studies.js?titles=1",
    "./rnb-pop-genres.js": "./rnb-pop-genres.js?titles=1",
    "./tens-studies.js": "./tens-studies.js?titles=1",
    "./genre-periods.js": "./genre-periods.js?order=1",
    "./genre-samples.js": "./genre-samples.js?titles=1",
    "./idol-kayo.js": "./idol-kayo.js?melody=2",
    "./lab-band-parts.js": "./lab-band-parts.js?parts=4",
    "./lab-bass-tone.js": "./lab-bass-tone.js?layers=20",
    "./lab-chord-symbol.js": "./lab-chord-symbol.js?slash=1",
    "./lab-chorus.js": "./lab-chorus.js?voices=8",
    "./lab-improv.js": "./lab-improv.js?motifSlots=5",
    "./lab-rack.js": "./lab-rack.js?power=4",
    "./lab-recording.js": "./lab-recording.js?power=1",
    "./lab-sampled-voices.js": "./lab-sampled-voices.js?guitar=9",
    "./lab-style-sample.js": "./lab-style-sample.js?score=11",
    "./lab-synth-controls.js": "./lab-synth-controls.js?tone=2",
    "./media-genres.js": "./media-genres.js?references=3",
    "./mixture-rock.js": "./mixture-rock.js?references=1",
    "./motif-tray.js": "./motif-tray.js?tray=2",
    "./neo-shibuya.js": "./neo-shibuya.js?score=7",
    "./research-study.js": "./research-study.js?percussion=2",
    "./research-styles.js": "./research-styles.js?titles=1",
    "./salamander-preview.js": "./salamander-preview.js?mix=3",
    "./scene-genres.js": "./scene-genres.js?references=5",
    "./sixties-additions.js": "./sixties-additions.js?melody=2",
    "./touhou-column.js": "./touhou-column.js?column=4",
    "./vocal-j-rnb-chorus.js": "./vocal-j-rnb-chorus.js?arrangement=6"
  }})
  document.head.append(map)
}
