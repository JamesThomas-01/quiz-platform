import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { saveQuiz } from '../api/quizApi'
import Icon from '../components/Icon'
import QuestionEditor, { newQuestion } from '../components/QuestionEditor'

export default function CreateQuiz() {
  const [title,setTitle] = useState('')
  const [questions,setQuestions] = useState(() => [newQuestion()])
  const [error,setError] = useState('')
  const [saving,setSaving] = useState(false)
  const navigate = useNavigate()

  async function submit(e) {
    e.preventDefault()
    if (saving) return
    if (!title.trim()) return setError('Enter a quiz title.')
    const invalid = questions.findIndex(q => !q.text.trim() || q.options.some(o => !o.text.trim()) ||
      !q.options.some(o => o.isCorrect) || !Number.isInteger(+q.timeLimitSec) || +q.timeLimitSec < 1)
    if (invalid >= 0) return setError('Complete question ' + (invalid + 1) + ' and select the correct answer.')
    setSaving(true)
    setError('')
    try {
      await saveQuiz(title.trim(), questions.map(q => ({
        text: q.text.trim(), timeLimitSec: Number(q.timeLimitSec),
        options: q.options.map(o => ({ ...o, text: o.text.trim() })),
      })))
      navigate('/host', { replace: true })
    } catch (err) {
      setError(err.message)
      setSaving(false)
    }
  }

  return <main className="page">
    <Link className="back" to="/host"><Icon name="back"/>My quizzes</Link>
    <h1 className="mb-6">Create New Quiz</h1>
    <form onSubmit={submit}>
      <fieldset className="grid gap-5" disabled={saving}>
        <label className="panel">Quiz title<input required placeholder="Give your quiz a title" value={title}
          onChange={e => setTitle(e.target.value)}/></label>
        {questions.map((question,i) => <QuestionEditor key={question.key} question={question} number={i + 1}
          change={patch => setQuestions(list => list.map(q => q === question ? { ...q, ...patch } : q))}
          remove={questions.length > 1 ? () => setQuestions(list => list.filter(q => q !== question)) : null}/>)}
        {error && <p className="error" role="alert">{error}</p>}
        <div className="row">
          <button type="button" className="btn secondary" onClick={() => setQuestions([...questions,newQuestion()])}>
            <Icon name="plus"/>Add Question</button>
          <button className="btn" type="submit">{saving ? 'Saving…' : 'Save Quiz'}<Icon name="arrow"/></button>
        </div>
      </fieldset>
    </form>
  </main>
}
