"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import Link from "next/link"
import { Alert, Avatar, Badge, Button, Card, Dialog, Progress, buttonClass, cx } from "@/ds"
import { format, type Locale } from "@/i18n/config"
import type { Dictionary } from "@/i18n/km"
import { formatNumber, localizedText } from "@/lib/display"
import { useCountdown } from "@/lib/use-countdown"
import { formatCountdown } from "@/features/play/answers"
import { QuestionCard } from "@/features/play/QuestionCard"
import { ShareCode } from "./ShareCode"
import type { BattleActionResult, BattleAnswerResult, BattlePlayer, BattleState } from "./types"

const POLL_MS = 2000

export interface BattleRoomProps {
  locale: Locale
  initial: BattleState
  labels: Dictionary["battles"]
  playLabels: Dictionary["play"]
  startAction: (locale: string, battleId: string) => Promise<BattleActionResult>
  giveUpAction: (locale: string, battleId: string) => Promise<BattleActionResult>
  answerAction: (locale: string, battleId: string, questionId: string, answer: unknown) => Promise<BattleAnswerResult>
  /** Form actions: they end on another page. */
  leaveAction: (fd: FormData) => Promise<void>
  againAction: (fd: FormData) => Promise<void>
}

/** The state for the battle's players; null when it can't be had (offline, signed out, server error). */
async function fetchBattle(locale: string, battleId: string): Promise<BattleState | null> {
  try {
    const res = await fetch(`/${locale}/battles/${battleId}/state`, { cache: "no-store" })
    // Signed out, the request ends on a sign-in page instead of data.
    return res.ok && !res.redirected ? ((await res.json()) as BattleState) : null
  } catch {
    return null
  }
}

