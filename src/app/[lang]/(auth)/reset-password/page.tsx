import { Suspense } from "react"
import type { Metadata } from "next"
import { getDictionary } from "@/i18n/dictionaries"
import { FormSkeleton } from "@/components/FormSkeleton"
import { ResetPasswordForm } from "../forms"

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDictionary()
  return { title: t.auth.resetTitle }
}

export default async function ResetPasswordPage() {
  const { locale, t } = await getDictionary()
  return (
    <div className="flex flex-col gap-6 pt-8">
      <h1 className="h2 text-ink">{t.auth.resetTitle}</h1>
      <Suspense fallback={<FormSkeleton fields={3} />}>
        <ResetPasswordForm locale={locale} t={t} />
      </Suspense>
    </div>
  )
}
