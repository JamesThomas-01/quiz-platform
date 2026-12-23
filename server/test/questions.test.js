import test from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import express from 'express'
import prisma from '../lib/prisma.js'
import quizRoutes from '../src/routes/quiz.js'

const sun = { text: 'Sun', isCorrect: true }
const moon = { text: 'Moon', isCorrect: false }
const body = { text: ' Which is a star? ', timeLimitSec: 20, options: [sun, moon] }

// Run against a local development database with node --env-file=.env --test test/questions.test.js
test('POST /api/quizzes/:id/questions', async t => {
    const app = express()
    app.use(express.json())
    app.use('/api', quizRoutes)
    const server = app.listen(0, '127.0.0.1')
    await once(server, 'listening')
    const base = `http://127.0.0.1:${server.address().port}/api/quizzes`
    let quiz
    t.after(async () => {
        server.close()
        try {
            if (quiz) await prisma.quiz.delete({ where: { id: quiz.id } })
        } finally {
            await prisma.$disconnect()
        }
    })

    async function post(id, data, status) {
        const response = await fetch(`${base}/${id}/questions`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        })
        const result = await response.json()
        assert.equal(response.status, status, JSON.stringify(result))
        return result
    }

    await post('bad', body, 400)
    quiz = await prisma.quiz.create({ data: { title: 'Temporary question API test' } })
    const { id } = quiz
    for (const invalid of [
        { text: ' ' }, { timeLimitSec: 0 }, { timeLimitSec: 1.5 },
        { options: [sun] }, { options: [sun, moon, moon, moon, moon] },
        { options: [null, sun] }, { options: [moon, moon] }, { options: [sun, sun] },
        { options: [sun, { text: ' ', isCorrect: false }] }
    ]) {
        await post(id, { ...body, ...invalid }, 400)
    }
    const first = await post(id, { ...body, orderIndex: 99 }, 201)
    assert.equal(first.orderIndex, 0)
    assert.equal(first.text, body.text.trim())
    assert.equal(first.timeLimitSec, 20)
    assert.equal(first.options.length, 2)
    assert.equal(first.options.find(o => o.isCorrect).text, 'Sun')
    await Promise.all([post(id, body, 201), post(id, body, 201)])
    const saved = await (await fetch(`${base}/${id}`)).json()
    assert.deepEqual(saved.questions.map(q => q.orderIndex), [0, 1, 2])
    assert.ok(saved.questions.every(q => q.options.length === 2 &&
        q.options.every(o => !('isCorrect' in o))))

    await prisma.quiz.delete({ where: { id } })
    quiz = null
    await post(id, body, 404)
})
