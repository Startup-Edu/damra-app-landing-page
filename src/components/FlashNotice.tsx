import { Alert } from "@/ds"
import type { Dictionary } from "@/i18n/km"
import { flashMessage } from "@/lib/flash"

interface FlashNoticeProps {
  code: string | string[] | undefined
  t: Dictionary
  /** Optional value for `{amount}` / `{count}` placeholders. */
  amount?: string | string[]
  count?: string | string[]
}

const one = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value)

/** Renders the localized banner for `?flash=` / `?error=` codes. */
export function FlashNotice({ code, t, amount, count }: FlashNoticeProps) {
  const notice = flashMessage(one(code), t, { amount: one(amount) ?? "", count: one(count) ?? "" })
  if (!notice) return null
  return <Alert tone={notice.tone}>{notice.text}</Alert>
}
