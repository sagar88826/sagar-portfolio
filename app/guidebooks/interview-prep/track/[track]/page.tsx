import type { Metadata } from "next"
import { notFound } from "next/navigation"
import Link from "next/link"
import { BookOpen, ChevronLeft, Hash, Layers } from "lucide-react"

import { INTERVIEW_TRACKS, getTrackById } from "@/content/interview/index"
import { getMDXSource } from "@/lib/mdx"
import { parseInterviewMarkdown } from "@/lib/parse-interview-md"
import { TrackViewer } from "@/components/guidebooks/track-viewer"

/* ─── Track colour palettes ─────────────────────────────────────────────── */
const PALETTES: Record<string, {
  accent: string; dim: string; border: string; badge: string; text: string
  darkAccent: string; darkDim: string; darkBorder: string
}> = {
  js: {
    accent: "#b45309", dim: "#fef9ec", border: "#f5d9a0", badge: "#fef3c7", text: "#92400e",
    darkAccent: "#fbbf24", darkDim: "#1a1000", darkBorder: "#78350f",
  },
  node: {
    accent: "#1a9e5f", dim: "#edf7f2", border: "#a8dfc4", badge: "#dcfce7", text: "#166534",
    darkAccent: "#4ade80", darkDim: "#052e16", darkBorder: "#166534",
  },
  react: {
    accent: "#009981", dim: "#e8f7f4", border: "#b2e5da", badge: "#ccfbf1", text: "#065f46",
    darkAccent: "#00e5c8", darkDim: "#012e28", darkBorder: "#024d43",
  },
  santra: {
    accent: "#7c3aed", dim: "#f5f3ff", border: "#c4b5fd", badge: "#ede9fe", text: "#5b21b6",
    darkAccent: "#a78bfa", darkDim: "#1e0a3a", darkBorder: "#5b21b6",
  },
}

/* ─── Route types ────────────────────────────────────────────────────────── */
type Props = { params: Promise<{ track: string }> }

