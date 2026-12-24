import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { enterRoom } from '../socket/socket'
import Icon from '../components/Icon'

export default function Join() {
  const [code,setCode] = useState('')
  const [name,setName] = useState('')
  const [error,setError] = useState('')
  const [busy,setBusy] = useState(false)
  const navigate = useNavigate()
  async function join(e) {
    e.preventDefault()
    if (!/^[A-Z0-9]{6}$/.test(code)) return setError('Enter the six letters or numbers from your host.')
    if (!name.trim()) return setError('Enter a nickname.')
    setError('')
    setBusy(true)
    try {
      const room = await enterRoom({ roomCode: code, nickname: name.trim() })
      navigate('/play/' + room)
    } catch (err) { setError(err.message) }
    finally { setBusy(false) }
  }
  return <main className="page narrow mint">
    <Link className="back" to="/"><Icon name="back"/>Home</Link>
    <form className="panel grid gap-5" onSubmit={join}>
      <span className="tile"><Icon name="game" size={28}/></span>
      <h1>Join a Game</h1>
      <label>Room code<input className="code-input" value={code} placeholder="ABC123" autoComplete="off"
        onChange={e => setCode(e.target.value.toUpperCase().trim())} required/></label>
      <label>Nickname<input value={name} placeholder="Your nickname" required onChange={e => setName(e.target.value)}/></label>
      {error && <p role="alert" className="error">{error}</p>}
      <button className="btn" disabled={busy}>{busy ? 'Joining…' : 'Join Game'}<Icon name="arrow"/></button>
    </form>
  </main>
}
