import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Upload, MessageSquare, ChartColumn, Lock, ShieldCheck, FileSpreadsheet, LayoutGrid, Sparkles, Table2 } from 'lucide-react'
import { Rise } from './Brand'
import Aimy from './Aimy'
import { aimy } from './aimyBus'
import { loggedIn } from './api'
import Layout from './Layout'

const Cards = ({ items }) => <div className="grid gap-4 md:grid-cols-3">{items.map(([t, d, Icon], i) => <div key={t} className="pane rise" style={{ animationDelay: i * 100 + 'ms' }}>
  <span className={`mb-4 grid h-11 w-11 place-items-center rounded-2xl t${i % 3 + 1}`}><Icon size={20} aria-hidden="true"/></span><h3 className="text-lg font-semibold">{t}</h3><p className="muted mt-1.5">{d}</p></div>)}</div>

export const Landing = () => {
  const frog = useRef(null)
  return <Layout className="!space-y-20">
    <section className="grid gap-4 lg:grid-cols-12">
      <div className="pane rise flex flex-col justify-center !p-7 sm:!p-12 lg:col-span-7"><Rise text="Turn Raw Data Into Intelligent Decisions."/>
        <p className="muted mt-5 mb-8 max-w-xl text-lg">Add a spreadsheet, ask a question in plain English and get charts you can understand. No coding needed.</p>
        <div className="flex flex-wrap gap-3"><Link to={loggedIn() ? '/dashboard' : '/register'} className="btn btn-ink">{loggedIn() ? 'Open my data' : 'Get started'} <ArrowRight size={16} aria-hidden="true"/></Link><Link to="/demo" className="btn">Explore demo</Link></div></div>
      <div className="pane rise flex flex-col items-center justify-center gap-2 lg:col-span-5">
        <button aria-label="Ask Aimy" className="max-w-full rounded-3xl" onClick={() => { frog.current?.jump(); aimy({ open: true }) }}><Aimy ref={frog} size={300}/></button>
        <p className="mt-2 font-semibold">Meet Aimy, your data helper</p><p className="faint text-center text-sm">Tap Aimy to ask a question.</p></div>
    </section>
    <section><h2 className="h1 mb-6">How it works</h2>
      <Cards items={[['1. Add your file', 'Upload a spreadsheet, JSON or text file.', Upload], ['2. Ask or explore', 'Ask a question, or pick columns to chart.', MessageSquare], ['3. Decide', 'See what sells, where and when.', ChartColumn]]}/></section>
    <section><h2 className="h1 mb-6">Everything in one place</h2>
      <Cards items={[['Instant dashboard', 'Revenue, profit, monthly trend, regions and products, worked out when you upload.', LayoutGrid], ['Plain-English questions', 'Ask what earns most or how the months compare.', MessageSquare], ['Data cleaning', 'Remove duplicates or incomplete rows. Your original file is kept.', Sparkles],
        ['Build your own chart', 'Pick the grouping, value and calculation, then print or save as PDF.', ChartColumn], ['SQL when you want it', 'Run read-only queries against your own table.', Table2], ['Private accounts', 'Each account sees only its own uploads.', Lock]]}/></section>
    <section className="callout flex flex-wrap items-center justify-between gap-5 !p-8 sm:!p-12"><div><h2 className="h1">See it on real-looking data</h2><p className="mt-2 opacity-80">The demo uses 1,500 synthetic orders. No account needed.</p></div><Link to="/demo" className="btn !bg-white !text-black">Open the demo <ArrowRight size={16} aria-hidden="true"/></Link></section>
  </Layout>
}

export const About = () => <Layout>
  <section className="callout rise !p-8 sm:!p-12"><h1 className="h1">About AIM</h1><p className="mt-4 max-w-2xl text-lg opacity-80">AIM helps people without technical training understand their own data. Totals are calculated by the program; AI only explains them.</p></section>
  <Cards items={[['Your data', 'Each account sees only its own uploads.', Lock], ['Honest answers', 'Every answer says whether AI wrote it and shows the figures used.', ShieldCheck], ['Limits', 'Files up to 5 MB. Sales charts need columns named revenue, date, region or product.', FileSpreadsheet]]}/>
</Layout>
