import { useEffect, useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { Moon, Sun, Palette, LogOut, Check } from 'lucide-react'
import { Logo } from './Brand'
import { loggedIn, logout } from './api'

const PALETTES = { mono: ['#121212', '#e2e2de'], pastel: ['#a9d2f1', '#f6b4a3'], ocean: ['#173f5f', '#9fdce0'], sage: ['#234a3a', '#ece2a8'] }
const read = (key, fallback) => { try { return localStorage.getItem(key) || fallback } catch { return fallback } }
const save = (key, value) => { try { localStorage.setItem(key, value) } catch { /* private mode: keep for this visit only */ } }

function Controls() {
  const [theme, setTheme] = useState(() => read('theme', 'light'))
  const [palette, setPalette] = useState(() => read('palette', 'mono'))
  const [open, setOpen] = useState(false)
  useEffect(() => { document.documentElement.dataset.theme = theme; save('theme', theme) }, [theme])
  useEffect(() => { document.documentElement.dataset.palette = palette; save('palette', palette) }, [palette])
  useEffect(() => {
    if (!open) return
    const key = e => e.key === 'Escape' && setOpen(false)
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  }, [open])
  const icon = 'btn !min-h-10 !w-10 !px-0'
  return <div className="relative flex gap-1.5">
    <button className={icon} title="Colours" aria-label="Choose colours" aria-expanded={open} onClick={() => setOpen(!open)}><Palette size={17}/></button>
    <button className={icon} title="Theme" aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'} onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>{theme === 'dark' ? <Sun size={17}/> : <Moon size={17}/>}</button>
    {loggedIn() && <button className={icon} title="Log out" aria-label="Log out" onClick={() => { logout(); location.assign('/') }}><LogOut size={17}/></button>}
    {open && <div className="pop" role="group" aria-label="Colour palette">
      {Object.entries(PALETTES).map(([name, [a, b]]) => <button key={name} aria-pressed={palette === name} onClick={() => { setPalette(name); setOpen(false) }} className="flex w-full items-center gap-3 rounded-xl p-2 font-semibold capitalize hover:bg-(--well)">
        <span className="h-6 w-6 rounded-lg ring-1 ring-black/10" style={{ background: `linear-gradient(90deg,${a} 50%,${b} 50%)` }}/>{name}{palette === name && <Check size={15} className="ml-auto"/>}</button>)}
    </div>}
  </div>
}

export default function Layout({ children, className = '' }) {
  const links = [['/', 'Home'], ['/about', 'About'], ['/demo', 'Demo'], ['/help', 'Help'], ...(loggedIn() ? [['/dashboard', 'My data'], ['/workspace/0', 'Tools']] : [['/login', 'Log in'], ['/register', 'Register']])]
  return <>
    <div className="mesh" aria-hidden="true"/>
    <div className="shell">
      <header className="topbar mb-7 flex flex-wrap items-center justify-between gap-3"><Logo/>
        <div className="flex max-w-full flex-wrap items-center gap-2"><nav aria-label="Primary" className="tabs">{links.map(([to, t]) => <NavLink key={to} to={to} end className={({ isActive }) => 'tab' + (isActive ? ' on' : '')}>{t}</NavLink>)}</nav><Controls/></div></header>
      <main className={'space-y-5 ' + className}>{children}</main>
      <footer className="topbar mt-16 border-t border-(--line) pt-8 pb-32 text-sm">
        <div className="grid gap-8 sm:grid-cols-[2fr_1fr_1fr]">
          <div><Logo/><p className="muted mt-3 max-w-xs">Turn Raw Data Into Intelligent Decisions.</p></div>
          {[['Product', [['/demo', 'Live demo'], ['/dashboard', 'My data'], ['/register', 'Create account']]], ['Learn', [['/about', 'About AIM'], ['/help', 'Help and FAQ']]]].map(([title, items]) =>
            <nav key={title} aria-label={title}><b>{title}</b><ul className="mt-2 space-y-1.5">{items.map(([to, t]) => <li key={to}><Link to={to} className="muted hover:underline">{t}</Link></li>)}</ul></nav>)}
        </div>
      </footer>
    </div>
  </>
}
