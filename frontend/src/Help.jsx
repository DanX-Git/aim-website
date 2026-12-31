import { MessageCircle } from 'lucide-react'
import Layout from './Layout'
import { FAQ } from './help'
import { aimy } from './aimyBus'

export default function Help() {
  return <Layout>
    <section className="callout rise flex flex-wrap items-center justify-between gap-4 !p-8 sm:!p-12"><div><h1 className="h1">Help and FAQ</h1><p className="mt-3 opacity-80">Short answers to common questions.</p></div>
      <button className="btn !bg-white !text-black" onClick={() => aimy({ open: true })}><MessageCircle size={16} aria-hidden="true"/>Ask Aimy</button></section>
    <div className="mx-auto max-w-3xl space-y-3">{FAQ.map(([q, a]) => <details key={q} className="faq pane"><summary>{q}</summary><p className="muted mt-3">{a}</p></details>)}</div>
  </Layout>
}
