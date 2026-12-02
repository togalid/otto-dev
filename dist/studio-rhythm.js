export const rhythmScaleChoices = /** @type {const} */ ([[1, '4分'], [2, '2分'], [4, '全音']])

import { h } from './vendor/vue.runtime.esm-browser.prod.js'

/** @param {boolean} palette */
function buildRhythmPatterns(palette) {
  const basePatterns = [[1],[.5,.5],[.75,.25],[.25,.75],[.25,.25,.5],[.25,.5,.25],[.5,.25,.25],[.25,.25,.25,.25]]
  const generatedPatterns = [...basePatterns, ...basePatterns.flatMap(durations => Array.from({length:(1 << durations.length) - 1}, (_, mask) =>
    durations.map((duration, i) => (mask + 1) & (1 << i) ? -duration : duration)))].map(durations => durations.reduce(/** @param {number[]} result */ (result, duration) => {
      if (duration < 0 && (result.at(-1) ?? 0) < 0) result[result.length - 1] += duration
      else result.push(duration)
      return result
    }, []))
  const phrases = generatedPatterns.filter((durations, index) => generatedPatterns.findIndex(candidate => candidate.join(',') === durations.join(',')) === index)
    .sort((a, b) => a[0] < 0 && b[0] < 0 ? a[0] - b[0] : a[0] < 0 ? 1 : b[0] < 0 ? -1 : 0).map(durations => ({durations}))
  const sixteenthPatterns = phrases.filter(phrase => phrase.durations.length > 1 && phrase.durations.some(duration => Math.abs(duration) % .5 !== 0))
  if (palette) phrases.push(
    {durations:[.375, .375, .25]},
    {durations:[.25, .375, .375]},
    {durations:[.375, .25, .375]},
    {durations:[.75, .125, .125]},
  )
  const excluded = [7, 9, 11, 12, 13, 14, 15, 16, 17, 18, 19, 21, 24, 26, 28]
  const paletteIndices = phrases.map((_, index) => index).filter(index => {
    const phrase = phrases[index]
    const number = sixteenthPatterns.indexOf(phrase) + 1
    return phrase.durations[0] > 0 && !excluded.includes(number)
  })
  const pairs = new Map()
  const seenPartners = new Set()
  if (palette) for (const index of paletteIndices) {
    const durations = phrases[index].durations
    const unit = durations.length === 1 ? 1 : durations.every(value => Math.abs(value) % .5 === 0) ? .5 : .25
    let remaining = 1 - unit
    const partner = [-unit]
    for (const duration of durations) {
      if (remaining <= 0) break
      const length = Math.min(Math.abs(duration), remaining)
      const part = duration < 0 ? -length : length
      if (part < 0 && (partner.at(-1) ?? 0) < 0) partner[partner.length - 1] += part
      else partner.push(part)
      remaining -= length
    }
    const key = partner.join(',')
    if (seenPartners.has(key)) continue
    seenPartners.add(key)
    pairs.set(index, phrases.length)
    phrases.push({durations:partner})
  }
  if (palette) {
    const alternating = phrases.findIndex(phrase => phrase.durations.join(',') === '0.25,-0.25,0.25,-0.25')
    if (alternating >= 0) {
      if (!paletteIndices.includes(alternating)) paletteIndices.push(alternating)
      const partner = phrases.findIndex(phrase => phrase.durations.join(',') === '-0.25,0.25,-0.25,0.25')
      if (partner >= 0) pairs.set(alternating, partner)
    }
  }
  if (palette) {
    const middle = paletteIndices.find(index => phrases[index].durations.join(',') === '0.25,0.5,0.25')
    if (middle !== undefined) {
      pairs.set(middle, phrases.length)
      phrases.push({durations:[-.25, .5, .25]})
    }
    const parent = paletteIndices.find(index => phrases[index].durations.join(',') === '0.5,0.25,0.25')
    if (parent !== undefined) {
      pairs.set(parent, phrases.length)
      phrases.push({durations:[-.5, .25, .25]})
    }
    const pickup = paletteIndices.find(index => phrases[index].durations.join(',') === '0.25,0.25,0.25,0.25')
    if (pickup !== undefined) {
      pairs.set(pickup, phrases.length)
      phrases.push({durations:[-.75, .25]})
    }
  }
  return {phrases, paletteIndices, pairs}
}

