import { Fragment, lazy, Suspense, type ReactNode } from "react"
import { parseRichText, type RichNode } from "@/lib/rich-text"

// On a bad connection the LaTeX stays on screen instead of an error page.
const Formula = lazy(() => import("./Formula").catch(() => ({ default: ({ latex }: { latex: string }) => <>{latex}</> })))

const isBlock = (node?: RichNode) => typeof node === "object" && "tag" in node && ["p", "ol", "ul", "li"].includes(node.tag)

function renderNodes(nodes: RichNode[], inline: boolean): ReactNode {
  return nodes.map((node, i) => {
    if (typeof node === "string") return node
    if ("formula" in node) {
      return (
        <Suspense key={i} fallback={node.formula}>
          <Formula latex={node.formula} />
        </Suspense>
      )
    }
    const { tag: Tag, children } = node
    if (Tag === "br") return inline ? " " : <br key={i} />
    if (inline && isBlock(node)) {
      return (
        <Fragment key={i}>
          {renderNodes(children, inline)}
          {isBlock(nodes[i + 1]) ? " " : null}
        </Fragment>
      )
    }
    return <Tag key={i}>{renderNodes(children, inline)}</Tag>
  })
}

/**
 * Shows question text written in the dashboard. It builds elements from a short
 * list of tags and never inserts the text as HTML. `inline` keeps it on one line.
 */
export function RichText({ text, inline = false }: { text: string; inline?: boolean }) {
  const content = renderNodes(parseRichText(text), inline)
  return inline ? <>{content}</> : <div className="rich-text">{content}</div>
}
