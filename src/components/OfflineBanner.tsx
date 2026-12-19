"use client"

import { useOffline } from "next/offline"

/** Shown while the connection is down; Next retries navigations and actions when it returns. */
export function OfflineBanner({ text }: { text: string }) {
  const offline = useOffline()
  if (!offline) return null
  return (
    <div role="status" className="label sticky top-0 z-[1100] bg-surface-inverse px-4 py-2 text-center text-ink-inverse">
      {text}
    </div>
  )
}