export const rhythmPatterns = buildRhythmPatterns(false)
export const rhythmPalette = buildRhythmPatterns(true)

/** @param {number[]} durations @param {number} [scale] */
export function rhythmReadings(durations, scale = 1) {
  const patterns = new Map([
    ['1',['ター']], ['0.75,0.25',['ター','ラ']], ['0.25,0.75',['タ','ラー']],
    ['0.5,0.5',['タ','タ']], ['0.25,0.25,0.5',['タ','タ','ター']],
    ['0.25,0.5,0.25',['タ','ター','タ']], ['0.5,0.25,0.25',['ター','タ','タ']],
    ['0.25,0.25,0.25,0.25',['タ','ラ','ラ','ラ']],
  ])
  const normalized = durations.map(duration => duration / scale)
  const exact = patterns.get(normalized.join(','))
  if (exact) return exact
  return normalized.map((duration, index) => duration < 0
    ? '(ウン)'.repeat(Math.floor(-duration)) + ((-duration % 1) >= .5 ? '(ウ)' : '') + ((-duration % .5) >= .25 ? '(ッ)' : '')
    : duration >= 1 ? 'タ' + 'ー'.repeat(Math.floor(duration)) + (duration % 1 >= .5 ? 'ン' : '')
      : duration >= .75 ? (index > 0 && durations[index - 1] > 0 ? 'ラー' : 'ター')
      : duration >= .5 ? 'タン' : index > 0 && durations[index - 1] > 0 ? 'ラ' : 'タ')
}

/** @param {number} duration @param {boolean} [beamed] @param {boolean} [slash] */
export function noteIcon(duration, beamed = false, slash = false) {
  return h('svg', {class:'arrange-rhythm-icon', viewBox:'0 0 24 32', 'aria-hidden':'true'}, [
    slash ? h('path', {class:'score-slash-head', d:'M3.5 28 L12.5 19 L12.5 23 L3.5 32 Z',stroke:'currentColor','stroke-width':.7,fill:duration >= 2 ? 'white' : 'currentColor'}) : h('ellipse', {cx:8,cy:25,rx:5,ry:3.2,transform:'rotate(-22 8 25)',stroke:'currentColor','stroke-width':1.5,fill:duration >= 2 ? 'none' : 'currentColor'}),
    duration < 4 ? h('path', {d:slash ? 'M12.5 23V3' : 'M12.5 25V3',fill:'none',stroke:'currentColor','stroke-width':1.8}) : null,
    !beamed && duration <= .75 ? h('path',{d:'M12.5 3c1 3 7 4 5 10',fill:'none',stroke:'currentColor','stroke-width':1.8,'stroke-linecap':'round'}) : null,
    !beamed && duration <= .375 ? h('path',{d:'M12.5 8c1 3 7 4 5 10',fill:'none',stroke:'currentColor','stroke-width':1.8,'stroke-linecap':'round'}) : null,
    !beamed && duration <= .125 ? h('path',{d:'M12.5 13c1 3 7 4 5 10',fill:'none',stroke:'currentColor','stroke-width':1.8,'stroke-linecap':'round'}) : null,
    !beamed && duration <= .0625 ? h('path',{d:'M12.5 18c1 3 7 4 5 10',fill:'none',stroke:'currentColor','stroke-width':1.8,'stroke-linecap':'round'}) : null,
    [.1875,.375,.75,1.5,3].includes(duration) ? h('circle',{cx:19,cy:25,r:1.5,fill:'currentColor'}) : null,
  ])
}

