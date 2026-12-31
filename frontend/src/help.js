import { monthName } from './charts'
const f = n => n.toLocaleString('en-US')

export const FAQ = [
  ['What files can I upload?', 'CSV, Excel, JSON, XML, Parquet or text files up to 5 MB.', /file|upload|csv|excel|xlsx|size|format/],
  ['Why are some charts missing?', 'Sales charts need columns named revenue, date, region or product. Profit figures need a profit column.', /chart|missing|column|graph/],
  ['Who can see my data?', 'Each account sees only its own uploads. If AI answers are switched on, computed summaries are sent to the AI provider, not your raw rows.', /see|private|privacy|safe|secure|who/],
  ['Are the answers made by AI?', 'Totals are always calculated by the program. Every answer says whether AI wrote it and shows the figures used.', /\bai\b|accurate|trust|answer/],
  ['How do I clean my data?', 'Open a dataset, choose Explore, then remove duplicates, remove incomplete rows or fill numbers with the median. A cleaned copy is saved and your original is kept.', /clean|duplicate|blank|empty/],
  ['Can I run my own queries?', 'Yes. The SQL tab accepts SELECT queries against a table named data and shows up to 500 rows.', /sql|query|select/],
  ['How do I save a report?', 'Draw a chart in the workspace, then choose Print or save as PDF.', /pdf|print|report|export|save/],
]

/** Plain-language findings, worked out from the figures already on screen. */
export function insights(a) {
  const out = [], k = a.kpis, top = key => a.groups[key]?.[0]
  if (k.revenue != null) out.push(`Total revenue is ${f(k.revenue)}${k.margin_pct != null ? `, with a ${k.margin_pct}% profit margin` : ''}.`)
  if (top('product')) out.push(`${top('product').name} earns the most: ${f(top('product').revenue)}${k.revenue > 0 ? ` (${Math.round(top('product').revenue / k.revenue * 100)}% of revenue)` : ''}.`)
  if (top('region')) out.push(`${top('region').name} is your strongest region at ${f(top('region').revenue)}.`)
  if (a.monthly.length > 1) {
    const by = [...a.monthly].sort((x, y) => y.revenue - x.revenue)
    out.push(`Best month: ${monthName(by[0].month)}. Weakest: ${monthName(by.at(-1).month)}.`)
  }
  out.push(a.completeness === 100 && !a.duplicates ? 'Your data is complete and has no duplicate rows.' : `${a.completeness}% of cells are filled and ${f(a.duplicates)} rows are duplicates. Cleaning is worth a look.`)
  return out
}

/** Offline fallback. It covers common things only; open questions need the AI. */
export function reply(q, analysis) {
  const t = q.toLowerCase().trim(), say = []
  const sum = t.match(/(-?\d+(?:\.\d+)?)\s*([-+*/x])\s*(-?\d+(?:\.\d+)?)\s*=?\??$/)
  if (sum) { const a = +sum[1], b = +sum[3], o = sum[2]; return o === '/' && !b ? 'You cannot divide by zero.' : `The answer is ${o === '+' ? a + b : o === '-' ? a - b : o === '/' ? a / b : a * b}.` }
  if (/^(hi|hello|hey|namaste)\b/.test(t)) return 'Hi, I am Aimy. Ask me about your data or how to use AIM.'
  if (/thank/.test(t)) return 'You are welcome!'
  if (/\b(today|date|time)\b/.test(t)) return 'It is ' + new Date().toLocaleString() + ' on your device.'
  if (analysis) {
    const found = insights(analysis)
    if (/product|region|month|trend|best|worst/.test(t)) say.push(...found.filter(s => new RegExp(t.includes('product') ? 'earns' : t.includes('region') ? 'region' : 'month', 'i').test(s)))
    else if (/revenue|profit|margin|sales/.test(t)) say.push(found[0])
    else if (/summar|explain|data|insight/.test(t)) say.push(...found)
  }
  if (say.length) return say.join('\n')
  return FAQ.find(([, , re]) => re.test(t))?.[1] ?? 'I cannot answer that without the AI service. Offline, I can help with your sales figures, simple sums and how to use AIM.'
}
