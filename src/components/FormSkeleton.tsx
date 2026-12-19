import { Skeleton } from "@/ds"

/** Placeholder with the form's footprint, so the layout doesn't jump when it streams in. */
export function FormSkeleton({ fields }: { fields: number }) {
  return (
    <div className="flex flex-col gap-4" aria-hidden>
      {Array.from({ length: fields }).map((_, i) => (
        <div key={i} className="flex flex-col gap-1">
          <Skeleton width={96} height={20} />
          <Skeleton height={48} />
        </div>
      ))}
      <Skeleton height={48} />
    </div>
  )
}
