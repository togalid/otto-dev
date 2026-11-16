/** @param {number} count @param {number[]} breaks @param {number} size */
export function studioScorePages(count, breaks, size=8) {
 const pages=[]
 let start=0
 const boundaries=[...new Set(breaks.filter(bar=>Number.isInteger(bar) && bar>0 && bar<count))].sort((a,b)=>a-b)
 for(const boundary of [...boundaries,count]){
  while(start<boundary){const end=Math.min(start+size,boundary);pages.push({start,end});start=end}
 }
 return pages
}
/** @param {{start:number,end:number}[]} pages @param {number} bar */
export function studioPageForBar(pages,bar){const index=pages.findIndex(page=>bar<page.end);return index<0?Math.max(0,pages.length-1):index}
