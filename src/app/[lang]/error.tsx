"use client"

import { useParams } from "next/navigation"
import { Button, EmptyState } from "@/ds"

// Error boundaries are client components and can't load the server dictionaries;
// these two strings mirror km.ts / en.ts (errors.generic, common.retry).
const TEXT = {
  km: { title: "មានបញ្ហាមួយបានកើតឡើង។ សូមព្យាយាមម្តងទៀត។", retry: "ព្យាយាមម្តងទៀត" },
  en: { title: "Something went wrong. Try again.", retry: "Try again" },
}

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const { lang } = useParams<{ lang: string }>()
  const t = lang === "en" ? TEXT.en : TEXT.km
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-4">
      <EmptyState
        icon="alert-triangle"
        title={t.title}
        action={
          <Button variant="primary" size="lg" onClick={reset}>
            {t.retry}
          </Button>
        }
      />
    </main>
  )
}