/** One battle from waiting room to standings. Asks the server for news every 2 seconds while the tab is visible. */
export function BattleRoom({ locale, initial, labels: t, playLabels, startAction, giveUpAction, answerAction, leaveAction, againAction }: BattleRoomProps) {
  const [battle, setBattle] = useState(initial)
  const [lost, setLost] = useState(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [last, setLast] = useState<{ number: number; correct: boolean; score: number } | null>(null)
  const [confirming, setConfirming] = useState(false)
  const answered = useRef(initial.currentQuestionIndex)
  const questionRef = useRef<HTMLDivElement>(null)
  const left = useCountdown(battle.remainingSeconds)
  const id = battle.battleId
  const over = battle.status === "COMPLETED" || battle.status === "CANCELLED"
  const me = battle.participants.find((p) => p.isMe)

  const receive = useCallback((next: BattleState) => {
    // Asked before the last answer was counted: the next one is right.
    if (next.currentQuestionIndex < answered.current) return
    answered.current = next.currentQuestionIndex
    setBattle((prev) => ({
      ...next,
      // Photo links are new on every answer; keeping the first one stops the pictures from flickering.
      participants: next.participants.map((p) => ({
        ...p,
        avatarUrl: prev.participants.find((old) => old.userId === p.userId)?.avatarUrl ?? p.avatarUrl,
      })),
    }))
  }, [])

  useEffect(() => {
    if (over) return
    let stopped = false
    let asking = false
    let timer: number
    const ask = async () => {
      window.clearTimeout(timer)
      if (!document.hidden && !asking) {
        asking = true
        const next = await fetchBattle(locale, id)
        asking = false
        if (stopped) return
        setLost(!next)
        if (next) receive(next)
      }
      window.clearTimeout(timer)
      timer = window.setTimeout(ask, POLL_MS)
    }
    timer = window.setTimeout(ask, POLL_MS)
    document.addEventListener("visibilitychange", ask)
    return () => {
      stopped = true
      window.clearTimeout(timer)
      document.removeEventListener("visibilitychange", ask)
    }
  }, [id, locale, over, receive])

  const run = async (action: () => Promise<BattleActionResult>) => {
    setPending(true)
    setError(null)
    const result = await action()
    setPending(false)
    if (result.ok) receive(result.battle)
    else setError(result.message)
  }

  const submit = async (answer: unknown) => {
    const question = battle.currentQuestion
    if (!question || pending) return
    setPending(true)
    setError(null)
    const result = await answerAction(locale, id, question.questionId, answer)
    setPending(false)
    if (!result.ok) return setError(result.message)
    if ("battle" in result) return receive(result.battle) // answered before, or the battle has ended
    const data = result.answer
    answered.current = data.currentQuestionIndex
    setLast({ number: data.currentQuestionIndex, correct: data.isCorrect, score: data.scoreEarned })
    setBattle((prev) => ({
      ...prev,
      currentQuestion: data.nextQuestion,
      currentQuestionIndex: data.currentQuestionIndex,
      myScore: data.myScore,
      myFinished: data.isFinished,
      participants: prev.participants.map((p) => (p.isMe ? { ...p, score: data.myScore, answeredCount: data.currentQuestionIndex } : p)),
    }))
    // The answered question is gone from the page: keyboard and screen reader users continue at the next one.
    questionRef.current?.focus()
  }

  const nameOf = (p: BattlePlayer) => (p.isMe ? t.you : (p.name ?? t.player))
  const subject = battle.subject ? localizedText(locale, battle.subject.nameEn, battle.subject.nameKh) : t.mixed
  const notices = (
    <>
      {lost && !over ? <Alert tone="warning">{t.connection}</Alert> : null}
      {error ? <Alert tone="danger">{error}</Alert> : null}
    </>
  )

  if (battle.status === "CANCELLED") {
    return (
      <Card title={t.cancelled} description={t.cancelledDesc}>
        <Link href={`/${locale}/compete`} className={buttonClass({ variant: "primary", size: "lg", fullWidth: true })}>
          {t.backToCompete}
        </Link>
      </Card>
    )
  }

  if (battle.status === "WAITING") {
    const count = battle.participants.length
    return (
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 md:items-start">
        <div className="flex flex-col gap-4">
          {notices}
          <ShareCode code={battle.roomCode} labels={t} />
          <Card>
            <div className="flex flex-col gap-3">
              <p className="body-sm text-ink-muted">{battle.isHost ? t.startHint : t.waitHost}</p>
              {battle.isHost ? (
                <Button variant="primary" size="lg" fullWidth disabled={count < 2} loading={pending} onClick={() => run(() => startAction(locale, id))}>
                  {t.start}
                </Button>
              ) : null}
              <form action={leaveAction}>
                <input type="hidden" name="locale" value={locale} />
                <input type="hidden" name="battleId" value={id} />
                <Button type="submit" variant="ghost" size="lg" fullWidth>
                  {battle.isHost ? t.close : t.leave}
                </Button>
              </form>
            </div>
          </Card>
        </div>
        <Card title={`${t.players} ${count}/${battle.maxParticipants}`} description={`${subject} · ${format(t.questionsCount, { count: battle.totalQuestions })}`}>
          <ul className="flex flex-col gap-3" aria-live="polite">
            {battle.participants.map((p) => (
              <li key={p.userId} className="flex items-center gap-3">
                <Avatar name={p.name ?? undefined} src={p.avatarUrl} size={40} />
                <span className="body min-w-0 flex-1 truncate text-ink">{nameOf(p)}</span>
                {p.isHost ? <Badge tone="brand">{t.host}</Badge> : null}
              </li>
            ))}
          </ul>
        </Card>
      </div>
    )
  }

  if (battle.status === "COMPLETED") {
    const winner = battle.participants.find((p) => p.userId === battle.winnerUserId)
    const won = !!winner?.isMe
    return (
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 md:items-start">
        <Card className="text-center">
          <div role="status">
            <h2 className={cx("h2", won ? "text-success" : "text-ink")}>
              {battle.isDraw ? t.draw : won ? t.won : format(t.lost, { name: winner?.name ?? t.player })}
            </h2>
            <p className="body mt-2 text-ink-muted">
              {battle.isDraw
                ? t.drawDesc
                : !won
                  ? t.lostDesc
                  : battle.prizeCoins
                    ? format(t.prize, { coins: formatNumber(battle.prizeCoins, locale) })
                    : t.noPrize}
            </p>
          </div>
          <div className="mt-6 flex flex-col gap-2">
            <form action={againAction}>
              <input type="hidden" name="locale" value={locale} />
              <input type="hidden" name="categoryId" value={battle.categoryId ?? ""} />
              <input type="hidden" name="packageId" value={battle.packageId ?? ""} />
              <input type="hidden" name="questions" value={battle.totalQuestions} />
              <input type="hidden" name="players" value={battle.maxParticipants} />
              <Button type="submit" variant="primary" size="lg" fullWidth>
                {t.again}
              </Button>
            </form>
            <p className="caption text-ink-muted">{t.againHint}</p>
            <Link href={`/${locale}/compete`} className={buttonClass({ variant: "secondary", size: "lg", fullWidth: true })}>
              {t.backToCompete}
            </Link>
          </div>
        </Card>
        <Card title={t.standings}>
          <ol className="flex flex-col gap-3">
            {[...battle.participants]
              .sort((a, b) => (a.rank ?? 99) - (b.rank ?? 99))
              .map((p) => (
                <li key={p.userId} className="flex items-center gap-3">
                  <span className="body w-6 shrink-0 text-center tabular-nums text-ink-muted">{p.rank ?? "—"}</span>
                  <Avatar name={p.name ?? undefined} src={p.avatarUrl} size={40} />
                  <span className="min-w-0 flex-1">
                    <span className={cx("body block truncate text-ink", p.isMe && "font-medium")}>{nameOf(p)}</span>
                    <span className="caption block text-ink-muted">
                      {format(playLabels.correctCount, { correct: p.correctCount, total: battle.totalQuestions })}
                      {p.timeTakenSeconds === null ? "" : ` · ${format(t.seconds, { count: p.timeTakenSeconds })}`}
                    </span>
                  </span>
                  <span className="h4 tabular-nums text-ink">{formatNumber(p.score, locale)}</span>
                </li>
              ))}
          </ol>
        </Card>
      </div>
    )
  }

  const question = left > 0 ? battle.currentQuestion : null
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_280px] lg:items-start">
      <Card className="lg:order-2">
        <div className="flex items-baseline justify-between gap-3">
          <p className="body-sm text-ink-muted">{t.timeLeft}</p>
          <p className="h3 tabular-nums text-ink">{formatCountdown(left)}</p>
        </div>
        <ul className="mt-3 flex flex-col gap-2">
          {battle.participants.map((p) => (
            <li key={p.userId} className="flex items-center gap-2">
              <Avatar name={p.name ?? undefined} src={p.avatarUrl} size={28} />
              <span className={cx("body-sm min-w-0 flex-1 truncate text-ink", p.isMe && "font-medium")}>{nameOf(p)}</span>
              <span className="caption tabular-nums text-ink-muted">
                {p.answeredCount}/{battle.totalQuestions}
              </span>
              <span className="body-sm w-10 text-right font-medium tabular-nums text-ink">{formatNumber(p.score, locale)}</span>
            </li>
          ))}
        </ul>
        {me && !battle.myFinished && left > 0 ? (
          <Button variant="ghost" size="md" fullWidth className="mt-3" onClick={() => setConfirming(true)}>
            {t.giveUp}
          </Button>
        ) : null}
      </Card>

      <div className="flex flex-col gap-4">
        {notices}
        <p role="status" className={cx("body-sm", !last && "sr-only", last?.correct ? "text-success" : "text-ink-muted")}>
          {last ? format(last.correct ? t.lastCorrect : t.lastWrong, { number: last.number, score: last.score }) : ""}
        </p>
        <div ref={questionRef} tabIndex={-1} className="outline-none">
          {question ? (
            <Card>
              <Progress
                value={question.index}
                max={battle.totalQuestions}
                label={format(playLabels.questionOf, { current: question.index + 1, total: battle.totalQuestions })}
              />
              <div className="mt-4">
                <QuestionCard key={question.questionId} question={question} locale={locale} labels={playLabels} disabled={pending} onSubmit={submit} />
              </div>
            </Card>
          ) : (
            <Card title={left > 0 ? t.finished : t.counting} description={left > 0 ? t.finishedDesc : undefined} />
          )}
        </div>
      </div>

      <Dialog
        open={confirming}
        title={t.giveUpTitle}
        description={t.giveUpDesc}
        onClose={() => setConfirming(false)}
        closeLabel={t.keepPlaying}
        tone="danger"
        actions={
          <>
            <Button variant="secondary" onClick={() => setConfirming(false)}>
              {t.keepPlaying}
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                setConfirming(false)
                void run(() => giveUpAction(locale, id))
              }}
            >
              {t.giveUp}
            </Button>
          </>
        }
      />
    </div>
  )
}
