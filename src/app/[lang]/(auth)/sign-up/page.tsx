import type { Metadata } from "next"
import { getDictionary } from "@/i18n/dictionaries"
import { SignUpForm } from "../forms"

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDictionary()
  return { title: t.auth.signUpTitle }
}

export default async function SignUpPage() {
  const { locale, t } = await getDictionary()
  return (
    <div className="flex flex-col gap-6 pt-8">
      <h1 className="h2 text-ink">{t.auth.signUpTitle}</h1>
      <SignUpForm locale={locale} t={t} />
    </div>
  )
}
