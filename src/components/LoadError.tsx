import Link from "next/link"
import { Alert, buttonClass } from "@/ds"
import type { Dictionary } from "@/i18n/km"

/** Shown in place of content the API couldn't deliver; `href` is the page itself. */
export function LoadError({ t, href }: { t: Dictionary; href: string }) {
  return (
    <Alert
      tone="danger"
      title={t.errors.generic}
      action={
        <Link href={href} className={buttonClass({ variant: "secondary", size: "sm" })}>
          {t.common.retry}
        </Link>
      }
    />
  )
}
