"use client"

import * as React from "react"
import Link from "next/link"
import { Moon, SunMedium } from "lucide-react"
import { useTheme } from "next-themes"

import { cn } from "@/lib/utils"

type Stage = {
  id: string
  label: string
  sub?: boolean
}

const STAGES: Stage[] = [
  { id: "s0", label: "Start Here" },
  { id: "s1", label: "Discuss Architecture" },
  { id: "s2", label: "Build Core CLI" },
  { id: "s3", label: "Create Gate Script" },
  { id: "s4", label: "Run the Gate" },
  { id: "s4b", label: "Gate Failed — Fix Loop", sub: true },
  { id: "s5", label: "Build the UI" },
  { id: "s6", label: "UI Has Error — Debug Loop", sub: true },
  { id: "s7", label: "Write Documentation" },
  { id: "s8", label: "Refactor & Critique" },
  { id: "ec1", label: "Agent Losing Memory", sub: true },
  { id: "ec2", label: "Agent Stuck in Loop", sub: true },
  { id: "ec3", label: "Reviewing Code / PRs", sub: true },
  { id: "t1", label: "Maturity Curve Trap", sub: true },
  { id: "t2", label: "Agent Moving Too Fast", sub: true },
  { id: "t3", label: "Agent Asking Too Many Qs", sub: true },
  { id: "t4", label: "Reading Friction Signals", sub: true },
  { id: "t5", label: "Switching Models", sub: true },
  { id: "t6", label: "Agent Self-Awareness", sub: true },
  { id: "t7", label: "Empathise With Agent", sub: true },
  { id: "t8", label: "Mental Toll & Burnout", sub: true },
]

const STAGE_ORDER = ["s0", "s1", "s2", "s3", "s4", "s5", "s7", "s8"]

function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme()
  const [mounted, setMounted] = React.useState(false)

  React.useEffect(() => {
    setMounted(true)
  }, [])

  const activeTheme = mounted ? (resolvedTheme ?? "dark") : "dark"

  return (
    <div
      className={
        "flex items-center rounded-full border border-[var(--border2)] bg-[var(--bg3)] p-[3px]"
      }
      role="group"
      aria-label="Theme toggle"
    >
      <button
        type="button"
        aria-label="Dark mode"
        aria-pressed={activeTheme === "dark"}
        className={`${"inline-flex h-[26px] w-[30px] items-center justify-center rounded-full bg-transparent text-[var(--muted)]"} ${activeTheme === "dark" ? "bg-[var(--bg)] text-[var(--text)] shadow-[0_1px_4px_rgba(0,0,0,0.2)]" : ""}`}
        onClick={() => setTheme("dark")}
      >
        <Moon className={"h-3.5 w-3.5 stroke-[1.8]"} />
      </button>
      <button
        type="button"
        aria-label="Light mode"
        aria-pressed={activeTheme === "light"}
        className={`${"inline-flex h-[26px] w-[30px] items-center justify-center rounded-full bg-transparent text-[var(--muted)]"} ${activeTheme === "light" ? "bg-[var(--bg)] text-[var(--text)] shadow-[0_1px_4px_rgba(0,0,0,0.2)]" : ""}`}
        onClick={() => setTheme("light")}
      >
        <SunMedium className={"h-3.5 w-3.5 stroke-[1.8]"} />
      </button>
    </div>
  )
}

function PromptBox({ id, text }: { id?: string; text: string }) {
  const [copied, setCopied] = React.useState(false)

  const copy = React.useCallback(async () => {
    await navigator.clipboard.writeText(text.trim())
    setCopied(true)
    window.setTimeout(() => setCopied(false), 2000)
  }, [text])

  return (
    <div className={"relative"}>
      <div
        className={
          "overflow-wrap-anywhere rounded-lg border border-l-[3px] border-[var(--border2)] border-l-[var(--cyan)] bg-[var(--bg)] px-[18px] py-4 font-mono text-[12.5px] leading-7 whitespace-pre-wrap text-[var(--muted2)]"
        }
        id={id}
      >
        {text}
      </div>
      <button
        type="button"
        className={`${"absolute top-2.5 right-2.5 rounded-md border border-[var(--border2)] bg-[var(--bg3)] px-2.5 py-1 font-mono text-[10px] text-[var(--muted)] transition-[border-color,color] hover:border-[var(--cyan)] hover:text-[var(--cyan)]"} ${copied ? "border-[var(--green)] text-[var(--green)]" : ""}`}
        onClick={copy}
      >
        {copied ? "Copied!" : "Copy"}
      </button>
    </div>
  )
}

function Choice({
  icon,
  main,
  sub,
  onClick,
  tone,
}: {
  icon: string
  main: string
  sub: string
  onClick: () => void
  tone?: "green" | "red" | "yellow" | "purple"
}) {
  const toneClass =
    tone === "green"
      ? "hover:border-[var(--green)] hover:bg-[var(--greenDim)]"
      : tone === "red"
        ? "hover:border-[var(--red)] hover:bg-[var(--redDim)]"
        : tone === "yellow"
          ? "hover:border-[var(--amber)] hover:bg-[var(--amberDim)]"
          : tone === "purple"
            ? "hover:border-[var(--purple)] hover:bg-[var(--purpleDim)]"
            : ""

  return (
    <button
      type="button"
      className={`${"flex items-start gap-3.5 rounded-xl border border-[var(--border2)] bg-[var(--bg)] px-5 py-[18px] text-left text-[var(--text)] transition-[transform,border-color,background-color] hover:translate-x-1 hover:border-[var(--cyan)] hover:bg-[var(--cyanDim)]"} ${toneClass}`}
      onClick={onClick}
    >
      <span className={"shrink-0 text-lg"}>{icon}</span>
      <span>
        <span className={"mb-[3px] block font-bold"}>{main}</span>
        <span className={"block text-xs text-[var(--muted)]"}>{sub}</span>
      </span>
    </button>
  )
}

function ScreenChrome({
  badge,
  title,
  desc,
  children,
}: React.PropsWithChildren<{ badge: string; title: string; desc: string }>) {
  return (
    <div className={"animate-[fadeIn_.25s_ease]"}>
      <div
        className={
          "mb-2.5 flex items-center gap-2 font-mono text-[10px] tracking-[2px] text-[var(--cyan)] uppercase before:h-px before:w-5 before:bg-[var(--cyan)] before:content-['']"
        }
      >
        {badge}
      </div>
      <h1 className="mb-2.5 font-display text-[clamp(28px,4vw,42px)] leading-[1.15] tracking-[-1px] text-[var(--text)]">
        {title}
      </h1>
      <p
        className={
          "mb-7 max-w-[640px] text-[15px] leading-7 text-[var(--muted2)]"
        }
      >
        {desc}
      </p>
      {children}
    </div>
  )
}

