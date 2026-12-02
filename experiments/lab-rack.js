import {mountRackKnob} from './lab-rack-knob.js'

// Single-ink screen prints share the same stroke and coordinate system.
/** @type {Record<string,string>} */
const partEngravings = {
  melody: '<g fill="currentColor" stroke="none"><path d="M12 9 34 4v20h-3V11l-16 4v13h-3z"/><ellipse cx="9" cy="26" rx="6" ry="4" transform="rotate(-18 9 26)"/><ellipse cx="28" cy="22" rx="6" ry="4" transform="rotate(-18 28 22)"/></g>',
  backing: '<rect x="3" y="6" width="36" height="22" rx="2"/><path d="M10 18v10m7-10v10m7-10v10m7-10v10"/><path fill="currentColor" stroke="none" d="M8 7h4v13H8zm7 0h4v13h-4zm14 0h4v13h-4z"/>',
  guitar: '<g transform="translate(20 16.5) rotate(42) scale(.87)"><path fill="currentColor" stroke="none" fill-rule="evenodd" d="M-3-19h6v7l-1 1v12c3-1 7 1 7 4 0 2-1 3-1 4 0 2 3 3 3 7 0 5-5 8-11 8s-11-3-11-8c0-4 3-5 3-7 0-1-1-2-1-4 0-3 4-5 7-4v-12l-1-1zM0 5a3.2 3.2 0 1 0 0 6.4A3.2 3.2 0 0 0 0 5zm-4 11v2h8v-2z"/></g>',
  bass: '<g fill="currentColor" stroke="none"><path d="M7 14C5 7 11 3 18 3c7 0 11 4 10 11-1 8-9 14-21 17 9-5 15-12 15-20 0-4-2-6-5-6-4 0-7 3-7 6 3-2 7-1 7 3 0 3-2 5-5 5-3 0-5-2-5-5Z"/><circle cx="33" cy="10" r="2.4"/><circle cx="33" cy="19" r="2.4"/></g>',
  drums: '<path d="m6 3 21 7M34 2l-15 8" stroke-width="2.5"/><ellipse cx="21" cy="13" rx="14" ry="4"/><path d="M7 13v11c0 6 28 6 28 0V13m-24 5 4 7 4-6m4 0 4 6 4-7" stroke-width="2"/>',
  percussion: '<g transform="translate(5 3) rotate(-22 5 14)" fill="currentColor" stroke="none"><ellipse cx="5" cy="10" rx="6" ry="9"/><rect x="3" y="17" width="4" height="12" rx="2"/></g><g transform="translate(22 1) rotate(16 5 14)" fill="currentColor" stroke="none"><ellipse cx="5" cy="10" rx="6" ry="9"/><rect x="3" y="17" width="4" height="12" rx="2"/></g>',
  chorus: '<g fill="currentColor" stroke="none"><circle cx="21" cy="8" r="4.5"/><circle cx="8" cy="13" r="3.8"/><circle cx="34" cy="13" r="3.8"/><path d="M12 25v-3c0-4 3-8 9-8s9 4 9 8v3l-9 4zm-10 1v-3c0-3 2-5 6-5l3 1c-1 2-2 4-2 7zm31 0c0-3 0-5-2-7l3-1c4 0 6 2 6 5v3z"/></g>',
  brass: '<path fill="currentColor" stroke="none" d="M3 11h3v2h19c5-1 10-4 14-8v19c-4-3-9-7-14-8H6v2H3z"/><path d="M11 16v5c0 7 16 7 16 0v-4M14 7v6m5-6v6m5-6v6m-12-6h4m1 0h4m1 0h4" stroke-width="2.2"/>',
  strings: '<g transform="translate(17 15) rotate(20) scale(.82)"><path fill="currentColor" stroke="none" fill-rule="evenodd" d="M-2-17q3-3 5 0l-1 3v9c4-2 8 1 7 6-3-1-4 4-1 5 5 3 5 9 0 12-4 3-12 3-16 0-5-3-5-9 0-12 3-1 2-6-1-5-1-5 3-8 7-6v-9zm-2 27 4 7 4-7z"/></g><path d="M27 29 39 3m-10 25L39 3" stroke-width="1.8"/>',
}

/** @param {string} part */
function engravedMark(part) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  svg.setAttribute('viewBox', '0 0 42 33')
  svg.setAttribute('class', 'rack-engraving')
  svg.setAttribute('aria-hidden', 'true')
  svg.setAttribute('focusable', 'false')
  svg.innerHTML = partEngravings[part] ?? ''
  return svg
}

