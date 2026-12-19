"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { claimDailyReward } from "@/server/mobile"
import { failureCode, formLocale } from "@/lib/action-utils"
import { noticePath } from "@/lib/flash"

/** Claims today's daily streak reward and returns to the wallet with a notice. */
export async function claimRewardAction(fd: FormData): Promise<void> {
  const locale = formLocale(fd)
  const target = `/${locale}/wallet`
  try {
    const result = await claimDailyReward(locale)
    revalidatePath(target)
    revalidatePath(`/${locale}`)
    redirect(noticePath(target, "flash", "reward-claimed", { amount: result.claimedCoins }))
  } catch (error) {
    const code = failureCode(error, (e) => (e.status === 400 ? "reward-already-claimed" : e.status === 404 ? "generic" : "generic"))
    redirect(noticePath(target, "error", code))
  }
}
