import { Router } from 'express'
import {
    createQuizController,
    getQuizzesController,
    getQuizByIdController,
    createQuestionController,
    deleteQuizController
} from '../controllers/quiz.js'

const router = Router()

router.post('/quizzes', createQuizController)
router.get('/quizzes', getQuizzesController)
router.get('/quizzes/:id', getQuizByIdController)
router.delete('/quizzes/:id', deleteQuizController)
router.post('/quizzes/:id/questions', createQuestionController)

export default router
