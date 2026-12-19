import type { Metadata, Viewport } from "next"
import localFont from "next/font/local"
import { LOCALES, htmlLang } from "@/i18n/config"
import { getDictionary, getLocale } from "@/i18n/dictionaries"
import { ThemeScript } from "@/components/ThemeScript"
import { ServiceWorkerRegistration } from "@/components/ServiceWorkerRegistration"
import "../globals.css"

/** One variable WOFF2 (82 KB) covers Khmer and Latin at every weight the system uses. */
const interKhmer = localFont({
  src: "../fonts/InterKhmerLooped.woff2",
  variable: "--font-inter-khmer",
  weight: "100 900",
  display: "swap",
  preload: true,
})

export async function generateStaticParams() {
  return LOCALES.map((lang) => ({ lang }))
}

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDictionary()
  return {
    title: { default: t.appName, template: `%s · ${t.appName}` },
    description: t.tagline,
    applicationName: t.appName,
    manifest: "/manifest.webmanifest",
    appleWebApp: { capable: true, title: t.appName, statusBarStyle: "default" },
    icons: { icon: "/icons/192", apple: "/icons/180" },
    formatDetection: { telephone: false },
  }
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fcffff" },
    { media: "(prefers-color-scheme: dark)", color: "#101416" },
  ],
}

export default async function RootLayout({ children }: LayoutProps<"/[lang]">) {
  const locale = await getLocale()
  return (
    <html lang={htmlLang(locale)} data-theme="light" className={interKhmer.variable} suppressHydrationWarning>
      <head>
        {/* Applies the saved theme before first paint (no flash). */}
        <ThemeScript />
      </head>
      <body>
        {children}
        <ServiceWorkerRegistration />
      </body>
    </html>
  )
}
