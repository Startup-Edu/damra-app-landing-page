import type { NextConfig } from "next"

// Without it the live site would call localhost, and every sign-up would fail.
if (process.env.VERCEL_ENV === "production" && !process.env.DAMRA_API_URL) {
  throw new Error("Set DAMRA_API_URL in the Vercel project settings, e.g. https://api.damra.org/api")
}
const apiUrl = new URL(process.env.DAMRA_API_URL ?? "http://localhost:3000/api")

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  { key: "X-DNS-Prefetch-Control", value: "on" },
  { key: "X-Permitted-Cross-Domain-Policies", value: "none" },
  ...(process.env.NODE_ENV === "production"
    ? [{ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" }]
    : []),
]

const nextConfig: NextConfig = {
  // Static app shell per locale + streamed player data (fast first paint).
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    // Pending navigations/actions wait for the connection instead of failing; powers useOffline().
    useOffline: true,
    // Photos up to the API's 3 MB (the default is 1 MB); Vercel accepts 4.5 MB.
    serverActions: { bodySizeLimit: "4mb" },
  },
  poweredByHeader: false,
  images: {
    formats: ["image/avif", "image/webp"],
    // Images come from the API's public file route (/api/files/public/:id).
    remotePatterns: [{ protocol: apiUrl.protocol.replace(":", "") as "http" | "https", hostname: apiUrl.hostname, port: apiUrl.port, pathname: "/api/files/public/**" }],
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      {
        source: "/sw.js",
        headers: [
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Content-Security-Policy", value: "default-src 'self'; script-src 'self'" },
        ],
      },
    ]
  },
}

export default nextConfig
