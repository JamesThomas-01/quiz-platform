import test from 'node:test'
import assert from 'node:assert/strict'
import { calculateScore, formatLeaderboard } from '../src/utils/scoring.js'

test('speed bonus stays within bounds and wrong answers earn zero', () => {
    assert.equal(calculateScore(false, 1000, 1000), 0)
    assert.equal(calculateScore(true, 1000, 1500), 1000)
    assert.equal(calculateScore(true, 1000, 501), 750)
    assert.equal(calculateScore(true, 1000, -1), 500)
})

test('leaderboard sorts public fields without changing the player list', () => {
    const players = [
        { playerId: 'a', nickname: 'A', score: 0, socketId: 'private' },
        { playerId: 'b', nickname: 'B', score: 800 },
    ]
    assert.deepEqual(formatLeaderboard(players), [
        { playerId: 'b', nickname: 'B', score: 800 },
        { playerId: 'a', nickname: 'A', score: 0 },
    ])
    assert.equal(players[0].playerId, 'a')
})
