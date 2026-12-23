import prisma from '../../lib/prisma.js'

export function validateQuestion(body) {
    const { text, timeLimitSec, options } = body ?? {}
    if (typeof text !== 'string' || !text.trim()) {
        return 'Question text is required'
    }
    if (!Number.isInteger(timeLimitSec) || timeLimitSec < 1 || timeLimitSec > 2147483647) {
        return 'timeLimitSec must be an integer between 1 and 2147483647'
    }
    if (!Array.isArray(options) || options.length < 2 || options.length > 4) {
        return 'Provide 2 to 4 options'
    }
    for (const option of options) {
        if (typeof option?.text !== 'string' || !option.text.trim() ||
            typeof option.isCorrect !== 'boolean') {
            return 'Each option needs nonblank text and a boolean isCorrect'
        }
    }
    if (options.filter(option => option.isCorrect).length !== 1) {
        return 'Exactly one option must be correct'
    }
    return null
}

export function createQuestion(quizId, { text, timeLimitSec, options }) {
    return prisma.$transaction(async tx => {
        // Serialize additions to this quiz so simultaneous requests get distinct positions.
        const rows = await tx.$queryRaw`SELECT id FROM "Quiz" WHERE id = ${quizId} FOR UPDATE`
        if (!rows.length) return null

        const last = await tx.question.findFirst({
            where: { quizId },
            orderBy: { orderIndex: 'desc' },
            select: { orderIndex: true }
        })

        return tx.question.create({
            data: {
                quizId,
                text: text.trim(),
                timeLimitSec,
                orderIndex: (last?.orderIndex ?? -1) + 1,
                options: {
                    create: options.map(option => ({
                        text: option.text.trim(),
                        isCorrect: option.isCorrect
                    }))
                }
            },
            include: { options: { orderBy: { id: 'asc' } } }
        })
    })
}

export async function createQuiz(title){
    const quiz = await prisma.quiz.create({
        data: {
            title:title
        }
    })
    return quiz
}
export async function getQuizzes() {
    const quizzes = await prisma.quiz.findMany({
        include: {
            questions: {
                orderBy: {
                    orderIndex: 'asc'
                }
            }
        }
    })

    return quizzes
}

export function getQuizById(id) {
    return prisma.quiz.findUnique({
        where: { id },
        include: {
            questions: {
                orderBy: { orderIndex: 'asc' },
                include: {
                    // Keep answer keys private while this endpoint is unauthenticated.
                    options: { select: { id: true, text: true } }
                }
            }
        }
    })
}
