import { Suspense } from "react"
import { getDictionary } from "@/i18n/dictionaries"
import { BottomNav, BottomNavView } from "@/components/BottomNav"
import { OfflineBanner } from "@/components/OfflineBanner"
import { InstallPrompt } from "@/components/InstallPrompt"

/**
 * Signed-in shell. Everything here is static (prerendered per locale); pages
 * stream their player data inside <Suspense>. proxy.ts guards access.
 */
export default async function AppLayout({ children }: LayoutProps<"/[lang]">) {
  const { locale, t } = await getDictionary()
  return (
    <div className="min-h-dvh pb-[calc(64px+env(safe-area-inset-bottom))]">
      <OfflineBanner text={t.offline.banner} />
      <div className="mx-auto w-full max-w-md px-4 pt-[env(safe-area-inset-top)]">{children}</div>
      <InstallPrompt labels={{ ...t.install, close: t.common.close }} />
      <Suspense fallback={<BottomNavView locale={locale} labels={t.nav} pathname={null} />}>
        <BottomNav locale={locale} labels={t.nav} />
      </Suspense>
    </div>
  )
}
