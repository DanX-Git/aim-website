import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { X, Send, ArrowUp, Sparkles } from 'lucide-react'
import Aimy from './Aimy'
import { aimy, useAimy } from './aimyBus'
import { FAQ, insights, reply } from './help'
import { api, chat as askAI, loggedIn, preview } from './api'

const hints = path => path === '/demo' ? 'This is sample data. Ask me what stands out!' : path === '/dashboard' ? 'Upload a file, or pick a dataset and I will explain it.'
  : path.startsWith('/workspace') ? 'Ask me about this data, or try the Chart tab.' : path === '/help' ? 'Stuck? Type your question to me.' : 'Hi, I am Aimy. Tap me if you need help.'

function Panel({ close, chat, setChat }) {
  const { context } = useAimy(), user = loggedIn(), { pathname } = useLocation()
  const [q, setQ] = useState(''), [busy, setBusy] = useState(false), end = useRef(null), input = useRef(null)
  useEffect(() => { input.current?.focus({ preventScroll: true }) }, [])
  useEffect(() => { end.current?.scrollIntoView({ block: 'nearest' }) }, [chat, busy])
  const say = (question, answer, source, sources) => setChat(c => [...c, { question, answer, source, sources }])
  const [partial, setPartial] = useState(null)
  const data = async () => context?.analysis ? context : { id: context?.id ?? 0, name: context?.name ?? 'demo data', analysis: context?.id ? await api('/datasets/' + context.id) : await api('/demo') }

  async function work(task) {
    if (busy) return
    setBusy(true); aimy({ state: 'thinking' })
    try { await task(); aimy({ state: 'done' }) } catch (e) { say('', e.message, 'Error'); aimy({ state: 'limit' }) }
    setBusy(false); setTimeout(() => aimy({ state: 'idle' }), 2600)
  }
  const explain = () => work(async () => { const d = await data(); say('Explain my data', insights(d.analysis).join('\n'), 'Calculated from ' + d.name) })
  const send = text => {
    const question = text.trim(); if (!question || busy) return
    setQ('')
    const help = FAQ.find(([t]) => t === question) ?? null
    if (help) return work(async () => say(question, help[1], 'Help'))
    if (!user && !preview) return work(async () => say(question, reply(question, (await api('/demo'))), 'Built-in answer (log in for AI chat)'))
    work(async () => {
      const history = chat.filter(m => m.source === 'AI').slice(-8).flatMap(m => [{ role:'user', content: m.question }, { role:'assistant', content: m.answer.slice(0, 8000) }])
      setPartial({ question, answer: '' })
      try {
        const r = await askAI([...history, { role:'user', content: question }], context?.id ?? 0, answer => setPartial({ question, answer }))
        say(question, r.answer, r.source, r.sources)
      } catch { say(question, reply(question, (await data()).analysis), 'Built-in answer (no AI used)') } finally { setPartial(null) }
    })
  }
  const chips = user ? ['Which product earns the most?', 'Which region is best?', 'What files can I upload?'] : ['What files can I upload?', 'Who can see my data?', 'How do I save a report?']

  return <section role="dialog" aria-label="Ask Aimy" onKeyDown={e => e.key === 'Escape' && close()} className="aimy-panel rise">
    <header className="flex items-center gap-2 border-b border-(--line) px-4 py-3"><Sparkles size={17} aria-hidden="true"/><div className="min-w-0 flex-1"><b className="block leading-tight">Ask Aimy</b><small className="faint block truncate">{context?.name ? 'Looking at ' + context.name : 'Looking at the demo data'}</small></div>
      <button className="btn btn-ghost !min-h-8 !px-2" aria-label="Close" onClick={close}><X size={18}/></button></header>
    <div className="flex-1 space-y-3 overflow-y-auto p-4" aria-live="polite">
      <p className="rounded-2xl rounded-bl-md bg-(--well) px-3.5 py-2.5 text-sm">{hints(pathname)}</p>
      <div className="flex flex-wrap gap-1.5"><button className="btn btn-ink !min-h-8 text-[13px]" onClick={explain}>Explain my data</button>{chips.map(c => <button key={c} className="btn !min-h-8 text-[13px]" onClick={() => send(c)}>{c}</button>)}</div>
      <div className="flex flex-wrap gap-3 text-sm font-semibold underline underline-offset-4">{user ? <><Link to="/dashboard" onClick={close}>Upload a file</Link><Link to={'/workspace/' + (context?.id ?? 0)} onClick={close}>Open tools</Link></> : <><Link to="/demo" onClick={close}>See the demo</Link><Link to="/register" onClick={close}>Create an account</Link></>}</div>
      {chat.map((m, i) => <div key={i} className="rise space-y-2">{m.question && <p className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-md bg-(--pill) px-3.5 py-2 text-sm text-(--on-pill)">{m.question}</p>}
        <div className="rounded-2xl rounded-bl-md bg-(--well) px-3.5 py-2.5 text-sm"><p className="whitespace-pre-line">{m.answer}</p><p className="faint mt-1.5 text-xs">{m.source}</p>
          {m.sources?.filter(l => /^https?:/.test(l.url)).map(l => <a key={l.url} href={l.url} target="_blank" rel="noreferrer" className="block truncate text-xs underline">{l.title || l.url}</a>)}</div></div>)}
      {partial && <div className="space-y-2"><p className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-md bg-(--pill) px-3.5 py-2 text-sm text-(--on-pill)">{partial.question}</p>{partial.answer && <p className="whitespace-pre-line rounded-2xl rounded-bl-md bg-(--well) px-3.5 py-2.5 text-sm">{partial.answer}</p>}</div>}
      {busy && !partial?.answer && <p className="faint animate-pulse text-sm">Thinking…</p>}<span ref={end}/>
    </div>
    <form className="flex gap-2 border-t border-(--line) p-3" onSubmit={e => { e.preventDefault(); send(q) }}>
      <input ref={input} aria-label="Ask Aimy a question" className="input !rounded-full" maxLength={4000} value={q} onChange={e => setQ(e.target.value)} placeholder={user ? 'Ask me anything' : 'Type your question'}/>
      <button className="btn btn-ink !px-3" aria-label="Send" disabled={busy}><Send size={16}/></button></form>
  </section>
}

export default function Companion() {
  const { pathname } = useLocation(), { state, say, open } = useAimy()
  const [hidden, setHidden] = useState(() => { try { return localStorage.getItem('aimy') === 'off' } catch { return false } })
  const [chat, setChat] = useState([]), [x, setX] = useState(0), [bubble, setBubble] = useState(''), frog = useRef(null), busy = useRef(false)
  const home = pathname === '/'
  const [wide, setWide] = useState(() => innerWidth >= 1024)
  useEffect(() => { const q = matchMedia('(min-width: 1024px)'), sync = () => setWide(q.matches); q.addEventListener('change', sync); return () => q.removeEventListener('change', sync) }, [])
  const hide = value => { setHidden(value); try { localStorage.setItem('aimy', value ? 'off' : 'on') } catch { /* this visit only */ } }
  busy.current = open
  // A new page: hop and offer a short tip.
  useEffect(() => {
    aimy({ open: false, say: '', ...(pathname.startsWith('/workspace') || pathname === '/demo' || pathname === '/dashboard' ? {} : { context: null, state: 'idle' }) })
    setBubble(hints(pathname)); frog.current?.jump()
    const t = setTimeout(() => setBubble(''), 5000)
    return () => clearTimeout(t)
  }, [pathname])
  // Wander along the bottom edge on wide screens.
  useEffect(() => {
    if (hidden || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const t = setInterval(() => { if (busy.current || document.hidden || innerWidth < 1024) return
      frog.current?.jump(); setTimeout(() => setX(Math.round(-Math.random() * 130)), 160) }, 9000)
    return () => clearInterval(t)
  }, [hidden])

  return <div className="buddy">
    {open && <Panel close={() => aimy({ open: false })} chat={chat} setChat={setChat}/>}
    {!home && (hidden ? <button className="btn btn-ink aimy-show" onClick={() => hide(false)}><ArrowUp size={15}/>Aimy</button>
      : <div className="aimy-pet" style={{ translate: (open ? 0 : x) + 'px 0' }}>
        {!open && (say || bubble) && <p role="status" className="aimy-bubble rise">{say || bubble}</p>}
        <button className="aimy-hit" aria-label={open ? 'Close Aimy' : 'Ask Aimy'} aria-expanded={open} onClick={() => { frog.current?.jump(); aimy({ open: !open }) }}>
          <Aimy ref={frog} state={state} size={wide ? 170 : 96}/></button>
        <button className="aimy-hide" aria-label="Hide Aimy" onClick={() => hide(true)}><X size={12}/></button>
      </div>)}
  </div>
}
