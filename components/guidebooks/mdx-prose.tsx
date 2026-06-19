"use client"

import * as React from "react"
import { cn } from "@/lib/utils"

/* ─── Helper: extract first text from children ─────────────────────────── */
function firstText(children: React.ReactNode): string {
  if (typeof children === "string") return children
  if (Array.isArray(children)) return firstText(children[0])
  if (React.isValidElement(children)) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return firstText((children.props as any)?.children)
  }
  return ""
}

/* ═══════════════════════════════════════════════════════════════
   Context: track accent colour for children
═══════════════════════════════════════════════════════════════ */
const TrackCtx = React.createContext<string>("#b45309")

/* ═══════════════════════════════════════════════════════════════
   Headings
═══════════════════════════════════════════════════════════════ */

function H1({ children, ...props }: React.HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h1
      className="mb-6 mt-14 scroll-mt-20 font-display text-[clamp(24px,3.5vw,38px)] leading-[1.15] tracking-[-1.5px] text-[var(--text)] first:mt-0"
      {...props}
    >
      {children}
    </h1>
  )
}

function H2({ children, ...props }: React.HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h2
      className="mb-6 mt-14 scroll-mt-20 flex items-center gap-3 font-display text-[clamp(16px,2vw,20px)] font-semibold tracking-[-0.3px] text-[var(--text)]"
      {...props}
    >
      <span
        className="inline-block h-5 w-[3px] shrink-0 rounded-full"
        style={{ backgroundColor: "var(--trackAccent)" }}
        aria-hidden
      />
      {children}
    </h2>
  )
}

function H3({ children, ...props }: React.HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h3
      className="mb-3 mt-8 font-semibold text-[15px] tracking-[-0.2px] text-[var(--text)]"
      {...props}
    >
      {children}
    </h3>
  )
}

/* ═══════════════════════════════════════════════════════════════
   Paragraph — detects Q/A pattern
═══════════════════════════════════════════════════════════════ */

function P({ children, ...props }: React.HTMLAttributes<HTMLParagraphElement>) {
  const text = firstText(children)

  // Detect question: starts with "Q" followed by digits (e.g. "Q169.")
  const isQuestion = /^Q\d+[\.\s]/.test(text)

  // Detect answer: starts with "A:" or "A :"
  const isAnswer = /^A\s*:/.test(text)

  if (isQuestion) {
    return (
      <div
        className="mt-8 mb-0 rounded-t-xl border-x border-t px-5 pt-4 pb-3"
        style={{
          borderColor: "var(--border2)",
          backgroundColor: "var(--bg2)",
        }}
      >
        <p
          className="text-[14px] font-semibold leading-[1.65] text-[var(--text)]"
          {...props}
        >
          {children}
        </p>
      </div>
    )
  }

  if (isAnswer) {
    return (
      <div
        className="mb-2 rounded-b-xl border-x border-b px-5 pt-3 pb-4"
        style={{
          borderColor: "var(--border2)",
          borderTopColor: "var(--trackAccent)",
          borderTopWidth: "2px",
          borderTopStyle: "solid",
          backgroundColor: "var(--bg)",
        }}
      >
        <p
          className="text-[13.5px] leading-[1.85] text-[var(--muted2)]"
          {...props}
        />
      </div>
    )
  }

  return (
    <p
      className="mb-3.5 text-[13.5px] leading-[1.85] text-[var(--muted2)]"
      {...props}
    >
      {children}
    </p>
  )
}

/* ═══════════════════════════════════════════════════════════════
   Bold / Italic
═══════════════════════════════════════════════════════════════ */

function Strong({ children, ...props }: React.HTMLAttributes<HTMLElement>) {
  return (
    <strong className="font-semibold text-[var(--text)]" {...props}>
      {children}
    </strong>
  )
}

function Em({ children, ...props }: React.HTMLAttributes<HTMLElement>) {
  return (
    <em
      className="not-italic font-medium"
      style={{ color: "var(--trackAccent)" }}
      {...props}
    >
      {children}
    </em>
  )
}

/* ═══════════════════════════════════════════════════════════════
   Lists
═══════════════════════════════════════════════════════════════ */

function Ul({ children, ...props }: React.HTMLAttributes<HTMLUListElement>) {
  return (
    <ul className="mb-4 ml-0 space-y-1.5 list-none pl-0" {...props}>
      {children}
    </ul>
  )
}

function Ol({ children, ...props }: React.HTMLAttributes<HTMLOListElement>) {
  return (
    <ol className="mb-4 ml-0 space-y-1.5 list-decimal pl-5 text-[var(--muted2)]" {...props}>
      {children}
    </ol>
  )
}

function Li({ children, ...props }: React.HTMLAttributes<HTMLLIElement>) {
  return (
    <li className="flex items-start gap-2.5 text-[13.5px] leading-[1.8] text-[var(--muted2)]" {...props}>
      <span
        className="mt-[9px] h-[6px] w-[6px] shrink-0 rounded-full"
        style={{ backgroundColor: "var(--trackAccent)", opacity: 0.65 }}
        aria-hidden
      />
      <span className="min-w-0 flex-1">{children}</span>
    </li>
  )
}

/* ═══════════════════════════════════════════════════════════════
   Blockquote
═══════════════════════════════════════════════════════════════ */

