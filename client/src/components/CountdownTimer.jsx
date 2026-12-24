import { useSyncedTimer } from '../hooks/useSyncedTimer'

export default function CountdownTimer({ questionEndsAt, serverNow, receivedAt, duration, onExpire }) {
  const remaining = useSyncedTimer(questionEndsAt, serverNow, receivedAt, onExpire)

  return <div className={'clock ' + (remaining <= 5000 ? 'urgent' : '')}>
    <strong>{Math.ceil(remaining / 1000)}s</strong>
    <div><span style={{ width: Math.min(100, remaining / (duration * 10)) + '%' }}/></div>
  </div>
}
