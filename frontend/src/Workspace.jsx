import { useEffect, useState } from 'react'
import { Link, useParams, useNavigate } from 'react-router-dom'
import { ResponsiveContainer, BarChart, Bar, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts'
import { api } from './api'
import Ask from './Ask'
import Layout from './Layout'
import { aimy } from './aimyBus'

const axis = { tick: { fill:'var(--faint)', fontSize:12 }, stroke:'var(--line-2)' }
const Table = ({ columns, rows, onSort, sort, desc }) => <div className="overflow-x-auto"><table className="table"><thead><tr>{columns.map(c => <th key={c} aria-sort={sort === c ? (desc ? 'descending' : 'ascending') : undefined}>{onSort ? <button onClick={() => onSort(c)}>{c}{sort === c ? (desc ? ' ↓' : ' ↑') : ''}</button> : c}</th>)}</tr></thead>
  <tbody>{rows.map((r, i) => <tr key={i}>{r.map((v, j) => <td key={j} className="whitespace-nowrap">{typeof v === 'string' ? v.replace(/T00:00:00(\.000)?Z?$/, '') : v ?? '—'}</td>)}</tr>)}</tbody></table></div>

export default function Workspace() {
  const { id } = useParams(), go = useNavigate()
  const [tab, setTab] = useState('Ask AI'), [error, setError] = useState(''), [note, setNote] = useState('')
  const [q, setQ] = useState({ search:'', sort:'', desc:false, page:1 }), [data, setData] = useState(null)
  const [cfg, setCfg] = useState({ x:'', y:'', agg:'sum', type:'Bar' }), [chart, setChart] = useState(null)
  const [sql, setSql] = useState('SELECT * FROM data LIMIT 10'), [result, setResult] = useState(null)
  const run = async task => { setError(''); try { await task() } catch (e) { setError(e.message); aimy({ state: 'limit', say: e.message }) } }
  useEffect(() => { aimy({ context: { id: +id, name: id === '0' ? 'demo data' : 'dataset #' + id }, state: 'idle', say: '' }) }, [id])
  const post = (path, body) => api(`/tools/${id}/${path}`, { method:'POST', headers:{ 'Content-Type':'application/json' }, body: JSON.stringify(body) })
  useEffect(() => { run(async () => setData(await api(`/tools/${id}/rows?` + new URLSearchParams(q)))) }, [id, q])
  const clean = op => run(async () => { const r = await post('clean', { op }); setNote(`Saved a cleaned copy. Rows ${r.before} → ${r.after}, missing values ${r.missing_before} → ${r.missing_after}.`); setData(null); setChart(null); setResult(null); setQ({ ...q, page:1 }); go('/workspace/' + r.id) })
  const select = (key, options) => <label className="text-sm font-semibold muted">{{ x:'Group by', y:'Value', agg:'Calculation', type:'Chart' }[key]}<select className="input mt-1.5 !w-44 block" value={cfg[key]} onChange={e => { setCfg({ ...cfg, [key]: e.target.value }); setChart(null) }}><option value="">Choose</option>{options.map(o => <option key={o}>{o}</option>)}</select></label>
  const Chart = cfg.type === 'Line' ? LineChart : BarChart
  return <Layout>
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div><h1 className="h1">Workspace</h1><p className="faint mt-1">{id === '0' ? 'Synthetic demo orders' : 'Dataset #' + id}</p></div>
      <div className="tabs print:hidden" role="group" aria-label="Tool">{['Ask AI','Explore','Chart','SQL'].map(t => <button key={t} aria-pressed={tab === t} onClick={() => setTab(t)} className="tab">{t}</button>)}</div>
    </div>
    {error && <p role="alert" className="alert">{error}</p>}{note && <p role="status" className="status">{note}</p>}
    {!data ? <p className="muted">Loading…</p> : tab === 'Ask AI' ? <Ask id={id}/> : tab === 'Explore' ? <>
      <div className="flex flex-wrap items-center gap-2"><input aria-label="Search rows" placeholder="Search rows" className="input !w-64 !rounded-full" onChange={e => setQ({ ...q, search:e.target.value, page:1 })}/>
        {[['drop_duplicates','Remove duplicates'],['drop_missing','Remove incomplete rows'],['fill_median','Fill numbers with median']].map(([op, label]) => <button key={op} className="btn" onClick={() => clean(op)}>{label}</button>)}</div>
      <section className="pane !p-2"><Table columns={data.columns} rows={data.rows.map(r => data.columns.map(c => r[c]))} sort={q.sort} desc={q.desc} onSort={c => setQ({ ...q, sort:c, desc: q.sort === c && !q.desc, page:1 })}/></section>
      <div className="flex gap-3 items-center justify-end"><button className="btn" disabled={q.page <= 1} onClick={() => setQ({ ...q, page:q.page - 1 })}>Previous</button><span className="muted text-sm">Page {q.page} of {Math.max(1, Math.ceil(data.total / 25))}</span><button className="btn" disabled={q.page * 25 >= data.total} onClick={() => setQ({ ...q, page:q.page + 1 })}>Next</button></div>
    </> : tab === 'Chart' ? <section className="pane space-y-5">
      <div className="flex flex-wrap items-end gap-3 print:hidden">{select('x', data.columns)}{select('y', data.columns)}{select('agg', ['sum','mean','count'])}{select('type', ['Bar','Line'])}
        <button className="btn btn-ink" disabled={!cfg.x || !cfg.y} onClick={() => run(async () => setChart(await api(`/tools/${id}/chart?` + new URLSearchParams({ x:cfg.x, y:cfg.y, agg:cfg.agg || 'sum' }))))}>Draw chart</button></div>
      {chart ? <><h2 className="h2">{cfg.agg || 'sum'} of {cfg.y} by {cfg.x}</h2><ResponsiveContainer height={340}><Chart data={chart.points}><CartesianGrid vertical={false} stroke="var(--line)" strokeDasharray="4 4"/><XAxis dataKey="x" {...axis}/><YAxis width={80} {...axis}/><Tooltip cursor={{ fill:'var(--well)' }} contentStyle={{ background:'var(--float)', border:'1px solid var(--line)', borderRadius:12 }}/>{cfg.type === 'Line' ? <Line dataKey="y" stroke="var(--c1)" strokeWidth={2.5}/> : <Bar dataKey="y" fill="var(--c1)" radius={[10,10,10,10]} maxBarSize={34}/>}</Chart></ResponsiveContainer>
        {chart.total > 100 && <p className="faint text-sm">Showing the first 100 of {chart.total} groups.</p>}<button className="btn print:hidden" onClick={() => window.print()}>Print or save as PDF</button></>
        : <p className="faint py-10 text-center">Choose what to group by and which value to measure, then draw the chart.</p>}
    </section> : <section className="pane space-y-4">
      <p className="faint text-sm">Your table is named data. Only SELECT queries run, and results stop at 500 rows.</p>
      <textarea aria-label="SQL query" rows="5" value={sql} onChange={e => setSql(e.target.value)} className="input font-mono"/>
      <button className="btn btn-ink" onClick={() => { setResult(null); run(async () => setResult(await post('sql', { sql }))) }}>Run query</button>
      {result && <Table {...result}/>}
    </section>}
  </Layout>
}
