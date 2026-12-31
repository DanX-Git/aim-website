import Analysis from './Analysis'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUp, Upload, Trash2, Table2, FileSpreadsheet } from 'lucide-react'
import { Count } from './Brand'
import { aimy } from './aimyBus'
import { insights } from './help'
import { MonthBars, Donut, RankBars, Gauge, monthName } from './charts'
import Layout from './Layout'
import { api, loggedIn } from './api'

const Panel = ({ title, className = '', children }) => <section className={'pane rise ' + className}><h2 className="h2 mb-4">{title}</h2>{children}</section>

export default function Dashboard({ demo }) {
  const [saved, setSaved] = useState([])
  const refresh = async () => { if (!demo) setSaved(await api('/datasets')) }
  const [data, setData] = useState(null), [error, setError] = useState(''), [busy, setBusy] = useState(true), [source, setSource] = useState('')
  async function run(task) {
    setBusy(true); setError(''); aimy({ state: 'working', say: '' })
    try { await task(); aimy({ state: 'idle' }) } catch (e) { setError(e.message); aimy({ state: 'limit', say: e.message }) } finally { setBusy(false) }
  }
  const show = (json, label) => { setData(json); setSource(label) }
  useEffect(() => { aimy({ context: data ? { id: data.id ?? 0, name: source, analysis: data } : null }) }, [data, source])
  const open = id => run(async () => { const d = await api('/datasets/' + id); show(d, d.name) })
  const upload = file => run(async () => {
    const body = new FormData(); body.append('file', file)
    const d = await api('/datasets', { method:'POST', body })
    show(d, d.name); await refresh()
  })
  const remove = d => window.confirm(`Delete ${d.name}?`) && run(async () => {
    await api('/datasets/' + d.id, { method:'DELETE' })
    if (data?.id === d.id) setData(null)
    await refresh()
  })
  useEffect(() => { run(async () => {
    if (demo) return show(await api('/demo'), 'Synthetic demo orders, 2025')
    setData(null); await refresh()
  }) }, [demo])

  const k = data?.kpis
  const [prev, last] = data?.monthly.slice(-2).length === 2 ? data.monthly.slice(-2) : []
  const change = prev?.revenue > 0 ? (last.revenue - prev.revenue) / prev.revenue * 100 : null
  const tiles = data ? [
    ...(k.revenue != null ? [['Revenue', k.revenue, change != null && <><span className={'delta' + (change < 0 ? ' down' : '')}><ArrowUp size={12} className={change < 0 ? 'rotate-180' : ''} aria-hidden="true"/><span className="sr-only">{change < 0 ? 'down' : 'up'}</span>{Math.abs(change).toFixed(1)}%</span> {monthName(last.month)} vs {monthName(prev.month)}</>]] : []),
    ...(k.profit != null ? [['Profit', k.profit, 'Total across all rows'], ['Profit margin %', k.margin_pct, 'Profit ÷ revenue']] : []),
    ['Rows', data.rows, 'Records analysed'],
    ...(k.profit == null ? [['Duplicate rows', data.duplicates, 'Exact repeats'], ['Columns', data.columns.length, 'Fields found']] : []),
  ].slice(0, 4) : []
  const groups = data ? Object.entries(data.groups).filter(([, rows]) => rows.length) : []

  return <Layout>
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0"><h1 className="h1">{demo ? 'Demo dashboard' : 'My datasets'}</h1>{data && <p className="faint mt-1 break-all">{source}</p>}</div>
      <div className="flex flex-wrap gap-2">
        {demo ? <Link to={loggedIn() ? '/dashboard' : '/login'} className="btn btn-ink">{loggedIn() ? 'My datasets' : 'Log in to upload'}</Link> : <>
          <Link to="/workspace/0" className="btn"><Table2 size={16} aria-hidden="true"/>Try tools on demo data</Link>
          <label className="btn btn-ink cursor-pointer focus-within:outline-2"><Upload size={16} aria-hidden="true"/>Upload file<input type="file" className="sr-only" disabled={busy} onChange={e => { if (e.target.files[0]) upload(e.target.files[0]); e.target.value = '' }}/></label></>}
      </div>
    </div>

    {!demo && saved.length > 0 && <Panel title="Saved datasets"><ul className="divide-y divide-(--line)">{saved.map(d => <li key={d.id} className="flex flex-wrap items-center gap-2 py-2">
      <FileSpreadsheet size={18} className="faint" aria-hidden="true"/>
      <button className="min-w-0 flex-1 text-left font-semibold break-all hover:underline" aria-current={data?.id === d.id || undefined} onClick={() => open(d.id)}>{d.name}</button>
      <Link to={'/workspace/' + d.id} className="btn !min-h-8 text-[13px]">Explore</Link>
      <button className="btn btn-ghost !min-h-8 !px-2.5" aria-label={'Delete ' + d.name} onClick={() => remove(d)}><Trash2 size={16} aria-hidden="true"/></button></li>)}</ul></Panel>}
    {!demo && !busy && !data && <div className="pane muted py-12 text-center">{saved.length ? 'Choose a dataset to see its analysis.' : 'Upload a data file to get started.'}</div>}
    {error && <p role="alert" className="alert">{error}</p>}
    {busy && <div className="flex justify-center py-8" role="status" aria-label="Loading"><span className="spinner"/></div>}

    {data && <>
      <section className="pane rise"><div className="mb-3 flex flex-wrap items-center justify-between gap-2"><h2 className="h2">What stands out</h2><button className="btn" onClick={() => aimy({ open: true })}>Ask Aimy</button></div>
        <ul className="grid gap-x-8 gap-y-2 md:grid-cols-2">{insights(data).map(t => <li key={t} className="muted flex gap-2.5"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-(--c1)"/>{t}</li>)}</ul></section>
      {data.suggestions && <Analysis stats={data.stats} tips={data.suggestions}/>}
      <dl className="grid grid-cols-2 gap-3 xl:grid-cols-4">{tiles.map(([label, value, note], i) => <div key={label} className={`tile rise t${i + 1}`} style={{ animationDelay: i * 70 + 'ms' }}>
        <dt className="text-[13px] font-semibold opacity-75">{label}</dt><dd className="my-1.5 text-2xl font-semibold tracking-tight sm:text-[30px]"><Count value={value}/></dd><dd className="text-[12.5px] opacity-75">{note}</dd></div>)}</dl>

      <div className="grid gap-4 xl:grid-cols-12">
        <section className="pane rise flex flex-col justify-center xl:col-span-4"><h2 className="h2 mb-3">Data health</h2><Gauge value={data.completeness} label="of cells filled in"/>
          <p className="faint mt-4 text-center text-sm">{data.duplicates.toLocaleString('en-US')} duplicate rows · {data.columns.length} columns</p></section>
        {data.monthly.length > 0 ? <Panel title="Revenue by month" className="xl:col-span-8"><MonthBars key={source} data={data.monthly}/></Panel>
          : <div className="pane muted grid place-content-center text-center xl:col-span-8">{k.revenue == null ? 'No column named “revenue”, so sales charts are hidden.' : 'Add a column named “date” to see revenue by month.'}</div>}
      </div>

      {groups.length > 0 && <div className="grid gap-4 lg:grid-cols-2">{groups.map(([key, rows]) => <Panel key={key} title={'Revenue by ' + key}>
        {key === 'region' && rows.length <= 5 ? <Donut key={source} rows={rows}/> : <RankBars rows={rows}/>}</Panel>)}</div>}

      <Panel title="Columns"><div className="overflow-x-auto"><table className="table"><thead><tr><th>Name</th><th>Type</th><th>Missing</th></tr></thead>
        <tbody>{data.columns.map(c => <tr key={c.name}><td className="font-semibold">{c.name}</td><td className="muted">{c.type}</td><td>{c.missing}</td></tr>)}</tbody></table></div></Panel>
    </>}
  </Layout>
}
