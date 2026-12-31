import { useState } from 'react'

const num = v => v == null ? 'n/a' : v.toLocaleString('en-US')
export const monthName = m => { const d = new Date(m + '-01T00:00:00'); return isNaN(d) ? m : d.toLocaleDateString('en-US', { month: 'short', year: '2-digit' }) }

export function MonthBars({ data }) {
  const best = data.reduce((b, d, i) => d.revenue > data[b].revenue ? i : b, 0)
  const [hover, setHover] = useState(null)
  const on = hover ?? best, max = Math.max(...data.map(d => d.revenue), 0) || 1
  const current = data[on] ?? data[0]
  return <>
    <p className="mb-4 flex flex-wrap items-baseline gap-x-3" aria-live="polite"><b className="text-3xl font-semibold tracking-tight">{num(current.revenue)}</b><span className="faint text-sm">{monthName(current.month)}{on === best ? ' · strongest month' : ''}</span></p>
    <div className="overflow-x-auto pb-1"><div className="grid grid-flow-col auto-cols-fr gap-1" onMouseLeave={() => setHover(null)}>
      {data.map((d, i) => <button key={d.month} type="button" className={'mcol' + (i === on ? ' on' : '')} aria-label={`${monthName(d.month)}: ${num(d.revenue)}`} onMouseEnter={() => setHover(i)} onFocus={() => setHover(i)} onClick={() => setHover(i)}>
        <span className="mtrack"><span className="mfill" style={{ height: Math.max(0, d.revenue / max * 100) + '%', animationDelay: i * 40 + 'ms' }}/></span>
        <span className={'text-[11px] whitespace-nowrap ' + (i === on ? 'font-bold' : 'faint')}>{data.length > 12 ? monthName(d.month) : monthName(d.month).split(' ')[0]}</span></button>)}
    </div></div>
  </>
}

const color = i => `var(--c${i % 5 + 1})`
export function Donut({ rows }) {
  const [focus, setFocus] = useState(null)
  const total = rows.reduce((s, r) => s + Math.max(0, r.revenue), 0) || 1
  let start = 0
  const parts = rows.map(r => { const len = Math.max(0, r.revenue) / total * 100, part = { ...r, len, start }; start += len; return part })
  const shown = parts[focus ?? 0]
  return <div className="flex flex-wrap items-center justify-center gap-6">
    <div className="relative h-44 w-44">
      <svg viewBox="0 0 160 160" className="h-full w-full -rotate-90" aria-hidden="true">{parts.map((p, i) => <circle key={p.name} cx="80" cy="80" r="62" fill="none" strokeWidth="22" pathLength="100" stroke={color(i)} strokeDasharray={`${Math.max(0, p.len - .8)} 100`} strokeDashoffset={-p.start} opacity={focus == null || focus === i ? 1 : .3} onMouseEnter={() => setFocus(i)} onMouseLeave={() => setFocus(null)}/>)}</svg>
      <div className="pointer-events-none absolute inset-0 grid place-content-center text-center"><b className="text-3xl font-semibold">{Math.round(shown.len)}%</b><small className="faint">{shown.name}</small></div>
    </div>
    <ul className="min-w-48 flex-1">{parts.map((p, i) => <li key={p.name}><button type="button" onMouseEnter={() => setFocus(i)} onMouseLeave={() => setFocus(null)} onFocus={() => setFocus(i)} onBlur={() => setFocus(null)} className="flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-sm hover:bg-(--well)">
      <i className="h-2.5 w-2.5 rounded-[3px]" style={{ background: color(i) }}/><span className="muted flex-1 text-left">{p.name}</span><b>{num(p.revenue)}</b></button></li>)}</ul>
  </div>
}

export function RankBars({ rows }) {
  const max = Math.max(...rows.map(r => r.revenue), 0) || 1
  return <ol className="space-y-3">{rows.map((r, i) => <li key={r.name}>
    <div className="mb-1 flex justify-between gap-3 text-sm"><span className="muted break-all">{r.name}</span><b>{num(r.revenue)}</b></div>
    <div className="h-2.5 overflow-hidden rounded-full bg-(--well)"><div className="h-full rounded-full transition-all" style={{ width: Math.max(0, r.revenue / max * 100) + '%', background: i ? 'var(--c2)' : 'var(--c1)' }}/></div></li>)}</ol>
}

/** Half-circle meter for a 0–100 figure. */
export function Gauge({ value, label }) {
  const arc = 'M30 125 A90 90 0 0 1 210 125'
  return <div className="relative mx-auto max-w-72"><svg viewBox="0 0 240 140" className="w-full" role="img" aria-label={`${label}: ${value}%`}>
    <path d={arc} fill="none" stroke="currentColor" opacity=".18" strokeWidth="18" strokeLinecap="round"/>
    <path d={arc} fill="none" stroke="currentColor" strokeWidth="18" strokeLinecap="round" pathLength="100" strokeDasharray={`${value} 200`}/>
  </svg><div className="absolute inset-x-0 bottom-0 text-center"><b className="text-4xl font-semibold tracking-tight">{value}%</b><br/><small className="opacity-70">{label}</small></div></div>
}
