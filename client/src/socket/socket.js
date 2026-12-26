import { io } from 'socket.io-client'
import { endpoint } from '../config'
import { answerEvent, events, phases } from './events'

const key = 'quizrush-session'
export const socket = io(endpoint, {
  autoConnect: false, timeout: 6000,
  auth(done) {
    const { sessionToken, role } = readSession() ?? {}
    done({ sessionToken, role })
  },
})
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
  if (state.phase === phases.finished) sessionStorage.removeItem(key)
}

socket.on(events.state, state => acceptState({
  ...state, phase: state.status, questionNumber: state.currentQuestionIndex + 1,
  questionCount: state.totalQuestions, hasAlreadyAnswered: state.hasAnswered,
}))
socket.on(events.lobby, ({ players, answeredCount, hostConnected }) => {
  if (!latest || latest.phase === phases.finished) return
  latest = { ...latest, players, hostConnected, answeredCount: answeredCount ?? latest.answeredCount }
})
socket.on(events.question, ({ questionIndex, totalQuestions, text, options, questionEndsAt, serverNow }) => {
  if (!latest) return
  const nickname = readSession()?.nickname
  const previousScore = latest.leaderboard?.find(p => p.nickname === nickname)?.score ?? 0
  acceptState({
    ...latest, phase: phases.active, questionNumber: questionIndex + 1, questionCount: totalQuestions,
    question: { id: questionIndex, text, options, timeLimitSec: (questionEndsAt - serverNow) / 1000 },
    questionEndsAt, serverNow, previousScore, answeredCount: 0,
    selectedOptionId: null, hasAlreadyAnswered: false, result: null, correctOptionId: null, correctOptionText: null,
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
  if (latest) acceptState({ ...latest, phase: phases.finished, leaderboard })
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
  if (reply?.code === 'INVALID_SESSION' && readSession()?.roomCode === payload.roomCode) {
    sessionStorage.removeItem(key)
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
  let credentials
  function remember(data) { credentials = data }
  if (!quizId) socket.once(events.session, remember)
  try {
    const reply = await send(quizId ? events.create(quizId) : events.join(roomCode, nickname))
    const sessionToken = reply.sessionToken ?? credentials?.sessionToken
    if (!reply.ok || !reply.roomCode || !sessionToken) throw new Error('Could not enter the room.')
    const session = { roomCode: reply.roomCode, playerId: reply.playerId, sessionToken, nickname, role }
    sessionStorage.setItem(key, JSON.stringify(session))
    latest = null
    acceptState({ roomCode: reply.roomCode, phase: phases.lobby, players: credentials?.players ?? [],
      hostConnected: credentials?.hostConnected ?? true })
    return session.roomCode
  } finally {
    socket.off(events.session, remember)
  }
}
