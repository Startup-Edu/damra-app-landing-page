import katex from "katex"
import "katex/dist/katex.min.css"

/** Loaded by RichText only when there is a formula to draw. */
export default function Formula({ latex }: { latex: string }) {
  // KaTeX escapes its input; `trust` is off, so no links or HTML either.
  return <span dangerouslySetInnerHTML={{ __html: katex.renderToString(latex, { throwOnError: false, strict: "ignore" }) }} />
}
