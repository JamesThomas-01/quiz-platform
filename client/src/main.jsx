import React, { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import './style.css'

function App() {
  const [status, setStatus] = useState('Checking server…')

  useEffect(() => {
    fetch('/api/health')
      .then(async response => {
        if (!response.ok || (await response.json()).status !== 'ok') {
          throw new Error('Health check failed')
        }
        setStatus('Server connected')
      })
      .catch(() => setStatus('Server unavailable. Start the server and refresh.'))
  }, [])

  return (
    <main className="grid min-h-screen place-content-center bg-slate-950 px-6 text-white">
      <p className="text-sm font-bold tracking-widest text-teal-300">STAGE 01</p>
      <h1 className="my-3 text-5xl font-bold tracking-tight">Quiz Platform</h1>
      <p role="status" className="text-slate-300">{status}</p>
    </main>
  )
}

createRoot(document.getElementById('root')).render(<App />)
