import { Link } from 'react-router-dom'
import HeroArt from '../components/HeroArt'
import Icon from '../components/Icon'

function Action({ host }) {
  return <Link className={'action ' + (host ? 'purple' : 'mint')} to={host ? '/host' : '/join'}
    aria-label={host ? 'Host a Quiz' : 'Join a Game'}>
    <HeroArt host={host} />
    <span className="action-label"><Icon name={host ? 'host' : 'game'} size={18}/>{host ? 'Host' : 'Player'}</span>
    <h2>{host ? 'Host a Quiz' : 'Join a Game'}</h2>
    <p>{host ? 'Create a quiz and run your own live game.' : 'Enter a room code and compete with friends.'}</p>
    <span className="btn">{host ? 'Open Dashboard' : 'Enter Room Code'}<Icon name="arrow"/></span>
  </Link>
}

export default function Home() {
  return <main className="home">
    <div className="intro">
      <span className="eyebrow"><Icon name="radio" size={17}/> Live multiplayer</span>
      <h1>Think fast. <em>Play live.</em></h1>
      <p>Host a quiz or join the action. Every second counts.</p>
    </div>
    <div className="actions"><Action host /><Action /></div>
    <div className="footnote"><Icon name="users" size={17}/>No account needed<span>•</span>Play on any device</div>
  </main>
}