/** @param {number} duration */
export function restIcon(duration) {
  const base = duration === 3 ? 2 : duration === 1.5 ? 1 : duration === .75 ? .5 : duration === .375 ? .25 : duration === .1875 ? .125 : duration
  const shape = base >= 2
    ? h('rect', {x:5,y:base === 4 ? 9 : 12,width:14,height:5,fill:'currentColor'})
    : base === 1
      ? h('path', {d:'M8 2l9 9-5 7 5 6c-3-1.5-6-.4-6 2.2 0 1.5 1 2.9 2.7 4.4-4.7-1.2-6.8-3.9-6-6.6.5-1.6 1.9-2.5 3.6-2.7L7 16l5-7z',fill:'currentColor'})
      : [
        h('path', {d:'M17 6h1.5L11 29H9.5z M17 8c-2 4-7 7-11 4l1-1c4 1 7-1 10-5z',fill:'currentColor'}),
        h('circle', {cx:6.5,cy:9.5,r:2.6,fill:'currentColor'}),
        base <= .25 ? h('path', {d:'M14 15c-2 4-7 7-11 4l1-1c4 1 7-1 10-5z M6 16.5a2.6 2.6 0 1 1-5.2 0 2.6 2.6 0 0 1 5.2 0',fill:'currentColor'}) : null,
        base <= .125 ? h('path', {d:'M12 21c-2 4-7 7-11 4l1-1c4 1 7-1 10-5z M4 22.5a2.6 2.6 0 1 1-5.2 0 2.6 2.6 0 0 1 5.2 0',fill:'currentColor'}) : null,
        base <= .0625 ? h('circle', {cx:2,cy:27,r:2.6,fill:'currentColor'}) : null,
      ]
  return h('svg', {class:'arrange-rhythm-icon',viewBox:'0 0 24 32','aria-hidden':'true'}, [shape, [.1875,.375,.75,1.5,3].includes(duration) ? h('circle',{cx:20,cy:16,r:1.5,fill:'currentColor'}) : null])
}

/** Split a sustained note at the midpoint for notation without changing its playback.
 * @param {number[]} durations
 * @returns {{duration:number, tieNext:boolean}[]}
 */
export function rhythmDisplaySegments(durations) {
  const total = durations.reduce((sum, value) => sum + Math.abs(value), 0)
  const splitDottedPattern = durations.length === 3 && durations.filter(value => value > 0 && Math.abs(value / total - .375) < 1e-8).length === 2
  let position = 0
  return durations.flatMap(duration => {
    const start = position
    position += Math.abs(duration)
    const boundary = total / 2
    if (splitDottedPattern && duration > 0 && start < boundary && position > boundary) {
      return [{duration:boundary - start, tieNext:true}, {duration:position - boundary, tieNext:false}]
    }
    return [{duration, tieNext:false}]
  })
}

/** @param {number} duration @param {boolean} beamed @param {boolean} tieNext @param {boolean} nextBeamed @param {number} [nextDuration] @param {boolean} [slash] */
export function rhythmPreviewGlyph(duration, beamed, tieNext, nextBeamed, nextDuration = Infinity, slash = false) {
  return [
    noteIcon(duration, beamed, slash),
    tieNext ? h('span', {class:'arrange-preview-tie', style:{width:'calc(100% + 2px)'}}) : null,
    nextBeamed ? h('span', {class:'arrange-preview-beam', style:{width:'calc(100% + 2px)'}}) : null,
    beamed && duration <= .375 ? h('span', {
      class:'arrange-preview-beam arrange-preview-beam-second',
      style:nextBeamed && nextDuration <= .375 ? {width:'calc(100% + 2px)'} : {width:'5px', left:nextBeamed ? '12px' : '7px'},
    }) : null,
  ]
}

