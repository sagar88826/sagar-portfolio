"use client"

import * as React from "react"
import Link from "next/link"
import { Moon, SunMedium, ArrowUpRight } from "lucide-react"
import { useTheme } from "next-themes"

import { cn } from "@/lib/utils"

function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme()
  const [mounted, setMounted] = React.useState(false)

  React.useEffect(() => {
    setMounted(true)
  }, [])

  const activeTheme = mounted ? (resolvedTheme ?? "dark") : "dark"

  return (
    <div
      className="flex items-center rounded-full border border-[var(--border2)] bg-[var(--bg3)] p-[3px]"
      role="group"
      aria-label="Theme toggle"
    >
      <button
        type="button"
        aria-label="Dark mode"
        aria-pressed={activeTheme === "dark"}
        className={cn(
          "inline-flex h-[26px] w-[30px] items-center justify-center rounded-full bg-transparent text-[var(--muted)]",
          activeTheme === "dark" &&
            "bg-[var(--bg)] text-[var(--text)] shadow-[0_1px_4px_rgba(0,0,0,0.2)]"
        )}
        onClick={() => setTheme("dark")}
      >
        <Moon className="h-3.5 w-3.5 stroke-[1.8]" />
      </button>
      <button
        type="button"
        aria-label="Light mode"
        aria-pressed={activeTheme === "light"}
        className={cn(
          "inline-flex h-[26px] w-[30px] items-center justify-center rounded-full bg-transparent text-[var(--muted)]",
          activeTheme === "light" &&
            "bg-[var(--bg)] text-[var(--text)] shadow-[0_1px_4px_rgba(0,0,0,0.2)]"
        )}
        onClick={() => setTheme("light")}
      >
        <SunMedium className="h-3.5 w-3.5 stroke-[1.8]" />
      </button>
    </div>
  )
}

const GUIDEBOOKS = [
  {
    slug: "agentic-engineering",
    label: "Methodology",
    title: "The Agentic Engineering Guidebook",
    description:
      "How to build any app fast by acting as the architect and letting AI agents do the work. Includes the interactive Agentic Co-Pilot as a built-in companion.",
    chapters: "9 Chapters + Co-Pilot",
    readTime: "~28 min read",
  },
  {
    slug: "interview-prep",
    label: "Interview Prep",
    title: "Santra CLI — Interview Q&A",
    description:
      "168 deep-dive interview questions and answers extracted from every layer of the Santra CLI codebase. Covers architecture, TypeScript, AI agents, streaming, and frontend engineering.",
    chapters: "26 Categories · 168 Questions",
    readTime: "Self-paced",
  },
] as const

export function GuidebooksIndex() {
  return (
    <div
      className={cn(
        "relative isolate min-h-screen overflow-x-hidden bg-[var(--bg)] font-sans text-base leading-[1.7] text-[var(--text)]",
        "[--bg2:#f2f0ea] [--bg3:#e8e5dc] [--bg:#faf9f5] [--border2:#c2bfb4] [--border:#d8d5cc] [--cyan:#009981] [--muted2:#55534c] [--muted:#8a887e] [--navBg:rgb(250_249_245_/_0.92)] [--text:#1a1917]",
        "dark:[--bg2:#111113] dark:[--bg3:#18181c] dark:[--bg:#0a0a0b] dark:[--border2:#2e2e34] dark:[--border:#222226] dark:[--cyan:#00e5c8] dark:[--muted2:#9998a8] dark:[--muted:#6b6a75] dark:[--navBg:rgb(10_10_11_/_0.88)] dark:[--text:#f0efe8]",
        "before:pointer-events-none before:fixed before:inset-0 before:z-0 before:bg-[linear-gradient(var(--border)_1px,transparent_1px),linear-gradient(90deg,var(--border)_1px,transparent_1px)] before:bg-[size:48px_48px] before:opacity-[0.3] dark:before:opacity-[0.18]"
      )}
    >
      {/* ── NAV ── */}
      <nav className="fixed inset-x-0 top-0 z-100 flex h-15 items-center justify-between border-b border-[var(--border)] bg-[var(--navBg)] px-5 backdrop-blur-[14px] md:px-10">
        <Link
          href="/"
          className="font-mono text-[13px] tracking-[0.05em] text-[var(--cyan)]"
        >
          sm.
        </Link>
        <div className="hidden items-center gap-2 font-mono text-[11px] tracking-[0.08em] text-[var(--muted)] md:flex">
          <span className="text-[var(--muted2)]">Guidebooks</span>
        </div>
        <div className="flex items-center gap-3">
          <ThemeToggle />
        </div>
      </nav>

      {/* ── CONTENT ── */}
      <div className="relative z-1 mx-auto max-w-[1200px] px-6 pt-[120px] pb-20 md:px-20">
        <div className="mb-4 flex items-center gap-2.5 font-mono text-[11px] tracking-[3px] text-[var(--cyan)] uppercase after:h-px after:flex-1 after:bg-[var(--border2)] after:content-['']">
          Knowledge Base
        </div>
        <h1 className="mb-4 font-display text-[clamp(36px,5vw,64px)] leading-[1.1] tracking-[-2px] [&_em]:text-[var(--muted2)]">
          Engineering <em>Guidebooks</em>
        </h1>
        <p className="mb-[60px] max-w-[520px] text-[17px] leading-[1.7] text-[var(--muted2)]">
          Deep-dive playbooks on agentic development, AI systems, and software
          architecture. Curated from the best practitioners in the field.
        </p>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-[repeat(auto-fill,minmax(300px,1fr))]">
          {GUIDEBOOKS.map((book) => (
            <Link
              key={book.slug}
              href={`/guidebooks/${book.slug}`}
              className="flex flex-col gap-3 rounded-[14px] border border-[var(--border)] bg-[var(--bg2)] p-8 transition-[border-color,background-color] hover:border-[var(--cyan)] hover:bg-[var(--bg3)]"
            >
              <div className="font-mono text-[10px] tracking-[2px] text-[var(--cyan)] uppercase">
                {book.label}
              </div>
              <div className="font-display text-[22px] leading-[1.2] tracking-[-0.5px]">
                {book.title}
              </div>
              <p className="flex-1 text-sm leading-[1.6] text-[var(--muted2)]">
                {book.description}
              </p>
              <div className="mt-1 flex items-center justify-between border-t border-[var(--border)] pt-4 font-mono text-[11px] text-[var(--muted)]">
                <span>
                  {book.chapters} · {book.readTime}
                </span>
                <ArrowUpRight style={{ width: 14, height: 14 }} />
              </div>
            </Link>
          ))}
        </div>
      </div>

      {/* ── FOOTER ── */}
      <footer className="relative z-1 mt-20 border-t border-[var(--border)] px-6 pt-[60px] pb-10 text-center font-mono text-[13px] text-[var(--muted)] md:px-20 [&_span]:text-[var(--cyan)]">
        <div className="mx-auto max-w-[1200px]">
          <p>
            &copy; 2026 <span>Sagar Mandal</span>. Full Stack &amp; AI Engineer.
          </p>
        </div>
      </footer>
    </div>
  )
}
