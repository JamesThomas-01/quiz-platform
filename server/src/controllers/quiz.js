import prisma from '../../lib/prisma.js'
import { createQuiz, getQuizzes, getQuizById, createQuestion, validateQuestion } from '../services/quiz.js'

function parseQuizId(value) {
    const id = Number(value)
    return /^\d+$/.test(value) && id > 0 && id <= 2147483647 ? id : null
}

export async function deleteQuizController(req, res) {
    const id = parseQuizId(req.params.id)
    if (!id) {
        return res.status(400).json({ error: 'invalid quiz id' })
    }

    try {
        await prisma.quiz.delete({ where: { id } })
        return res.status(200).json({ message: 'quiz deleted' })
    } catch (error) {
        if (error.code === 'P2025') {
            return res.status(404).json({ error: 'Quiz not found' })
        }
        throw error
    }
}

export async function createQuestionController(req, res) {
    const quizId = parseQuizId(req.params.id)
    if (!quizId) {
        return res.status(400).json({ error: 'Invalid quiz ID' })
    }

    const error = validateQuestion(req.body)
    if (error) {
        return res.status(400).json({ error })
    }

    try {
        const question = await createQuestion(quizId, req.body)
        if (!question) {
            return res.status(404).json({ error: 'Quiz not found' })
        }
        return res.status(201).json(question)
    } catch (error) {
        console.error(error)
        return res.status(500).json({ error: 'Failed to create question' })
    }
}

export async function createQuizController(req,res){
    try{
        const{ title } = req.body ?? {}

        if(typeof title != 'string' || !title.trim()){
            return res.status(400).json({
                error: 'Quiz title is required'
            })
        }

        const quiz = await createQuiz(title.trim())
        return res.status(201).json(quiz)
    }catch(error){
        console.error(error)

        return res.status(500).json({
            error: 'Failed to create quiz'
        })
    }
}
export async function getQuizzesController(req, res) {
    try {
        const quizzes = await getQuizzes()

        return res.status(200).json(quizzes)
    } catch (error) {
        console.error(error)

        return res.status(500).json({
            error: 'Failed to fetch quizzes'
        })
    }
}

export async function getQuizByIdController(req, res) {
    const id = parseQuizId(req.params.id)
    if (!id) {
        return res.status(400).json({ error: 'Invalid quiz ID' })
    }

    try {
        const quiz = await getQuizById(id)
        if (!quiz) {
            return res.status(404).json({ error: 'Quiz not found' })
        }
        return res.status(200).json(quiz)
    } catch (error) {
        console.error(error)
        return res.status(500).json({ error: 'Failed to fetch quiz' })
    }
}
