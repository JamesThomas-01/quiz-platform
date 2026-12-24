import { useEffect, useRef } from 'react'
import { Link, Outlet, useLocation } from 'react-router-dom'
import Icon from './Icon'

export default function Layout() {
  const help = useRef(null)
  const { pathname } = useLocation()
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])
  return <>
    <header className="site-head">
      <Link to="/" className="brand"><span><Icon name="bolt" size={25} /></span>QuizRush</Link>
      <button className="help" onClick={() => help.current.showModal()}><Icon name="help" size={18} />How to play</button>
    </header>
    <dialog ref={help} className="panel" aria-labelledby="guide">
      <div className="row"><h2 id="guide">How to play</h2>
        <button aria-label="Close" onClick={() => help.current.close()}><Icon name="close" /></button>
      </div>
      <h3>Hosting a quiz</h3>
      <p>Create a quiz, mark the right answers and set a timer for each question. Choose Host Game and share the room code.</p>
      <h3>Joining a game</h3>
      <p>Enter the code and a nickname. Pick one answer before the timer ends. Faster correct answers earn more points.</p>
      <h3>Between rounds</h3>
      <p>Check the leaderboard while the host advances the quiz. Highest score wins!</p>
    </dialog>
    <Outlet />
  </>
}
