import Link from "next/link"
import { buttonClass } from "@/ds"
import { getDictionary } from "@/i18n/dictionaries"

export default async function WelcomePage() {
  const { locale, t } = await getDictionary()
  return (
    <div className="flex flex-1 flex-col justify-between gap-12 pt-12">
      <div className="flex flex-col gap-4">
        <h1 className="h1 text-ink">{t.tagline}</h1>
        <p className="body-lg text-ink-muted">{t.welcome.subtitle}</p>
      </div>
      <div className="flex flex-col gap-3">
        <Link href={`/${locale}/sign-up`} className={buttonClass({ variant: "primary", size: "lg", fullWidth: true })}>
          <span className="ds-btn__label">{t.welcome.getStarted}</span>
        </Link>
        <Link href={`/${locale}/sign-in`} className={buttonClass({ variant: "secondary", size: "lg", fullWidth: true })}>
          <span className="ds-btn__label">{t.welcome.haveAccount}</span>
        </Link>
      </div>
    </div>
  )
}
