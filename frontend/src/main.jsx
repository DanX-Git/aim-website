import { createRoot } from 'react-dom/client'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import './index.css'
import { Landing, About } from './Pages'
import Auth from './Auth'
import Dashboard from './Dashboard'
import Workspace from './Workspace'
import Companion from './Companion'
import Help from './Help'
import { loggedIn } from './api'

// Apply the saved look before the first paint.
try {
  document.documentElement.dataset.theme = localStorage.getItem('theme') || 'light'
  document.documentElement.dataset.palette = localStorage.getItem('palette') || 'mono'
} catch { /* storage unavailable: defaults apply */ }

const Protected = () => loggedIn() ? <Dashboard key="mine"/> : <Navigate to="/login" replace/>

createRoot(document.getElementById('root')).render(<BrowserRouter><Companion/><Routes>
  <Route path="/" element={<Landing/>}/><Route path="/demo" element={<Dashboard key="demo" demo/>}/>
  <Route path="/workspace/:id" element={loggedIn() ? <Workspace/> : <Navigate to="/login" replace/>}/>
  <Route path="/about" element={<About/>}/><Route path="/help" element={<Help/>}/>
  <Route path="/login" element={<Auth key="in"/>}/>
  <Route path="/register" element={<Auth key="up" signup/>}/>
  <Route path="/dashboard" element={<Protected/>}/><Route path="*" element={<Navigate to="/"/>}/>
</Routes></BrowserRouter>)
