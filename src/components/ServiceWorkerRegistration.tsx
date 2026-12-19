"use client"

import { useEffect } from "react"

/**
 * Registers /sw.js in production builds only (a dev service worker caches stale
 * assets and hides changes). Set NEXT_PUBLIC_SW_IN_DEV=1 to test it locally.
 */
export function ServiceWorkerRegistration() {
  useEffect(() => {
    const enabled = process.env.NODE_ENV === "production" || process.env.NEXT_PUBLIC_SW_IN_DEV === "1"
    if (!enabled || !("serviceWorker" in navigator)) return
    navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }).catch(() => {
      // Not fatal: the app works without offline support.
    })
  }, [])
  return null
}
