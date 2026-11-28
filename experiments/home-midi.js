import { mountMidiInput } from '../dist/keyboard.js'

// The home connects the keyboard; each lesson and the chord editor handle their own notes.
mountMidiInput({ready:async () => {}, attack() {}, release() {}}, document.querySelector('.mode-home-actions'))