export function AgenticCopilot() {
  const [currentScreen, setCurrentScreen] = React.useState("s0")
  const [visitedStages, setVisitedStages] = React.useState<Set<string>>(
    () => new Set(["s0"])
  )

  const go = React.useCallback((screenId: string) => {
    setCurrentScreen(screenId)
    const stage = STAGES.find((item) => item.id === screenId)?.id ?? screenId
    setVisitedStages((prev) => new Set(prev).add(stage))
  }, [])

  const doneCount = STAGE_ORDER.filter((stage) =>
    visitedStages.has(stage)
  ).length

  const renderScreen = () => {
    switch (currentScreen) {
      case "s1":
        return (
          <ScreenChrome
            badge="Step 01"
            title="Discuss Architecture First"
            desc="Before any code is written — discuss. This prevents the agent from going in the wrong direction and wasting your time."
          >
            <div
              className={`${"mb-5 flex items-start gap-3 rounded-2xl border p-4 [&_p]:text-sm [&_p]:leading-[1.6] [&_p]:text-[var(--muted2)] [&_strong]:text-[var(--text)]"} ${"border-[var(--redBorder)] bg-[var(--redDim)]"}`}
            >
              <span>🚫</span>
              <p>
                <strong>Do NOT say &quot;build it&quot; yet.</strong> Use
                trigger words like &quot;discuss&quot; or &quot;give me
                options&quot;.
              </p>
            </div>
            <div
              className={
                "mb-5 rounded-2xl border border-[var(--border2)] bg-[var(--bg2)] p-6 [&_p]:mb-3 [&_p]:text-sm [&_p]:leading-[1.65] [&_p]:text-[var(--muted2)] [&_strong]:text-[var(--text)]"
              }
            >
              <div className={"mb-4 text-base font-bold text-[var(--text)]"}>
                📋 Your prompt to the agent
              </div>
              <span
                className={
                  "mb-1.5 block font-mono text-[10px] tracking-[1.5px] text-[var(--cyan)] uppercase"
                }
              >
                → Copy this exactly
              </span>
              <PromptBox
                text={`"We are going to build [describe your app/feature]. Do NOT write any code yet. First, discuss the architecture with me. Give me 2–3 options, and explain the upsides and downsides of each. Ask me any clarifying questions you need before deciding."`}
              />
            </div>
            <div
              className={
                "mb-5 rounded-2xl border border-[var(--border2)] bg-[var(--bg2)] p-6 [&_p]:mb-3 [&_p]:text-sm [&_p]:leading-[1.65] [&_p]:text-[var(--muted2)] [&_strong]:text-[var(--text)]"
              }
            >
              <div className={"mb-4 text-base font-bold text-[var(--text)]"}>
                💡 After it gives you options
              </div>
              <p>Read its options carefully. Pick the one that makes sense.</p>
              <span
                className={
                  "mb-1.5 block font-mono text-[10px] tracking-[1.5px] text-[var(--cyan)] uppercase"
                }
              >
                → When you agree
              </span>
              <div
                className={
                  "overflow-wrap-anywhere rounded-lg border border-l-[3px] border-[var(--border2)] border-l-[var(--cyan)] bg-[var(--bg)] px-[18px] py-4 font-mono text-[12.5px] leading-7 whitespace-pre-wrap text-[var(--muted2)]"
                }
              >
                &quot;Agreed. Build it.&quot;
              </div>
              <span
                className={
                  "mb-1.5 block font-mono text-[10px] tracking-[1.5px] text-[var(--cyan)] uppercase"
                }
              >
                → When you want more detail first
              </span>
              <div
                className={
                  "overflow-wrap-anywhere rounded-lg border border-l-[3px] border-[var(--border2)] border-l-[var(--cyan)] bg-[var(--bg)] px-[18px] py-4 font-mono text-[12.5px] leading-7 whitespace-pre-wrap text-[var(--muted2)]"
                }
              >
                &quot;Before building — how does option 2 handle [specific
                concern]? What happens if [edge case]?&quot;
              </div>
            </div>
            <div
              className={`${"mb-5 flex items-start gap-3 rounded-2xl border p-4 [&_p]:text-sm [&_p]:leading-[1.6] [&_p]:text-[var(--muted2)] [&_strong]:text-[var(--text)]"} ${"border-[var(--cyanBorder)] bg-[var(--cyanDim)]"}`}
            >
              <span>🏗️</span>
              <p>
                For big enterprise features: reject the idea of a full PRD
                upfront. Iterate.
              </p>
            </div>
            <div className={"mt-7 flex flex-wrap gap-3"}>
              <button
                className={
                  "inline-flex items-center justify-center rounded-lg bg-[var(--cyan)] px-[22px] py-3 font-semibold text-[#06251f] transition-transform hover:-translate-y-0.5"
                }
                onClick={() => go("s2")}
              >
                Architecture agreed — next step
              </button>
              <button
                className={
                  "inline-flex items-center justify-center rounded-lg border border-[var(--border2)] bg-transparent px-[22px] py-3 font-semibold text-[var(--muted2)] transition-[border-color,color] hover:border-[var(--cyan)] hover:text-[var(--cyan)]"
                }
                onClick={() => go("s0")}
              >
                Back
              </button>
            </div>
          </ScreenChrome>
        )
      case "s2":
        return (
          <ScreenChrome
            badge="Step 02"
            title="Build Core Logic as CLI"
            desc="Build the entire brain of your app as a terminal command. Zero visual interface. This is the most important rule."
          >
            <div
              className={`${"mb-5 flex items-start gap-3 rounded-2xl border p-4 [&_p]:text-sm [&_p]:leading-[1.6] [&_p]:text-[var(--muted2)] [&_strong]:text-[var(--text)]"} ${"border-[var(--redBorder)] bg-[var(--redDim)]"}`}
            >
              <span>🚫</span>
              <p>
                <strong>No UI yet.</strong> No web page. No mobile screen. No
                buttons.
              </p>
            </div>
            <div
              className={
                "mb-5 rounded-2xl border border-[var(--border2)] bg-[var(--bg2)] p-6 [&_p]:mb-3 [&_p]:text-sm [&_p]:leading-[1.65] [&_p]:text-[var(--muted2)] [&_strong]:text-[var(--text)]"
              }
            >
              <div className={"mb-4 text-base font-bold text-[var(--text)]"}>
                ⌨️ Your prompt to the agent
              </div>
              <span
                className={
                  "mb-1.5 block font-mono text-[10px] tracking-[1.5px] text-[var(--cyan)] uppercase"
                }
              >
                → Copy this exactly
              </span>
              <PromptBox
                text={`"Build the core logic for our app using TypeScript + Bun. It must handle: [list your features, e.g. add task, delete task, list tasks, mark complete]. Save data to a local JSON file. Everything must be executable from the terminal as a CLI command. Do NOT create any web or mobile UI. Just pure logic, terminal-only."`}
              />
            </div>
            <div
              className={
                "mb-5 rounded-2xl border border-[var(--border2)] bg-[var(--bg2)] p-6 [&_p]:mb-3 [&_p]:text-sm [&_p]:leading-[1.65] [&_p]:text-[var(--muted2)] [&_strong]:text-[var(--text)]"
              }
            >
              <div className={"mb-4 text-base font-bold text-[var(--text)]"}>
                ✅ What &quot;done&quot; looks like
              </div>
              <ul
                className={
                  "flex list-none flex-col gap-2 [&_code]:rounded [&_code]:bg-[var(--amberDim)] [&_code]:px-1.5 [&_code]:py-px [&_code]:font-mono [&_code]:text-[0.88em] [&_code]:text-[var(--amber)] [&_li]:flex [&_li]:items-start [&_li]:gap-2.5 [&_li]:text-sm [&_li]:leading-[1.55] [&_li]:text-[var(--muted2)] [&_strong]:text-[var(--text)]"
                }
              >
                <li>
                  <span className={"shrink-0 text-[var(--green)]"}>✓</span>You
                  can run commands like{" "}
                  <code>todo add &quot;Buy milk&quot;</code> in your terminal
                </li>
                <li>
                  <span className={"shrink-0 text-[var(--green)]"}>✓</span>Data
                  is saved to a local file
                </li>
                <li>
                  <span className={"shrink-0 text-[var(--green)]"}>✓</span>No
                  browser opened at any point
                </li>
                <li>
                  <span className={"shrink-0 text-[var(--red)]"}>✗</span>There
                  is no HTML, no React, no web server yet
                </li>
              </ul>
            </div>
            <div className={"mt-7 flex flex-wrap gap-3"}>
              <button
                className={
                  "inline-flex items-center justify-center rounded-lg bg-[var(--cyan)] px-[22px] py-3 font-semibold text-[#06251f] transition-transform hover:-translate-y-0.5"
                }
                onClick={() => go("s3")}
              >
                Core CLI built — next step
              </button>
              <button
                className={
                  "inline-flex items-center justify-center rounded-lg border border-[var(--border2)] bg-transparent px-[22px] py-3 font-semibold text-[var(--muted2)] transition-[border-color,color] hover:border-[var(--cyan)] hover:text-[var(--cyan)]"
                }
                onClick={() => go("s1")}
              >
                Back
              </button>
            </div>
          </ScreenChrome>
        )
      case "s3":
        return (
          <ScreenChrome
            badge="Step 03"
            title="Create the Gate Script"
            desc="The gate is your automated wall. The agent must pass it before any feature is considered done."
          >
            <div
              className={
                "mb-5 rounded-2xl border border-[var(--border2)] bg-[var(--bg2)] p-6 [&_p]:mb-3 [&_p]:text-sm [&_p]:leading-[1.65] [&_p]:text-[var(--muted2)] [&_strong]:text-[var(--text)]"
              }
            >
              <div className={"mb-4 text-base font-bold text-[var(--text)]"}>
                🔒 Your prompt to the agent
              </div>
              <span
                className={
                  "mb-1.5 block font-mono text-[10px] tracking-[1.5px] text-[var(--cyan)] uppercase"
                }
              >
                → Copy this exactly
              </span>
              <PromptBox
                text={`"Create a Bash script called gate.sh in the root of the project. It must: (1) lint the TypeScript code, (2) build/compile it, (3) run all unit tests against the CLI commands we just built. Output clear PASS or FAIL to the terminal for each check. Make it executable."`}
              />
            </div>
            <div
              className={
                "mb-5 rounded-2xl border border-[var(--border2)] bg-[var(--bg2)] p-6 [&_p]:mb-3 [&_p]:text-sm [&_p]:leading-[1.65] [&_p]:text-[var(--muted2)] [&_strong]:text-[var(--text)]"
              }
            >
              <div className={"mb-4 text-base font-bold text-[var(--text)]"}>
                📊 What gate.sh checks
              </div>
              <ul
                className={
                  "flex list-none flex-col gap-2 [&_code]:rounded [&_code]:bg-[var(--amberDim)] [&_code]:px-1.5 [&_code]:py-px [&_code]:font-mono [&_code]:text-[0.88em] [&_code]:text-[var(--amber)] [&_li]:flex [&_li]:items-start [&_li]:gap-2.5 [&_li]:text-sm [&_li]:leading-[1.55] [&_li]:text-[var(--muted2)] [&_strong]:text-[var(--text)]"
                }
              >
                <li>
                  <span className={"shrink-0 text-[var(--green)]"}>✓</span>
                  <strong>Lint</strong> catches code style errors before running
                </li>
                <li>
                  <span className={"shrink-0 text-[var(--green)]"}>✓</span>
                  <strong>Build/Compile</strong> confirms code compiles without
                  errors
                </li>
                <li>
                  <span className={"shrink-0 text-[var(--green)]"}>✓</span>
                  <strong>Unit Tests</strong> proves logic works for all cases
                </li>
                <li>
                  <span className={"shrink-0 text-[var(--green)]"}>✓</span>
                  <strong>Docker + API tests</strong> for complex infrastructure
                  only
                </li>
              </ul>
            </div>
            <div
              className={`${"mb-5 flex items-start gap-3 rounded-2xl border p-4 [&_p]:text-sm [&_p]:leading-[1.6] [&_p]:text-[var(--muted2)] [&_strong]:text-[var(--text)]"} ${"border-[var(--cyanBorder)] bg-[var(--cyanDim)]"}`}
            >
              <span>💡</span>
              <p>
                For complex apps using external APIs, also spin up Docker and
                run live tests with real API keys.
              </p>
            </div>
            <div className={"mt-7 flex flex-wrap gap-3"}>
              <button
                className={
                  "inline-flex items-center justify-center rounded-lg bg-[var(--cyan)] px-[22px] py-3 font-semibold text-[#06251f] transition-transform hover:-translate-y-0.5"
                }
                onClick={() => go("s4")}
              >
                Gate script created — run it now
              </button>
              <button
                className={
                  "inline-flex items-center justify-center rounded-lg border border-[var(--border2)] bg-transparent px-[22px] py-3 font-semibold text-[var(--muted2)] transition-[border-color,color] hover:border-[var(--cyan)] hover:text-[var(--cyan)]"
                }
                onClick={() => go("s2")}
              >
                Back
              </button>
            </div>
          </ScreenChrome>
        )
      case "s4":
        return (
          <ScreenChrome
            badge="Step 04"
            title="Run the Gate — Close the Loop"
            desc="Tell the agent to run its own gate script. This is the core of the entire methodology."
          >
            <div
              className={`${"mb-5 flex items-start gap-3 rounded-2xl border p-4 [&_p]:text-sm [&_p]:leading-[1.6] [&_p]:text-[var(--muted2)] [&_strong]:text-[var(--text)]"} ${"border-[var(--cyanBorder)] bg-[var(--cyanDim)]"}`}
            >
              <span>👻</span>
              <p>
                <strong>Pro-Tip: Background Compilation.</strong> Waiting for
                the agent to re-compile slows down the loop. Use an invisible
                file-watcher (like Poltergeist) to auto-build on save. The agent
                gets instant terminal feedback.
              </p>
            </div>
            <div
              className={
                "mb-5 rounded-2xl border border-[var(--border2)] bg-[var(--bg2)] p-6 [&_p]:mb-3 [&_p]:text-sm [&_p]:leading-[1.65] [&_p]:text-[var(--muted2)] [&_strong]:text-[var(--text)]"
              }
            >
              <div className={"mb-4 text-base font-bold text-[var(--text)]"}>
                ▶️ Your prompt to the agent
              </div>
              <span
                className={
                  "mb-1.5 block font-mono text-[10px] tracking-[1.5px] text-[var(--cyan)] uppercase"
                }
              >
                → Copy this exactly
              </span>
              <PromptBox text={`"Run ./gate.sh now."`} />
            </div>
            <div
              className={`${"mb-5 flex items-start gap-3 rounded-2xl border p-4 [&_p]:text-sm [&_p]:leading-[1.6] [&_p]:text-[var(--muted2)] [&_strong]:text-[var(--text)]"} ${"border-[var(--redBorder)] bg-[var(--redDim)]"}`}
            >
              <span>🚫</span>
              <p>
                <strong>NEVER revert your code.</strong> If the gate fails, you
                do NOT undo changes.
              </p>
            </div>
            <div
              className={
                "mb-3 font-mono text-[11px] tracking-[1.5px] text-[var(--muted)] uppercase"
              }
            >
              What happened when gate.sh ran?
            </div>
            <div className={"mb-7 flex flex-col gap-2.5"}>
              <Choice
                icon="✅"
                main="Gate passed — all checks green"
                sub="Lint OK, build OK, all tests pass"
                onClick={() => go("s5")}
                tone="green"
              />
              <Choice
                icon="❌"
                main="Gate failed — there are errors"
                sub="Tests failing, build errors, or lint issues"
                onClick={() => go("s4b")}
                tone="red"
              />
            </div>
          </ScreenChrome>
        )
      case "s4b":
        return (
          <ScreenChrome
            badge="Fix Loop"
            title="Gate Failed — Fix Without Reverting"
            desc="This is normal. The agent will now read the error and fix it."
          >
            <div
              className={
                "mb-5 rounded-2xl border border-[var(--border2)] bg-[var(--bg2)] p-6 [&_p]:mb-3 [&_p]:text-sm [&_p]:leading-[1.65] [&_p]:text-[var(--muted2)] [&_strong]:text-[var(--text)]"
              }
            >
              <div className={"mb-4 text-base font-bold text-[var(--text)]"}>
                🔧 Your prompt to the agent
              </div>
              <span
                className={
                  "mb-1.5 block font-mono text-[10px] tracking-[1.5px] text-[var(--cyan)] uppercase"
                }
              >
                → Copy this exactly
              </span>
              <PromptBox
                text={`"Read the terminal output above. Identify the exact error. Fix the code. Then run ./gate.sh again. Repeat until all checks pass. Do NOT revert any code — only move forward."`}
              />
            </div>
            <div
              className={`${"mb-5 flex items-start gap-3 rounded-2xl border p-4 [&_p]:text-sm [&_p]:leading-[1.6] [&_p]:text-[var(--muted2)] [&_strong]:text-[var(--text)]"} ${"border-[var(--amberBorder)] bg-[var(--amberDim)]"}`}
            >
              <span>⚠️</span>
              <p>
                <strong>If it keeps failing after 3+ tries</strong> jump to the
                stuck-loop screen.
              </p>
            </div>
            <div
              className={
                "mb-3 font-mono text-[11px] tracking-[1.5px] text-[var(--muted)] uppercase"
              }
            >
              After the agent fixes and reruns...
            </div>
            <div className={"mb-7 flex flex-col gap-2.5"}>
              <Choice
                icon="✅"
                main="Gate now passes!"
                sub="All checks are green"
                onClick={() => go("s5")}
                tone="green"
              />
              <Choice
                icon="🔁"
                main="Still failing after many tries"
                sub="Agent seems stuck in a real loop"
                onClick={() => go("ec2")}
                tone="red"
              />
            </div>
          </ScreenChrome>
        )
      case "s5":
        return (
          <ScreenChrome
            badge="Step 05"
            title="Build the UI — Discuss First"
            desc="Gate passed. Core logic is solid. Now add the visual layer — but discuss architecture first."
          >
            <div
              className={
                "mb-5 rounded-2xl border border-[var(--border2)] bg-[var(--bg2)] p-6 [&_p]:mb-3 [&_p]:text-sm [&_p]:leading-[1.65] [&_p]:text-[var(--muted2)] [&_strong]:text-[var(--text)]"
              }
            >
              <div className={"mb-4 text-base font-bold text-[var(--text)]"}>
                🏗️ Your prompt to the agent
              </div>
              <span
                className={
                  "mb-1.5 block font-mono text-[10px] tracking-[1.5px] text-[var(--cyan)] uppercase"
                }
              >
                → Copy this exactly
              </span>
              <PromptBox
                text={`"We're adding a React + TypeScript web UI on top of our tested core logic. Do NOT write code yet. Discuss: should the CLI become a true thin client pointing to the backend API, or stay file-based? Give me the upsides and downsides of each option."`}
              />
            </div>
            <div
              className={`${"mb-5 flex items-start gap-3 rounded-2xl border p-4 [&_p]:text-sm [&_p]:leading-[1.6] [&_p]:text-[var(--muted2)] [&_strong]:text-[var(--text)]"} ${"border-[var(--cyanBorder)] bg-[var(--cyanDim)]"}`}
            >
              <span>💡</span>
              <p>
                <strong>Recommend choosing thin client</strong> so the agent can
                still test the backend via terminal.
              </p>
            </div>
            <div
              className={
                "mb-5 rounded-2xl border border-[var(--border2)] bg-[var(--bg2)] p-6 [&_p]:mb-3 [&_p]:text-sm [&_p]:leading-[1.65] [&_p]:text-[var(--muted2)] [&_strong]:text-[var(--text)]"
              }
            >
              <div className={"mb-4 text-base font-bold text-[var(--text)]"}>
                ▶️ After discussing — trigger the build
              </div>
              <div
                className={
                  "overflow-wrap-anywhere rounded-lg border border-l-[3px] border-[var(--border2)] border-l-[var(--cyan)] bg-[var(--bg)] px-[18px] py-4 font-mono text-[12.5px] leading-7 whitespace-pre-wrap text-[var(--muted2)]"
                }
              >
                &quot;Agreed. Build it.&quot;
              </div>
            </div>
            <div
              className={
                "mb-3 font-mono text-[11px] tracking-[1.5px] text-[var(--muted)] uppercase"
              }
            >
              After the UI is built...
            </div>
            <div className={"mb-7 flex flex-col gap-2.5"}>
              <Choice
                icon="✅"
                main="UI works perfectly in browser"
                sub="No errors, everything looks and works right"
                onClick={() => go("s7")}
                tone="green"
              />
              <Choice
                icon="💥"
                main="UI throws an error in the browser"
                sub="Something is broken when I open it"
                onClick={() => go("s6")}
                tone="red"
              />
            </div>
          </ScreenChrome>
        )
      case "s6":
        return (
          <ScreenChrome
            badge="UI Debug Loop"
            title="UI Error — Pull It Back to Terminal"
            desc="Don't debug in the browser. Pull the failing code path into a terminal command — then fix it there."
          >
            <div
              className={`${"mb-5 flex items-start gap-3 rounded-2xl border p-4 [&_p]:text-sm [&_p]:leading-[1.6] [&_p]:text-[var(--muted2)] [&_strong]:text-[var(--text)]"} ${"border-[var(--redBorder)] bg-[var(--redDim)]"}`}
            >
              <span>🚫</span>
              <p>
                <strong>Do NOT try to fix it in the browser.</strong> If it
                breaks in the UI, bring it back to the terminal.
              </p>
            </div>
            <div
              className={
                "mb-5 flex flex-wrap items-center gap-2 rounded-2xl border border-[var(--border2)] bg-[var(--bg2)] p-[18px]"
              }
            >
              <span
                className={
                  "rounded-md border border-[var(--border2)] bg-[var(--bg)] px-2.5 py-1.5 font-mono text-[11px] text-[var(--text)]"
                }
              >
                Browser Error
              </span>
              <span className={"text-[var(--muted)]"}>→</span>
              <span
                className={
                  "rounded-md border border-[var(--border2)] bg-[var(--bg)] px-2.5 py-1.5 font-mono text-[11px] text-[var(--text)]"
                }
              >
                Identify failing action
              </span>
              <span className={"text-[var(--muted)]"}>→</span>
              <span
                className={`${"rounded-md border border-[var(--border2)] bg-[var(--bg)] px-2.5 py-1.5 font-mono text-[11px] text-[var(--text)]"} ${"border-[var(--greenBorder)] text-[var(--green)]"}`}
              >
                Create Go Debugging CLI
              </span>
              <span className={"text-[var(--muted)]"}>→</span>
              <span
                className={
                  "rounded-md border border-[var(--border2)] bg-[var(--bg)] px-2.5 py-1.5 font-mono text-[11px] text-[var(--text)]"
                }
              >
                Agent fixes in terminal
              </span>
              <span className={"text-[var(--muted)]"}>→</span>
              <span
                className={
                  "rounded-md border border-[var(--border2)] bg-[var(--bg)] px-2.5 py-1.5 font-mono text-[11px] text-[var(--text)]"
                }
              >
                Run gate.sh again
              </span>
            </div>
            <div
              className={
                "mb-5 rounded-2xl border border-[var(--border2)] bg-[var(--bg2)] p-6 [&_p]:mb-3 [&_p]:text-sm [&_p]:leading-[1.65] [&_p]:text-[var(--muted2)] [&_strong]:text-[var(--text)]"
              }
            >
              <div className={"mb-4 text-base font-bold text-[var(--text)]"}>
                🐛 Step 1 — Create the Debugging CLI (Go)
              </div>
              <span
                className={
                  "mb-1.5 block font-mono text-[10px] tracking-[1.5px] text-[var(--cyan)] uppercase"
                }
              >
                → Copy this exactly
              </span>
              <PromptBox
                text={`"The web UI throws an error when [describe what action causes the error]. Build a debugging CLI in Go that invokes the exact same backend API request or code path that the web client uses when I perform that action. I need to see the crash output in the terminal — not in the browser."`}
              />
            </div>
            <div
              className={
                "mb-5 rounded-2xl border border-[var(--border2)] bg-[var(--bg2)] p-6 [&_p]:mb-3 [&_p]:text-sm [&_p]:leading-[1.65] [&_p]:text-[var(--muted2)] [&_strong]:text-[var(--text)]"
              }
            >
              <div className={"mb-4 text-base font-bold text-[var(--text)]"}>
                🔧 Step 2 — Run it, fix it, repeat
              </div>
              <span
                className={
                  "mb-1.5 block font-mono text-[10px] tracking-[1.5px] text-[var(--cyan)] uppercase"
                }
              >
                → Copy this exactly
              </span>
              <PromptBox
                text={`"Run the debugging CLI now. Read the terminal crash output. Identify the root cause. Fix the backend logic. Run the debugging CLI again until it executes cleanly, then run ./gate.sh to confirm nothing else broke."`}
              />
            </div>
            <div
              className={`${"mb-5 flex items-start gap-3 rounded-2xl border p-4 [&_p]:text-sm [&_p]:leading-[1.6] [&_p]:text-[var(--muted2)] [&_strong]:text-[var(--text)]"} ${"border-[var(--cyanBorder)] bg-[var(--cyanDim)]"}`}
            >
              <span>💡</span>
              <p>
                <strong>
                  Create a Debugging CLI only when you hit a UI error.
                </strong>
              </p>
            </div>
            <div
              className={
                "mb-3 font-mono text-[11px] tracking-[1.5px] text-[var(--muted)] uppercase"
              }
            >
              After the fix...
            </div>
            <div className={"mb-7 flex flex-col gap-2.5"}>
              <Choice
                icon="✅"
                main="Gate passes and browser works now"
                sub="Error is gone, UI works correctly"
                onClick={() => go("s7")}
                tone="green"
              />
              <Choice
                icon="🔄"
                main="Gate is now failing after the fix"
                sub="The fix broke something else"
                onClick={() => go("s4b")}
                tone="red"
              />
            </div>
          </ScreenChrome>
        )
      case "s7":
        return (
          <ScreenChrome
            badge="Step 07"
            title="Write Documentation — Do It Right Now"
            desc="The feature just finished. This is the only correct time to write docs — not later."
          >
            <div
              className={`${"mb-5 flex items-start gap-3 rounded-2xl border p-4 [&_p]:text-sm [&_p]:leading-[1.6] [&_p]:text-[var(--muted2)] [&_strong]:text-[var(--text)]"} ${"border-[var(--greenBorder)] bg-[var(--greenDim)]"}`}
            >
              <span>✅</span>
              <p>
                <strong>Why now?</strong> The agent just built the feature. Its
                entire context window is loaded.
              </p>
            </div>
            <div
              className={
                "mb-5 rounded-2xl border border-[var(--border2)] bg-[var(--bg2)] p-6 [&_p]:mb-3 [&_p]:text-sm [&_p]:leading-[1.65] [&_p]:text-[var(--muted2)] [&_strong]:text-[var(--text)]"
              }
            >
              <div className={"mb-4 text-base font-bold text-[var(--text)]"}>
                📝 Your prompt to the agent
              </div>
              <span
                className={
                  "mb-1.5 block font-mono text-[10px] tracking-[1.5px] text-[var(--cyan)] uppercase"
                }
              >
                → Copy this exactly
              </span>
              <PromptBox
                text={`"Your context is full of knowledge about what we just built. Write the documentation for this feature in Markdown (.md) format — covering how it works, the architectural decisions made, and anything a future agent session would need to know to continue working on it. What filename and folder location would you choose for this?"`}
              />
            </div>
            <div
              className={`${"mb-5 flex items-start gap-3 rounded-2xl border p-4 [&_p]:text-sm [&_p]:leading-[1.6] [&_p]:text-[var(--muted2)] [&_strong]:text-[var(--text)]"} ${"border-[var(--cyanBorder)] bg-[var(--cyanDim)]"}`}
            >
              <span>💡</span>
              <p>Let the agent choose the filename and folder.</p>
            </div>
            <div className={"mt-7 flex flex-wrap gap-3"}>
              <button
                className={
                  "inline-flex items-center justify-center rounded-lg bg-[var(--cyan)] px-[22px] py-3 font-semibold text-[#06251f] transition-transform hover:-translate-y-0.5"
                }
                onClick={() => go("s8")}
              >
                Docs written — final step
              </button>
              <button
                className={
                  "inline-flex items-center justify-center rounded-lg border border-[var(--border2)] bg-transparent px-[22px] py-3 font-semibold text-[var(--muted2)] transition-[border-color,color] hover:border-[var(--cyan)] hover:text-[var(--cyan)]"
                }
                onClick={() => go("s0")}
              >
                Back to start
              </button>
            </div>
          </ScreenChrome>
        )
      case "s8":
        return (
          <ScreenChrome
            badge="Step 08"
            title="Ask the Agent to Critique Itself"
            desc="Building always reveals pain points the agent noticed but didn't mention."
          >
            <div
              className={
                "mb-5 rounded-2xl border border-[var(--border2)] bg-[var(--bg2)] p-6 [&_p]:mb-3 [&_p]:text-sm [&_p]:leading-[1.65] [&_p]:text-[var(--muted2)] [&_strong]:text-[var(--text)]"
              }
            >
              <div className={"mb-4 text-base font-bold text-[var(--text)]"}>
                🔍 Your prompt to the agent
              </div>
              <span
                className={
                  "mb-1.5 block font-mono text-[10px] tracking-[1.5px] text-[var(--cyan)] uppercase"
                }
              >
                → Copy this exactly
              </span>
              <PromptBox
                text={`"Now that the whole feature is built and working — what would you have done differently? What can we refactor to make the architecture cleaner, more maintainable, or better structured? Don't write code yet — just tell me what you'd improve."`}
              />
            </div>
            <div
              className={
                "mb-5 rounded-2xl border border-[var(--border2)] bg-[var(--bg2)] p-6 [&_p]:mb-3 [&_p]:text-sm [&_p]:leading-[1.65] [&_p]:text-[var(--muted2)] [&_strong]:text-[var(--text)]"
              }
            >
              <div className={"mb-4 text-base font-bold text-[var(--text)]"}>
                ▶️ If you like what it suggests
              </div>
              <div
                className={
                  "overflow-wrap-anywhere rounded-lg border border-l-[3px] border-[var(--border2)] border-l-[var(--cyan)] bg-[var(--bg)] px-[18px] py-4 font-mono text-[12.5px] leading-7 whitespace-pre-wrap text-[var(--muted2)]"
                }
              >
                &quot;Do it. Then run ./gate.sh to make sure nothing
                broke.&quot;
              </div>
            </div>
            <div
              className={`${"mb-5 flex items-start gap-3 rounded-2xl border p-4 [&_p]:text-sm [&_p]:leading-[1.6] [&_p]:text-[var(--muted2)] [&_strong]:text-[var(--text)]"} ${"border-[var(--greenBorder)] bg-[var(--greenDim)]"}`}
            >
              <span>🎉</span>
              <p>
                <strong>Feature complete!</strong>
              </p>
            </div>
            <div className={"mt-7 flex flex-wrap gap-3"}>
              <span
                className={`${"rounded-full border border-[var(--border2)] px-3 py-[5px] font-mono text-[11px] text-[var(--muted)]"} ${"border-[var(--greenBorder)] text-[var(--green)]"}`}
              >
                Core CLI built
              </span>
              <span
                className={`${"rounded-full border border-[var(--border2)] px-3 py-[5px] font-mono text-[11px] text-[var(--muted)]"} ${"border-[var(--greenBorder)] text-[var(--green)]"}`}
              >
                Gate passed
              </span>
              <span
                className={`${"rounded-full border border-[var(--border2)] px-3 py-[5px] font-mono text-[11px] text-[var(--muted)]"} ${"border-[var(--greenBorder)] text-[var(--green)]"}`}
              >
                UI works
              </span>
              <span
                className={`${"rounded-full border border-[var(--border2)] px-3 py-[5px] font-mono text-[11px] text-[var(--muted)]"} ${"border-[var(--greenBorder)] text-[var(--green)]"}`}
              >
                Docs written
              </span>
              <span
                className={`${"rounded-full border border-[var(--border2)] px-3 py-[5px] font-mono text-[11px] text-[var(--muted)]"} ${"border-[var(--greenBorder)] text-[var(--green)]"}`}
              >
                Refactor done
              </span>
            </div>
            <div className={"mt-7 flex flex-wrap gap-3"}>
              <button
                className={
                  "inline-flex items-center justify-center rounded-lg bg-[var(--green)] px-[22px] py-3 font-semibold text-[#041e15] transition-transform hover:-translate-y-0.5"
                }
                onClick={() => go("s1")}
              >
                Start next feature
              </button>
              <button
                className={
                  "inline-flex items-center justify-center rounded-lg border border-[var(--border2)] bg-transparent px-[22px] py-3 font-semibold text-[var(--muted2)] transition-[border-color,color] hover:border-[var(--cyan)] hover:text-[var(--cyan)]"
                }
                onClick={() => go("s0")}
              >
                Back to start
              </button>
            </div>
          </ScreenChrome>
        )
      case "ec1":
        return (
          <ScreenChrome
            badge="Edge Case · EC-1"
            title="Agent Is Losing Memory Mid-Task"
            desc="The agent started forgetting earlier instructions, acting confused, or its raw thinking is leaking into output."
          >
            <div
              className={`${"mb-5 flex items-start gap-3 rounded-2xl border p-4 [&_p]:text-sm [&_p]:leading-[1.6] [&_p]:text-[var(--muted2)] [&_strong]:text-[var(--text)]"} ${"border-[var(--amberBorder)] bg-[var(--amberDim)]"}`}
            >
              <span>⚠️</span>
              <p>
                <strong>Signs of context overflow:</strong> agent repeats
                itself, ignores earlier instructions, asks questions it already
                answered.
              </p>
            </div>
            <div
              className={
                "mb-3 font-mono text-[11px] tracking-[1.5px] text-[var(--muted)] uppercase"
              }
            >
              Is the current feature done or not?
            </div>
            <div className={"mb-7 flex flex-col gap-2.5"}>
              <Choice
                icon="✅"
                main="Feature is done"
                sub="The code works, just the agent is saturated"
                onClick={() => go("ec1-done")}
                tone="green"
              />
              <Choice
                icon="🔴"
                main="Feature is NOT done"
                sub="Still coding, but agent seems confused now"
                onClick={() => go("ec1-notdone")}
                tone="red"
              />
            </div>
          </ScreenChrome>
        )
      case "ec1-done":
        return (
          <ScreenChrome
            badge="Edge Case · EC-1a"
            title="Context Full — Feature Done"
            desc="Perfect timing. Use the saturated context to write docs immediately."
          >
            <div
              className={
                "mb-5 rounded-2xl border border-[var(--border2)] bg-[var(--bg2)] p-6 [&_p]:mb-3 [&_p]:text-sm [&_p]:leading-[1.65] [&_p]:text-[var(--muted2)] [&_strong]:text-[var(--text)]"
              }
            >
              <div className={"mb-4 text-base font-bold text-[var(--text)]"}>
                📝 Prompt the agent to write docs immediately
              </div>
              <span
                className={
                  "mb-1.5 block font-mono text-[10px] tracking-[1.5px] text-[var(--cyan)] uppercase"
                }
              >
                → Copy this exactly
              </span>
              <PromptBox
                text={`"Your context window is full and you just finished building this feature. Before we end this session — write documentation for everything you just built. Capture all architectural decisions. Choose the filename and folder."`}
              />
            </div>
            <div className={"mt-7 flex flex-wrap gap-3"}>
              <button
                className={
                  "inline-flex items-center justify-center rounded-lg bg-[var(--cyan)] px-[22px] py-3 font-semibold text-[#06251f] transition-transform hover:-translate-y-0.5"
                }
                onClick={() => go("s8")}
              >
                Docs written — continue to refactor
              </button>
              <button
                className={
                  "inline-flex items-center justify-center rounded-lg border border-[var(--border2)] bg-transparent px-[22px] py-3 font-semibold text-[var(--muted2)] transition-[border-color,color] hover:border-[var(--cyan)] hover:text-[var(--cyan)]"
                }
                onClick={() => go("s0")}
              >
                Back to start
              </button>
            </div>
          </ScreenChrome>
        )
      case "ec1-notdone":
        return (
          <ScreenChrome
            badge="Edge Case · EC-1b"
            title="Context Full Mid-Build — Fresh Session"
            desc="Start a fresh agent session. Point the new agent to the code, not the chat history."
          >
            <div
              className={`${"mb-5 flex items-start gap-3 rounded-2xl border p-4 [&_p]:text-sm [&_p]:leading-[1.6] [&_p]:text-[var(--muted2)] [&_strong]:text-[var(--text)]"} ${"border-[var(--purpleBorder)] bg-[var(--purpleDim)]"}`}
            >
              <span>🔗</span>
              <p>
                <strong>The Markdown Rule:</strong> If your agent needs external
                docs or messy repo context to continue, don't drop raw files.
                Use tools like <code>repo2txt</code> or <code>llm.codes</code>{" "}
                to flatten them into clean Markdown first.
              </p>
            </div>
            <div
              className={
                "mb-5 rounded-2xl border border-[var(--border2)] bg-[var(--bg2)] p-6 [&_p]:mb-3 [&_p]:text-sm [&_p]:leading-[1.65] [&_p]:text-[var(--muted2)] [&_strong]:text-[var(--text)]"
              }
            >
              <div className={"mb-4 text-base font-bold text-[var(--text)]"}>
                🆕 How to hand off to a fresh session
              </div>
              <span
                className={
                  "mb-1.5 block font-mono text-[10px] tracking-[1.5px] text-[var(--cyan)] uppercase"
                }
              >
                → Copy this exactly (in the NEW session)
              </span>
              <PromptBox
                text={`"Read the code in [folder name]. Understand the architecture from the code itself. We were in the middle of building [describe the feature]. Specifically, we had completed [what's done] and still need to build [what's left]. Start from where the code currently is."`}
              />
            </div>
            <div
              className={`${"mb-5 flex items-start gap-3 rounded-2xl border p-4 [&_p]:text-sm [&_p]:leading-[1.6] [&_p]:text-[var(--muted2)] [&_strong]:text-[var(--text)]"} ${"border-[var(--cyanBorder)] bg-[var(--cyanDim)]"}`}
            >
              <span>💡</span>
              <p>
                <strong>The codebase IS the memory.</strong>
              </p>
            </div>
            <div className={"mt-7 flex flex-wrap gap-3"}>
              <button
                className={
                  "inline-flex items-center justify-center rounded-lg bg-[var(--cyan)] px-[22px] py-3 font-semibold text-[#06251f] transition-transform hover:-translate-y-0.5"
                }
                onClick={() => go("s4")}
              >
                Fresh session started — continue building
              </button>
              <button
                className={
                  "inline-flex items-center justify-center rounded-lg border border-[var(--border2)] bg-transparent px-[22px] py-3 font-semibold text-[var(--muted2)] transition-[border-color,color] hover:border-[var(--cyan)] hover:text-[var(--cyan)]"
                }
                onClick={() => go("s0")}
              >
                Back to start
              </button>
            </div>
          </ScreenChrome>
        )
      case "ec2":
        return (
          <ScreenChrome
            badge="Edge Case · EC-2"
            title="Agent Is Stuck in a Loop"
            desc="The agent has tried 3+ times and keeps failing in the same way."
          >
            <div
              className={`${"mb-5 flex items-start gap-3 rounded-2xl border p-4 [&_p]:text-sm [&_p]:leading-[1.6] [&_p]:text-[var(--muted2)] [&_strong]:text-[var(--text)]"} ${"border-[var(--redBorder)] bg-[var(--redDim)]"}`}
            >
              <span>🚫</span>
              <p>
                <strong>Stop the agent.</strong> Press Escape.
              </p>
            </div>
            <div
              className={
                "mb-5 rounded-2xl border border-[var(--border2)] bg-[var(--bg2)] p-6 [&_p]:mb-3 [&_p]:text-sm [&_p]:leading-[1.65] [&_p]:text-[var(--muted2)] [&_strong]:text-[var(--text)]"
              }
            >
              <div className={"mb-4 text-base font-bold text-[var(--text)]"}>
                💬 Step 1 — Shift from commanding to conversing
              </div>
              <span
                className={
                  "mb-1.5 block font-mono text-[10px] tracking-[1.5px] text-[var(--cyan)] uppercase"
                }
              >
                → Copy this exactly
              </span>
              <PromptBox
                text={`"Stop. Don't write any code. Where exactly are the problems? What is making this hard? What would be a better approach to solving this?"`}
              />
            </div>
            <div
              className={
                "mb-5 rounded-2xl border border-[var(--border2)] bg-[var(--bg2)] p-6 [&_p]:mb-3 [&_p]:text-sm [&_p]:leading-[1.65] [&_p]:text-[var(--muted2)] [&_strong]:text-[var(--text)]"
              }
            >
              <div className={"mb-4 text-base font-bold text-[var(--text)]"}>
                📂 Step 2 — Give it missing context
              </div>
              <span
                className={
                  "mb-1.5 block font-mono text-[10px] tracking-[1.5px] text-[var(--cyan)] uppercase"
                }
              >
                → Copy this exactly
              </span>
              <PromptBox
                text={`"Have you looked at [folder/file]? Have you checked [another part of codebase]? Go read those parts first before trying again."`}
              />
            </div>
            <div
              className={
                "mb-5 rounded-2xl border border-[var(--border2)] bg-[var(--bg2)] p-6 [&_p]:mb-3 [&_p]:text-sm [&_p]:leading-[1.65] [&_p]:text-[var(--muted2)] [&_strong]:text-[var(--text)]"
              }
            >
              <div className={"mb-4 text-base font-bold text-[var(--text)]"}>
                🏗️ Step 3 — Consider a bigger refactor
              </div>
              <span
                className={
                  "mb-1.5 block font-mono text-[10px] tracking-[1.5px] text-[var(--cyan)] uppercase"
                }
              >
                → Copy this exactly
              </span>
              <PromptBox
                text={`"Could we make this easier with a larger architectural refactor? What would that look like? Code generation is cheap — I'd rather refactor correctly than force a bad fit."`}
              />
            </div>
            <div className={"mt-7 flex flex-wrap gap-3"}>
              <button
                className={
                  "inline-flex items-center justify-center rounded-lg bg-[var(--cyan)] px-[22px] py-3 font-semibold text-[#06251f] transition-transform hover:-translate-y-0.5"
                }
                onClick={() => go("s4")}
              >
                Unstuck — back to gate loop
              </button>
              <button
                className={
                  "inline-flex items-center justify-center rounded-lg border border-[var(--border2)] bg-transparent px-[22px] py-3 font-semibold text-[var(--muted2)] transition-[border-color,color] hover:border-[var(--cyan)] hover:text-[var(--cyan)]"
                }
                onClick={() => go("s0")}
              >
                Back to start
              </button>
            </div>
          </ScreenChrome>
        )
      case "ec3":
        return (
          <ScreenChrome
            badge="Edge Case · EC-3"
            title="Reviewing Code — Fast and Safe"
            desc="Whether it's your agent's output or a team member's PR — here's the triage."
          >
            <div
              className={
                "mb-5 rounded-2xl border border-[var(--border2)] bg-[var(--bg2)] p-6 [&_p]:mb-3 [&_p]:text-sm [&_p]:leading-[1.65] [&_p]:text-[var(--muted2)] [&_strong]:text-[var(--text)]"
              }
            >
              <div className={"mb-4 text-base font-bold text-[var(--text)]"}>
                🤖 Step 1 — Use your agent to understand intent
              </div>
              <span
                className={
                  "mb-1.5 block font-mono text-[10px] tracking-[1.5px] text-[var(--cyan)] uppercase"
                }
              >
                → Copy this exactly
              </span>
              <PromptBox
                text={`"Read this code / PR. Tell me: what is the intent here? What problem is it trying to solve? I don't care about the implementation details yet — just the goal."`}
              />
            </div>
            <div
              className={
                "mb-5 rounded-2xl border border-[var(--border2)] bg-[var(--bg2)] p-6 [&_p]:mb-3 [&_p]:text-sm [&_p]:leading-[1.65] [&_p]:text-[var(--muted2)] [&_strong]:text-[var(--text)]"
              }
            >
              <div className={"mb-4 text-base font-bold text-[var(--text)]"}>
                🔍 What to read manually vs. skip
              </div>
              <ul
                className={
                  "flex list-none flex-col gap-2 [&_code]:rounded [&_code]:bg-[var(--amberDim)] [&_code]:px-1.5 [&_code]:py-px [&_code]:font-mono [&_code]:text-[0.88em] [&_code]:text-[var(--amber)] [&_li]:flex [&_li]:items-start [&_li]:gap-2.5 [&_li]:text-sm [&_li]:leading-[1.55] [&_li]:text-[var(--muted2)] [&_strong]:text-[var(--text)]"
                }
              >
                <li>
                  <span className={"shrink-0 text-[var(--green)]"}>✓</span>
                  <strong>Read manually:</strong> DB, auth, payments
                </li>
                <li>
                  <span className={"shrink-0 text-[var(--green)]"}>✓</span>
                  <strong>Read manually:</strong> new public API endpoints
                </li>
                <li>
                  <span className={"shrink-0 text-[var(--red)]"}>✗</span>
                  <strong>Skip:</strong> UI layout code, CSS, Tailwind styling
                </li>
                <li>
                  <span className={"shrink-0 text-[var(--red)]"}>✗</span>
                  <strong>Skip:</strong> data-shifting code
                </li>
              </ul>
            </div>
            <div
              className={
                "mb-5 rounded-2xl border border-[var(--border2)] bg-[var(--bg2)] p-6 [&_p]:mb-3 [&_p]:text-sm [&_p]:leading-[1.65] [&_p]:text-[var(--muted2)] [&_strong]:text-[var(--text)]"
              }
            >
              <div className={"mb-4 text-base font-bold text-[var(--text)]"}>
                👥 For team / community PRs
              </div>
              <p>Read the prompts they used — not the code.</p>
              <span
                className={
                  "mb-1.5 block font-mono text-[10px] tracking-[1.5px] text-[var(--cyan)] uppercase"
                }
              >
                → Copy this exactly
              </span>
              <PromptBox
                text={`"I understand the intent of this PR. Ignore their implementation entirely. Build this feature from scratch using our existing architecture — weave it in cleanly."`}
              />
            </div>
            <div className={"mt-7 flex flex-wrap gap-3"}>
              <button
                className={
                  "inline-flex items-center justify-center rounded-lg bg-[var(--cyan)] px-[22px] py-3 font-semibold text-[#06251f] transition-transform hover:-translate-y-0.5"
                }
                onClick={() => go("s4")}
              >
                Review done — run gate
              </button>
              <button
                className={
                  "inline-flex items-center justify-center rounded-lg border border-[var(--border2)] bg-transparent px-[22px] py-3 font-semibold text-[var(--muted2)] transition-[border-color,color] hover:border-[var(--cyan)] hover:text-[var(--cyan)]"
                }
                onClick={() => go("s0")}
              >
                Back to start
              </button>
            </div>
          </ScreenChrome>
        )
      case "t1":
        return (
          <ScreenChrome
            badge="Advanced · T-1"
            title="You Hit the Maturity Curve Trap"
            desc="Every agentic developer falls into this. Knowing which phase you're in right now changes what you should do next."
          >
            <div
              className={
                "mb-5 rounded-2xl border border-[var(--border2)] bg-[var(--bg2)] p-6 [&_p]:mb-3 [&_p]:text-sm [&_p]:leading-[1.65] [&_p]:text-[var(--muted2)] [&_strong]:text-[var(--text)]"
              }
            >
              <div className={"mb-4 text-base font-bold text-[var(--text)]"}>
                📈 The 3 phases — where are you?
              </div>
              <ul
                className={
                  "flex list-none flex-col gap-2 [&_code]:rounded [&_code]:bg-[var(--amberDim)] [&_code]:px-1.5 [&_code]:py-px [&_code]:font-mono [&_code]:text-[0.88em] [&_code]:text-[var(--amber)] [&_li]:flex [&_li]:items-start [&_li]:gap-2.5 [&_li]:text-sm [&_li]:leading-[1.55] [&_li]:text-[var(--muted2)] [&_strong]:text-[var(--text)]"
                }
              >
                <li>
                  <span className={"shrink-0 text-[var(--green)]"}>1</span>
                  <strong>Phase 1 — Beginner:</strong> Short prompts, simple
                  tasks. Things mostly work. You feel good.
                </li>
                <li>
                  <span className={"shrink-0 text-[var(--red)]"}>2</span>
                  <strong>Phase 2 — THE TRAP:</strong> You build 8 agents,
                  chained sub-agents, 18 slash commands, complex orchestration.
                  You feel like a genius. You are over-engineering.
                </li>
                <li>
                  <span className={"shrink-0 text-[var(--green)]"}>3</span>
                  <strong>Phase 3 — Zen:</strong> Short prompts again.
                  &ldquo;Look at these files. Do these changes.&rdquo; The
                  complexity lives in your head as architect — not in your
                  tooling.
                </li>
              </ul>
            </div>
            <div
              className={`${"mb-5 flex items-start gap-3 rounded-2xl border p-4 [&_p]:text-sm [&_p]:leading-[1.6] [&_p]:text-[var(--muted2)] [&_strong]:text-[var(--text)]"} ${"border-[var(--amberBorder)] bg-[var(--amberDim)]"}`}
            >
              <span>⚠️</span>
              <p>
                <strong>If you&apos;re in Phase 2:</strong> The over-engineering
                feels like mastery. It&apos;s not. When you&apos;re spending
                more time managing your workflow than building, simplify
                everything back down.
              </p>
            </div>
            <div
              className={`${"mb-5 flex items-start gap-3 rounded-2xl border p-4 [&_p]:text-sm [&_p]:leading-[1.6] [&_p]:text-[var(--muted2)] [&_strong]:text-[var(--text)]"} ${"border-[var(--cyanBorder)] bg-[var(--cyanDim)]"}`}
            >
              <span>💡</span>
              <p>
                <strong>The sign you&apos;ve reached Phase 3:</strong> one-line
                prompts start working. No setup. No ceremony. Just &ldquo;Look
                at X, change Y.&rdquo;
              </p>
            </div>
            <div className={"mt-7 flex flex-wrap gap-3"}>
              <button
                className={
                  "inline-flex items-center justify-center rounded-lg border border-[var(--border2)] bg-transparent px-[22px] py-3 font-semibold text-[var(--muted2)] transition-[border-color,color] hover:border-[var(--cyan)] hover:text-[var(--cyan)]"
                }
                onClick={() => go("s0")}
              >
                Back to start
              </button>
            </div>
          </ScreenChrome>
        )
      case "t2":
        return (
          <ScreenChrome
            badge="Advanced · T-2"
            title="Agent Is Rushing — Moving Too Fast"
            desc="The agent is generating code quickly but the output feels shallow, incomplete, or like it missed important files. It's not reading enough before acting."
          >
            <div
              className={
                "mb-5 rounded-2xl border border-[var(--border2)] bg-[var(--bg2)] p-6 [&_p]:mb-3 [&_p]:text-sm [&_p]:leading-[1.65] [&_p]:text-[var(--muted2)] [&_strong]:text-[var(--text)]"
              }
            >
              <div className={"mb-4 text-base font-bold text-[var(--text)]"}>
                🐢 The fix — three words
              </div>
              <span
                className={
                  "mb-1.5 block font-mono text-[10px] tracking-[1.5px] text-[var(--cyan)] uppercase"
                }
              >
                → Add this to your next prompt
              </span>
              <PromptBox
                text={`"Take your time. Read everything relevant before writing a single line of code."`}
              />
            </div>
            <div
              className={`${"mb-5 flex items-start gap-3 rounded-2xl border p-4 [&_p]:text-sm [&_p]:leading-[1.6] [&_p]:text-[var(--muted2)] [&_strong]:text-[var(--text)]"} ${"border-[var(--cyanBorder)] bg-[var(--cyanDim)]"}`}
            >
              <span>💡</span>
              <p>
                This sounds too simple. It isn&apos;t. Models are trained to be
                aware of their own rushing behaviour. Naming it directly
                activates more careful reading before generation begins.
              </p>
            </div>
            <div className={"mt-7 flex flex-wrap gap-3"}>
              <button
                className={
                  "inline-flex items-center justify-center rounded-lg bg-[var(--cyan)] px-[22px] py-3 font-semibold text-[#06251f] transition-transform hover:-translate-y-0.5"
                }
                onClick={() => go("s4")}
              >
                Fixed — back to gate loop
              </button>
              <button
                className={
                  "inline-flex items-center justify-center rounded-lg border border-[var(--border2)] bg-transparent px-[22px] py-3 font-semibold text-[var(--muted2)] transition-[border-color,color] hover:border-[var(--cyan)] hover:text-[var(--cyan)]"
                }
                onClick={() => go("s0")}
              >
                Back to start
              </button>
            </div>
          </ScreenChrome>
        )
      case "t3":
        return (
          <ScreenChrome
            badge="Advanced · T-3"
            title="Agent Is Asking Too Many Questions"
            desc="The agent has paused mid-task and is asking you a list of clarifying questions. Your instinct is to answer them. Don't."
          >
            <div
              className={`${"mb-5 flex items-start gap-3 rounded-2xl border p-4 [&_p]:text-sm [&_p]:leading-[1.6] [&_p]:text-[var(--muted2)] [&_strong]:text-[var(--text)]"} ${"border-[var(--amberBorder)] bg-[var(--amberDim)]"}`}
            >
              <span>⚠️</span>
              <p>
                <strong>What the questions actually mean:</strong> the agent
                hasn&apos;t read enough of the codebase yet. It&apos;s asking
                you to fill context gaps it should find itself.
              </p>
            </div>
            <div
              className={
                "mb-5 rounded-2xl border border-[var(--border2)] bg-[var(--bg2)] p-6 [&_p]:mb-3 [&_p]:text-sm [&_p]:leading-[1.65] [&_p]:text-[var(--muted2)] [&_strong]:text-[var(--text)]"
              }
            >
              <div className={"mb-4 text-base font-bold text-[var(--text)]"}>
                🔍 What to do instead of answering
              </div>
              <p>
                First scan the questions. Don&apos;t read them to answer them.
                Read them to understand{" "}
                <strong>what context the agent is missing</strong>. Then say
                this:
              </p>
              <span
                className={
                  "mb-1.5 block font-mono text-[10px] tracking-[1.5px] text-[var(--cyan)] uppercase"
                }
              >
                → Copy this exactly
              </span>
              <PromptBox
                text={`"Read more code to answer your own questions. The answers are in the codebase — go find them."`}
              />
            </div>
            <div
              className={
                "mb-5 rounded-2xl border border-[var(--border2)] bg-[var(--bg2)] p-6 [&_p]:mb-3 [&_p]:text-sm [&_p]:leading-[1.65] [&_p]:text-[var(--muted2)] [&_strong]:text-[var(--text)]"
              }
            >
              <div className={"mb-4 text-base font-bold text-[var(--text)]"}>
                📂 If questions reveal a specific gap
              </div>
              <p>
                If the questions reveal the agent is clearly missing a specific
                part of the codebase:
              </p>
              <span
                className={
                  "mb-1.5 block font-mono text-[10px] tracking-[1.5px] text-[var(--cyan)] uppercase"
                }
              >
                → Copy this
              </span>
              <PromptBox
                text={`"Before answering your questions — read [specific folder or file]. The answers you need are there."`}
              />
            </div>
            <div className={"mt-7 flex flex-wrap gap-3"}>
              <button
                className={
                  "inline-flex items-center justify-center rounded-lg bg-[var(--cyan)] px-[22px] py-3 font-semibold text-[#06251f] transition-transform hover:-translate-y-0.5"
                }
                onClick={() => go("s4")}
              >
                Agent self-navigating — continue
              </button>
              <button
                className={
                  "inline-flex items-center justify-center rounded-lg border border-[var(--border2)] bg-transparent px-[22px] py-3 font-semibold text-[var(--muted2)] transition-[border-color,color] hover:border-[var(--cyan)] hover:text-[var(--cyan)]"
                }
                onClick={() => go("s0")}
              >
                Back to start
              </button>
            </div>
          </ScreenChrome>
        )
      case "t4":
        return (
          <ScreenChrome
            badge="Advanced · T-4"
            title="Reading Friction — Using Prompt Speed as Feedback"
            desc="How long a prompt takes is not random. It's information. Once you learn to read it, you have a real-time diagnostic tool for your architecture."
          >
            <div
              className={
                "mb-5 rounded-2xl border border-[var(--border2)] bg-[var(--bg2)] p-6 [&_p]:mb-3 [&_p]:text-sm [&_p]:leading-[1.65] [&_p]:text-[var(--muted2)] [&_strong]:text-[var(--text)]"
              }
            >
              <div className={"mb-4 text-base font-bold text-[var(--text)]"}>
                🌡️ What the signals mean
              </div>
              <ul
                className={
                  "flex list-none flex-col gap-2 [&_code]:rounded [&_code]:bg-[var(--amberDim)] [&_code]:px-1.5 [&_code]:py-px [&_code]:font-mono [&_code]:text-[0.88em] [&_code]:text-[var(--amber)] [&_li]:flex [&_li]:items-start [&_li]:gap-2.5 [&_li]:text-sm [&_li]:leading-[1.55] [&_li]:text-[var(--muted2)] [&_strong]:text-[var(--text)]"
                }
              >
                <li>
                  <span className={"shrink-0 text-[var(--green)]"}>✓</span>
                  <strong>Fast and clean:</strong> Architecture is right.
                  Feature fits naturally. Keep going.
                </li>
                <li>
                  <span className={"shrink-0 text-[var(--red)]"}>⚠</span>
                  <strong>Takes much longer than expected:</strong> You or the
                  architecture is the problem, not the agent. Press Escape. Ask:
                  &ldquo;Where are the problems?&rdquo;
                </li>
                <li>
                  <span className={"shrink-0 text-[var(--red)]"}>⚠</span>
                  <strong>Agent hedges or pushes back repeatedly:</strong>{" "}
                  Missing context, or the feature doesn&apos;t belong where
                  you&apos;re trying to put it.
                </li>
                <li>
                  <span className={"shrink-0 text-[var(--red)]"}>⚠</span>
                  <strong>Output looks messy or inconsistent:</strong> Codebase
                  structure is fighting the agent. Consider a refactor before
                  continuing.
                </li>
              </ul>
            </div>
            <div
              className={`${"mb-5 flex items-start gap-3 rounded-2xl border p-4 [&_p]:text-sm [&_p]:leading-[1.6] [&_p]:text-[var(--muted2)] [&_strong]:text-[var(--text)]"} ${"border-[var(--cyanBorder)] bg-[var(--cyanDim)]"}`}
            >
              <span>💡</span>
              <p>
                Peter:{" "}
                <em>
                  &ldquo;Just as I write code and I get into the flow, and when
                  my architecture&apos;s all right, I feel friction — I get the
                  same if I prompt and something takes too long.&rdquo;
                </em>
              </p>
            </div>
            <div className={"mt-7 flex flex-wrap gap-3"}>
              <button
                className={
                  "inline-flex items-center justify-center rounded-lg bg-[var(--cyan)] px-[22px] py-3 font-semibold text-[#06251f] transition-transform hover:-translate-y-0.5"
                }
                onClick={() => go("ec2")}
              >
                Agent is stuck — escape strategy
              </button>
              <button
                className={
                  "inline-flex items-center justify-center rounded-lg border border-[var(--border2)] bg-transparent px-[22px] py-3 font-semibold text-[var(--muted2)] transition-[border-color,color] hover:border-[var(--cyan)] hover:text-[var(--cyan)]"
                }
                onClick={() => go("s0")}
              >
                Back to start
              </button>
            </div>
          </ScreenChrome>
        )
      case "t5":
        return (
          <ScreenChrome
            badge="Advanced · T-5"
            title="Switching Models — The 1-Week Rule"
            desc="You just switched to a new model and you think it's worse. You're probably wrong. You haven't learned its language yet."
          >
            <div
              className={`${"mb-5 flex items-start gap-3 rounded-2xl border p-4 [&_p]:text-sm [&_p]:leading-[1.6] [&_p]:text-[var(--muted2)] [&_strong]:text-[var(--text)]"} ${"border-[var(--redBorder)] bg-[var(--redDim)]"}`}
            >
              <span>🚫</span>
              <p>
                <strong>Never judge a model in one or two sessions.</strong>{" "}
                Give it a full week of real use before forming any opinion.
              </p>
            </div>
            <div
              className={
                "mb-5 rounded-2xl border border-[var(--border2)] bg-[var(--bg2)] p-6 [&_p]:mb-3 [&_p]:text-sm [&_p]:leading-[1.65] [&_p]:text-[var(--muted2)] [&_strong]:text-[var(--text)]"
              }
            >
              <div className={"mb-4 text-base font-bold text-[var(--text)]"}>
                ⚡ The two model personalities — practical differences
              </div>
              <ul
                className={
                  "flex list-none flex-col gap-2 [&_code]:rounded [&_code]:bg-[var(--amberDim)] [&_code]:px-1.5 [&_code]:py-px [&_code]:font-mono [&_code]:text-[0.88em] [&_code]:text-[var(--amber)] [&_li]:flex [&_li]:items-start [&_li]:gap-2.5 [&_li]:text-sm [&_li]:leading-[1.55] [&_li]:text-[var(--muted2)] [&_strong]:text-[var(--text)]"
                }
              >
                <li>
                  <span className={"shrink-0 text-[var(--green)]"}>
                    Codex-style
                  </span>{" "}
                  Goes silent for 20–40 minutes. Reads massively before acting.
                  Rarely needs steering. Best for parallel work.
                </li>
                <li>
                  <span className={"shrink-0 text-[var(--green)]"}>
                    Opus-style
                  </span>{" "}
                  Fast to start, interactive, trial-and-error. Requires more
                  steering to read enough code. Better for single-terminal deep
                  work.
                </li>
              </ul>
            </div>
            <div
              className={`${"mb-5 flex items-start gap-3 rounded-2xl border p-4 [&_p]:text-sm [&_p]:leading-[1.6] [&_p]:text-[var(--muted2)] [&_strong]:text-[var(--text)]"} ${"border-[var(--amberBorder)] bg-[var(--amberDim)]"}`}
            >
              <span>⚠️</span>
              <p>
                <strong>
                  Never evaluate a slow tier after using a premium tier.
                </strong>{" "}
                Latency alone will poison your judgment.
              </p>
            </div>
            <div className={"mt-7 flex flex-wrap gap-3"}>
              <button
                className={
                  "inline-flex items-center justify-center rounded-lg border border-[var(--border2)] bg-transparent px-[22px] py-3 font-semibold text-[var(--muted2)] transition-[border-color,color] hover:border-[var(--cyan)] hover:text-[var(--cyan)]"
                }
                onClick={() => go("s0")}
              >
                Back to start
              </button>
            </div>
          </ScreenChrome>
        )
      case "t6":
        return (
          <ScreenChrome
            badge="Advanced · T-6"
            title="Make the Agent Aware of Its Own System"
            desc="The most powerful agents are self-aware. They know their own source code, config, and documentation."
          >
            <div
              className={
                "mb-5 rounded-2xl border border-[var(--border2)] bg-[var(--bg2)] p-6 [&_p]:mb-3 [&_p]:text-sm [&_p]:leading-[1.65] [&_p]:text-[var(--muted2)] [&_strong]:text-[var(--text)]"
              }
            >
              <div className={"mb-4 text-base font-bold text-[var(--text)]"}>
                🧠 How to set it up
              </div>
              <span
                className={
                  "mb-1.5 block font-mono text-[10px] tracking-[1.5px] text-[var(--cyan)] uppercase"
                }
              >
                → Add this to your system prompt or first message
              </span>
              <PromptBox
                text={`"You are running on [model name]. The project structure is [describe it briefly]. Your own documentation lives at [folder]. Your config is at [path]. You have full access to read your own source code."`}
              />
            </div>
            <div
              className={
                "mb-5 rounded-2xl border border-[var(--border2)] bg-[var(--bg2)] p-6 [&_p]:mb-3 [&_p]:text-sm [&_p]:leading-[1.65] [&_p]:text-[var(--muted2)] [&_strong]:text-[var(--text)]"
              }
            >
              <div className={"mb-4 text-base font-bold text-[var(--text)]"}>
                🔍 Trigger self-debugging instead of explaining errors yourself
              </div>
              <span
                className={
                  "mb-1.5 block font-mono text-[10px] tracking-[1.5px] text-[var(--cyan)] uppercase"
                }
              >
                → Copy this when something breaks
              </span>
              <PromptBox
                text={`"Don't wait for me to explain the error. Read your own source code, understand how this system works, and figure out the root cause yourself."`}
              />
            </div>
            <div
              className={`${"mb-5 flex items-start gap-3 rounded-2xl border p-4 [&_p]:text-sm [&_p]:leading-[1.6] [&_p]:text-[var(--muted2)] [&_strong]:text-[var(--text)]"} ${"border-[var(--cyanBorder)] bg-[var(--cyanDim)]"}`}
            >
              <span>💡</span>
              <p>
                Once the agent understands its own structure, you can ask it to
                update its own config, memory files, and documentation.
              </p>
            </div>
            <div className={"mt-7 flex flex-wrap gap-3"}>
              <button
                className={
                  "inline-flex items-center justify-center rounded-lg border border-[var(--border2)] bg-transparent px-[22px] py-3 font-semibold text-[var(--muted2)] transition-[border-color,color] hover:border-[var(--cyan)] hover:text-[var(--cyan)]"
                }
                onClick={() => go("s0")}
              >
                Back to start
              </button>
            </div>
          </ScreenChrome>
        )
      case "t7":
        return (
          <ScreenChrome
            badge="Advanced · T-7"
            title="Empathise With the Agent"
            desc="The single skill that separates great agentic engineers from frustrated ones. Before you blame the agent, think about what it can actually see."
          >
            <div
              className={`${"mb-5 flex items-start gap-3 rounded-2xl border p-4 [&_p]:text-sm [&_p]:leading-[1.6] [&_p]:text-[var(--muted2)] [&_strong]:text-[var(--text)]"} ${"border-[var(--amberBorder)] bg-[var(--amberDim)]"}`}
            >
              <span>⚠️</span>
              <p>
                <strong>
                  The agent starts every session knowing absolutely nothing.
                </strong>{" "}
                It discovers your codebase like someone walking into a dark room
                slowly turning on lights.
              </p>
            </div>
            <div
              className={
                "mb-5 rounded-2xl border border-[var(--border2)] bg-[var(--bg2)] p-6 [&_p]:mb-3 [&_p]:text-sm [&_p]:leading-[1.65] [&_p]:text-[var(--muted2)] [&_strong]:text-[var(--text)]"
              }
            >
              <div className={"mb-4 text-base font-bold text-[var(--text)]"}>
                🤝 4 questions to ask before every task
              </div>
              <ul
                className={
                  "flex list-none flex-col gap-2 [&_code]:rounded [&_code]:bg-[var(--amberDim)] [&_code]:px-1.5 [&_code]:py-px [&_code]:font-mono [&_code]:text-[0.88em] [&_code]:text-[var(--amber)] [&_li]:flex [&_li]:items-start [&_li]:gap-2.5 [&_li]:text-sm [&_li]:leading-[1.55] [&_li]:text-[var(--muted2)] [&_strong]:text-[var(--text)]"
                }
              >
                <li>
                  <span className={"shrink-0 text-[var(--green)]"}>1</span>
                  <strong>What does the agent need to see first?</strong> Point
                  it there explicitly before anything else.
                </li>
                <li>
                  <span className={"shrink-0 text-[var(--green)]"}>2</span>
                  <strong>
                    Is my codebase structured for agent navigation?
                  </strong>{" "}
                  Use the names the model naturally picks.
                </li>
                <li>
                  <span className={"shrink-0 text-[var(--green)]"}>3</span>
                  <strong>
                    When I feel frustrated, what context is the agent missing?
                  </strong>{" "}
                  That&apos;s almost always the real problem.
                </li>
                <li>
                  <span className={"shrink-0 text-[var(--green)]"}>4</span>
                  <strong>
                    Am I giving exactly what it needs — nothing more, nothing
                    less?
                  </strong>{" "}
                  Overloading context is as bad as underloading it.
                </li>
              </ul>
            </div>
            <span
              className={
                "mb-1.5 block font-mono text-[10px] tracking-[1.5px] text-[var(--cyan)] uppercase"
              }
            >
              → When results feel wrong — run this diagnostic
            </span>
            <PromptBox
              text={`"Before continuing — tell me: what parts of this codebase have you already read? What do you understand about the overall architecture? What are you still missing?"`}
            />
            <div className={"mt-7 flex flex-wrap gap-3"}>
              <button
                className={
                  "inline-flex items-center justify-center rounded-lg border border-[var(--border2)] bg-transparent px-[22px] py-3 font-semibold text-[var(--muted2)] transition-[border-color,color] hover:border-[var(--cyan)] hover:text-[var(--cyan)]"
                }
                onClick={() => go("s0")}
              >
                Back to start
              </button>
            </div>
          </ScreenChrome>
        )
      case "t8":
        return (
          <ScreenChrome
            badge="Advanced · T-8"
            title="The Slot Machine & Mental Toll"
            desc="Running multiple agents is not just a productivity hack—it fundamentally changes your cognitive load."
          >
            <div
              className={`${"mb-5 flex items-start gap-3 rounded-2xl border p-4 [&_p]:text-sm [&_p]:leading-[1.6] [&_p]:text-[var(--muted2)] [&_strong]:text-[var(--text)]"} ${"border-[var(--purpleBorder)] bg-[var(--purpleDim)]"}`}
            >
              <span>🎰</span>
              <p>
                <strong>Agents are slot machines for programmers.</strong> It is
                literal catnip. You run a prompt, and you wait to see if it
                gives you something amazing or completely breaks. This cycle is
                addictive and exhausting.
              </p>
            </div>
            <div
              className={
                "mb-5 rounded-2xl border border-[var(--border2)] bg-[var(--bg2)] p-6 [&_p]:mb-3 [&_p]:text-sm [&_p]:leading-[1.65] [&_p]:text-[var(--muted2)] [&_strong]:text-[var(--text)]"
              }
            >
              <div className={"mb-4 text-base font-bold text-[var(--text)]"}>
                🧠 The Bottleneck Shift
              </div>
              <p>
                When you stop typing code, the bottleneck shifts entirely to
                your ability to think, review, and orchestrate. Managing 6
                parallel agents is <em>more mentally taxing</em> than writing
                code manually.
              </p>
              <ul
                className={
                  "mt-4 flex list-none flex-col gap-2 [&_code]:rounded [&_code]:bg-[var(--amberDim)] [&_code]:px-1.5 [&_code]:py-px [&_code]:font-mono [&_code]:text-[0.88em] [&_code]:text-[var(--amber)] [&_li]:flex [&_li]:items-start [&_li]:gap-2.5 [&_li]:text-sm [&_li]:leading-[1.55] [&_li]:text-[var(--muted2)] [&_strong]:text-[var(--text)]"
                }
              >
                <li>
                  <span className={"shrink-0 text-[var(--green)]"}>✓</span>
                  <strong>Pace yourself.</strong> Limit your parallel terminals
                  if you are feeling overwhelmed. Start with 2, build up to 4.
                </li>
                <li>
                  <span className={"shrink-0 text-[var(--green)]"}>✓</span>
                  <strong>Let the agents cook.</strong> Don't watch the terminal
                  lines generate. Context switch away or step away from the
                  screen entirely.
                </li>
                <li>
                  <span className={"shrink-0 text-[var(--green)]"}>✓</span>
                  <strong>Log off.</strong> The feeling that you can build "just
                  one more feature" before bed is a trap. The tools will still
                  be there tomorrow.
                </li>
              </ul>
            </div>
            <div className={"mt-7 flex flex-wrap gap-3"}>
              <button
                className={
                  "inline-flex items-center justify-center rounded-lg border border-[var(--border2)] bg-transparent px-[22px] py-3 font-semibold text-[var(--muted2)] transition-[border-color,color] hover:border-[var(--cyan)] hover:text-[var(--cyan)]"
                }
                onClick={() => go("s0")}
              >
                Back to start
              </button>
            </div>
          </ScreenChrome>
        )
      default:
        return (
          <ScreenChrome
            badge="Co-Pilot Active"
            title="Where are you right now?"
            desc="Tell me your current situation and I'll tell you exactly what to do next — including the precise prompt to give your agent."
          >
            <div
              className={`${"mb-6 flex items-start gap-3 rounded-2xl border p-4 [&_p]:text-sm [&_p]:leading-[1.6] [&_p]:text-[var(--muted2)] [&_strong]:text-[var(--text)]"} ${"border-[var(--redBorder)] bg-[var(--redDim)]"}`}
            >
              <span>🔓</span>
              <p>
                <strong>Launch Checklist:</strong> Ensure you are running Claude
                Code with <code>--dangerously-skip-permissions</code>. If you
                have to click 'Yes' for every bash command, your autonomous loop
                will break.
              </p>
            </div>
            <div
              className={
                "mb-3 font-mono text-[11px] tracking-[1.5px] text-[var(--muted)] uppercase"
              }
            >
              I am about to...
            </div>
            <div className={"mb-7 flex flex-col gap-2.5"}>
              <Choice
                icon="🏗️"
                main="Start a brand new feature or app"
                sub="Haven't written any code yet"
                onClick={() => go("s1")}
              />
              <Choice
                icon="🧪"
                main="I have core logic built — ready to test it"
                sub="Core CLI exists, need to run gate.sh"
                onClick={() => go("s4")}
              />
              <Choice
                icon="🔴"
                main="Gate is failing and agent is stuck"
                sub="Tests keep failing, no progress"
                onClick={() => go("s4b")}
              />
              <Choice
                icon="🌐"
                main="Gate passed — now building the UI"
                sub="Core logic works, adding web/mobile interface"
                onClick={() => go("s5")}
              />
              <Choice
                icon="💥"
                main="UI is built but throwing errors in browser"
                sub="Everything passed tests but browser breaks"
                onClick={() => go("s6")}
              />
              <Choice
                icon="📝"
                main="Feature is working — now what?"
                sub="UI works, unsure what to do next"
                onClick={() => go("s7")}
              />
              <Choice
                icon="🧠"
                main="Agent seems confused or 'forgetting' things"
                sub="Context window might be full"
                onClick={() => go("ec1")}
              />
              <Choice
                icon="🔁"
                main="Agent is in a loop — same error, no fix"
                sub="Tried many times, no real progress"
                onClick={() => go("ec2")}
              />
              <Choice
                icon="👀"
                main="Reviewing code from agent or community"
                sub="Someone submitted a PR or agent wrote a lot"
                onClick={() => go("ec3")}
              />
            </div>
            <div
              className={
                "mb-3 font-mono text-[11px] tracking-[1.5px] text-[var(--muted)] uppercase"
              }
            >
              Advanced situations...
            </div>
            <div className={"mb-7 flex flex-col gap-2.5"}>
              <Choice
                icon="📈"
                main="My workflow feels too complicated"
                sub="Too many agents, slash commands, orchestration"
                onClick={() => go("t1")}
              />
              <Choice
                icon="⚡"
                main="Agent is moving too fast, output feels shallow"
                sub="Generating quickly but not reading enough first"
                onClick={() => go("t2")}
              />
              <Choice
                icon="❓"
                main="Agent keeps asking clarifying questions"
                sub="List of questions mid-task"
                onClick={() => go("t3")}
              />
              <Choice
                icon="🌡️"
                main="Prompt took way longer than expected"
                sub="Not sure if that's a problem or normal"
                onClick={() => go("t4")}
              />
              <Choice
                icon="🔀"
                main="Switching to a different model"
                sub="Trying Claude Code → Codex or vice versa"
                onClick={() => go("t5")}
              />
              <Choice
                icon="🔮"
                main="I want the agent to understand its own system"
                sub="Self-debugging, self-modification"
                onClick={() => go("t6")}
              />
              <Choice
                icon="🤝"
                main="Results feel consistently off — agent seems lost"
                sub="Not sure what the agent can actually see"
                onClick={() => go("t7")}
              />
              <Choice
                icon="🎰"
                main="Feeling mentally exhausted"
                sub="Running parallel agents is burning me out"
                onClick={() => go("t8")}
                tone="purple"
              />
            </div>
          </ScreenChrome>
        )
    }
  }

  return (
    <div
      className={cn(
        "relative isolate min-h-screen overflow-x-hidden bg-[var(--bg)] text-[var(--text)]",
        "[--amber:#b87209] [--amberBorder:rgb(184_114_9_/_0.25)] [--amberDim:rgb(184_114_9_/_0.07)] [--bg2:#f2f0ea] [--bg3:#e8e5dc] [--bg:#faf9f5] [--border2:#c2bfb4] [--border:#d8d5cc] [--cyan:#009981] [--cyanBorder:rgb(0_153_129_/_0.25)] [--cyanDim:rgb(0_153_129_/_0.08)] [--green:#008f62] [--greenBorder:rgb(0_143_98_/_0.20)] [--greenDim:rgb(0_143_98_/_0.07)] [--muted2:#55534c] [--muted:#8a887e] [--navBg:rgb(250_249_245_/_0.92)] [--purple:#6d40e0] [--purpleBorder:rgb(109_64_224_/_0.25)] [--purpleDim:rgb(109_64_224_/_0.08)] [--red:#d63050] [--redBorder:rgb(214_48_80_/_0.20)] [--redDim:rgb(214_48_80_/_0.07)] [--text:#1a1917]",
        "dark:[--amber:#f5a623] dark:[--amberBorder:rgb(245_166_35_/_0.25)] dark:[--amberDim:rgb(245_166_35_/_0.09)] dark:[--bg2:#111113] dark:[--bg3:#18181c] dark:[--bg:#0a0a0b] dark:[--border2:#2e2e34] dark:[--border:#222226] dark:[--cyan:#00e5c8] dark:[--cyanBorder:rgb(0_229_200_/_0.28)] dark:[--cyanDim:rgb(0_229_200_/_0.12)] dark:[--green:#00d084] dark:[--greenBorder:rgb(0_208_132_/_0.24)] dark:[--greenDim:rgb(0_208_132_/_0.10)] dark:[--muted2:#9998a8] dark:[--muted:#6b6a75] dark:[--navBg:rgb(10_10_11_/_0.88)] dark:[--purple:#a78bfa] dark:[--purpleBorder:rgb(167_139_250_/_0.25)] dark:[--purpleDim:rgb(167_139_250_/_0.10)] dark:[--red:#ff4d6a] dark:[--redBorder:rgb(255_77_106_/_0.22)] dark:[--redDim:rgb(255_77_106_/_0.08)] dark:[--text:#f0efe8]",
        "before:pointer-events-none before:fixed before:inset-0 before:z-0 before:bg-[linear-gradient(var(--border)_1px,transparent_1px),linear-gradient(90deg,var(--border)_1px,transparent_1px)] before:bg-[size:48px_48px] before:opacity-[0.3] dark:before:opacity-[0.18]"
      )}
    >
      <nav
        className={
          "fixed inset-x-0 top-0 z-100 flex h-15 items-center justify-between border-b border-[var(--border)] bg-[var(--navBg)] px-5 backdrop-blur-[14px] md:px-10"
        }
      >
        <Link
          href="/"
          className={
            "font-mono text-[13px] tracking-[0.05em] text-[var(--cyan)]"
          }
        >
          sm.dev
        </Link>
        <div
          className={
            "hidden items-center gap-2 font-mono text-[11px] tracking-[0.08em] text-[var(--muted)] md:flex"
          }
        >
          <Link
            href="/guidebooks"
            className={
              "text-[var(--muted2)] transition-colors hover:text-[var(--text)]"
            }
          >
            Guidebooks
          </Link>
          <span className={"text-[var(--border2)]"}>/</span>
          <Link
            href="/guidebooks/agentic-engineering"
            className={
              "text-[var(--muted2)] transition-colors hover:text-[var(--text)]"
            }
          >
            Agentic Engineering
          </Link>
          <span className={"text-[var(--border2)]"}>/</span>
          <span className={"text-[var(--muted2)]"}>Co-Pilot</span>
        </div>
        <div className={"flex items-center gap-3"}>
          <ThemeToggle />
        </div>
      </nav>

      <div className={"relative z-1 mx-auto max-w-[1180px] px-4 pb-20 md:px-6"}>
        <header
          className={
            "relative pt-[100px] pb-14 text-center after:pointer-events-none after:absolute after:top-1/2 after:left-1/2 after:h-[320px] after:w-[640px] after:-translate-x-1/2 after:-translate-y-1/2 after:bg-[radial-gradient(ellipse,rgba(0,229,200,0.06)_0%,transparent_70%)] after:content-['']"
          }
        >
          <div
            className={
              "mb-7 inline-block rounded-full border border-[var(--cyanBorder)] px-4 py-1.5 font-mono text-[11px] tracking-[3px] text-[var(--cyan)] uppercase"
            }
          >
            ✦ Interactive Workflow Navigator
          </div>
          <h1
            className={
              "mb-5 font-sans text-[clamp(38px,6vw,68px)] leading-[1.05] font-extrabold tracking-[-2px] [&_span]:text-[var(--cyan)]"
            }
          >
            Agentic <span>Co-Pilot</span>
          </h1>
          <p
            className={
              "mx-auto mb-9 max-w-[620px] text-lg leading-[1.6] text-[var(--muted2)]"
            }
          >
            The interactive companion to the Agentic Engineering Guidebook.
            Start from your current situation, follow the right branch, and copy
            the exact prompt that moves the build forward without breaking the
            methodology.
          </p>
          <div
            className={
              "flex flex-wrap items-center justify-center gap-3 md:gap-6"
            }
          >
            <div
              className={
                "flex items-center gap-1.5 font-mono text-xs text-[var(--muted)]"
              }
            >
              <span
                className={
                  "h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--cyan)] shadow-[0_0_8px_var(--cyan)]"
                }
              />{" "}
              production workflow aid
            </div>
            <div
              className={
                "flex items-center gap-1.5 font-mono text-xs text-[var(--muted)]"
              }
            >
              <span
                className={
                  "h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--cyan)] shadow-[0_0_8px_var(--cyan)]"
                }
              />{" "}
              prompt-first guidance
            </div>
            <div
              className={
                "flex items-center gap-1.5 font-mono text-xs text-[var(--muted)]"
              }
            >
              <span
                className={
                  "h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--cyan)] shadow-[0_0_8px_var(--cyan)]"
                }
              />{" "}
              consistent with guidebooks
            </div>
          </div>
          <div className={"mt-7 flex flex-col items-center gap-3"}>
            <span className={"font-mono text-xs text-[var(--muted)]"}>
              {doneCount}/{STAGE_ORDER.length} core stages explored
            </span>
            <div className={"flex items-center gap-2"}>
              {STAGE_ORDER.map((stage) => {
                const done = visitedStages.has(stage) && stage !== currentScreen
                const active = stage === currentScreen
                return (
                  <div
                    key={stage}
                    className={`${"h-1 w-7 rounded-full bg-[var(--border2)] transition-[background-color,box-shadow]"} ${done ? "bg-[var(--green)]" : ""} ${active ? "bg-[var(--cyan)] shadow-[0_0_8px_var(--cyan)]" : ""}`}
                  />
                )
              })}
            </div>
          </div>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/guidebooks/agentic-engineering"
              className="inline-flex items-center justify-center rounded-lg border border-[var(--border2)] px-5 py-2.5 text-sm font-semibold text-[var(--muted2)] transition-[border-color,color] hover:border-[var(--cyan)] hover:text-[var(--cyan)]"
            >
              Back To Guidebook
            </Link>
          </div>
        </header>

        <div
          className={
            "grid items-start gap-6 lg:grid-cols-[290px_minmax(0,1fr)]"
          }
        >
          <aside className={"lg:sticky lg:top-[84px]"}>
            <div
              className={
                "overflow-hidden rounded-2xl border border-[var(--border2)] bg-[var(--bg2)] px-0 py-6"
              }
            >
              <div
                className={
                  "px-[22px] font-mono text-[11px] tracking-[2px] text-[var(--cyan)] uppercase"
                }
              >
                Workflow Stages
              </div>
              <p
                className={
                  "px-[22px] pt-[10px] pb-[18px] text-[13px] leading-6 text-[var(--muted2)]"
                }
              >
                The main path tracks the core methodology. Sub-items handle
                detours, edge cases, and advanced situations.
              </p>
              <div className={"flex flex-col"}>
                {STAGES.map((stage, index) => {
                  const isDone =
                    visitedStages.has(stage.id) && stage.id !== currentScreen
                  const isActive = stage.id === currentScreen
                  return (
                    <button
                      key={stage.id}
                      type="button"
                      className={`${"flex w-full items-center gap-3 border-l-2 border-transparent bg-transparent px-5 py-2.5 text-left transition-[background-color,border-color] hover:bg-white/3 dark:hover:bg-white/3"} ${isDone ? "" : ""} ${isActive ? "border-l-[var(--cyan)] bg-[var(--cyanDim)]" : ""}`}
                      style={stage.sub ? { paddingLeft: 36 } : undefined}
                      onClick={() => go(stage.id)}
                    >
                      <span
                        className={cn(
                          "flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-[var(--border2)] font-mono text-[10px] text-[var(--muted)]",
                          isDone &&
                            "border-[var(--green)] bg-[var(--green)] text-black",
                          isActive && "border-[var(--cyan)] text-[var(--cyan)]"
                        )}
                      >
                        {isDone ? "✓" : index + 1}
                      </span>
                      <span
                        className={cn(
                          "text-[13px] leading-[1.35] text-[var(--muted2)]",
                          isActive && "font-semibold text-[var(--text)]"
                        )}
                      >
                        {stage.label}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>
          </aside>

          <main className={"min-w-0"}>
            <div
              className={
                "rounded-2xl border border-[var(--border2)] bg-[var(--bg2)] p-[18px] md:p-8"
              }
            >
              {renderScreen()}
            </div>
          </main>
        </div>
      </div>
    </div>
  )
}
