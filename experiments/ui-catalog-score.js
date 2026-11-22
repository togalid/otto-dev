import { createApp, ref } from '../dist/vendor/vue.runtime.esm-browser.prod.js'
import { mountMelodyEditor } from '../dist/melody-arrange.js'
import { scorePagination } from '../dist/score-navigation.js'

export function mountCatalogScore() {
  const host = document.getElementById('catalog-score-editor')
  if (!host) return
  const page = ref(0)
  const chords = ['Cmaj7', 'Am7', 'Dm7', 'G7']
  const editor = mountMelodyEditor(host, {
    empty: true,
    rhythmPalette: true,
    pageState: page,
    barCount: () => chords.length,
    desktopPages: {breaks: () => [], ranges: () => [{start:0, end:2}, {start:2, end:4}]},
    chordChanges: bar => [{beat:0, position:0, label:chords[bar]}],
  })
  editor.setNotes(chords.flatMap((_, bar) => [
    {beat:bar * 4, duration:1, midi:60 + bar},
    {beat:bar * 4 + 1, duration:.5, midi:64 + bar},
    {beat:bar * 4 + 2, duration:1.5, midi:67 + bar},
  ]))
  createApp({
    render: () => scorePagination({
      page:page.value, pageSize:2, totalBars:chords.length, label:'楽譜のページ',
      onPageChange:index => { page.value = index },
    }),
  }).mount('#catalog-score-navigation')
}
