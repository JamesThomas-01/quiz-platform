import { useEffect, useState } from 'react'
import { currentState, enterRoom, readSession, send, socket } from './socket'
import { events, roomUpdates } from './events'

export function useRoom(code, role) {
  const [session] = useState(readSession)
  const valid = session?.roomCode === code && session.role === role
  const [state, setState] = useState(valid ? currentState : null)
  const [ready, setReady] = useState(Boolean(state && socket.connected))
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!valid) return
    let disposed = false
    let timer
    function update() {
      const next = currentState()
      if (disposed || next?.roomCode !== code) return
      clearTimeout(timer)
      setState(next)
      setReady(true)
      setError('')
    }
    async function restore() {
      const connection = socket.id
      timer = setTimeout(() => setError('Still waiting for the room. Try reconnecting.'), 9000)
      try {
        if (session.sessionToken) await send(events.rejoin(session))
        else if (role === 'player') await enterRoom(session)
        else throw new Error('The host connection ended. Create a new room from the dashboard.')
        if (socket.id === connection) update()
      } catch (err) {
        if (!disposed && socket.id === connection && !currentState()) {
          clearTimeout(timer)
          setError(err.message)
        }
      }
    }
    function offline() {
      clearTimeout(timer)
      setReady(false)
      if (!socket.active) setError('Disconnected from this room.')
    }
    for (const event of roomUpdates) socket.on(event, update)
    socket.on('connect', restore)
    socket.on('disconnect', offline)
    socket.on('connect_error', offline)
    if (!socket.connected) socket.connect()
    else if (currentState() && !attempt) update()
    else restore()
    return () => {
      disposed = true
      clearTimeout(timer)
      for (const event of roomUpdates) socket.off(event, update)
      socket.off('connect', restore)
      socket.off('disconnect', offline)
      socket.off('connect_error', offline)
      socket.disconnect()
    }
  }, [valid, code, role, session, attempt])

  async function command(action) {
    await send(action)
    if (currentState()) setState(currentState())
  }
  return { valid, state, session, ready, error, command, retry: () => {
    setError('')
    setAttempt(n => n + 1)
  } }
}
