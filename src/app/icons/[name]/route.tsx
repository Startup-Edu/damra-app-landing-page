import { ImageResponse } from "next/og"
import { LOGO_MARK, LOGO_ORANGE } from "@/components/Logo"

/** App icons and the link preview picture, drawn from the logo. */
const ICONS = {
  // iOS rounds the corners itself and shows transparent ones as black.
  "180": { width: 180, height: 180, rounded: false },
  "192": { width: 192, height: 192, rounded: true },
  "512": { width: 512, height: 512, rounded: true },
  // Full-bleed: Android cuts its own shape. The mark fits the central 80% safe zone.
  "maskable-512": { width: 512, height: 512, rounded: false },
  // The picture shown when a link to the landing page is shared.
  og: { width: 1200, height: 630, rounded: false },
} as const

type IconName = keyof typeof ICONS

export function generateStaticParams() {
  return (Object.keys(ICONS) as IconName[]).map((name) => ({ name }))
}

export async function GET(_req: Request, ctx: RouteContext<"/icons/[name]">) {
  const { name } = await ctx.params
  const icon = ICONS[name as IconName]
  if (!icon) return new Response("Not found", { status: 404 })
  const { width, height, rounded } = icon
  // Proportions of the artwork: a 112 px mark on a 188 px tile with 44 px corners.
  const mark = Math.round((height * 112) / 188)
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: LOGO_ORANGE,
          borderRadius: rounded ? Math.round((height * 44) / 188) : 0,
        }}
      >
        <svg width={mark} height={mark} viewBox="4 4 192 192">
          {LOGO_MARK}
        </svg>
      </div>
    ),
    { width, height },
  )
}
