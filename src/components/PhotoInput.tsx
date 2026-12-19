"use client"

import type { ChangeEvent } from "react"

/** Comfortably under the API's 3 MB. */
const MAX_BYTES = 2_000_000
const MAX_SIDE = 1600

/** Phone cameras take 5-12 MB photos: a smaller JPEG copy, or the file itself when the browser can't read it. */
async function shrink(file: File): Promise<File> {
  if (file.size <= MAX_BYTES) return file
  try {
    const image = await createImageBitmap(file)
    const scale = Math.min(1, MAX_SIDE / Math.max(image.width, image.height))
    const canvas = document.createElement("canvas")
    canvas.width = Math.round(image.width * scale)
    canvas.height = Math.round(image.height * scale)
    canvas.getContext("2d")!.drawImage(image, 0, 0, canvas.width, canvas.height)
    const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/jpeg", 0.85))
    return blob ? new File([blob], "photo.jpg", { type: "image/jpeg" }) : file
  } catch {
    return file
  }
}

/** File field of a plain form (`name="file"`); a large photo is replaced by a smaller copy as soon as it's chosen. */
export function PhotoInput({ label, hint }: { label: string; hint: string }) {
  const onChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget
    const file = input.files?.[0]
    if (!file) return
    const smaller = await shrink(file)
    if (smaller === file || input.files?.[0] !== file) return
    const files = new DataTransfer()
    files.items.add(smaller)
    input.files = files.files
  }
  return (
    <label className="ds-field">
      <span className="ds-field__label">{label}</span>
      <input
        type="file"
        name="file"
        accept="image/jpeg,image/png,image/webp"
        required
        onChange={onChange}
        className="block min-h-12 w-full text-sm text-ink-muted file:mr-3 file:min-h-12 file:rounded-md file:border-0 file:bg-surface-sunken file:px-4 file:text-sm file:font-medium file:text-ink"
      />
      <span className="ds-field__hint">{hint}</span>
    </label>
  )
}
