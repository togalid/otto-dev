const splitLabels = new Map([[1990,'1990年代前半'],[1995,'1990年代後半']])
/** @param {number} period */
export const periodLabel = period => splitLabels.get(period) ?? period + '年代'

/** @param {{periodStart:number}[]} reports */
export const orderedPeriods = reports => [...new Set(reports.map(report => report.periodStart))].sort((a,b) => a-b)

/** @typedef {{periodStart:number, columnGroups?:{sections:{track?:{year:number}}[]}[]}} DatedReport */

/** Use the earliest featured release in the shelf's period when available.
 * @param {DatedReport} report */
function featuredYear({periodStart, columnGroups}) {
  const years = (columnGroups ?? []).flatMap(group => group.sections
    .flatMap(({track}) => track && Number.isInteger(track.year) ? [track.year] : []))
  const end = periodStart + (splitLabels.has(periodStart) ? 5 : 10)
  const inPeriod = years.filter(year => year >= periodStart && year < end)
  return inPeriod.length ? Math.min(...inPeriod) : years.length ? Math.min(...years) : periodStart
}

/** @template {DatedReport} Report @param {readonly Report[]} reports */
export function reportsInChronologicalOrder(reports) {
  return reports.map(report => ({report, year:featuredYear(report)}))
    .sort((a,b) => a.report.periodStart - b.report.periodStart || a.year - b.year)
    .map(({report}) => report)
}
