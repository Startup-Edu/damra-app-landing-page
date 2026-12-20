import { Suspense } from "react"
import { getDictionary } from "@/i18n/dictionaries"
import { LanguageSwitch } from "@/components/LanguageSwitch"
import { InstallPrompt } from "@/components/InstallPrompt"
import { Brand } from "@/components/Logo"

/** Signed-out screens: one centred column, logo and product name on top. */
export default async function AuthLayout({ children }: LayoutProps<"/[lang]">) {
  const { locale, t } = await getDictionary()
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-4 pt-[max(env(safe-area-inset-top),16px)] pb-[max(env(safe-area-inset-bottom),24px)]">
      <header className="flex h-14 items-center justify-between">
        <Brand />
        <Suspense fallback={null}>
          <LanguageSwitch current={locale} />
        </Suspense>
      </header>
      <main className="flex flex-1 flex-col">{children}</main>
      <InstallPrompt labels={{ ...t.install, close: t.common.close }} bottomClass="bottom-[max(env(safe-area-inset-bottom),16px)]" />
    </div>
  )
}
