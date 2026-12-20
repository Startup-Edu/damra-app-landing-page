"use client"

import { useState, type ReactNode } from "react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"

/**
 * Wraps a screen that asks for news while it's open. Each screen has its own memory, gone when
 * the screen is: nothing is left for the next student on the same phone.
 */
export function LiveQueries({ children }: { children: ReactNode }) {
  // No retries: the next question to the server is seconds away.
  const [client] = useState(() => new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity } } }))
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>
}

/** Reads one of the app's own `/state` addresses; throws when the news can't be had. */
export async function fetchState<T>(path: string): Promise<T> {
  const res = await fetch(path, { cache: "no-store" })
  // Signed out, the request ends on a sign-in page instead of data.
  if (!res.ok || res.redirected) throw new Error(`No news from ${path} (${res.status})`)
  return (await res.json()) as T
}
