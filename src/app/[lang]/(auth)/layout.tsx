import { Suspense } from "react"
import { getDictionary } from "@/i18n/dictionaries"
import { LanguageSwitch } from "@/components/LanguageSwitch"
import { InstallPrompt } from "@/components/InstallPrompt"

/** Signed-out screens: one centred column, product name in type (no logo yet). */
export default async function AuthLayout({ children }: LayoutProps<"/[lang]">) {
  const { locale, t } = await getDictionary()
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-4 pt-[max(env(safe-area-inset-top),16px)] pb-[max(env(safe-area-inset-bottom),24px)]">
      <header className="flex h-14 items-center justify-between">
        <span className="h3 font-bold text-ink">{t.appName}</span>
        <Suspense fallback={null}>
          <LanguageSwitch current={locale} />
        </Suspense>
      </header>
      <main className="flex flex-1 flex-col">{children}</main>
      <InstallPrompt labels={{ ...t.install, close: t.common.close }} bottomClass="bottom-[max(env(safe-area-inset-bottom),16px)]" />
    </div>
  )
}
