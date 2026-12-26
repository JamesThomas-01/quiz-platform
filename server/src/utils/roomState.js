import { formatLeaderboard } from './scoring.js'

// Only these fields may be shared with the entire room.
export function publicLobby(room) {
    return {
        hostConnected: Boolean(room.hostSocketId),
        players: room.players.map(({ playerId, nickname, score, connected }) =>
            ({ playerId, nickname, score, connected })),
        answeredCount: room.players.filter(p => p.connected && room.answeredPlayerIds.has(p.playerId)).length,
    }
}

export function buildRoomState(room, playerId, serverNow = Date.now()) {
    const player = room.players.find(p => p.playerId === playerId)
    const question = room.questions[room.currentQuestionIndex]
    const answered = Boolean(player && room.answeredPlayerIds.has(player.playerId))
    const reveal = room.status === 'QUESTION_RESULTS'
    const correct = reveal ? question.options.find(o => o.isCorrect) : null
    return {
        ...publicLobby(room),
        roomCode: room.roomCode, status: room.status,
        leaderboard: formatLeaderboard(room.players),
        currentQuestionIndex: room.currentQuestionIndex, totalQuestions: room.questions.length,
        question: room.status === 'QUESTION_ACTIVE' ? {
            id: room.currentQuestionIndex, text: question.text, timeLimitSec: question.timeLimitSec,
            options: question.options.map(({ id, text }) => ({ id, text })),
        } : null,
        questionEndsAt: room.questionEndsAt, serverNow,
        hasAnswered: answered, selectedOptionId: player?.selectedOptionId ?? null,
        previousScore: player ? player.score - player.pointsEarned : 0,
        correctOptionId: correct?.id ?? null,
        correctOptionText: correct?.text ?? null,
        result: reveal && answered ? {
            isCorrect: player.selectedOptionId === correct.id, pointsEarned: player.pointsEarned,
        } : null,
    }
}

