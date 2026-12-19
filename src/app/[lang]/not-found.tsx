import Link from "next/link"
import { EmptyState, buttonClass } from "@/ds"
import { getDictionary } from "@/i18n/dictionaries"

export default async function NotFound() {
  const { locale, t } = await getDictionary()
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-4">
      <EmptyState
        icon="search"
        title={t.notFound.title}
        action={
          <Link href={`/${locale}`} className={buttonClass({ variant: "primary", size: "lg" })}>
            <span className="ds-btn__label">{t.notFound.action}</span>
          </Link>
        }
      />
    </main>
  )
}
