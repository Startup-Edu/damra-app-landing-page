import { useEffect, useRef, useState } from "react"

/**
 * Seconds left, counted on the device from what the server last said. Follows the
 * clock rather than counting ticks, which browsers slow down in hidden tabs.
 */
export function useCountdown(seconds: number): number {
  const [count, setCount] = useState({ from: seconds, left: seconds })
  const deadline = useRef<{ from: number; end: number } | null>(null)
  useEffect(() => {
    // Effects restart when a page Next.js kept in the background is shown again: the end must not move.
    if (deadline.current?.from !== seconds) deadline.current = { from: seconds, end: Date.now() + seconds * 1000 }
    const { end } = deadline.current
    const timer = window.setInterval(() => {
      const left = Math.max(0, Math.ceil((end - Date.now()) / 1000))
      setCount({ from: seconds, left })
      if (left === 0) window.clearInterval(timer)
    }, 500)
    return () => window.clearInterval(timer)
  }, [seconds])
  return count.from === seconds ? count.left : seconds
}
