import "server-only"
import { api } from "./api"

/** `GET /mobile/auth/me` — the signed-in player (same endpoint native apps use). */
export interface Player {
  id: string
  email: string
  name: string
  role: string
  avatar: { fileId: string; originalName: string | null; fileName: string } | null
}

export async function getPlayer(locale: string): Promise<Player> {
  return (await api<Player>("/mobile/auth/me", { locale })).data
}
