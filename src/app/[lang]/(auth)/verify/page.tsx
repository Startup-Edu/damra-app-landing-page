import { Suspense } from "react"
import type { Metadata } from "next"
import { getDictionary } from "@/i18n/dictionaries"
import { FormSkeleton } from "@/components/FormSkeleton"
import { VerifyForm } from "../forms"

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDictionary()
  return { title: t.auth.verifyTitle }
}

export default async function VerifyPage() {
  const { locale, t } = await getDictionary()
  return (
    <div className="flex flex-col gap-6 pt-8">
      <h1 className="h2 text-ink">{t.auth.verifyTitle}</h1>
      <Suspense fallback={<FormSkeleton fields={1} />}>
        <VerifyForm locale={locale} t={t} />
      </Suspense>
    </div>
  )
}
