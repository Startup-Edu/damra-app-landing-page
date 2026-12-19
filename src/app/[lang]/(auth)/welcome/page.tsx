import { Suspense } from "react"
import { getDictionary } from "@/i18n/dictionaries"
import { FormSkeleton } from "@/components/FormSkeleton"
import { WelcomeLinks } from "../forms"

export default async function WelcomePage() {
  const { locale, t } = await getDictionary()
  return (
    <div className="flex flex-1 flex-col justify-between gap-12 pt-12">
      <div className="flex flex-col gap-4">
        <h1 className="h1 text-ink">{t.tagline}</h1>
        <p className="body-lg text-ink-muted">{t.welcome.subtitle}</p>
      </div>
      <div className="flex flex-col gap-3">
        {/* The buttons carry ?next along, which isn't known at build time. */}
        <Suspense fallback={<FormSkeleton fields={1} />}>
          <WelcomeLinks locale={locale} labels={t.welcome} />
        </Suspense>
      </div>
    </div>
  )
}
