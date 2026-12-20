import type { MetadataRoute } from "next"

/** Web app manifest (served at /manifest.webmanifest). Colours from the design system tokens. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Damra",
    short_name: "Damra",
    description: "Learn like a genius. Compete like a champion. — រៀនដូចអ្នកពូកែ។ ប្រកួតដូចជើងឯក។",
    // Signed in, proxy.ts sends this to the player's home; signed out, the app opens here and not on the landing page.
    start_url: "/welcome",
    scope: "/",
    display: "standalone",
    display_override: ["standalone", "minimal-ui"],
    prefer_related_applications: false,
    orientation: "portrait",
    background_color: "#fcffff",
    theme_color: "#fcffff",
    lang: "km",
    categories: ["education", "games"],
    shortcuts: [
      {
        name: "Learn",
        short_name: "Learn",
        description: "Browse subjects and continue your learning path.",
        url: "/learn",
        icons: [{ src: "/icons/192", sizes: "192x192", type: "image/png" }],
      },
      {
        name: "Leaderboard",
        short_name: "Ranks",
        description: "See where you stand among all players.",
        url: "/leaderboard",
        icons: [{ src: "/icons/192", sizes: "192x192", type: "image/png" }],
      },
      {
        name: "Wallet",
        short_name: "Wallet",
        description: "Claim your daily reward and review transactions.",
        url: "/wallet",
        icons: [{ src: "/icons/192", sizes: "192x192", type: "image/png" }],
      },
    ],
    // Placeholder icons (product name set in type); replace with the brand's app icon before release.
    icons: [
      { src: "/icons/192", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/512", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  }
}