export async function generateStaticParams() {
  return INTERVIEW_TRACKS.map((t) => ({ track: t.id }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { track: id } = await params
  const track = getTrackById(id)
  if (!track) return {}
  return {
    title: `${track.label} Interview Q&A | Sagar Mandal`,
    description: track.description,
  }
}

/* ─── Page ────────────────────────────────────────────────────────────────── */
export default async function TrackPage({ params }: Props) {
  const { track: id } = await params
  const track = getTrackById(id)
  if (!track) notFound()

  const p = PALETTES[id] ?? PALETTES.js

  // Parse markdown at build time into structured Q&A data
  const source = await getMDXSource(track.file)
  const sections = parseInterviewMarkdown(source)

  const totalQs = sections.reduce((a, s) => a + s.questions.length, 0)

  return (
    <div
      className="relative isolate min-h-screen font-sans"
      style={{
        "--bg": "#faf9f5",
        "--bg2": "#f2f0ea",
        "--bg3": "#e8e5dc",
        "--border": "#d8d5cc",
        "--border2": "#c2bfb4",
        "--text": "#1a1917",
        "--muted": "#8a887e",
        "--muted2": "#55534c",
        "--navBg": "rgb(250 249 245 / 0.92)",
        "--trackAccent": p.accent,
        "--trackDim": p.dim,
        "--trackBorder": p.border,
        "--green": "#10b981",
        "--greenDim": "rgb(16 185 129 / 0.1)",
      } as React.CSSProperties}
    >
      {/* Dark mode overrides */}
      <style>{`
        .dark {
          --bg: #0a0a0b; --bg2: #111113; --bg3: #18181c;
          --border: #222226; --border2: #2e2e34;
          --text: #f0efe8; --muted: #6b6a75; --muted2: #9998a8;
          --navBg: rgb(10 10 11 / 0.88);
          --trackAccent: ${p.darkAccent};
          --trackDim: ${p.darkDim};
          --trackBorder: ${p.darkBorder};
        }
      `}</style>

      {/* Grid bg */}
      <div
        className="pointer-events-none fixed inset-0 z-0 opacity-[0.22]"
        style={{
          backgroundImage: `linear-gradient(var(--border) 1px, transparent 1px),
                            linear-gradient(90deg, var(--border) 1px, transparent 1px)`,
          backgroundSize: "48px 48px",
        }}
      />

      {/* ── NAV ── */}
      <nav
        className="fixed inset-x-0 top-0 z-50 flex h-14 items-center justify-between border-b px-5 backdrop-blur-[14px] md:px-10"
        style={{ borderColor: "var(--border)", backgroundColor: "var(--navBg)" }}
      >
        <Link
          href="/"
          className="font-mono text-[13px] tracking-[0.05em]"
          style={{ color: "var(--trackAccent)" }}
        >
          sm.
        </Link>
        <div className="hidden items-center gap-2 font-mono text-[11px] tracking-[0.08em] md:flex" style={{ color: "var(--muted)" }}>
          <Link href="/guidebooks" className="hover:opacity-80 transition-opacity">Guidebooks</Link>
          <span>/</span>
          <Link href="/guidebooks/interview-prep" className="hover:opacity-80 transition-opacity">Interview Prep</Link>
          <span>/</span>
          <span style={{ color: "var(--muted2)" }}>{track.label}</span>
        </div>
        <div className="w-16" />
      </nav>

      {/* ── MAIN ── */}
      <div
        className="relative z-1 mx-auto max-w-[860px] px-4 pt-[56px] pb-24 md:px-10"
        style={{ color: "var(--text)" }}
      >
        {/* Back */}
        <div className="pt-8 pb-1">
          <Link
            href="/guidebooks/interview-prep"
            className="inline-flex items-center gap-1.5 font-mono text-[11px] transition-opacity hover:opacity-70"
            style={{ color: "var(--muted)" }}
          >
            <ChevronLeft className="h-3 w-3" />
            All tracks
          </Link>
        </div>

        {/* ── HERO ── */}
        <div className="pt-5 pb-8">
          <div
            className="mb-4 flex items-center gap-2 font-mono text-[11px] tracking-[3px] uppercase"
            style={{ color: "var(--trackAccent)" }}
          >
            <BookOpen className="h-3.5 w-3.5" />
            Interview Prep
          </div>

          <div className="mb-4 flex items-center gap-4">
            <span className="text-[40px] leading-none">{track.icon}</span>
            <h1
              className="font-display text-[clamp(28px,4.5vw,52px)] leading-[1.1] tracking-[-2px]"
              style={{ color: "var(--text)" }}
            >
              {track.label}
            </h1>
          </div>

          <p
            className="mb-6 max-w-[520px] text-[14.5px] leading-[1.75]"
            style={{ color: "var(--muted2)" }}
          >
            {track.description}
          </p>

          {/* Badges */}
          <div className="flex flex-wrap gap-2">
            <span
              className="inline-flex items-center gap-1 rounded-full border px-3 py-1 font-mono text-[11px]"
              style={{ borderColor: p.border, backgroundColor: p.badge, color: p.text }}
            >
              <Hash className="h-3 w-3" />
              {totalQs} questions
            </span>
            <span
              className="inline-flex items-center gap-1 rounded-full border px-3 py-1 font-mono text-[11px]"
              style={{ borderColor: p.border, backgroundColor: p.badge, color: p.text }}
            >
              <Layers className="h-3 w-3" />
              {sections.length} sections
            </span>
          </div>
        </div>

        {/* Gradient rule */}
        <div
          className="mb-8 h-px"
          style={{
            background: `linear-gradient(to right, ${p.accent}60, ${p.accent}18, transparent)`,
          }}
        />

        {/* ── INTERACTIVE Q&A VIEWER ── */}
        <TrackViewer
          sections={sections}
          trackLabel={track.label}
          trackIcon={track.icon}
          trackColor={p.accent}
        />

        {/* ── BOTTOM NAV ── */}
        <div
          className="mt-16 flex flex-wrap items-center justify-between gap-4 border-t pt-8"
          style={{ borderColor: "var(--border)" }}
        >
          <Link
            href="/guidebooks/interview-prep"
            className="inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 font-mono text-[12px] transition-all hover:opacity-70"
            style={{ borderColor: "var(--border2)", backgroundColor: "var(--bg2)", color: "var(--muted)" }}
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            All tracks
          </Link>

          <div className="flex flex-wrap gap-2">
            {INTERVIEW_TRACKS.filter((t) => t.id !== id).map((t) => {
              const tp = PALETTES[t.id] ?? PALETTES.js
              return (
                <Link
                  key={t.id}
                  href={`/guidebooks/interview-prep/track/${t.id}`}
                  className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 font-mono text-[11px] transition-all hover:opacity-80"
                  style={{ borderColor: tp.border, backgroundColor: tp.badge, color: tp.text }}
                >
                  {t.icon} {t.label}
                </Link>
              )
            })}
          </div>
        </div>
      </div>

      {/* ── FOOTER ── */}
      <footer
        className="relative z-1 border-t px-6 pt-12 pb-8 text-center font-mono text-[13px] md:px-20"
        style={{ borderColor: "var(--border)", color: "var(--muted)" }}
      >
        <p>
          © 2026{" "}
          <span style={{ color: "var(--trackAccent)" }}>Sagar Mandal</span>
          . Full Stack &amp; AI Engineer.
        </p>
      </footer>
    </div>
  )
}
