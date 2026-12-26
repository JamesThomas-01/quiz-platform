import prisma from '../../lib/prisma.js'
import { getRoom } from './roomStore.js'
import { calculateScore, formatLeaderboard } from '../utils/scoring.js'

export function endIfEveryoneAnswered(io, room) {
    if (room.status !== 'QUESTION_ACTIVE') return
    const active = room.players.filter(p => p.connected)
    if (active.length && active.every(p => room.answeredPlayerIds.has(p.playerId))) {
        endQuestion(io, room)
    }
}

function endQuestion(io, room) {
    if (room.status !== 'QUESTION_ACTIVE') return
    clearTimeout(room.timerHandle)
    room.timerHandle = null
    room.questionEndsAt = null
    room.status = 'QUESTION_RESULTS'
    const question = room.questions[room.currentQuestionIndex]
    io.to(room.roomCode).emit('question_results', {
        correctOptionId: question.options.find(option => option.isCorrect).id,
        leaderboard: formatLeaderboard(room.players),
    })
}

function finishGame(io, room) {
    clearTimeout(room.timerHandle)
    room.timerHandle = null
    room.questionEndsAt = null
    room.status = 'FINISHED'
    io.to(room.roomCode).emit('game_over', { leaderboard: formatLeaderboard(room.players) })
}

function startQuestion(io, room) {
    const question = room.questions[++room.currentQuestionIndex]
    room.status = 'QUESTION_ACTIVE'
    room.answeredPlayerIds.clear()
    for (const player of room.players) {
        player.selectedOptionId = null
        player.pointsEarned = 0
    }
    const serverNow = Date.now()
    room.questionEndsAt = serverNow + question.timeLimitSec * 1000

    // Recheck the deadline and keep long delays within Node's timeout limit.
    function schedule() {
        const left = room.questionEndsAt - Date.now()
        if (left <= 0) return endQuestion(io, room)
        room.timerHandle = setTimeout(schedule, Math.min(left, 2147483647))
    }
    schedule()
    io.to(room.roomCode).emit('question_start', {
        questionIndex: room.currentQuestionIndex,
        totalQuestions: room.questions.length,
        text: question.text,
        options: question.options.map(({ id, text }) => ({ id, text })),
        questionEndsAt: room.questionEndsAt,
        serverNow,
    })
}

function submitAnswer(io, room, socket, optionId) {
    if (room.status !== 'QUESTION_ACTIVE') return 'No active question'
    const player = room.players.find(p => p.playerId === socket.data.playerId)
    if (!player?.connected || player.socketId !== socket.id) return 'Only players can answer'
    const remaining = room.questionEndsAt - Date.now()
    if (remaining < 0) return 'Time is up'
    if (room.answeredPlayerIds.has(player.playerId)) return 'Answer already submitted'

    const question = room.questions[room.currentQuestionIndex]
    const option = question.options.find(o => o.id === optionId)
    if (!option) return 'Invalid option for this question'

    // Record the answer before broadcasting, with no asynchronous gap.
    room.answeredPlayerIds.add(player.playerId)
    player.selectedOptionId = optionId
    player.pointsEarned = calculateScore(option.isCorrect, question.timeLimitSec * 1000, remaining)
    player.score += player.pointsEarned
    io.to(room.roomCode).emit('leaderboard_update', formatLeaderboard(room.players))
    endIfEveryoneAnswered(io, room)
}

export function registerGameHandlers(io, socket) {
    // Actions return an error message on rejection. Acknowledgements are optional.
    function handle(event, hostOnly, action) {
        socket.on(event, async (payload, ack) => {
            const reply = typeof ack === 'function' ? ack : () => {}
            const room = getRoom(socket.data.roomCode)
            if (!room || room.roomCode !== payload?.roomCode) {
                return reply({ ok: false, error: 'You are not in this room' })
            }
            if (hostOnly && socket.id !== room.hostSocketId) {
                return reply({ ok: false, error: 'Only the host can control the game' })
            }
            try {
                const error = await action(room, payload)
                reply(error ? { ok: false, error } : { ok: true })
            } catch (error) {
                console.error(event, error)
                reply({ ok: false, error: 'Game action failed' })
            }
        })
    }

    handle('start_game', true, async room => {
        if (room.status !== 'LOBBY') return 'Game already started'
        const questions = await prisma.question.findMany({
            where: { quizId: room.quizId },
            orderBy: { orderIndex: 'asc' },
            include: { options: { orderBy: { id: 'asc' } } },
        })
        // A competing start or host disconnect may have happened during the query.
        if (getRoom(room.roomCode) !== room || room.status !== 'LOBBY' || room.hostSocketId !== socket.id) return 'Lobby closed'
        if (!questions.length) return 'Quiz has no questions'
        if (questions.some(q => q.timeLimitSec <= 0 || q.options.length < 2 ||
            q.options.filter(o => o.isCorrect).length !== 1)) return 'Quiz contains an invalid question'
        room.questions = questions
        room.lobbyReturns.clear()
        startQuestion(io, room)
    })

    handle('submit_answer', false, (room, { optionId }) =>
        submitAnswer(io, room, socket, optionId))

    handle('next_question', true, room => {
        if (room.status !== 'QUESTION_RESULTS') return 'Wait for question results'
        if (room.currentQuestionIndex + 1 === room.questions.length) finishGame(io, room)
        else startQuestion(io, room)
    })

    handle('end_game', true, room => {
        if (room.status !== 'QUESTION_ACTIVE' && room.status !== 'QUESTION_RESULTS') {
            return 'No game in progress'
        }
        finishGame(io, room)
    })
}
