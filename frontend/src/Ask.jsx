import { useState } from 'react'
import { api } from './api'
import { aimy } from './aimyBus'
export default function Ask({ id }) {
  const [q, setQ] = useState(''), [chat, setChat] = useState([]), [busy, setBusy] = useState(false)
  async function send(question) {
    if (!question.trim() || busy) return
    setBusy(true); setQ(''); aimy({ state: 'thinking', say: '' })
    let reply
    try { reply = await api(`/tools/${id}/ask`, { method:'POST', headers:{ 'Content-Type':'application/json' }, body: JSON.stringify({ question }) }) }
    catch (e) { reply = { answer: e.message, source:'Error' } }
    setChat(c => [...c, { question, ...reply }]); setBusy(false)
    aimy({ state: reply.source === 'Error' ? 'limit' : 'done' }); setTimeout(() => aimy({ state: 'idle' }), 2600)
  }
  return <section className="pane space-y-4">
    <h2 className="text-2xl font-semibold tracking-tight">Ask about your data</h2>
    <div className="flex flex-wrap gap-2">{['Which product earns the most?','Which region is best?','What is the monthly trend?','How is our profit?'].map(s => <button key={s} className="btn" disabled={busy} onClick={() => send(s)}>{s}</button>)}</div>
    <div aria-live="polite" className="space-y-4">{chat.map((m, i) => <div key={i} className="rise space-y-2"><p className="ml-auto w-fit rounded-2xl rounded-br-md bg-(--pill) text-(--on-pill) px-4 py-2">{m.question}</p><div className="rounded-2xl bg-(--well) px-4 py-3"><p className="whitespace-pre-wrap">{m.answer}</p><p className="text-xs faint mt-2">{m.source}</p>
      {m.facts && <details className="text-xs mt-1"><summary>Figures used</summary><pre className="overflow-x-auto">{JSON.stringify({ totals: m.facts.kpis, groups: m.facts.groups }, null, 1)}</pre></details>}</div></div>)}
      {busy && <p className="animate-pulse">Thinking…</p>}</div>
    <form className="flex gap-2" onSubmit={e => { e.preventDefault(); send(q) }}><input aria-label="Your question" value={q} maxLength={500} onChange={e => setQ(e.target.value)} placeholder="Type a question in plain English" className="input flex-1 min-w-0 !rounded-full"/><button className="btn btn-ink">Ask</button></form>
  </section>
}
