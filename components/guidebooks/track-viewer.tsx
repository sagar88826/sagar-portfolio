"use client"

import * as React from "react"
import {
  ChevronDown,
  CheckCircle2,
  Circle,
  Search,
  X,
  BookOpen,
  Hash,
} from "lucide-react"
import { cn } from "@/lib/utils"
import type { ParsedSection, ParsedQA } from "@/lib/parse-interview-md"

/* ═══════════════════════════════════════════════════════════════
   Q&A Card — expandable, with review toggle
═══════════════════════════════════════════════════════════════ */

function QACard({
  qa,
  index,
  sectionId,
  reviewed,
  onToggleReviewed,
}: {
  qa: ParsedQA
  index: number
  sectionId: string
  reviewed: boolean
  onToggleReviewed: () => void
}) {
  const [open, setOpen] = React.useState(false)
  const cardId = `${sectionId}-q${index}`

  return (
    <div
      id={cardId}
      className={cn(
        "rounded-xl border transition-all duration-200",
        open
          ? "border-[var(--trackAccent)] bg-[var(--bg)] shadow-[0_2px_12px_rgba(0,0,0,0.06)]"
          : "border-[var(--border2)] bg-[var(--bg2)] hover:border-[var(--trackAccent)]/50",
        reviewed && "border-l-[3px] border-l-emerald-500"
      )}
    >
      <button
        type="button"
        className="flex w-full items-start gap-3 px-5 py-4 text-left"
        onClick={() => setOpen((v) => !v)}
      >
        <span className="mt-[1px] shrink-0 rounded-md bg-[var(--trackAccent)]/10 px-1.5 py-0.5 font-mono text-[10px] font-medium text-[var(--trackAccent)]">
          {qa.id}
        </span>
        <span className="flex-1 text-[13.5px] font-medium leading-[1.55] text-[var(--text)]">
          {qa.question}
        </span>
        <ChevronDown
          className={cn(
            "mt-0.5 h-4 w-4 shrink-0 text-[var(--muted)] transition-transform duration-200",
            open && "rotate-180"
          )}
        />
      </button>

      {open && (
        <div className="border-t border-[var(--border2)] px-5 py-4">
          <div className="mb-2 font-mono text-[10px] tracking-[1.5px] text-[var(--trackAccent)] uppercase">
            Answer
          </div>
          <div className="text-[13px] leading-[1.85] text-[var(--muted2)]">
            <AnswerBlock content={qa.answer} />
          </div>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              onToggleReviewed()
            }}
            className={cn(
              "mt-4 inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-mono text-[11px] transition-all",
              reviewed
                ? "border-emerald-500 text-emerald-500 hover:bg-emerald-500/10"
                : "border-[var(--border2)] text-[var(--muted)] hover:border-emerald-500 hover:text-emerald-500"
            )}
          >
            {reviewed ? (
              <CheckCircle2 className="h-3.5 w-3.5" />
            ) : (
              <Circle className="h-3.5 w-3.5" />
            )}
            {reviewed ? "Reviewed" : "Mark reviewed"}
          </button>
        </div>
      )}
    </div>
  )
}

/* ─── Answer Block: render markdown content with react-markdown ──────── */
import ReactMarkdown from "react-markdown"
import remarkGfm from "remark-gfm"

function AnswerBlock({ content }: { content: string }) {
  return (
    <div className="answer-block space-y-4 font-sans text-[13px] leading-[1.85] text-[var(--muted2)]">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          pre({ children, ...props }) {
            return (
              <pre
                className="overflow-x-auto rounded-xl border border-[var(--border2)] bg-[var(--bg2)] p-4 font-mono text-[11.5px] leading-[1.7] text-[var(--muted2)]"
                {...props}
              >
                {children}
              </pre>
            )
          },
          code({ children, className, ...props }) {
            // If inside a <pre>, render as block code
            const isBlock = className?.startsWith("language-")
            if (isBlock) {
              return (
                <code className={className} {...props}>
                  {children}
                </code>
              )
            }
            // Inline code
            return (
              <code
                className="rounded border border-[var(--border2)] bg-[var(--bg2)] px-1 py-0.5 font-mono text-[11px] text-[var(--trackAccent)]"
                {...props}
              >
                {children}
              </code>
            )
          },
          strong({ children, ...props }) {
            return (
              <strong className="font-semibold text-[var(--text)]" {...props}>
                {children}
              </strong>
            )
          },
          table({ children, ...props }) {
            return (
              <div className="my-4 overflow-x-auto rounded-xl border border-[var(--border2)]">
                <table className="w-full text-left border-collapse text-[13px]" {...props}>
                  {children}
                </table>
              </div>
            )
          },
          th({ children, ...props }) {
            return (
              <th className="border-b border-[var(--border2)] bg-[var(--bg2)] p-3 font-semibold text-[var(--text)]" {...props}>
                {children}
              </th>
            )
          },
          td({ children, ...props }) {
            return (
              <td className="border-b border-[var(--border2)] p-3 text-[var(--muted2)]" {...props}>
                {children}
              </td>
            )
          },
          ul({ children, ...props }) {
            return (
              <ul className="list-disc pl-5 space-y-1" {...props}>
                {children}
              </ul>
            )
          },
          ol({ children, ...props }) {
            return (
              <ol className="list-decimal pl-5 space-y-1" {...props}>
                {children}
              </ol>
            )
          },
          li({ children, ...props }) {
            return (
              <li className="pl-1" {...props}>
                {children}
              </li>
            )
          },
          a({ children, ...props }) {
            return (
              <a className="text-[var(--trackAccent)] hover:underline" {...props}>
                {children}
              </a>
            )
          },
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  )
}