// The faceplates reuse the live mixer's controls so preset edits and playback stay in sync.
/** @param {HTMLElement} panel @param {HTMLElement} list @param {(part:string|null)=>void} setSolo @param {(part:string,muted:boolean)=>void} setMute @param {(part:string)=>number} readLevel */
export function mountLabRack(panel, list, setSolo, setMute, readLevel) {
  document.body.classList.add('rack-preview')
  const layout = document.createElement('div')
  layout.className = 'rack-layout'
  const score = document.createElement('section')
  score.className = 'rack-score'
  const bank = document.createElement('section')
  bank.className = 'rack-bank'
  const title = document.createElement('h2')
  const emblem = document.createElement('img')
  emblem.className = 'rack-emblem'
  emblem.src = '../src-tauri/icons/otto-face.svg'
  emblem.alt = ''
  title.append(emblem, '音源ラック')
  panel.prepend(layout)
  layout.append(score, bank)
  for (const node of Array.from(panel.querySelectorAll(':scope > .catalog-row, :scope > .rack-progression'))) score.append(node)
  list.classList.add('rack-stack')
  bank.append(title,list)
  /** @type {Map<string,HTMLButtonElement>} */
  const solos = new Map()
  /** @type {Map<string,{row:HTMLElement,fill:HTMLElement,step:number}>} */
  const meters = new Map()
  /** @param {string|null} id */
  function solo(id) {
    for (const [key,button] of solos) {
      button.setAttribute('aria-pressed', String(key === id))
      const meter = meters.get(key)
      if (meter) meter.row.toggleAttribute('data-solo-muted', id !== null && key !== id)
    }
    setSolo(id)
  }
  const wide = matchMedia('(min-width: 1050px)')
  /** @type {HTMLDialogElement|null} */
  let active = null
  wide.addEventListener('change', () => active?.close())
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && active?.open && !active.matches(':modal') && !event.defaultPrevented) {
      active.close()
    }
  })
  for (const row of Array.from(list.children)) {
    if (!(row instanceof HTMLElement)) continue
    const part = row.dataset.mixPart
    const name = row.querySelector('strong')
    const power = row.querySelector(':scope > .oto-checkbox')
    const enabled = power?.querySelector('input')
    const technique = row.querySelector(':scope > .lab-technique-picker, :scope > label.lab-groove-picker')
    const level = row.querySelector(':scope > .lab-part-volume')
    if (!part || !name || !power || !enabled || !technique || !level) continue
    const label = name.textContent
    row.classList.add('rack-unit')
    const identity = document.createElement('button')
    identity.type = 'button'
    identity.className = 'rack-identity'
    const brand = document.createElement('small')
    brand.textContent = 'OTTO'
    name.removeAttribute('tabindex')
    name.removeAttribute('aria-label')
    identity.append(brand,name,engravedMark(part))
    identity.setAttribute('aria-label', label+'の詳細を開く')
    const patch = row.querySelector(':scope > .lab-voice-picker') ?? document.createElement('div')
    if (!patch.parentElement) {
      const caption = document.createElement('span')
      caption.textContent = 'リズムキット'
      patch.append(caption)
    }
    patch.classList.add('rack-patch')
    technique.classList.add('rack-technique')
    level.classList.add('rack-level')
    const meter = document.createElement('span')
    meter.className = 'rack-meter'
    meter.setAttribute('aria-hidden', 'true')
    const fill = document.createElement('span')
    meter.append(fill)
    level.append(meter)
    meters.set(part, {row,fill,step:0})
    const powerSwitch = document.createElement('button')
    powerSwitch.type = 'button'
    powerSwitch.className = 'rack-power'
    powerSwitch.setAttribute('aria-label',label+'の再生')
    powerSwitch.addEventListener('click', () => enabled.click())
    const soloButton = document.createElement('button')
    soloButton.type = 'button'
    soloButton.className = 'rack-solo'
    soloButton.textContent = 'S'
    soloButton.title = 'ソロ'
    soloButton.setAttribute('aria-label', label+'をソロ')
    soloButton.setAttribute('aria-pressed','false')
    solos.set(part,soloButton)
    soloButton.addEventListener('click', () => solo(soloButton.getAttribute('aria-pressed') === 'true' ? null : part))
    const muteButton = document.createElement('button')
    muteButton.type = 'button'
    muteButton.className = 'rack-mute'
    muteButton.textContent = 'M'
    muteButton.title = 'ミュート'
    muteButton.setAttribute('aria-label', label+'をミュート')
    muteButton.setAttribute('aria-pressed','false')
    muteButton.addEventListener('click', () => {
      const muted = muteButton.getAttribute('aria-pressed') !== 'true'
      muteButton.setAttribute('aria-pressed', String(muted))
      row.toggleAttribute('data-muted', muted)
      setMute(part, muted)
    })
    const switches = document.createElement('div')
    switches.className = 'rack-mix-switches'
    switches.append(muteButton, soloButton)
    const pickers = [patch, technique].flatMap(display => Array.from(display.querySelectorAll('select')))
    const sync = () => {
      for (const picker of pickers) picker.disabled = !enabled.checked
      row.dataset.enabled = String(enabled.checked)
      powerSwitch.setAttribute('aria-pressed',String(enabled.checked))
      powerSwitch.textContent = enabled.checked ? 'ON' : 'OFF'
      soloButton.disabled = !enabled.checked
      if (!enabled.checked && soloButton.getAttribute('aria-pressed') === 'true') solo(null)
    }
    enabled.addEventListener('input', sync)
    enabled.addEventListener('change', sync)
    sync()
    const edit = document.createElement('button')
    edit.type = 'button'
    edit.className = 'rack-edit'
    edit.textContent = '編集'
    edit.setAttribute('aria-label', label+'の設定を編集')
    const drawer = document.createElement('dialog')
    drawer.className = 'rack-drawer'
    drawer.id = 'rack-detail-'+part
    const header = document.createElement('header')
    header.className = 'rack-drawer-head'
    const heading = document.createElement('h2')
    heading.id = drawer.id+'-heading'
    heading.textContent = label+'の設定'
    drawer.setAttribute('aria-labelledby',heading.id)
    const close = document.createElement('button')
    close.type = 'button'
    close.textContent = '閉じる'
    close.className = 'melody-deep-toggle'
    close.addEventListener('click', () => drawer.close())
    header.append(engravedMark(part),heading,close)
    const details = document.createElement('div')
    details.className = 'rack-details'
    drawer.append(header,details)
    const controls = Array.from(row.children).filter(child =>
      child !== patch && child !== technique && child !== level)
    const groups = [
      {title:'音源', items:controls.filter(child => child === power || child.matches('[data-synth-tone], [data-lead-tone], [data-bass-tone], [role="status"]'))},
      {title:'フレーズ', items:controls.filter(child => child.matches('.lab-melody-player, .lab-feel-details:not([data-synth-tone]):not([data-lead-tone]):not([data-bass-tone])'))},
      {title:'エフェクト', items:controls.filter(child => child.matches('[data-part-effects]'))},
    ]
    /** @type {Array<()=>void>} */
    const refreshLabels = []
    for (const {title,items} of groups) {
      if (!items.length) continue
      const group = document.createElement('details')
      group.className = 'rack-settings-group'
      group.open = title === '音源'
      const summary = document.createElement('summary')
      summary.textContent = title
      const value = document.createElement('small')
      summary.append(value)
      refreshLabels.push(() => {
        if (title === 'エフェクト') {
          const effects = Array.from(row.querySelectorAll('[data-effect]:checked'), input => input.parentElement?.textContent?.trim())
          value.textContent = effects.join(' · ') || 'オフ'
        } else {
          const picker = title === '音源' ? patch : technique
          value.textContent = picker.querySelector('select')?.selectedOptions[0]?.label ?? picker.textContent
        }
      })
      const body = document.createElement('div')
      body.className = 'rack-settings-controls'
      body.append(...items)
      group.append(summary,body)
      details.append(group)
    }
    row.append(identity,patch,technique,level,switches,edit,powerSwitch,drawer)
    const knobs = Array.from(row.querySelectorAll('.rack-level input[type="range"], .tone-envelope-control input[type="range"]'))
      .filter(input => input instanceof HTMLInputElement).map(input => mountRackKnob(input))
    const refresh = () => {
      refreshLabels.forEach(update => update())
      knobs.forEach(update => update())
    }
    panel.addEventListener('change', () => { if (drawer.open) queueMicrotask(refresh) })
    drawer.addEventListener('close', () => {
      if (active === drawer && !drawer.open) active = null
    })
    for (const button of [identity,edit]) {
      button.setAttribute('aria-haspopup','dialog')
      button.setAttribute('aria-controls',drawer.id)
      button.addEventListener('click', () => {
        if (drawer.open) { drawer.close(); return }
        active?.close()
        active = drawer
        refresh()
        if (wide.matches) drawer.show()
        else drawer.showModal()
      })
    }
    row.addEventListener('click', e => {
      if (e.target === row) identity.click()
    })
    identity.addEventListener('keydown', e => {
      if (!['ArrowUp','ArrowDown'].includes(e.key) || e.target !== identity) return
      e.preventDefault()
      name.dispatchEvent(new KeyboardEvent('keydown',{key:e.key}))
      identity.focus()
    })
  }

  let meterTimer = 0
  function stopMeters() {
    window.clearInterval(meterTimer)
    meterTimer = 0
  }
  function updateMeters() {
    for (const [part,meter] of meters) {
      const silent = meter.row.dataset.enabled === 'false' ||
        meter.row.hasAttribute('data-muted') || meter.row.hasAttribute('data-solo-muted')
      const peak = silent ? 0 : readLevel(part)
      // Reserve the rightmost segments for louder peaks, as on a dB meter.
      const measured = peak > .001 ? Math.min(12, Math.max(1, Math.ceil((20 * Math.log10(peak) + 60) / 5))) : 0
      const step = silent ? 0 : Math.max(measured, meter.step - 1)
      if (step === meter.step) continue
      meter.step = step
      meter.fill.style.inlineSize = (step / 12 * 100) + '%'
    }
  }
  function syncMeters() {
    if (document.hidden) stopMeters()
    else if (!meterTimer) meterTimer = window.setInterval(updateMeters, 1000 / 30)
  }
  document.addEventListener('visibilitychange', syncMeters)
  window.addEventListener('pagehide', stopMeters)
  window.addEventListener('pageshow', syncMeters)
  syncMeters()

}


