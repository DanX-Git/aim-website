const n = v => v.toLocaleString('en-US')
const Table = ({ title, head, rows }) => rows.length > 0 && <div className="overflow-x-auto"><h3 className="mb-1 font-semibold">{title}</h3><table className="w-full text-left text-sm">
  <thead><tr>{head.map(h => <th key={h} className="p-2">{h}</th>)}</tr></thead>
  <tbody>{rows.map(r => <tr key={r[0]} className="border-t border-(--line)">{r.map((v, i) => <td key={i} className="p-2">{v}</td>)}</tr>)}</tbody></table></div>

export default function Analysis({ stats, tips }) {
  return <section className="pane rise space-y-4"><h2 className="h2">Suggestions</h2>
    <ol className="muted list-decimal space-y-1.5 pl-5">{tips.map(t => <li key={t}>{t}</li>)}</ol>
    <details><summary className="cursor-pointer font-semibold">Column-by-column analysis</summary><div className="mt-3 space-y-4">
      <Table title="Numbers" head={['Column','Lowest','Median','Average','Highest','Unusual']} rows={stats.filter(s => 'mean' in s).map(s => [s.name, n(s.min), n(s.median), n(s.mean), n(s.max), s.outliers])}/>
      <Table title="Text and categories" head={['Column','Different values','Most common','Share %']} rows={stats.filter(s => 'top' in s).map(s => [s.name, s.unique, s.top, s.share])}/>
    </div></details>
    <p className="faint text-xs">Worked out by fixed rules from your data, not by AI.</p></section>
}
