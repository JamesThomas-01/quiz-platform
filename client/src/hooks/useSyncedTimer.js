import { useEffect, useState } from 'react'

export function useSyncedTimer(questionEndsAt, serverNow, receivedAt, onExpire) {
  const [arrival] = useState(() => receivedAt ?? Date.now())
  const clockOffset = serverNow - (receivedAt ?? arrival)
  const deadline = questionEndsAt - clockOffset
  const [remaining, setRemaining] = useState(() => Math.max(0, deadline - Date.now()))

  useEffect(() => {
    function tick() {
      const left = Math.max(0, deadline - Date.now())
      setRemaining(left)
      if (!left) {
        clearInterval(timer)
        onExpire?.(true)
      }
    }
    const timer = setInterval(tick, 100)
    tick()
    return () => clearInterval(timer)
  }, [deadline, onExpire])

  return remaining
}
