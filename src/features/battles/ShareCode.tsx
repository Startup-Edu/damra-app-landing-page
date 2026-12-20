"use client"

import { useState } from "react"
import { Copy, Share2 } from "lucide-react"
import { Button, Card } from "@/ds"
import { format } from "@/i18n/config"
import type { Dictionary } from "@/i18n/km"

/** The room's code, large enough to read across a table, with copy and share. */
export function ShareCode({ code, labels: t }: { code: string; labels: Dictionary["battles"] }) {
  const [copied, setCopied] = useState<"code" | "link" | null>(null)

  const copy = async (what: "code" | "link", text: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(what)
      window.setTimeout(() => setCopied(null), 2000)
    } catch {
      // No clipboard (an old browser, or not https): the code is on screen to read out.
    }
  }

  const share = async () => {
    // Without a language in the address: the friend's own is added when they open it.
    const url = `${window.location.origin}/battles/join?code=${code}`
    if (!navigator.share) return copy("link", url)
    await navigator.share({ text: format(t.shareText, { code }), url }).catch(() => undefined) // closed the share sheet
  }

  return (
    <Card className="text-center">
      <p className="body-sm text-ink-muted">{t.code}</p>
      <p className="h1 mt-1 font-mono tracking-[0.2em] text-ink">{code}</p>
      <p className="body-sm mt-2 text-ink-muted">{t.shareHint}</p>
      <div className="mt-4 grid grid-cols-[repeat(auto-fit,minmax(11rem,1fr))] gap-2">
        <Button variant="secondary" size="lg" fullWidth iconStart={<Copy size={18} className="shrink-0" aria-hidden />} onClick={() => copy("code", code)}>
          {copied === "code" ? t.copied : t.copyCode}
        </Button>
        <Button variant="secondary" size="lg" fullWidth iconStart={<Share2 size={18} className="shrink-0" aria-hidden />} onClick={share}>
          {copied === "link" ? t.copied : t.share}
        </Button>
      </div>
    </Card>
  )
}
