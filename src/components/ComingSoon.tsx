import { EmptyState } from "@/ds"
import { AppBar } from "./AppBar"

/** Placeholder for tab screens built in the next slice. */
export function ComingSoon({ title, label }: { title: string; label: string }) {
  return (
    <>
      <AppBar title={title} />
      <EmptyState title={label} className="pt-16" />
    </>
  )
}