/* ═══════════════════════════════════════════════════════════════
   Section Block — group of Q&A cards
═══════════════════════════════════════════════════════════════ */

function SectionBlock({
  section,
  reviewedSet,
  onToggleReviewed,
  query,
}: {
  section: ParsedSection
  reviewedSet: Set<string>
  onToggleReviewed: (key: string) => void
  query: string
}) {
  const filtered = query
    ? section.questions.filter(
        (qa) =>
          qa.question.toLowerCase().includes(query.toLowerCase()) ||
          qa.answer.toLowerCase().includes(query.toLowerCase())
      )
    : section.questions

  if (!filtered.length) return null

  const reviewedCount = section.questions.filter((_, i) =>
    reviewedSet.has(`${section.id}-${i}`)
  ).length

  return (
    <div id={section.id} className="mb-10 scroll-mt-[90px]">
      {/* Section header */}
      <div className="mb-4 flex items-center gap-3">
        <span
          className="inline-block h-5 w-[3px] shrink-0 rounded-full"
          style={{ backgroundColor: "var(--trackAccent)" }}
        />
        <span className="font-semibold text-[15px] text-[var(--text)]">
          {section.title}
        </span>
        <div className="ml-auto flex items-center gap-2">
          <div className="h-1 w-20 rounded-full bg-[var(--bg3)] overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{
                width: `${section.questions.length > 0 ? (reviewedCount / section.questions.length) * 100 : 0}%`,
                backgroundColor: "var(--trackAccent)",
                opacity: 0.8,
              }}
            />
          </div>
          <span className="font-mono text-[10px] text-[var(--muted)]">
            {reviewedCount}/{section.questions.length}
          </span>
        </div>
      </div>

      {/* Cards */}
      <div className="flex flex-col gap-2">
        {filtered.map((qa) => {
          const originalIndex = section.questions.indexOf(qa)
          const key = `${section.id}-${originalIndex}`
          return (
            <QACard
              key={key}
              qa={qa}
              index={originalIndex}
              sectionId={section.id}
              reviewed={reviewedSet.has(key)}
              onToggleReviewed={() => onToggleReviewed(key)}
            />
          )
        })}
      </div>
    </div>
  )
}

/* ═══════════════════════════════════════════════════════════════
   Main Track Viewer
═══════════════════════════════════════════════════════════════ */

export function TrackViewer({
  sections,
  trackLabel,
  trackIcon,
  trackColor,
}: {
  sections: ParsedSection[]
  trackLabel: string
  trackIcon: string
  trackColor: string
}) {
  const [query, setQuery] = React.useState("")
  const [reviewed, setReviewed] = React.useState<Set<string>>(new Set())

  const totalQs = sections.reduce((a, s) => a + s.questions.length, 0)
  const totalReviewed = Array.from(reviewed).length

  function toggleReviewed(key: string) {
    setReviewed((prev) => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }

  return (
    <div>
      {/* ── Search + Stats Bar ── */}
      <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        {/* Search */}
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted)]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Search ${totalQs} questions…`}
            className="w-full rounded-xl border border-[var(--border2)] bg-[var(--bg2)] py-2.5 pl-10 pr-9 font-sans text-[13px] text-[var(--text)] outline-none placeholder:text-[var(--muted)] transition-colors focus:border-[var(--trackAccent)]"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--muted)] hover:text-[var(--text)]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Stats */}
        <div className="flex items-center gap-3">
          <span
            className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-[11px]"
            style={{
              borderColor: trackColor,
              color: trackColor,
            }}
          >
            <Hash className="h-3 w-3" />
            {totalQs} questions
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 px-3 py-1 font-mono text-[11px] text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 className="h-3 w-3" />
            {totalReviewed} reviewed
          </span>
        </div>
      </div>

      {/* ── Section nav pills ── */}
      <div className="mb-8 flex flex-wrap gap-2">
        {sections.map((sec) => (
          <a
            key={sec.id}
            href={`#${sec.id}`}
            className="rounded-lg border border-[var(--border2)] bg-[var(--bg2)] px-3 py-1.5 font-mono text-[10px] text-[var(--muted)] transition-colors hover:border-[var(--trackAccent)] hover:text-[var(--trackAccent)]"
          >
            {sec.title}
            <span className="ml-1.5 opacity-60">({sec.questions.length})</span>
          </a>
        ))}
      </div>

      {/* ── Section blocks ── */}
      {sections.map((section) => (
        <SectionBlock
          key={section.id}
          section={section}
          reviewedSet={reviewed}
          onToggleReviewed={toggleReviewed}
          query={query}
        />
      ))}

      {/* Empty state */}
      {query &&
        sections.every(
          (s) =>
            !s.questions.some(
              (qa) =>
                qa.question.toLowerCase().includes(query.toLowerCase()) ||
                qa.answer.toLowerCase().includes(query.toLowerCase())
            )
        ) && (
          <div className="py-16 text-center">
            <BookOpen className="mx-auto mb-3 h-8 w-8 text-[var(--muted)]" />
            <p className="text-[14px] text-[var(--muted)]">
              No questions match{" "}
              <span className="font-semibold text-[var(--text)]">"{query}"</span>
            </p>
          </div>
        )}
    </div>
  )
}
