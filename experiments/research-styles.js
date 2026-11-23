import * as idol from './idol-kayo.js'
import * as mixture from './mixture-rock.js'
import * as shibuya from './neo-shibuya.js'
import { styles as dance } from './dance-genres.js'
import { styles as scenes } from './scene-genres.js'
import { styles as media } from './media-genres.js'

/** @typedef {typeof idol.pattern & {backingTechnique?:string, backingByBar?:number[][][], bassByBar?:number[][][], kicksByBar?:number[][], snaresByBar?:number[][], hatsByBar?:number[][], openHatsByBar?:number[][]}} ResearchPattern */
/** @typedef {Omit<typeof idol,'title'|'improv'|'pattern'> & {title:string, improv:import('./lab-improv.js').ImprovSettings, pattern:ResearchPattern}} ResearchStyle */
/** @typedef {string & {readonly __researchStyle: unique symbol}} ResearchStyleId */
/** @type {Record<ResearchStyleId, ResearchStyle>} */
export const researchStyles = Object.fromEntries([
  ['idol-kayo', idol], ['mixture-rock', mixture], ['neo-shibuya', shibuya],
  ...[...dance, ...scenes, ...media].map(style => [style.id, style]),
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
