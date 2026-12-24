import { endpoint } from '../config'

async function request(path = '', method = 'GET', body, signal) {
  let response
  try {
    response = await fetch(endpoint + '/api/quizzes' + path, {
      method, signal,
      headers: body ? { 'Content-Type': 'application/json' } : {},
      body: JSON.stringify(body),
    })
  } catch (error) {
    if (signal?.aborted) throw error
    throw new Error('Cannot reach the quiz server. Check your connection and try again.')
  }
  const data = await response.json().catch(() => null)
  if (!response.ok || !data) throw new Error(data?.error || 'Quiz server unavailable. Please try again.')
  return data
}

export const listQuizzes = signal => request('', 'GET', undefined, signal)
export const getQuiz = id => request('/' + id)
export const deleteQuiz = id => request('/' + id, 'DELETE')

// Express provides separate writes, so wait for each assigned orderIndex.
export async function saveQuiz(title, questions) {
  const quiz = await request('', 'POST', { title })
  try {
    for (const { text, timeLimitSec, options } of questions) {
      await request('/' + quiz.id + '/questions', 'POST', { text, timeLimitSec, options })
    }
  } catch (error) {
    // Only roll back the draft created by this call.
    try {
      await deleteQuiz(quiz.id)
    } catch {
      throw new Error('Saving stopped. Check the dashboard for a partial quiz before retrying.')
    }
    throw error
  }
  return quiz
}