/** @param {number[]} durations @param {number} [spacing] @param {number} [tripletStart] */
export function rhythmButtonNotation(durations, spacing = 16, tripletStart = -1) {
  const segments = rhythmDisplaySegments(durations)
  durations = segments.map(segment => segment.duration)
  const items = []
  for (let i = 0; i < durations.length;) {
    const duration = durations[i]
    if (duration < 0) { items.push(restIcon(-duration)); i++; continue }
    let end = i + 1
    if (duration <= .75) while (end < durations.length && durations[end] > 0 && durations[end] <= .75) end++
    if (end - i < 2) { items.push(noteIcon(duration)); i++; continue }
    const group = durations.slice(i, end)
    const firstStem = 11
    const children = group.flatMap((length, index) => {
      const x = firstStem + index * spacing
      return [h('ellipse', {cx:x - 4.5,cy:25,rx:5,ry:3.2,transform:`rotate(-22 ${x - 4.5} 25)`,fill:'currentColor'}),
        h('path', {d:`M${x} 25V4`,stroke:'currentColor','stroke-width':1.8}),
        (length === .75 || length === .375 || length === .1875) ? h('circle', {cx:x + 5,cy:25,r:1.5,fill:'currentColor'}) : null]
    })
    children.push(h('path', {d:`M${firstStem} 4H${firstStem + (group.length - 1) * spacing}`,stroke:'currentColor','stroke-width':3}))
    group.forEach((_, index) => {
      if (segments[i + index].tieNext && index + 1 < group.length) {
        const x = firstStem + index * spacing - 4.5
        children.push(h('path', {d:`M${x + 3} 29 Q${x + spacing / 2} 35 ${x + spacing - 3} 29`, fill:'none', stroke:'currentColor', 'stroke-width':1.3}))
      }
    })
    for (let j = 0; j < group.length;) {
      if (group[j] > .375) { j++; continue }
      const first = j
      while (j + 1 < group.length && group[j + 1] <= .375) j++
      const left = firstStem + first * spacing
      const right = first === j ? left + (first === group.length - 1 ? -6 : 6) : firstStem + j * spacing
      children.push(h('path', {d:`M${left} 9H${right}`,stroke:'currentColor','stroke-width':3}))
      j++
    }
    group.forEach((length, index) => {
      if (length > .1875) return
      const x = firstStem + index * spacing
      children.push(h('path', {d:`M${x} 14H${x + (index === group.length - 1 ? -6 : 6)}`,stroke:'currentColor','stroke-width':3}))
      if (length <= .0625) children.push(h('path', {d:`M${x} 19H${x + (index === group.length - 1 ? -6 : 6)}`,stroke:'currentColor','stroke-width':3}))
    })
    const hasTriplet = tripletStart >= i && tripletStart + 2 < end
    if (hasTriplet) children.push(h('text', {x:firstStem + (tripletStart - i + 1) * spacing,
      y:-1, 'text-anchor':'middle', 'font-size':10, fill:'currentColor'}, '3'))
    items.push(h('svg', {class:'arrange-beamed-notes', viewBox:`0 ${hasTriplet ? -10 : 0} ${group.length * spacing + 4} ${hasTriplet ? 42 : 32}`,
      width:group.length * spacing + 4, height:hasTriplet ? 42 : 32, 'aria-hidden':'true'}, children))
    i = end
  }
  return items
}


/** @param {number} length @param {number} count */
export function tupletWrittenDuration(length, count) {
  return length / (count === 3 ? 2 : count >= 9 ? 8 : 4)
}

