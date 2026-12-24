import { io } from 'socket.io-client'
import { endpoint } from '../config'
import { answerEvent, events, phases } from './events'

export const socket = io(endpoint, { autoConnect: false, timeout: 6000 })
const key = 'quizrush-session'
let latest = null

export function readSession() {
  try { return JSON.parse(sessionStorage.getItem(key)) } catch { return null }
}

export function acceptState(state) {
  if (!state || state.roomCode !== readSession()?.roomCode) return
  // Preserve the first clock sample across updates for the same question.
  const sameRound = latest?.questionEndsAt === state.questionEndsAt &&
    latest?.question?.id === state.question?.id && latest?.roomCode === state.roomCode
  latest = { ...state, receivedAt: sameRound && latest ? latest.receivedAt : Date.now(),
    serverNow: sameRound && latest ? latest.serverNow : state.serverNow }
}

socket.on(events.state, acceptState)
socket.on(events.lobby, ({ players, answeredCount }) => {
  if (!latest || latest.phase === phases.finished) return
  const leaderboard = latest.leaderboard?.filter(row => players.some(p => p.id === row.playerId))
  latest = { ...latest, players, leaderboard, answeredCount: answeredCount ?? latest.answeredCount }
})
socket.on(events.question, ({ questionIndex, totalQuestions, text, options, questionEndsAt, serverNow }) => {
  if (!latest) return
  const nickname = readSession()?.nickname
  const previousScore = latest.leaderboard?.find(p => p.nickname === nickname)?.score ?? 0
  acceptState({
    ...latest, phase: phases.active, questionNumber: questionIndex + 1, questionCount: totalQuestions,
    question: { id: questionIndex, text, options, timeLimitSec: (questionEndsAt - serverNow) / 1000 },
    questionEndsAt, serverNow, previousScore, answeredCount: 0,
    selectedOptionId: null, hasAlreadyAnswered: false, result: null, correctOptionId: null,
  })
})
socket.on(events.leaderboard, leaderboard => {
  if (latest?.phase !== phases.active) return
  latest = { ...latest, leaderboard, answeredCount: latest.answeredCount + 1 }
})
function applyResults({ correctOptionId, leaderboard }) {
  const nickname = readSession()?.nickname
  const player = leaderboard.find(p => p.nickname === nickname)
  const result = player && latest.hasAlreadyAnswered ? {
    isCorrect: latest.selectedOptionId === correctOptionId,
    pointsEarned: player.score - latest.previousScore,
  } : null
  latest = { ...latest, phase: phases.results, leaderboard, correctOptionId, result }
}
socket.on(events.results, payload => {
  if (latest?.phase === phases.active) applyResults(payload)
})
socket.on(events.finished, ({ leaderboard }) => {
  if (latest) latest = { ...latest, phase: phases.finished, leaderboard }
})
socket.on('disconnect', () => { latest = null })
export const currentState = () => latest

function connect() {
  if (socket.connected) return Promise.resolve()
  return new Promise((resolve, reject) => {
    function cleanup() {
      socket.off('connect', connected)
      socket.off('connect_error', failed)
    }
    function connected() { cleanup(); resolve() }
    function failed() {
      cleanup()
      socket.disconnect()
      reject(new Error('Live rooms are unavailable. Check that the game server is running.'))
    }
    socket.once('connect', connected).once('connect_error', failed).connect()
  })
}

export async function send([event, payload]) {
  if (!socket.connected) throw new Error('Reconnecting to the game server…')
  const question = latest?.question
  let reply
  try {
    reply = await socket.timeout(8000).emitWithAck(event, payload)
  } catch {
    throw new Error('The game server did not respond. Please try again.')
  }
  if (reply?.error) throw new Error(reply.error)
  if (event === answerEvent && question && latest?.question === question) {
    latest = { ...latest, selectedOptionId: payload.optionId, hasAlreadyAnswered: true }
    // The final submission can trigger results before its acknowledgement arrives.
    if (latest.phase === phases.results) applyResults(latest)
  }
  if (reply?.state) acceptState(reply.state)
  return reply || {}
}

export async function enterRoom({ quizId, roomCode, nickname = 'Host' }) {
  const role = quizId ? 'host' : 'player'
  await connect()
  const reply = await send(quizId ? events.create(quizId) : events.join(roomCode, nickname))
  const room = quizId
    ? { roomCode: reply.roomCode, quizId, status: phases.lobby, players: [] }
    : reply.room
  if (!reply.ok || !room?.roomCode) throw new Error('Could not enter the room.')
  const session = { roomCode: room.roomCode, sessionToken: reply.sessionToken, nickname, role }
  sessionStorage.setItem(key, JSON.stringify(session))
  latest = null
  acceptState({ ...room, phase: room.status })
  return session.roomCode
}