function Blockquote({ children, ...props }: React.HTMLAttributes<HTMLQuoteElement>) {
  return (
    <blockquote
      className="mb-4 rounded-r-xl border-l-[3px] px-5 py-3.5 text-[13px] leading-[1.8] italic"
      style={{
        borderColor: "var(--trackAccent)",
        backgroundColor: "var(--trackDim)",
        color: "var(--muted2)",
      }}
      {...props}
    >
      {children}
    </blockquote>
  )
}

/* ═══════════════════════════════════════════════════════════════
   Horizontal Rule — section separator between Q&A pairs
═══════════════════════════════════════════════════════════════ */

function Hr({ ...props }: React.HTMLAttributes<HTMLHRElement>) {
  return (
    <div className="my-3 h-px" style={{ backgroundColor: "var(--border)" }} aria-hidden {...props} />
  )
}

/* ═══════════════════════════════════════════════════════════════
   Code — inline and block
═══════════════════════════════════════════════════════════════ */

function InlineCode({ children, ...props }: React.HTMLAttributes<HTMLElement>) {
  return (
    <code
      className="rounded-md border px-[5px] py-[2px] font-mono text-[11.5px]"
      style={{
        borderColor: "var(--border2)",
        backgroundColor: "var(--bg2)",
        color: "var(--trackAccent)",
      }}
      {...props}
    >
      {children}
    </code>
  )
}

function Pre({ children, ...props }: React.HTMLAttributes<HTMLPreElement>) {
  return (
    <pre
      className="mb-5 mt-1 overflow-x-auto rounded-xl border p-4 font-mono text-[12px] leading-[1.75]"
      style={{
        borderColor: "var(--border2)",
        backgroundColor: "var(--bg2)",
        color: "var(--muted2)",
      }}
      {...props}
    >
      {children}
    </pre>
  )
}

/* ═══════════════════════════════════════════════════════════════
   Tables — the big fix (needed remark-gfm)
═══════════════════════════════════════════════════════════════ */

function Table({ children, ...props }: React.HTMLAttributes<HTMLTableElement>) {
  return (
    <div
      className="mb-6 mt-2 overflow-x-auto rounded-xl border"
      style={{ borderColor: "var(--border2)" }}
    >
      <table className="w-full border-collapse text-[12.5px]" {...props}>
        {children}
      </table>
    </div>
  )
}

function Thead({ children, ...props }: React.HTMLAttributes<HTMLTableSectionElement>) {
  return (
    <thead
      className="border-b"
      style={{ borderColor: "var(--border2)", backgroundColor: "var(--bg2)" }}
      {...props}
    >
      {children}
    </thead>
  )
}

function Tbody({ children, ...props }: React.HTMLAttributes<HTMLTableSectionElement>) {
  return <tbody {...props}>{children}</tbody>
}

function Tr({ children, ...props }: React.HTMLAttributes<HTMLTableRowElement>) {
  return (
    <tr
      className="border-b transition-colors last:border-0 hover:bg-[var(--bg2)]"
      style={{ borderColor: "var(--border)" }}
      {...props}
    >
      {children}
    </tr>
  )
}

function Th({ children, ...props }: React.HTMLAttributes<HTMLTableCellElement>) {
  return (
    <th
      className="px-4 py-2.5 text-left font-mono text-[10px] font-semibold uppercase tracking-[1px]"
      style={{ color: "var(--trackAccent)" }}
      {...props}
    >
      {children}
    </th>
  )
}

function Td({ children, ...props }: React.HTMLAttributes<HTMLTableCellElement>) {
  return (
    <td
      className="px-4 py-2.5 align-top text-[12.5px] leading-[1.65]"
      style={{ color: "var(--muted2)" }}
      {...props}
    >
      {children}
    </td>
  )
}

/* ═══════════════════════════════════════════════════════════════
   Links
═══════════════════════════════════════════════════════════════ */

function A({ children, href, ...props }: React.AnchorHTMLAttributes<HTMLAnchorElement>) {
  return (
    <a
      href={href}
      className="underline decoration-[var(--trackAccent)]/40 underline-offset-2 transition-colors hover:decoration-[var(--trackAccent)]"
      style={{ color: "var(--trackAccent)" }}
      target={href?.startsWith("http") ? "_blank" : undefined}
      rel={href?.startsWith("http") ? "noopener noreferrer" : undefined}
      {...props}
    >
      {children}
    </a>
  )
}

/* ═══════════════════════════════════════════════════════════════
   Exports
═══════════════════════════════════════════════════════════════ */

export const mdxComponents = {
  h1: H1,
  h2: H2,
  h3: H3,
  p: P,
  strong: Strong,
  em: Em,
  ul: Ul,
  ol: Ol,
  li: Li,
  blockquote: Blockquote,
  hr: Hr,
  code: InlineCode,
  pre: Pre,
  table: Table,
  thead: Thead,
  tbody: Tbody,
  tr: Tr,
  th: Th,
  td: Td,
  a: A,
}

export function MdxProse({
  children,
  className,
}: {
  children: React.ReactNode
  className?: string
}) {
  return (
    <div className={cn("min-w-0 break-words", className)}>
      {children}
    </div>
  )
}