/** @param {HTMLElement} partList @param {(part:string)=>void} onVolumeChange */
export function mountLabRackControls(partList, onVolumeChange) {
  /** @type {Map<string, HTMLInputElement>} */
  const mixer = new Map()
  const orderStatus = document.createElement('span')
  orderStatus.className = 'lab-order-status'
  orderStatus.setAttribute('role', 'status')
  partList.after(orderStatus)

  /** @type {HTMLLIElement | null} */
  let draggedPart = null
  /** @type {HTMLLIElement | null} */
  let dropTarget = null

  function clearPartDrop() {
    dropTarget?.removeAttribute('data-part-drop')
    dropTarget = null
  }

  /** @param {HTMLLIElement} row */
  function announcePartPosition(row) {
    const position = Array.from(partList.children).indexOf(row) + 1
    orderStatus.textContent = `${row.querySelector('strong')?.textContent}を${position}番目に移動しました。`
  }

  for (const row of Array.from(partList.children)) {
    if (!(row instanceof HTMLLIElement)) continue
    const heading = row.querySelector('strong')
    if (!heading) continue
    const part = row.dataset.mixPart
    if (part) {
      const label = document.createElement('label')
      label.className = 'lab-part-volume'
      label.innerHTML = '<span>音量</span><input type="range" min="0" max="125" value="100"><output>100%</output>'
      const slider = label.querySelector('input')
      const value = label.querySelector('output')
      if (slider && value) {
        mixer.set(part, slider)
        slider.setAttribute('aria-label', `${heading.textContent}の音量`)
        slider.setAttribute('aria-valuetext', value.value)
        slider.addEventListener('input', () => {
          value.value = `${slider.value}%`
          slider.setAttribute('aria-valuetext', value.value)
          onVolumeChange(part)
        })
        row.insertBefore(label, row.querySelector('details'))
      }
    }
    heading.classList.add('lab-part-handle')
    heading.draggable = true
    heading.tabIndex = 0
    heading.title = 'ドラッグまたは上下キーで並べ替え'
    heading.setAttribute('aria-label', `${heading.textContent}の表示位置を並べ替え（上下キー）`)
    heading.addEventListener('keydown', event => {
      if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return
      event.preventDefault()
      const up = event.key === 'ArrowUp'
      const neighbor = up ? row.previousElementSibling : row.nextElementSibling
      if (!neighbor) return
      if (up) neighbor.before(row)
      else neighbor.after(row)
      heading.focus()
      announcePartPosition(row)
    })
    heading.addEventListener('dragstart', event => {
      if (!event.dataTransfer) return
      draggedPart = row
      event.dataTransfer.effectAllowed = 'move'
      event.dataTransfer.setData('text/plain', heading.textContent ?? '')
      event.dataTransfer.setDragImage(row, 16, 16)
    })
    heading.addEventListener('dragend', () => {
      draggedPart = null
      clearPartDrop()
    })
    row.addEventListener('dragover', event => {
      clearPartDrop()
      if (!draggedPart || draggedPart === row || !event.dataTransfer) return
      event.preventDefault()
      event.dataTransfer.dropEffect = 'move'
      const bounds = row.getBoundingClientRect()
      row.dataset.partDrop = event.clientY < bounds.top + bounds.height / 2 ? 'before' : 'after'
      dropTarget = row
    })
    row.addEventListener('dragleave', event => {
      if (dropTarget === row && !(event.relatedTarget instanceof Node && row.contains(event.relatedTarget))) clearPartDrop()
    })
    row.addEventListener('drop', event => {
      if (!draggedPart || dropTarget !== row) return
      event.preventDefault()
      if (row.dataset.partDrop === 'before') row.before(draggedPart)
      else row.after(draggedPart)
      announcePartPosition(draggedPart)
      clearPartDrop()
      draggedPart = null
    })
  }
  return mixer
}
