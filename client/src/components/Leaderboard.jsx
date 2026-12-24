import Icon from './Icon'

export default function Leaderboard({ state, nickname, finished }) {
  const leaders = [...(state.leaderboard || [])].sort((a,b) => b.score - a.score)
  const rank = leaders.findIndex(p => p.nickname === nickname) + 1
  const result = state.result
  return <section className="panel">
    <div className="flex items-center gap-3 mb-5"><Icon name="trophy" size={28}/>
      <h2>{finished ? 'Final standings' : 'Leaderboard'}</h2>
    </div>
    {nickname && state.correctOptionId != null && <div className="result">
      <strong>{result?.isCorrect ? 'Correct!' : result ? 'Incorrect' : 'No answer'}</strong>
      <span>+{result?.pointsEarned ?? 0} pts</span>
      <span>Rank #{result?.rank || rank || '–'}</span>
    </div>}
    {finished && leaders.length > 0 && <div className="podium">
      {leaders.slice(0,3).map((p,i) => <div key={p.nickname}>
        <b>{p.nickname}</b><span>#{i+1}</span></div>)}
    </div>}
    <ol>{leaders.map((p,i) => <li className={'standing ' + (nickname === p.nickname ? 'me' : '')} key={p.nickname}>
      <span>{i+1}</span><strong>{p.nickname}{nickname === p.nickname && ' (you)'}</strong>
      <b>{p.score} pts</b>
    </li>)}</ol>
  </section>
}
