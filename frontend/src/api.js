export const loggedIn = () => !!localStorage.getItem('token')
export const logout = () => localStorage.removeItem('token')

export async function api(path, options = {}) {
  const token = localStorage.getItem('token')
 const API_URL = import.meta.env.VITE_API_URL || '';

const res = await fetch(API_URL + '/api' + path, { ...options, headers: { ...options.headers, ...(token && { Authorization: 'Bearer ' + token }) } })
  if (res.status === 204) return null
  const json = await res.json().catch(() => null)
  if (res.status === 401 && token) { logout(); location.assign('/login') }
  if (!res.ok || !json) throw new Error(typeof json?.detail === 'string' ? json.detail : res.status === 422 ? 'Enter a valid email and a password of 8 to 72 characters.' : 'The server is unavailable. Start the backend and retry.')
  return json
}
export const preview = false

export const chat = (messages, id) => api(`/tools/${id}/chat`, { method:'POST', headers:{ 'Content-Type':'application/json' }, body: JSON.stringify({ messages }) })
