import type { Metadata } from "next"
import Link from "next/link"
import { EmptyState, buttonClass } from "@/ds"
import { getDictionary } from "@/i18n/dictionaries"

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDictionary()
  return { title: t.offline.title }
}

/** Precached by the service worker; shown when a page can't load without a connection. */
export default async function OfflinePage() {
  const { locale, t } = await getDictionary()
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-4">
      <EmptyState
        icon="alert-circle"
        title={t.offline.title}
        description={t.offline.desc}
        action={
          <Link href={`/${locale}`} className={buttonClass({ variant: "primary", size: "lg" })}>
            <span className="ds-btn__label">{t.common.retry}</span>
          </Link>
        }
      />
    </main>
  )
}
