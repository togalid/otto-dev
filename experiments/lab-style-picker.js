import {orderedPeriods,periodLabel} from './genre-periods.js'

/** Group the live choices by the library's catalogue order; keep every option usable if it cannot load.
 * @param {HTMLSelectElement} select */
export async function groupLabStyles(select) {
  try {
    const response = await fetch('./genre-reports.json')
    if (!response.ok) return
    /** @type {{id:string,periodStart:number}[]} */
    const reports = await response.json()
    const selected = select.value
    const options = new Map(Array.from(select.options,option => [option.value,option]))
    const custom = options.get('')
    if (!custom) return
    options.delete('')
    const groups = orderedPeriods(reports).map(period => {
      const group = document.createElement('optgroup')
      group.label = periodLabel(period)
      for (const report of reports) {
        if (report.periodStart !== period) continue
        const id = report.id === 'touhou-early-windows' ? 'touhou' : report.id
        const option = options.get(id)
        if (option) {
          group.append(option)
          options.delete(id)
        }
      }
      return group
    })
    if (options.size) {
      const extras = document.createElement('optgroup')
      extras.label = '実験室のスタイル'
      extras.append(...options.values())
      groups.push(extras)
    }
    select.replaceChildren(custom,...groups)
    select.value = selected
  } catch {
    // The audio presets also work when the article catalogue is unavailable.
  }
}
