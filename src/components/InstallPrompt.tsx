"use client"

import { useEffect, useState } from "react"
import { Button, IconButton, Toast } from "@/ds"

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>
}

export interface InstallLabels {
  title: string
  desc: string
  action: string
  later: string
  iosHint: string
  close: string
}

const DISMISS_KEY = "dp_install_dismissed_at"
const SNOOZE_MS = 14 * 24 * 60 * 60 * 1000

function snoozed(): boolean {
  try {
    const at = Number(localStorage.getItem(DISMISS_KEY))
    return Number.isFinite(at) && Date.now() - at < SNOOZE_MS
  } catch {
    return false
  }
}

function snooze() {
  try {
    localStorage.setItem(DISMISS_KEY, String(Date.now()))
  } catch {
    // storage blocked: the prompt may come back next visit
  }
}

export function isIosSafari(ua: string, standalone: boolean): boolean {
  return /iphone|ipad|ipod/i.test(ua) && !/crios|fxios|edgios/i.test(ua) && !standalone
}

/**
 * "Install Damra": Android/desktop Chrome via beforeinstallprompt; on iOS Safari
 * (no prompt API) a hint to use Share › Add to Home Screen. Hidden when already
 * installed, and for two weeks after "Not now".
 */
export function InstallPrompt({ labels, bottomClass }: { labels: InstallLabels; bottomClass?: string }) {
  const [event, setEvent] = useState<BeforeInstallPromptEvent | null>(null)
  const [ios, setIos] = useState(false)

  useEffect(() => {
    if (snoozed()) return
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true
    if (standalone) return
    const onPrompt = (e: Event) => {
      e.preventDefault()
      setEvent(e as BeforeInstallPromptEvent)
    }
    window.addEventListener("beforeinstallprompt", onPrompt)
    const iosTimer = window.setTimeout(() => setIos(isIosSafari(navigator.userAgent, standalone)), 0)
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt)
      window.clearTimeout(iosTimer)
    }
  }, [])

  if (!event && !ios) return null

  const close = () => {
    snooze()
    setEvent(null)
    setIos(false)
  }

  return (
    <div className={`fixed inset-x-0 z-[1500] flex justify-center px-4 ${bottomClass ?? "bottom-[calc(64px+env(safe-area-inset-bottom))] md:bottom-4 md:left-56"}`}>
      <Toast title={labels.title} description={event ? labels.desc : labels.iosHint}>
        {event ? (
          <Button
            size="sm"
            variant="primary"
            onClick={async () => {
              await event.prompt()
              await event.userChoice.catch(() => undefined)
              setEvent(null)
            }}
          >
            {labels.action}
          </Button>
        ) : null}
        <IconButton icon="x" label={event ? labels.later : labels.close} size="sm" onClick={close} className="text-ink-inverse" />
      </Toast>
    </div>
  )
}
