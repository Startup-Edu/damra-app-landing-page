import { getDictionary } from "@/i18n/dictionaries"
import { InstallPrompt } from "@/components/InstallPrompt"

/** Public pages: full width, no player data. */
export default async function SiteLayout({ children }: LayoutProps<"/[lang]">) {
  const { t } = await getDictionary()
  return (
    <>
      {children}
      <InstallPrompt labels={{ ...t.install, close: t.common.close }} bottomClass="bottom-[max(env(safe-area-inset-bottom),16px)]" />
    </>
  )
}
