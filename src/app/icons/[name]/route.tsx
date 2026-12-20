import { ImageResponse } from "next/og"

/**
 * PLACEHOLDER app icons: the product name set in type on the brand orange
 * (the design system has no logo and says not to draw a substitute mark).
 * Replace with the brand's real app icon (192, 512, maskable 512, 180) before release.
 */
const ICONS = {
  "180": { width: 180, height: 180, rounded: true, scale: 0.21 },
  "192": { width: 192, height: 192, rounded: true, scale: 0.21 },
  "512": { width: 512, height: 512, rounded: true, scale: 0.21 },
  // Maskable icons keep content inside the central 80% safe zone.
  "maskable-512": { width: 512, height: 512, rounded: false, scale: 0.17 },
  // The picture shown when a link to the landing page is shared.
  og: { width: 1200, height: 630, rounded: false, scale: 0.3 },
} as const

type IconName = keyof typeof ICONS

export function generateStaticParams() {
  return (Object.keys(ICONS) as IconName[]).map((name) => ({ name }))
}

export async function GET(_req: Request, ctx: RouteContext<"/icons/[name]">) {
  const { name } = await ctx.params
  const icon = ICONS[name as IconName]
  if (!icon) return new Response("Not found", { status: 404 })
  const { width, height, rounded, scale } = icon
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#c93f00",
          color: "#ffffff",
          fontSize: Math.round(height * scale),
          fontWeight: 700,
          letterSpacing: "-0.02em",
          borderRadius: rounded ? Math.round(height * 0.22) : 0,
        }}
      >
        Damra
      </div>
    ),
    { width, height },
  )
}