/** @param {number} length @param {number} count @param {number} rest */
export function tupletButtonNotation(length, count, rest) {
  const nominal = tupletWrittenDuration(length,count)
  const levels = nominal >= 1 ? 0 : nominal >= .5 ? 1 : nominal >= .25 ? 2 : 3
  const step = 14
  const width = (count - 1) * step + 24
  /** @param {number} index */
  const beamed = index => index !== rest && levels > 0 &&
    ((index > 0 && index - 1 !== rest) || (index < count - 1 && index + 1 !== rest))
  /** @param {number} x @param {number} y @param {string} glyph */
  const symbol = (x,y,glyph) => h('text',{x,y,fill:'currentColor','font-size':24,class:'arrange-tuplet-music'},glyph)
  const bracket = !levels || rest >= 0
  const middle = (width - 7) / 2
  return h('svg',{class:'arrange-tuplet-button-notation',viewBox:`0 0 ${width} 46`,width,height:46,'aria-hidden':'true'},[
    bracket ? h('path',{d:`M9 17v-4H${middle-8} M${middle+8} 13H${width-13}v4`,fill:'none',stroke:'currentColor'}) : null,
    h('text',{x:middle,y:bracket ? 16 : 12,'text-anchor':'middle','font-size':11,fill:'currentColor'},String(count)),
    ...Array.from({length:count},(_,index)=>{
      const x = 9 + index * step
      if (index === rest) return symbol(x,32,nominal >= 2 ? '\uE4E4' : ['\uE4E5','\uE4E6','\uE4E7','\uE4E8'][levels])
      const beam = beamed(index)
      const stemX = x + 6.5
      const top = bracket ? 20 : 17
      return h('g',[
        symbol(x,36, nominal >= 2 ? '\uE0A3' : '\uE0A4'),
        h('path',{d:`M${stemX} 36V${top}`,stroke:'currentColor'}),
        beam && index+1 < count && index+1 !== rest
          ? Array.from({length:levels},(_,level)=>h('path',{d:`M${stemX} ${top+level*4}h${step}`,stroke:'currentColor','stroke-width':2})) : null,
        !beam && levels ? symbol(stemX,top,['','\uE240','\uE242','\uE244'][levels]) : null,
      ])
    }),
  ])
}

const omittedMelodyPatterns = new Set([
  '0.375,0.375,0.25', '0.25,0.375,0.375', '0.375,0.25,0.375',
  '-0.25,0.375,0.375', '-0.25,0.25,0.375,0.125', '-0.25,0.375,0.25,0.125',
])

/** @param {number} index */
export function isOmittedMelodyPattern(index) {
  return omittedMelodyPatterns.has(rhythmPalette.phrases[index]?.durations.join(','))
}

/** @param {number} direction @param {number} scale */
export function rhythmPaletteChoice(direction, scale) {
  const {phrases, pairs} = rhythmPalette
  const baseDurations = phrases[direction].durations
  const pairIndex = [...pairs].find(([, partner]) => partner === direction)?.[0] ?? direction
  const pairDurations = phrases[pairIndex].durations
  const durations = baseDurations.map(duration => duration * scale)
  const readings = rhythmReadings(durations, scale)
  const names = new Map([[.25 * scale, scale === .5 ? '32分' : scale === 1 ? '16分' : scale === 2 ? '8分' : '4分'], [.375 * scale, scale === .5 ? '付点32分' : scale === 1 ? '付点16分' : scale === 2 ? '付点8分' : '付点4分']])
  const label = baseDurations.join(',') === '0.75,0.125,0.125' && scale === 2 ? '付点4分・16分・16分' : baseDurations.every(duration => duration > 0) && baseDurations.some(duration => duration === .375) ? durations.map(duration => names.get(duration)).join('・') : readings.join('')
  const phraseLength = durations.reduce((sum, value) => sum + Math.abs(value), 0)
  return {durations, label, phraseLength, pairIndex, group:pairDurations.length === 1 ? 4 : pairDurations.every(duration => Math.abs(duration) % .5 === 0) ? 8 : 16}
}

// Selection and playback update the buttons, but their notation only changes with the rhythm.
/** @param {{values:string, spacing?:number}} props */
function PaletteNotation({values, spacing}) {
  return h('span', {class:'arrange-rhythm-notation', 'aria-hidden':'true'},
    rhythmButtonNotation(values.split(',').map(Number), spacing))
}

/** @param {ReturnType<typeof rhythmPaletteChoice>} choice @param {Record<string, unknown>} props @param {number} [spacing] */
export function rhythmPaletteButton(choice, props, spacing) {
  const {durations, label, phraseLength, pairIndex, group} = choice
  const values = durations.join(',')
  return h('button', {
    type:'button', class:'arrange-swing-step', 'aria-label':label,
    'data-starts-with-rest':durations[0] < 0, 'data-rhythm-group':group,
    'data-rhythm-pair':pairIndex, 'data-rhythm-length':phraseLength,
    'data-rhythm-values':values, ...props,
  }, [h(PaletteNotation, {values, spacing})])
}
