import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

export const Mark = ({ size = 24 }) => <svg width={size} height={size} viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
  <path className="draw" pathLength="1" d="M5 36 L18 7 Q20 3 22 7 L35 36" strokeWidth="5"/>
  <path className="draw" pathLength="1" d="M12 29 L18 23 L23 26 L31 16" strokeWidth="3" opacity=".55"/>
  <circle cx="33" cy="13" r="3.5" fill="currentColor" stroke="none"/></svg>
export const Logo = () => <Link to="/" className="flex items-center gap-2.5 text-xl font-bold tracking-tight"><span className="grid h-10 w-10 place-items-center rounded-[13px] bg-(--pill) text-(--on-pill)"><Mark/></span>AIM</Link>

export function Count({ value }) {
  const [n, setN] = useState(0)
  useEffect(() => {
    if (value == null) return
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return setN(value)
    let id, start
    const tick = t => { start ??= t; const p = Math.min(1, (t - start) / 1200); setN(p === 1 ? value : Math.round(value * (1 - (1 - p) ** 3))); if (p < 1) id = requestAnimationFrame(tick) }
    id = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(id)
  }, [value])
  return value == null ? 'n/a' : n.toLocaleString('en-US')
}

export const Rise = ({ text }) => <h1 aria-label={text} className="text-4xl sm:text-6xl font-semibold leading-[1.05] tracking-[-0.03em]">{text.split(' ').map((w, i) => <span key={i} aria-hidden="true"><span className="inline-block overflow-hidden align-bottom pb-[.14em] -mb-[.14em]"><span className="word" style={{ animationDelay: i * 80 + 'ms' }}>{w}</span></span> </span>)}</h1>
