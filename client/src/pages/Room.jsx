import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useRoom } from '../socket/useRoom'
import { events, phases } from '../socket/events'
import CountdownTimer from '../components/CountdownTimer'
import Leaderboard from '../components/Leaderboard'
import Icon from '../components/Icon'

function Lobby({ host, session, players }) {
  const [notice, setNotice] = useState(host)
  useEffect(() => {
    if (!host) return
    const timer = setTimeout(() => setNotice(false), 3000)
    return () => clearTimeout(timer)
  }, [host])
  const [copyLabel,setCopyLabel] = useState('Copy code')
  async function copy() {
    try {
      await navigator.clipboard.writeText(session.roomCode)
      setCopyLabel('Copied!')
    } catch { setCopyLabel('Select the code to copy manually') }
  }
  return <section className="panel text-center">
    {host ? <>
      <p role="status">{notice ? 'Room created' : 'Share this room code'}</p>
      <h1 className="room-code">{session.roomCode}</h1>
      <button className="btn secondary" onClick={copy}><Icon name="copy"/>{copyLabel}</button>
    </> : <>
      <span className="eyebrow">{session.nickname}</span>
      <h1 className="my-5">Waiting for host to start…</h1>
    </>}
    <h3 className="mt-8">{players.length} player{players.length === 1 ? '' : 's'} connected</h3>
    <div className="flex flex-wrap gap-3 justify-center mt-4">
      {players.map(p => <span className="chip" key={p.playerId}>{p.nickname}</span>)}
    </div>
  </section>
}

function Round({ host, state, ready, command, count }) {
  const { question, roomCode, hasAlreadyAnswered, questionEndsAt, serverNow, receivedAt } = state
  const [expired,setExpired] = useState(false)
  const [selection,setSelection] = useState(null)
  const [error,setError] = useState('')
  const submitting = useRef(false)
  const locked = hasAlreadyAnswered || selection !== null

  async function answer(optionId) {
    if (submitting.current || locked || !ready || Date.now() + serverNow - receivedAt >= questionEndsAt) return
    submitting.current = true
    setError('')
    setSelection(optionId)
    try {
      await command(events.answer(roomCode, optionId))
    } catch (err) {
      setError(err.message)
      setSelection(null)
      submitting.current = false
    }
  }

  return <section className="panel grid gap-6">
    <div className="row">
      <b>Question {state.questionNumber} of {state.questionCount}</b>
      <span role="status" className="flex items-center gap-2 rounded-full bg-indigo-400/15 px-3 py-1.5 text-sm font-semibold text-indigo-100 tabular-nums">
        <Icon name="users" size={17}/>
        {state.answeredCount ?? 0} of {count} {count === 1 ? 'player' : 'players'} answered
      </span>
    </div>
    <CountdownTimer questionEndsAt={questionEndsAt} serverNow={serverNow} receivedAt={receivedAt}
      duration={question.timeLimitSec} onExpire={setExpired}/>
    <h1>{question.text}</h1>
    <div className="grid sm:grid-cols-2 gap-4">
      {question.options.map((option,i) => {
        const selected = (state.selectedOptionId ?? selection) === option.id
        const content = <><b>{'ABCD'[i]}</b>{option.text}</>
        return host ? <div className="choice" key={option.id}>{content}</div> :
          <button key={option.id} className={'choice ' + (selected ? 'selected' : '')}
            disabled={!ready || locked || expired} onClick={() => answer(option.id)}>{content}</button>
      })}
    </div>
    {error && <p className="error" role="alert">{error}</p>}
    <p role="status">{!host && locked ? 'Submitted — waiting for others' : expired ? 'Time’s up! Waiting for results…' : ''}</p>
  </section>
}

function Game({ code, role }) {
  const { valid, state, session, ready, error, command, retry } = useRoom(code, role)
  const [pending,setPending] = useState(false)
  const [failure,setFailure] = useState('')
  const host = role === 'host'
  const back = <Link className="btn secondary" to={host ? '/host' : '/join'}>{host ? 'Back to dashboard' : 'Back to join'}</Link>
  if (!valid) return <main className="page narrow"><p className="error">No session for this room in this tab.</p>{back}</main>

  async function control(action) {
    setFailure('')
    setPending(true)
    try { await command(action(code)) }
    catch (e) { setFailure(e.message) }
    finally { setPending(false) }
  }
  const players = state?.players?.filter(p => p.connected !== false) || []
  const finished = state?.phase === phases.finished
  const last = state?.questionNumber >= state?.questionCount
  const disabled = !ready || pending
  return <main className="page grid gap-5">
    <div className="row">
      <b>Room {code} · {session.nickname}</b>
      <span className={'status ' + (ready ? 'online' : '')}>{finished ? 'Finished' : ready ? 'Connected' : 'Reconnecting…'}</span>
    </div>
    {!ready && !finished && <div role="status" className="panel row">
      {error || 'Reconnecting to the room…'}
      {error && <button className="btn" onClick={retry}>Retry</button>}{back}
    </div>}
    {failure && <p className="error" role="alert">{failure}</p>}
    {ready && !finished && !host && state?.hostConnected === false &&
      <p role="status">Host disconnected. Waiting for them to reconnect…</p>}
    {state?.quizTitle && <h2>{state.quizTitle}</h2>}
    {state?.phase === phases.lobby && <>
      <Lobby host={host} session={session} players={players}/>
      {host && <button className="btn" disabled={disabled || !players.length} onClick={() => control(events.start)}>Start Game</button>}
    </>}
    {state?.phase === phases.active && <>
      <Round key={state.question.id + '-' + state.receivedAt} host={host} state={state}
        ready={ready} command={command} count={players.length}/>
      {host && <button className="btn secondary danger" disabled={disabled} onClick={() => control(events.end)}>End Game</button>}
      {host && state.leaderboard && <Leaderboard state={state} finished={false}/>}
    </>}
    {(state?.phase === phases.results || finished) && <>
      {state.correctOptionId != null && <p className="panel">Correct answer: <strong>
        {state.correctOptionText ?? state.question?.options.find(o => o.id === state.correctOptionId)?.text}
      </strong></p>}
      <Leaderboard state={state} nickname={host ? null : session.nickname} finished={finished}/>
      {finished ? back : host ?
        <button className="btn" disabled={disabled} onClick={() => control(events.next)}>
          {last ? 'Finish Quiz' : 'Next Question'}<Icon name="arrow"/>
        </button> : <p>Waiting for the host…</p>}
    </>}
  </main>
}

export default function Room({ role }) {
  const { roomCode } = useParams()
  return <Game key={role + roomCode} role={role} code={roomCode}/>
}
