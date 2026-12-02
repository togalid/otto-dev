import {mountHarmonyTutorial} from '../dist/harmony-tutorial.js'
const host = document.querySelector('#harmony')
function menu() {
  host.hidden = true
  start.hidden = false
  lesson.stop()
  start.focus()
}
const start = document.createElement('button')
start.className = 'tutorial-start'
start.textContent = '作曲編 2 をはじめる'
host.before(start)
const lesson = mountHarmonyTutorial(host, menu)
start.onclick = () => { start.hidden = true; host.hidden = false; lesson.open() }
menu()
