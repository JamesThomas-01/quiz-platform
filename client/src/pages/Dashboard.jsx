import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { deleteQuiz, listQuizzes } from '../api/quizApi'
import { enterRoom } from '../socket/socket'
import Icon from '../components/Icon'

export default function Dashboard() {
  const [quizzes, setQuizzes] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(null)
  const [attempt, setAttempt] = useState(0)
  const navigate = useNavigate()
  useEffect(() => {
    const controller = new AbortController()
    setError('')
    listQuizzes(controller.signal).then(data => setQuizzes(data.sort((a,b) => b.id - a.id)))
      .catch(e => { if (!controller.signal.aborted) setError(e.message) })
    return () => controller.abort()
  }, [attempt])

  async function act(quiz, remove = false) {
    if (remove && !window.confirm('Delete “' + quiz.title + '” and all its questions?')) return
    setBusy(quiz.id)
    setError('')
    try {
      if (remove) {
        await deleteQuiz(quiz.id)
        setQuizzes(list => list.filter(q => q.id !== quiz.id))
      } else {
        const code = await enterRoom({ quizId: quiz.id })
        navigate('/host/room/' + code)
      }
    } catch (e) { setError(e.message) }
    finally { setBusy(null) }
  }

  return <main className="page">
    <Link className="back" to="/"><Icon name="back"/>Home</Link>
    <div className="row mb-7">
      <h1>My quizzes</h1>
      <Link className="btn" to="/host/create"><Icon name="plus"/>Create New Quiz</Link>
    </div>
    {error && <div className="error" role="alert">{error} {!quizzes &&
      <button className="underline" onClick={() => setAttempt(n => n + 1)}>Retry</button>}</div>}
    {!quizzes && !error && <p role="status">Loading quizzes…</p>}
    {quizzes?.length === 0 && <section className="panel empty">
      <Icon name="book" size={40}/><h2>No quizzes yet</h2><p>Create your first quiz to host a game.</p>
    </section>}
    <div className="grid gap-3">
      {quizzes?.map(q => <article className="panel row quiz" key={q.id}>
        <div className="flex items-center gap-4 min-w-0">
          <span className="tile"><Icon name="book" size={24}/></span>
          <div className="min-w-0"><h3>{q.title}</h3>
            <p>{q.questions.length} question{q.questions.length === 1 ? '' : 's'}</p>
          </div>
        </div>
        <div className="flex gap-3">
          <button className="btn" disabled={!!busy || !q.questions.length} onClick={() => act(q)}>
            {busy === q.id ? 'Working…' : 'Host Game'}</button>
          <button className="btn secondary danger" disabled={!!busy} onClick={() => act(q,true)}>
            <Icon name="delete" size={17}/>Delete</button>
        </div>
      </article>)}
    </div>
  </main>
}
