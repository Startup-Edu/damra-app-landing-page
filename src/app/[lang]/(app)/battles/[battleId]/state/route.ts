import { unstable_rethrow } from "next/navigation"
import { ApiError } from "@/lib/api-core"
import { getBattle } from "@/server/mobile"

/** What BattleRoom asks for every 2 seconds. The API's address and the player's token stay on our server. */
export async function GET(_req: Request, { params }: { params: Promise<{ lang: string; battleId: string }> }) {
  const { lang, battleId } = await params
  try {
    return Response.json(await getBattle(lang, battleId), { headers: { "cache-control": "no-store" } })
  } catch (error) {
    unstable_rethrow(error)
    return Response.json(null, { status: (error instanceof ApiError && error.status) || 503 })
  }
}
