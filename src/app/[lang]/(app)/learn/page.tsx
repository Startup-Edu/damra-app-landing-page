import { Suspense } from "react"
import Link from "next/link"
import type { Metadata } from "next"
import { unstable_rethrow } from "next/navigation"
import { BookOpen, ChevronRight } from "lucide-react"
import { Alert, Card, Skeleton } from "@/ds"
import type { Locale } from "@/i18n/config"
import { getDictionary } from "@/i18n/dictionaries"
import type { Dictionary } from "@/i18n/km"
import { AppBar } from "@/components/AppBar"
import { getCategories } from "@/server/mobile"

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDictionary()
  return { title: t.learn.title }
}

function LearnSkeleton() {
  return (
    <div className="flex flex-col gap-2 pt-2" aria-busy>
      <Skeleton height={24} width="50%" />
      <Skeleton height={84} />
      <Skeleton height={84} />
      <Skeleton height={84} />
    </div>
  )
}

async function Categories({ locale, t }: { locale: Locale; t: Dictionary }) {
  let categories: Awaited<ReturnType<typeof getCategories>>
  try {
    categories = await getCategories(locale)
  } catch (error) {
    unstable_rethrow(error)
    return (
      <div className="pt-2">
        <Alert
          tone="danger"
          title={t.errors.generic}
          action={
            <Link href={`/${locale}/learn`} className="ds-btn ds-btn--secondary ds-btn--sm">
              {t.common.retry}
            </Link>
          }
        />
      </div>
    )
  }

  if (categories.length === 0) {
    return (
      <Card>
        <div className="flex items-center gap-3">
          <BookOpen size={24} className="text-ink-muted" aria-hidden />
          <div>
            <p className="body-sm font-medium text-ink">{t.learn.noCategories}</p>
            <p className="caption text-ink-muted">{t.learn.noCategoriesDesc}</p>
          </div>
        </div>
      </Card>
    )
  }

  return (
    <ul className="grid grid-cols-1 gap-2 pt-2 pb-6 md:grid-cols-2 lg:grid-cols-3">
      {categories.map((category) => (
        <li key={category.id}>
          <Link
            href={`/${locale}/learn/${category.id}`}
            className="flex min-h-20 items-center justify-between gap-3 rounded-lg border border-line bg-surface-raised p-4 transition-colors hover:bg-surface-hover"
          >
            <div className="min-w-0">
              <p className="body font-medium text-ink">{category.name}</p>
              <p className="caption mt-1 text-ink-muted">
                {category.subcategoriesCount > 0 ? `${category.subcategoriesCount} ${t.learn.subcategories}` : t.learn.levels}
              </p>
            </div>
            <ChevronRight size={20} className="shrink-0 text-ink-subtle" aria-hidden />
          </Link>
        </li>
      ))}
    </ul>
  )
}

/** Kept for 30 s on the device, so coming back is instant. Actions that change it call revalidatePath. */
export const unstable_dynamicStaleTime = 30

export default async function LearnPage() {
  const { locale, t } = await getDictionary()
  return (
    <>
      <AppBar title={t.learn.title} />
      <section className="pt-2">
        <h2 className="h4 text-ink">{t.learn.categories}</h2>
        <p className="body-sm mt-1 text-ink-muted">{t.learn.categoriesDesc}</p>
      </section>
      <Suspense fallback={<LearnSkeleton />}>
        <Categories locale={locale} t={t} />
      </Suspense>
    </>
  )
}
