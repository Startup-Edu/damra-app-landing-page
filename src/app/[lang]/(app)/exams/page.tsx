import { Suspense } from "react"
import Link from "next/link"
import type { Metadata } from "next"
import { unstable_rethrow } from "next/navigation"
import { Card, EmptyState, Skeleton, buttonClass } from "@/ds"
import type { Locale } from "@/i18n/config"
import { getDictionary } from "@/i18n/dictionaries"
import type { Dictionary } from "@/i18n/km"
import { AppBar } from "@/components/AppBar"
import { LoadError } from "@/components/LoadError"
import { ExamCard } from "@/features/exams/ExamCard"
import type { ExamSummary } from "@/features/exams/types"
import { ApiError } from "@/lib/api-core"
import { getSchoolExams } from "@/server/mobile"

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDictionary()
  return { title: t.exams.schoolList }
}

async function Content({ locale, t }: { locale: Locale; t: Dictionary }) {
  let exams: ExamSummary[]
  try {
    exams = await getSchoolExams(locale)
  } catch (error) {
    unstable_rethrow(error)
    // 403: the list is for students whose ID was approved.
    if (!(error instanceof ApiError && error.status === 403)) return <LoadError t={t} href={`/${locale}/exams`} />
    return (
      <Card title={t.exams.verifyTitle} description={t.exams.verifyDesc} className="max-w-xl">
        <div className="flex flex-col gap-2">
          <Link href={`/${locale}/me/student-id`} className={buttonClass({ variant: "primary", size: "lg", fullWidth: true })}>
            {t.student.title}
          </Link>
          <Link href={`/${locale}/exams/join`} className={buttonClass({ variant: "secondary", size: "lg", fullWidth: true })}>
            {t.exams.enterCode}
          </Link>
        </div>
      </Card>
    )
  }
  if (exams.length === 0) {
    return (
      <Card>
        <EmptyState icon="inbox" title={t.exams.noSchoolExams} description={t.exams.noSchoolExamsDesc} />
      </Card>
    )
  }
  return (
    <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
      {exams.map((exam) => (
        <li key={exam.examId}>
          <ExamCard exam={exam} locale={locale} t={t} />
        </li>
      ))}
    </ul>
  )
}

export default async function SchoolExamsPage() {
  const { locale, t } = await getDictionary()
  return (
    <>
      <AppBar title={t.exams.schoolList} back={{ href: `/${locale}/compete`, label: t.nav.compete }} />
      <div className="pt-2 pb-6">
        <Suspense fallback={<Skeleton height={180} />}>
          <Content locale={locale} t={t} />
        </Suspense>
      </div>
    </>
  )
}
