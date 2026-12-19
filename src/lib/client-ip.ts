import { createHmac } from "node:crypto"

/**
 * The API rate-limits per IP. All PWA traffic reaches the API from our server,
 * so we pass the player's IP on, signed with BFF_SHARED_SECRET. Must match the
 * API's utils/clientIp.util.ts: HMAC-SHA256(secret, "<unix seconds>.<ip>").
 */
export const CLIENT_IP_HEADER = "x-damra-client-ip"
export const CLIENT_IP_SIGNATURE_HEADER = "x-damra-signature"

export function signClientIp(ip: string, secret: string, unixSeconds = Math.floor(Date.now() / 1000)): string {
  const mac = createHmac("sha256", secret).update(`${unixSeconds}.${ip}`).digest("hex")
  return `t=${unixSeconds},v1=${mac}`
}

/** The visitor's IP from the platform's proxy headers (first X-Forwarded-For hop, then X-Real-IP). */
export function visitorIp(get: (name: string) => string | null | undefined): string | null {
  const xff = get("x-forwarded-for")
  const first = xff?.split(",")[0]?.trim()
  return first || get("x-real-ip")?.trim() || null
}

/** Headers to add to an API call; empty when there is no secret or no IP. */
export function clientIpHeaders(ip: string | null, secret = process.env.BFF_SHARED_SECRET): Record<string, string> {
  if (!ip || !secret) return {}
  return { [CLIENT_IP_HEADER]: ip, [CLIENT_IP_SIGNATURE_HEADER]: signClientIp(ip, secret) }
}
