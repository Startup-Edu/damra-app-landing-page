import { Suspense } from "react"
import type { Metadata } from "next"
import { getDictionary } from "@/i18n/dictionaries"
import { FormSkeleton } from "@/components/FormSkeleton"
import { ForgotPasswordForm } from "../forms"

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDictionary()
  return { title: t.auth.forgotTitle }
}

export default async function ForgotPasswordPage() {
  const { locale, t } = await getDictionary()
  return (
    <div className="flex flex-col gap-6 pt-8">
      <h1 className="h2 text-ink">{t.auth.forgotTitle}</h1>
      <p className="body text-ink-muted">{t.auth.forgotDesc}</p>
      <Suspense fallback={<FormSkeleton fields={1} />}>
        <ForgotPasswordForm locale={locale} t={t} />
      </Suspense>
    </div>
  )
}
