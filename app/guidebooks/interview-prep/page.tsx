import type { Metadata } from "next"
import Link from "next/link"
import { BookOpen, ArrowRight, Hash, Layers } from "lucide-react"

import { INTERVIEW_TRACKS } from "@/content/interview/index"
import { InterviewPrep } from "@/components/guidebooks/interview-prep"

export const metadata: Metadata = {
  title: "Interview Prep — JavaScript, Node.js, React & Santra CLI | Sagar Mandal",
  description:
    "300+ interview questions and detailed answers across JavaScript fundamentals, Node.js, React.js, and the Santra CLI project. Covers architecture, TypeScript, AI agents, streaming, error handling, and frontend engineering.",
}

const TRACK_STYLES: Record<string, { accent: string; dim: string; border: string; badge: string; text: string }> = {
  js:     { accent: "#b45309", dim: "#fef9ec",  border: "#f5d9a0", badge: "#fef3c7", text: "#92400e" },
  node:   { accent: "#1a9e5f", dim: "#edf7f2",  border: "#a8dfc4", badge: "#dcfce7", text: "#166534" },
  react:  { accent: "#009981", dim: "#e8f7f4",  border: "#b2e5da", badge: "#ccfbf1", text: "#065f46" },
  santra: { accent: "#7c3aed", dim: "#f5f3ff",  border: "#c4b5fd", badge: "#ede9fe", text: "#5b21b6" },
}

export default function Page() {
  return (
    <>
      {/* ── MDX Track Cards Hub (above the interactive Q&A component) ── */}
      <div
        className="relative border-b border-[#d8d5cc] bg-[#faf9f5] pb-10 pt-[76px] font-sans dark:border-[#222226] dark:bg-[#0a0a0b]"
        style={{
          background: "linear-gradient(to bottom, #faf9f5, #f5f3ee)",
        }}
      >
        <div className="mx-auto max-w-[900px] px-4 md:px-10">
          {/* Eyebrow */}
          <div className="mb-4 flex items-center gap-2 font-mono text-[11px] tracking-[3px] text-[#b45309] uppercase">
            <BookOpen className="h-3.5 w-3.5" />
            Interview Prep
          </div>

          {/* Heading */}
          <h1 className="mb-3 font-display text-[clamp(30px,4.5vw,52px)] leading-[1.1] tracking-[-2px] text-[#1a1917] dark:text-[#f0efe8]">
            Full Stack{" "}
            <em className="not-italic text-[#8a887e]">Interview Guide</em>
          </h1>
          <p className="mb-8 max-w-[540px] text-[15px] leading-[1.7] text-[#55534c] dark:text-[#9998a8]">
            300+ curated questions across 4 tracks. Use the{" "}
            <span className="font-semibold text-[#1a1917] dark:text-[#f0efe8]">interactive Q&A</span>{" "}
            below for JS / Node / React, or explore the{" "}
            <span className="font-semibold text-[#1a1917] dark:text-[#f0efe8]">full MDX guide</span>{" "}
            for each track.
          </p>

          {/* Track cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {INTERVIEW_TRACKS.map((track) => {
              const s = TRACK_STYLES[track.id] ?? TRACK_STYLES.js
              return (
                <Link
                  key={track.id}
                  href={`/guidebooks/interview-prep/track/${track.id}`}
                  className="group relative rounded-2xl border p-5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg"
                  style={{
                    borderColor: s.border,
                    backgroundColor: s.dim,
                  }}
                >
                  {/* Icon */}
                  <div className="mb-3 text-3xl leading-none">{track.icon}</div>

                  {/* Label */}
                  <div
                    className="mb-1 font-semibold text-[15px]"
                    style={{ color: s.accent }}
                  >
                    {track.label}
                  </div>

                  {/* Description */}
                  <p className="mb-4 line-clamp-2 text-[12px] leading-[1.6]" style={{ color: s.text }}>
                    {track.description}
                  </p>

                  {/* Footer */}
                  <div className="flex items-center justify-between">
                    <span
                      className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-[10px]"
                      style={{ borderColor: s.border, backgroundColor: s.badge, color: s.text }}
                    >
                      <Hash className="h-2.5 w-2.5" />
                      {track.questionCount}+ Q&amp;A
                    </span>
                    <ArrowRight
                      className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                      style={{ color: s.accent }}
                    />
                  </div>

                  {/* Section count */}
                  <div
                    className="mt-3 flex items-center gap-1 font-mono text-[10px]"
                    style={{ color: s.text, opacity: 0.7 }}
                  >
                    <Layers className="h-2.5 w-2.5" />
                    {track.sections.length} sections
                  </div>
                </Link>
              )
            })}
          </div>

          {/* Divider label */}
          <div className="mt-10 flex items-center gap-4">
            <div className="h-px flex-1 bg-[#d8d5cc] dark:bg-[#222226]" />
            <span className="font-mono text-[10px] tracking-[2px] text-[#8a887e] uppercase">
              Interactive Q&amp;A below
            </span>
            <div className="h-px flex-1 bg-[#d8d5cc] dark:bg-[#222226]" />
          </div>
        </div>
      </div>

      {/* ── Existing Interactive InterviewPrep component ── */}
      <InterviewPrep />
    </>
  )
}
