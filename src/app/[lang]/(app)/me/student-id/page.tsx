import { Suspense } from "react"
import Link from "next/link"
import type { Metadata } from "next"
import { unstable_rethrow } from "next/navigation"
import { Alert, Button, Card, Select, Skeleton, TextField, buttonClass } from "@/ds"
import { getDictionary } from "@/i18n/dictionaries"
import type { Locale } from "@/i18n/config"
import type { Dictionary } from "@/i18n/km"
import { AppBar } from "@/components/AppBar"
import { FlashNotice } from "@/components/FlashNotice"
import { LoadError } from "@/components/LoadError"
import { PhotoInput } from "@/components/PhotoInput"
import type { Grade, StudentVerification } from "@/features/exams/types"
import { localizedText } from "@/lib/display"
import { getGrades, getStudentVerification } from "@/server/mobile"
import { sendStudentIdAction } from "../actions"

type Query = Promise<Record<string, string | string[] | undefined>>

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDictionary()
  return { title: t.student.title }
}

async function Content({ searchParams, locale, t }: { searchParams: Query; locale: Locale; t: Dictionary }) {
  const { error: code } = await searchParams
  let current: StudentVerification
  let grades: Grade[]
  try {
    ;[current, grades] = await Promise.all([getStudentVerification(locale), getGrades(locale)])
  } catch (error) {
    unstable_rethrow(error)
    return <LoadError t={t} href={`/${locale}/me/student-id`} />
  }

  if (current.status === "PENDING") return <Alert tone="info" title={t.student.pending}>{t.student.pendingDesc}</Alert>
  if (current.status === "APPROVED") {
    return (
      <Alert
        tone="success"
        title={t.student.approved}
        action={
          <Link href={`/${locale}/exams`} className={buttonClass({ variant: "secondary", size: "sm" })}>
            {t.student.seeExams}
          </Link>
        }
      >
        {t.student.approvedDesc}
      </Alert>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <FlashNotice code={code} t={t} />
      {current.status === "REJECTED" ? (
        <Alert tone="warning" title={t.student.rejected}>
          {current.rejectReason || t.student.rejectedDesc}
        </Alert>
      ) : null}
      <Card>
        <p className="body-sm text-ink-muted">{t.student.desc}</p>
        <p className="body-sm mt-2 text-ink-muted">{t.student.privacy}</p>
        <form action={sendStudentIdAction} className="mt-4 flex flex-col gap-4">
          <input type="hidden" name="locale" value={locale} />
          <TextField name="fullName" label={t.student.fullName} defaultValue={current.fullName ?? ""} autoComplete="name" minLength={2} maxLength={100} required size="lg" />
          <Select
            name="gradeId"
            label={t.student.grade}
            placeholder={t.play.choose}
            defaultValue={current.gradeId ?? ""}
            required
            size="lg"
            options={grades.map((grade) => ({ value: grade.id, label: localizedText(locale, grade.nameEn, grade.nameKh) }))}
          />
          <PhotoInput label={t.student.photo} hint={t.me.photoHint} />
          <Button type="submit" variant="primary" size="lg" fullWidth>
            {t.student.send}
          </Button>
        </form>
      </Card>
    </div>
  )
}

export default async function StudentIdPage({ searchParams }: { searchParams: Query }) {
  const { locale, t } = await getDictionary()
  return (
    <>
      <AppBar title={t.student.title} back={{ href: `/${locale}/me`, label: t.nav.me }} />
      <div className="max-w-xl pt-2 pb-6">
        <Suspense fallback={<Skeleton height={380} />}>
          <Content searchParams={searchParams} locale={locale} t={t} />
        </Suspense>
      </div>
    </>
  )
}
