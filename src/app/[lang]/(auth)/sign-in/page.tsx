import { Suspense } from "react"
import type { Metadata } from "next"
import { getDictionary } from "@/i18n/dictionaries"
import { FormSkeleton } from "@/components/FormSkeleton"
import { SignInForm } from "../forms"

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDictionary()
  return { title: t.auth.signInTitle }
}

export default async function SignInPage() {
  const { locale, t } = await getDictionary()
  return (
    <div className="flex flex-col gap-6 pt-8">
      <h1 className="h2 text-ink">{t.auth.signInTitle}</h1>
      {/* The form reads the query string (?next, ?verified), which isn't known at build time. */}
      <Suspense fallback={<FormSkeleton fields={2} />}>
        <SignInForm locale={locale} t={t} />
      </Suspense>
    </div>
  )
}
