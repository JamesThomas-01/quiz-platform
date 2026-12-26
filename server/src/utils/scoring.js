export function calculateScore(isCorrect, durationMs, remainingMs) {
    if (!isCorrect || durationMs <= 0) return 0
    const fraction = Math.max(0, Math.min(1, remainingMs / durationMs))
    return 500 + Math.floor(500 * fraction)
}

export function formatLeaderboard(players) {
    return players
        .map(({ playerId, nickname, score }) => ({ playerId, nickname, score }))
        .sort((a, b) => b.score - a.score)
}
