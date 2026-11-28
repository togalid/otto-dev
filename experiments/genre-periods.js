const splitLabels = new Map([[1990,'1990年代前半'],[1995,'1990年代後半']])
/** @param {number} period */
export const periodLabel = period => splitLabels.get(period) ?? period + '年代'

/** @param {{periodStart:number}[]} reports */
export const orderedPeriods = reports => [...new Set(reports.map(report => report.periodStart))].sort((a,b) => a-b)
