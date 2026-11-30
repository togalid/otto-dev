const tutorialAssets = [
  'skins.js', 'appearance-dialog.js',
  'tutorial.js', 'tutorial-view.js', 'tutorial-course-menu.js',
  'drum-tutorial.js', 'composition-tutorial.js', 'composition-accompaniment.js', 'backing.js', 'selection-stage.js', 'tempo-knob.js',
  'audio.js', 'tone-engine.js', 'timbres.js', 'groove.js', 'rhythm.js',
  'music.js', 'chord-harmony.js', 'chord-voicing.js', 'presets.js', 'physiguitar-bass.js',
  'keyboard.js', 'desktop-platform.js', 'score-navigation.js',
  'vendor/vue.runtime.esm-browser.prod.js', 'vendor/tone.js',
]

// This manifest drives both the Web development server and the static release.
export const webRoutes = new Map([
  ['/', ['tutorial-web.html', 'text/html']],
  ['/index.html', ['tutorial-web.html', 'text/html']],
  ['/tutorial-web.js', ['tutorial-web.js', 'text/javascript']],
  ...tutorialAssets.map(file => [`/${file}`, [file, 'text/javascript']]),
  ...['style.css', 'skins.css', 'skins-foundation.css', 'skins-mixer.css', 'skins-tutorial.css', 'skins-studio.css'].map(file => [`/${file}`, [file, 'text/css']]),
  ['/vendor/Bravura.otf', ['vendor/Bravura.otf', 'font/otf']],
  ...['BRAVURA', 'VUE', 'TONE'].map(name => {
    const file = `vendor/${name}-LICENSE.txt`
    return [`/${file}`, [file, 'text/plain']]
  }),
])
