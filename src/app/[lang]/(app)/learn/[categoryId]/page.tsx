import { Suspense } from "react"
import Link from "next/link"
import type { Metadata } from "next"
import { notFound, unstable_rethrow } from "next/navigation"
import { ChevronLeft, ChevronRight, Lock } from "lucide-react"
import { Alert, Badge, Button, Card, EmptyState, Progress, Skeleton } from "@/ds"
import { format } from "@/i18n/config"
import type { Locale } from "@/i18n/config"
import { getDictionary } from "@/i18n/dictionaries"
import type { Dictionary } from "@/i18n/km"
import { AppBar } from "@/components/AppBar"
import { FlashNotice } from "@/components/FlashNotice"
import { ApiError } from "@/lib/api-core"
import { getCategoryDetails, getRoadmap, type CategoryDetails, type Roadmap } from "@/server/mobile"
import { startQuizAction, unlockPackageAction } from "../actions"

type CategoryPageProps = {
  params: Promise<{ lang: string; categoryId: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDictionary()
  return { title: t.learn.title }
}

function BackLink({ locale, label }: { locale: Locale; label: string }) {
  return (
    <Link href={`/${locale}/learn`} className="caption flex min-h-11 items-center gap-1 text-link">
      <ChevronLeft size={16} aria-hidden />
      {label}
    </Link>
  )
}

function CategorySkeleton() {
  return (
    <div className="flex flex-col gap-3 pt-2" aria-busy>
      <Skeleton height={24} width="40%" />
      <Skeleton height={110} />
      <Skeleton height={140} />
      <Skeleton height={140} />
    </div>
  )
}

function SubcategoryList({ details, locale, t }: { details: Extract<CategoryDetails, { hasSubcategories: true }>; locale: Locale; t: Dictionary }) {
  return (
    <div className="flex flex-col gap-3 pt-2">
      <div>
        <BackLink locale={locale} label={t.learn.backToLearn} />
        <h2 className="h3 mt-2 text-ink">{details.name}</h2>
        <p className="body-sm text-ink-muted">{t.learn.categoriesDesc}</p>
      </div>
      <ul className="flex flex-col gap-2">
        {details.subcategories.map((sub) => (
          <li key={sub.id}>
            <Link
              href={`/${locale}/learn/${sub.id}`}
              className="flex min-h-20 flex-col justify-center gap-2 rounded-lg border border-line bg-surface-raised p-4 transition-colors hover:bg-surface-hover"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="body font-medium text-ink">{sub.name}</span>
                <ChevronRight size={18} className="text-ink-subtle" aria-hidden />
              </div>
              <Progress
                value={sub.progress.completedPercentage}
                label={format(t.learn.progressLabel, {
                  done: sub.progress.highestCompletedSequence,
                  total: sub.progress.totalLevels,
                })}
              />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}

async function Content({ params, searchParams, locale, t }: CategoryPageProps & { locale: Locale; t: Dictionary }) {
  const { categoryId } = await params
  const query = await searchParams

  let details: CategoryDetails
  try {
    details = await getCategoryDetails(locale, categoryId)
  } catch (error) {
    unstable_rethrow(error)
    if (error instanceof ApiError && error.status === 404) notFound()
    return (
      <div className="pt-2">
        <FlashNotice code={query.error} t={t} amount={query.amount} />
        <Alert tone="danger" title={t.errors.generic}>
          {t.common.retry}
        </Alert>
      </div>
    )
  }

  if (details.hasSubcategories) {
    return <SubcategoryList details={details} locale={locale} t={t} />
  }

  let roadmap: Roadmap
  try {
    roadmap = await getRoadmap(locale, categoryId)
  } catch (error) {
    unstable_rethrow(error)
    if (error instanceof ApiError && error.status === 404) notFound()
    return (
      <div className="pt-2">
        <Alert tone="danger" title={t.errors.generic} />
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-3 pt-2">
      <FlashNotice code={query.flash ?? query.error} t={t} amount={query.amount} count={query.count} />
      <div>
        <BackLink locale={locale} label={t.learn.backToLearn} />
        <h2 className="h3 mt-2 text-ink">{roadmap.category.name}</h2>
        <p className="caption text-ink-muted">
          {roadmap.grade ? `${roadmap.grade.name} · ` : ""}
          {format(t.learn.progressLabel, {
            done: roadmap.userProgress.highestCompletedSequence,
            total: roadmap.userProgress.totalLevels,
          })}
        </p>
      </div>
      <Card>
        <Progress value={roadmap.userProgress.completedPercentage} label={t.learn.progress} />
      </Card>

      {roadmap.roadmapNodes.length === 0 ? (
        <EmptyState icon="inbox" title={t.learn.noLevels} description={t.learn.noLevelsDesc} />
      ) : (
        <ol className="grid grid-cols-1 gap-3 pb-6 lg:grid-cols-2 lg:items-start">
          {roadmap.roadmapNodes.map((node) => (
            <li key={node.id}>
              <Card>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="caption text-ink-subtle">
                      {t.learn.levels} {node.sequenceOrder}
                    </p>
                    <p className="body font-medium text-ink">{node.title}</p>
                    {node.description ? <p className="caption mt-1 text-ink-muted">{node.description}</p> : null}
                  </div>
                  <Badge tone={node.status === "completed" ? "success" : node.status === "unlocked" ? "brand" : "neutral"}>
                    {node.status === "completed" ? t.learn.completed : node.status === "unlocked" ? t.learn.unlocked : t.learn.locked}
                  </Badge>
                </div>

                {typeof node.percentage === "number" ? <p className="caption mt-2 text-ink-muted">{node.percentage}%</p> : null}

                <div className="mt-3 flex flex-col gap-2">
                  {node.packages.length === 0 ? (
                    <p className="body-sm text-ink-muted">{t.learn.noPackages}</p>
                  ) : (
                    node.packages.map((quizPackage) => (
                      <div key={quizPackage.id} className="rounded-md border border-line bg-surface p-3">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="body-sm font-medium text-ink">{quizPackage.title}</p>
                            {quizPackage.description ? <p className="caption mt-1 text-ink-muted">{quizPackage.description}</p> : null}
                            <p className="caption mt-1 text-ink-subtle">
                              {quizPackage.isFree ? t.learn.free : format(t.learn.price, { coins: quizPackage.priceCoins })}
                              {quizPackage.questionsPerSession ? ` · ${format(t.learn.questions, { count: quizPackage.questionsPerSession })}` : ""}
                            </p>
                          </div>
                          {quizPackage.isUnlocked ? <Badge tone="success">{t.learn.unlocked}</Badge> : null}
                        </div>

                        <div className="mt-2">
                          {quizPackage.isUnlocked ? (
                            <form action={startQuizAction}>
                              <input type="hidden" name="locale" value={locale} />
                              <input type="hidden" name="packageId" value={quizPackage.id} />
                              <input type="hidden" name="categoryId" value={categoryId} />
                              <Button type="submit" variant="primary" size="md" fullWidth>
                                {t.learn.start}
                              </Button>
                            </form>
                          ) : (
                            <form action={unlockPackageAction}>
                              <input type="hidden" name="locale" value={locale} />
                              <input type="hidden" name="packageId" value={quizPackage.id} />
                              <input type="hidden" name="categoryId" value={categoryId} />
                              <Button
                                type="submit"
                                variant="secondary"
                                size="md"
                                fullWidth
                                disabled={!quizPackage.canUnlock}
                                iconStart={<Lock size={16} aria-hidden />}
                              >
                                {format(t.learn.unlockFor, { coins: quizPackage.priceCoins })}
                              </Button>
                            </form>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </Card>
            </li>
          ))}
        </ol>
      )}
    </div>
  )
}

export default async function CategoryPage({ params, searchParams }: CategoryPageProps) {
  const { locale, t } = await getDictionary()
  return (
    <>
      <AppBar title={t.learn.title} />
      <Suspense fallback={<CategorySkeleton />}>
        <Content params={params} searchParams={searchParams} locale={locale} t={t} />
      </Suspense>
    </>
  )
}