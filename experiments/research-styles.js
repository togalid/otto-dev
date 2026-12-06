import {styles as tens} from './tens-studies.js'
import {styles as recent} from './recent-studies.js'
import {styles as nineties} from './nineties-studies.js'
import {styles as classic} from './classic-studies.js'
import {styles as sixtiesAdditions} from './sixties-additions.js'
import {styles as eightiesAdditions} from './eighties-additions.js'
import {styles as earlyNinetiesAdditions} from './early-nineties-additions.js'
import {styles as eraAdditions} from './era-additions.js'
import * as idol from './idol-kayo.js'
import * as mixture from './mixture-rock.js'
import * as shibuya from './neo-shibuya.js'
import { styles as dance } from './dance-genres.js'
import { styles as scenes } from './scene-genres.js'
import { styles as media } from './media-genres.js'
import { styles as rnbPop } from './rnb-pop-genres.js'

/** @typedef {typeof idol.pattern & {fixedMelody?:boolean, chordChanges?:{bar:number,beat:number,symbol:string,root:number,notes:number[]}[], backingTechnique?:string, backingByBar?:number[][][], backingNotesByBar?:import('./lab-style-sample.js').BackingEvent[][], bassByBar?:number[][][], kicksByBar?:number[][], snaresByBar?:number[][], hatsByBar?:number[][], openHatsByBar?:number[][], stringsByBar?:number[][][], guitar?:{voice:string,byBar:number[][][],release?:number}, percussionByBar?:import('./lab-style-sample.js').StyleDrumHit[][]}} ResearchPattern */
/** @typedef {Omit<typeof idol,'title'|'improv'|'pattern'|'column'> & {column?:typeof idol.column, title:string, improv:import('./lab-improv.js').ImprovSettings, pattern:ResearchPattern}} ResearchStyle */
/** @typedef {string & {readonly __researchStyle: unique symbol}} ResearchStyleId */
/** @type {Record<ResearchStyleId, ResearchStyle>} */
export const researchStyles = Object.fromEntries([
  ['idol-kayo', idol], ['mixture-rock', mixture], ['neo-shibuya', shibuya],
  ...[...dance, ...scenes, ...media, ...rnbPop, ...recent, ...tens, ...nineties, ...classic, ...sixtiesAdditions, ...eightiesAdditions, ...earlyNinetiesAdditions, ...eraAdditions].map(style => [style.id, style]),
])

/** @param {string|null} key @returns {key is ResearchStyleId} */
export function isResearchStyle(key) {
  return key !== null && Object.hasOwn(researchStyles, key)
}

/** @template {keyof ResearchStyle} K @param {K} field */
export function researchField(field) {
  return /** @type {Record<ResearchStyleId,ResearchStyle[K]>} */ (Object.fromEntries(
    Object.entries(researchStyles).map(([id, style]) => [id, style[field]])))
}
