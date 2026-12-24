import test from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { createServer } from 'node:http'
import { once } from 'node:events'
import { Server } from 'socket.io'
import prisma from '../lib/prisma.js'
import { registerRoomHandlers } from '../src/sockets/roomHandlers.js'
import { getRoom } from '../src/sockets/roomStore.js'

// Use the same Socket.IO client installed for the frontend.
const { io: connect } = createRequire(new URL('../../client/package.json', import.meta.url))('socket.io-client')
const receive = (client, event) => once(client, event, { signal: AbortSignal.timeout(5000) }).then(([data]) => data)

test('host controls, early completion, timeout, disconnects and room isolation', async t => {
    const server = createServer()
    const io = new Server(server)
    io.on('connection', socket => registerRoomHandlers(io, socket))
    const clients = []
    let quiz
    t.after(async () => {
        clients.forEach(c => c.disconnect())
        await io.close()
        try {
            if (quiz) await prisma.quiz.delete({ where: { id: quiz.id } })
        } finally {
            await prisma.$disconnect()
        }
    })
    server.listen(0, '127.0.0.1')
    await once(server, 'listening')
    for (let i = 0; i < 4; i++) {
        clients.push(connect('http://127.0.0.1:' + server.address().port, { transports: ['websocket'] }))
    }
    const [host, player, other, outsider] = clients
    quiz = await prisma.quiz.create({ data: { title: 'Temporary game test' } })
    const create = c => c.timeout(5000).emitWithAck('create_room', { quizId: quiz.id })
    const { roomCode } = await create(host)
    const action = (c, event, data) => c.timeout(5000).emitWithAck(event, { roomCode, ...data })
    const answer = (c, optionId) => action(c, 'submit_answer', { optionId })
    assert.equal((await action(host, 'start_game')).ok, false)
    const second = await create(outsider)
    const leaked = []
    outsider.onAny(event => leaked.push(event))
    await action(player, 'join_room', { nickname: 'A' })
    await action(other, 'join_room', { nickname: 'B' })
    for (const orderIndex of [1, 0, 2]) {
        await prisma.question.create({ data: {
            quizId: quiz.id, orderIndex, text: 'Q' + orderIndex, timeLimitSec: orderIndex === 1 ? 1 : 30,
            options: { create: [{ text: 'Yes', isCorrect: true }, { text: 'No' }] },
        } })
    }

    assert.equal((await action(player, 'start_game')).ok, false)
    const first = receive(player, 'question_start')
    const results = receive(host, 'question_results')
    const starts = await Promise.all([action(host, 'start_game'), action(host, 'start_game')])
    assert.equal(starts.filter(r => r.ok).length, 1)
    const q = await first
    assert.equal(q.text, 'Q0')
    assert.equal(q.questionIndex, 0)
    assert.equal(q.totalQuestions, 3)
    assert.equal(q.questionEndsAt - q.serverNow, 30000)
    assert.deepEqual(Object.keys(q.options[0]).sort(), ['id', 'text'])
    const correct = q.options.find(o => o.text === 'Yes').id
    assert.equal((await action(host, 'next_question')).ok, false)
    assert.equal((await answer(host, correct)).ok, false)
    assert.equal((await answer(outsider, correct)).ok, false)
    assert.equal((await answer(player, -1)).ok, false)
    const live = receive(host, 'leaderboard_update')
    assert.equal((await answer(other, correct)).ok, true)
    const [winner] = await live
    assert.equal(winner.nickname, 'B')
    assert.ok(winner.score >= 500 && winner.score <= 1000)
    assert.equal((await answer(other, correct)).ok, false)
    assert.equal((await answer(player, q.options.find(o => o.text === 'No').id)).ok, true)
    const round = await results
    assert.equal(getRoom(roomCode).timerHandle, null)
    assert.ok(Date.now() < q.questionEndsAt)
    assert.equal(round.correctOptionId, correct)
    assert.deepEqual(round.leaderboard.map(p => p.score), [winner.score, 0])
    assert.equal((await answer(player, correct)).ok, false)
    assert.equal((await action(player, 'next_question')).ok, false)

    const next = receive(player, 'question_start')
    const timeout = receive(player, 'question_results')
    assert.ok((await action(host, 'next_question')).ok)
    const q2 = await next
    assert.equal(q2.questionIndex, 1)
    assert.equal((await answer(other, correct)).ok, false)
    assert.ok((await answer(other, q2.options.find(o => o.text === 'Yes').id)).ok)
    const timed = await timeout
    assert.ok(Date.now() >= q2.questionEndsAt)
    assert.ok(timed.leaderboard[0].score > winner.score)

    const third = receive(other, 'question_start')
    assert.ok((await action(host, 'next_question')).ok)
    const q3 = await third
    assert.ok((await answer(other, q3.options.find(o => o.text === 'Yes').id)).ok)
    assert.equal(getRoom(roomCode).status, 'QUESTION_ACTIVE')
    const last = receive(other, 'question_results')
    player.disconnect()
    const final = await last
    assert.ok(Date.now() < q3.questionEndsAt)
    assert.equal(final.leaderboard.length, 1)
    assert.equal(getRoom(roomCode).timerHandle, null)
    assert.ok(final.leaderboard[0].score > winner.score)
    const over = receive(other, 'game_over')
    assert.ok((await action(host, 'next_question')).ok)
    assert.deepEqual((await over).leaderboard, final.leaderboard)
    assert.equal(getRoom(roomCode).status, 'FINISHED')
    assert.equal(getRoom(roomCode).timerHandle, null)
    assert.equal(getRoom(second.roomCode).status, 'LOBBY')
    assert.deepEqual(leaked, [])
})
