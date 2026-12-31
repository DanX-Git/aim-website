import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api, preview } from './api'
import Aimy from './Aimy'
import Layout from './Layout'

export default function Auth({ signup = false }) {
  const [register] = useState(signup), [error, setError] = useState(''), [busy, setBusy] = useState(false)
  const go = useNavigate()
  async function submit(e) {
    e.preventDefault(); setBusy(true); setError('')
    try {
      const body = JSON.stringify(Object.fromEntries(new FormData(e.target)))
      const { token } = await api('/auth/' + (register ? 'register' : 'login'), { method:'POST', headers:{ 'Content-Type':'application/json' }, body })
      localStorage.setItem('token', token); go('/dashboard')
    } catch (err) { setError(err.message); setBusy(false) }
  }
  return <Layout>
    <div className="rise mx-auto grid max-w-3xl gap-4 pt-4 md:grid-cols-2">
      <aside className="callout hidden flex-col items-center justify-center gap-4 text-center md:flex"><Aimy state={busy ? 'thinking' : error ? 'limit' : 'idle'} size={230}/><p className="text-xl font-semibold">Turn Raw Data Into Intelligent Decisions.</p></aside>
      <div className="pane space-y-5 !p-7">
        <h1 className="text-2xl font-semibold tracking-tight">{register ? 'Create your account' : 'Log in'}</h1>
        {preview && <p className="muted">Accounts need the server, so they work in the downloaded app. <Link to="/demo" className="underline">Try the demo</Link></p>}
        {!preview && <form onSubmit={submit} className="space-y-4">
          <label className="block text-sm font-semibold muted">Email<input name="email" type="email" required autoComplete="email" className="input mt-1.5"/></label>
          <label className="block text-sm font-semibold muted">Password<input name="password" type="password" required minLength={8} maxLength={72} autoComplete={register ? 'new-password' : 'current-password'} className="input mt-1.5"/></label>
          {error && <p role="alert" className="alert">{error}</p>}
          <button disabled={busy} className="btn btn-ink w-full">{busy ? 'Please wait…' : register ? 'Create account' : 'Log in'}</button>
        </form>}
        <button className="underline underline-offset-4 muted" onClick={() => go(register ? '/login' : '/register')}>{register ? 'I already have an account' : 'Create an account'}</button>
      </div>
    </div>
  </Layout>
}
