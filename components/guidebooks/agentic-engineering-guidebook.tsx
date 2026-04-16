"use client"

import * as React from "react"
import Link from "next/link"
import { Moon, SunMedium } from "lucide-react"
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
        className={cn(
          "inline-flex h-[26px] w-[30px] items-center justify-center rounded-full bg-transparent text-[var(--muted)]",
          activeTheme === "dark" &&
            "bg-[var(--bg)] text-[var(--text)] shadow-[0_1px_4px_rgba(0,0,0,0.2)]"
        )}
        onClick={() => setTheme("dark")}
      >
        <Moon className={"h-3.5 w-3.5 stroke-[1.8]"} />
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
        <SunMedium className={"h-3.5 w-3.5 stroke-[1.8]"} />
      </button>
    </div>
  )
}

export function AgenticEngineeringGuidebook() {
  return (
    <div
      className={cn(
        "relative isolate min-h-screen overflow-x-hidden bg-[var(--bg)] font-sans text-base leading-[1.7] text-[var(--text)]",
        "[--amber:#b87209] [--amberBorder:rgb(184_114_9_/_0.25)] [--amberDim:rgb(184_114_9_/_0.07)] [--bg2:#f2f0ea] [--bg3:#e8e5dc] [--bg:#faf9f5] [--border2:#c2bfb4] [--border:#d8d5cc] [--cyan:#009981] [--cyanBorder:rgb(0_153_129_/_0.25)] [--cyanDim:rgb(0_153_129_/_0.08)] [--muted2:#55534c] [--muted:#8a887e] [--navBg:rgb(250_249_245_/_0.92)] [--purple:#6d40e0] [--purpleBorder:rgb(109_64_224_/_0.25)] [--purpleDim:rgb(109_64_224_/_0.08)] [--red:#d63050] [--redBorder:rgb(214_48_80_/_0.20)] [--redDim:rgb(214_48_80_/_0.07)] [--text:#1a1917]",
        "dark:[--amber:#f5a623] dark:[--amberBorder:rgb(245_166_35_/_0.25)] dark:[--amberDim:rgb(245_166_35_/_0.09)] dark:[--bg2:#111113] dark:[--bg3:#18181c] dark:[--bg:#0a0a0b] dark:[--border2:#2e2e34] dark:[--border:#222226] dark:[--cyan:#00e5c8] dark:[--cyanBorder:rgb(0_229_200_/_0.28)] dark:[--cyanDim:rgb(0_229_200_/_0.12)] dark:[--muted2:#9998a8] dark:[--muted:#6b6a75] dark:[--navBg:rgb(10_10_11_/_0.88)] dark:[--purple:#a78bfa] dark:[--purpleBorder:rgb(167_139_250_/_0.25)] dark:[--purpleDim:rgb(167_139_250_/_0.10)] dark:[--red:#ff4d6a] dark:[--redBorder:rgb(255_77_106_/_0.22)] dark:[--redDim:rgb(255_77_106_/_0.08)] dark:[--text:#f0efe8]",
        "before:pointer-events-none before:fixed before:inset-0 before:z-0 before:bg-[linear-gradient(var(--border)_1px,transparent_1px),linear-gradient(90deg,var(--border)_1px,transparent_1px)] before:bg-[size:48px_48px] before:opacity-[0.3] dark:before:opacity-[0.18]"
      )}
    >
      {/* ── NAV ── */}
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
          sm.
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
          <span className={"text-[var(--muted2)]"}>Agentic Engineering</span>
        </div>
        <div className={"flex items-center gap-3"}>
          <ThemeToggle />
        </div>
      </nav>

      {/* ── CONTENT ── */}
      <div className={"relative z-1 mx-auto max-w-[860px] px-6"}>
        {/* HERO */}
        <div
          className={
            "relative pt-[100px] pb-[60px] text-center after:pointer-events-none after:absolute after:top-1/2 after:left-1/2 after:h-[300px] after:w-[600px] after:-translate-x-1/2 after:-translate-y-1/2 after:bg-[radial-gradient(ellipse,rgba(0,229,200,0.06)_0%,transparent_70%)] after:content-['']"
          }
        >
          <div
            className={
              "mb-7 inline-block rounded-full border border-[var(--cyanBorder)] px-4 py-1.5 font-mono text-[11px] tracking-[3px] text-[var(--cyan)] uppercase"
            }
          >
            ✦ The Complete Playbook
          </div>
          <h1
            className={
              "mb-5 font-sans text-[clamp(38px,6vw,68px)] leading-[1.05] font-extrabold tracking-[-2px] [&_span]:text-[var(--cyan)]"
            }
          >
            The <span>Agentic</span>
            <br />
            Engineering Guidebook
          </h1>
          <p
            className={
              "mx-auto mb-10 max-w-[540px] text-lg leading-[1.6] font-light text-[var(--muted2)]"
            }
          >
            How to build any app — fast — by acting as the architect and letting
            AI agents do all the work. Based on Peter Steinberger&apos;s
            methodology.
          </p>
          <div className={"flex flex-wrap items-center justify-center gap-6"}>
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
              Simple enough for beginners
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
              Powerful enough for enterprise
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
              Any app. Any size.
            </div>
          </div>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/guidebooks/agentic-engineering/copilot"
              className="inline-flex items-center justify-center rounded-lg bg-[var(--cyan)] px-5 py-2.5 text-sm font-semibold text-[#06251f] transition-transform hover:-translate-y-0.5"
            >
              Open Interactive Co-Pilot
            </Link>
            <span className="font-mono text-xs text-[var(--muted)]">
              Companion flow for the guidebook
            </span>
          </div>
        </div>

        {/* PHILOSOPHY */}
        <div
          className={
            "relative z-1 mb-12 overflow-hidden rounded-2xl border border-[var(--border2)] bg-[var(--bg2)] p-9 before:pointer-events-none before:absolute before:top-[-20px] before:right-5 before:font-display before:text-[160px] before:leading-none before:text-[var(--cyan)] before:opacity-[0.06] before:content-['“']"
          }
        >
          <p
            className={
              "mb-3 text-xl leading-[1.6] font-light text-[var(--text)] italic"
            }
          >
            &ldquo;Don&apos;t write the code. Design the system. Let the agents
            cook — and learn to empathise with them.&rdquo;
          </p>
          <cite className={"block font-mono text-xs text-[var(--cyan)]"}>
            — Peter Steinberger, Creator of OpenClaw / Clawbot
          </cite>
        </div>

        {/* ══════════════════════════════════════
            CHAPTER 0 — THE GOLDEN MINDSET SHIFT
        ═══════════════════════════════════════ */}
        <div
          className={
            "relative z-1 mb-16 max-w-full overflow-x-hidden [&_code]:max-w-full [&_p]:max-w-full [&_p]:break-words [&_span]:max-w-full"
          }
        >
          <div
            className={
              "mb-3 flex items-center gap-2.5 font-mono text-[11px] tracking-[3px] text-[var(--cyan)] uppercase after:h-px after:flex-1 after:bg-[var(--border2)] after:content-['']"
            }
          >
            Chapter 0
          </div>
          <h2
            className={
              "mb-4 font-display text-[clamp(24px,3vw,36px)] leading-[1.2] tracking-[-1px]"
            }
          >
            The One Big Mindset Shift
          </h2>
          <p className={"mb-8 max-w-[620px] text-base text-[var(--muted2)]"}>
            Before you write a single line of code or give a single prompt, you
            need to understand one fundamental change in how you think about
            your role.
          </p>

          <div
            className={
              "mb-6 grid grid-cols-1 gap-4 md:grid-cols-[repeat(auto-fit,minmax(260px,1fr))]"
            }
          >
            <div
              className={
                "rounded-xl border border-[var(--border)] bg-[var(--bg2)] p-6 transition-colors hover:border-[var(--border2)] [&_h3]:mb-2 [&_h3]:text-base [&_h3]:font-bold [&_p]:m-0 [&_p]:text-sm [&_p]:leading-[1.6] [&_p]:text-[var(--muted2)]"
              }
            >
              <span className={"mb-3 block text-[28px]"}>❌</span>
              <h3>Old Way: You are the Coder</h3>
              <p>
                You write code line by line. You debug by clicking. You read
                every PR. You do the boring &ldquo;plumbing.&rdquo;
              </p>
            </div>
            <div
              className={
                "rounded-xl border border-[var(--border)] bg-[var(--bg2)] p-6 transition-colors hover:border-[var(--border2)] [&_h3]:mb-2 [&_h3]:text-base [&_h3]:font-bold [&_p]:m-0 [&_p]:text-sm [&_p]:leading-[1.6] [&_p]:text-[var(--muted2)]"
              }
            >
              <span className={"mb-3 block text-[28px]"}>✅</span>
              <h3>New Way: You are the Architect</h3>
              <p>
                You give high-level instructions. You point agents to reference
                code. You hold the big picture in your head — agents handle
                everything else.
              </p>
            </div>
          </div>

          <div
            className={cn(
              "my-5 flex items-start gap-4 rounded-[10px] p-5 md:p-6",
              "border border-[var(--amberBorder)] bg-[var(--amberDim)]"
            )}
          >
            <div className={"mt-px shrink-0 text-xl"}>🎹</div>
            <div className={"flex-1"}>
              <div className={"mb-1.5 text-sm font-bold"}>
                The Piano Analogy
              </div>
              <p>
                Learning agentic engineering is like learning piano. You
                don&apos;t sit down day one and play a concert. If you hit a bad
                chord and say &ldquo;this piano is trash&rdquo; — that&apos;s
                the agentic trap. Practice the skill. The speed comes later.
              </p>
            </div>
          </div>
        </div>

        <div
          className={
            "relative z-1 my-12 h-px bg-[linear-gradient(90deg,transparent,var(--border2),transparent)]"
          }
        />

        {/* ══════════════════════════════════════
            CHAPTER 1 — SETUP
        ═══════════════════════════════════════ */}
        <div className={"relative z-1 mb-16"}>
          <div
            className={
              "mb-3 flex items-center gap-2.5 font-mono text-[11px] tracking-[3px] text-[var(--cyan)] uppercase after:h-px after:flex-1 after:bg-[var(--border2)] after:content-['']"
            }
          >
            Chapter 1
          </div>
          <h2
            className={
              "mb-4 font-display text-[clamp(24px,3vw,36px)] leading-[1.2] tracking-[-1px]"
            }
          >
            Your Setup: Hardware &amp; Workspace
          </h2>
          <p className={"mb-8 max-w-[620px] text-base text-[var(--muted2)]"}>
            You don&apos;t need anything fancy. Just maximize your ability to
            run multiple agents at once.
          </p>

          <div
            className={
              "mb-6 grid grid-cols-1 gap-4 md:grid-cols-[repeat(auto-fit,minmax(260px,1fr))]"
            }
          >
            <div
              className={
                "rounded-xl border border-[var(--border)] bg-[var(--bg2)] p-6 transition-colors hover:border-[var(--border2)] [&_h3]:mb-2 [&_h3]:text-base [&_h3]:font-bold [&_p]:m-0 [&_p]:text-sm [&_p]:leading-[1.6] [&_p]:text-[var(--muted2)]"
              }
            >
              <span className={"mb-3 block text-[28px]"}>🖥️</span>
              <h3>Two Monitors (or More)</h3>
              <p>
                The goal is to fit as many open terminal windows side-by-side as
                possible. More screen = more parallel agents = faster building.
              </p>
            </div>
            <div
              className={
                "rounded-xl border border-[var(--border)] bg-[var(--bg2)] p-6 transition-colors hover:border-[var(--border2)] [&_h3]:mb-2 [&_h3]:text-base [&_h3]:font-bold [&_p]:m-0 [&_p]:text-sm [&_p]:leading-[1.6] [&_p]:text-[var(--muted2)]"
              }
            >
              <span className={"mb-3 block text-[28px]"}>⌨️</span>
              <h3>Ditch the IDE</h3>
              <p>
                Your terminal IS your workspace. You only open an IDE
                occasionally — to review code for security before merging.
                Everything else happens in the terminal.
              </p>
            </div>
            <div
              className={
                "rounded-xl border border-[var(--border)] bg-[var(--bg2)] p-6 transition-colors hover:border-[var(--border2)] [&_h3]:mb-2 [&_h3]:text-base [&_h3]:font-bold [&_p]:m-0 [&_p]:text-sm [&_p]:leading-[1.6] [&_p]:text-[var(--muted2)]"
              }
            >
              <span className={"mb-3 block text-[28px]"}>🎙️</span>
              <h3>Voice Dictation</h3>
              <p>
                Set up push-to-talk voice input. Talking to agents is 5× faster
                than typing prompts. Treat them like a walkie-talkie
                conversation, not a search box.
              </p>
            </div>
            <div
              className={
                "rounded-xl border border-[var(--border)] bg-[var(--bg2)] p-6 transition-colors hover:border-[var(--border2)] [&_h3]:mb-2 [&_h3]:text-base [&_h3]:font-bold [&_p]:m-0 [&_p]:text-sm [&_p]:leading-[1.6] [&_p]:text-[var(--muted2)]"
              }
            >
              <span className={"mb-3 block text-[28px]"}>🔄</span>
              <h3>4–10 Parallel Terminals</h3>
              <p>
                Open multiple Claude Code sessions at the same time. Each agent
                works on a different task. You context-switch between them like
                a chef managing multiple pots.
              </p>
            </div>
            <div
              className={
                "rounded-xl border border-[var(--border)] bg-[var(--bg2)] p-6 transition-colors hover:border-[var(--border2)] [&_h3]:mb-2 [&_h3]:text-base [&_h3]:font-bold [&_p]:m-0 [&_p]:text-sm [&_p]:leading-[1.6] [&_p]:text-[var(--muted2)]"
              }
            >
              <span className={"mb-3 block text-[28px]"}>🔓</span>
              <h3>Unchained Permissions</h3>
              <p>
                If you have to click &ldquo;Yes&rdquo; for every bash command,
                it&apos;s a &ldquo;Windows Vista prompt.&rdquo; Launch Claude
                Code with <code>--dangerously-skip-permissions</code> so agents
                can execute their loop autonomously.
              </p>
            </div>
          </div>
        </div>

        <div
          className={
            "relative z-1 my-12 h-px bg-[linear-gradient(90deg,transparent,var(--border2),transparent)]"
          }
        />

        {/* ══════════════════════════════════════
            CHAPTER 2 — THE FULL WORKFLOW
        ═══════════════════════════════════════ */}
        <div className={"relative z-1 mb-16"}>
          <div
            className={
              "mb-3 flex items-center gap-2.5 font-mono text-[11px] tracking-[3px] text-[var(--cyan)] uppercase after:h-px after:flex-1 after:bg-[var(--border2)] after:content-['']"
            }
          >
            Chapter 2
          </div>
          <h2
            className={
              "mb-4 font-display text-[clamp(24px,3vw,36px)] leading-[1.2] tracking-[-1px]"
            }
          >
            The Complete Step-by-Step Workflow
          </h2>
          <p className={"mb-8 max-w-[620px] text-base text-[var(--muted2)]"}>
            Follow these steps in order for every feature — small or
            enterprise-level. Never skip steps. Never jump ahead.
          </p>

          <div className={"flex flex-col"}>
            {/* STEP 1 */}
            <div className={"grid grid-cols-[40px_1fr] gap-x-4 sm:grid-cols-[56px_1fr] sm:gap-x-6"}>
              <div className={"flex flex-col items-center"}>
                <div
                  className={
                    "z-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--border2)] bg-[var(--bg3)] font-mono text-xs font-medium text-[var(--cyan)] sm:h-12 sm:w-12 sm:text-[13px]"
                  }
                >
                  01
                </div>
                <div
                  className={"my-1 min-h-4 w-px flex-1 bg-[var(--border)] sm:min-h-6"}
                />
              </div>
              <div
                className={
                  "pb-10 [&_code]:rounded [&_code]:bg-[var(--amberDim)] [&_code]:px-1.5 [&_code]:py-px [&_code]:font-mono [&_code]:text-[0.88em] [&_code]:text-[var(--amber)] [&_h3]:mb-2.5 [&_h3]:pt-2.5 [&_h3]:text-xl [&_h3]:leading-[1.3] [&_h3]:font-bold [&_p]:mb-4 [&_p]:text-[15px] [&_p]:leading-[1.65] [&_p]:text-[var(--muted2)] [&_strong]:font-semibold [&_strong]:text-[var(--text)]"
                }
              >
                <h3>Discuss the Architecture First — Don&apos;t Build Yet</h3>
                <p>
                  Before any code is written, have a conversation with your
                  agent about the architecture. Ask it to give you options.
                  Argue. Question. Only say &ldquo;build&rdquo; when you both
                  agree.
                </p>
                <div
                  className={
                    "my-4 rounded-lg border border-l-[3px] border-[var(--border2)] border-l-[var(--cyan)] bg-[var(--bg)] px-5 py-[18px] [&_code]:text-[var(--amber)] [&_p]:m-0 [&_p]:font-mono [&_p]:text-[13px] [&_p]:leading-[1.7] [&_p]:text-[var(--muted2)] [&_p+P]:mt-2"
                  }
                >
                  <span
                    className={
                      "mb-2.5 block font-mono text-[10px] tracking-[2px] text-[var(--cyan)] uppercase"
                    }
                  >
                    → Your Prompt to Agent
                  </span>
                  <p>
                    &ldquo;We are going to build [your feature]. Do NOT write
                    any code yet. Discuss the architecture with me. Give me
                    options, and explain the upsides and downsides of each
                    one.&rdquo;
                  </p>
                </div>
                <p>
                  Use trigger words like <strong>&ldquo;discuss&rdquo;</strong>{" "}
                  or <strong>&ldquo;give me options&rdquo;</strong> to prevent
                  the agent from writing code prematurely. When you agree on a
                  plan, say: <strong>&ldquo;Agreed. Build it.&rdquo;</strong>
                </p>
                <div
                  className={cn(
                    "my-5 flex items-start gap-4 rounded-[10px] p-5 md:p-6",
                    "border border-[var(--cyanBorder)] bg-[var(--cyanDim)]"
                  )}
                >
                  <div className={"mt-px shrink-0 text-xl"}>💡</div>
                  <div className={"flex-1"}>
                    <div className={"mb-1.5 text-sm font-bold"}>
                      For Big Features
                    </div>
                    <p>
                      Reject PRDs and heavy specs upfront. You cannot know
                      everything before building. Architecture reveals itself
                      during development. Embrace iteration — it&apos;s not a
                      bug, it&apos;s the method.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* STEP 2 */}
            <div className={"grid grid-cols-[40px_1fr] gap-x-4 sm:grid-cols-[56px_1fr] sm:gap-x-6"}>
              <div className={"flex flex-col items-center"}>
                <div
                  className={
                    "z-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--border2)] bg-[var(--bg3)] font-mono text-xs font-medium text-[var(--cyan)] sm:h-12 sm:w-12 sm:text-[13px]"
                  }
                >
                  02
                </div>
                <div
                  className={"my-1 min-h-4 w-px flex-1 bg-[var(--border)] sm:min-h-6"}
                />
              </div>
              <div
                className={
                  "pb-10 [&_code]:rounded [&_code]:bg-[var(--amberDim)] [&_code]:px-1.5 [&_code]:py-px [&_code]:font-mono [&_code]:text-[0.88em] [&_code]:text-[var(--amber)] [&_h3]:mb-2.5 [&_h3]:pt-2.5 [&_h3]:text-xl [&_h3]:leading-[1.3] [&_h3]:font-bold [&_p]:mb-4 [&_p]:text-[15px] [&_p]:leading-[1.65] [&_p]:text-[var(--muted2)] [&_strong]:font-semibold [&_strong]:text-[var(--text)]"
                }
              >
                <h3>Build Core Logic as a CLI First — No UI Yet</h3>
                <p>
                  This is the most important rule. Build the entire brain of
                  your app (all its logic: add, delete, save, fetch, etc.) as a
                  terminal command first. Zero visual interface.
                </p>
                <div
                  className={
                    "my-4 rounded-lg border border-l-[3px] border-[var(--border2)] border-l-[var(--cyan)] bg-[var(--bg)] px-5 py-[18px] [&_code]:text-[var(--amber)] [&_p]:m-0 [&_p]:font-mono [&_p]:text-[13px] [&_p]:leading-[1.7] [&_p]:text-[var(--muted2)] [&_p+P]:mt-2"
                  }
                >
                  <span
                    className={
                      "mb-2.5 block font-mono text-[10px] tracking-[2px] text-[var(--cyan)] uppercase"
                    }
                  >
                    → Your Prompt to Agent
                  </span>
                  <p>
                    &ldquo;Build the core logic for [your app] — add, list,
                    edit, delete. Make it work entirely as a CLI tool using{" "}
                    <span
                      className={cn(
                        "mx-0.5 inline-block rounded px-2 py-0.5 font-mono text-[11px] whitespace-nowrap",
                        "border border-[rgb(49_120_198_/_0.30)] bg-[rgb(49_120_198_/_0.15)] text-[#6ca9de]"
                      )}
                    >
                      TypeScript + Bun
                    </span>
                    . Save data to a local file. Do NOT build any web or mobile
                    UI yet.&rdquo;
                  </p>
                </div>
                <div
                  className={cn(
                    "my-5 flex items-start gap-4 rounded-[10px] p-5 md:p-6",
                    "border border-[var(--redBorder)] bg-[var(--redDim)]"
                  )}
                >
                  <div className={"mt-px shrink-0 text-xl"}>⚠️</div>
                  <div className={"flex-1"}>
                    <div className={"mb-1.5 text-sm font-bold"}>
                      Why CLI First?
                    </div>
                    <p>
                      AI agents cannot &ldquo;click around&rdquo; a browser or
                      mobile UI. Testing through a visual interface is painfully
                      slow. A CLI lets the agent test and fix its own code
                      instantly, in the terminal, with no human help.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* STEP 3 */}
            <div className={"grid grid-cols-[40px_1fr] gap-x-4 sm:grid-cols-[56px_1fr] sm:gap-x-6"}>
              <div className={"flex flex-col items-center"}>
                <div
                  className={
                    "z-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--border2)] bg-[var(--bg3)] font-mono text-xs font-medium text-[var(--cyan)] sm:h-12 sm:w-12 sm:text-[13px]"
                  }
                >
                  03
                </div>
                <div
                  className={"my-1 min-h-4 w-px flex-1 bg-[var(--border)] sm:min-h-6"}
                />
              </div>
              <div
                className={
                  "pb-10 [&_code]:rounded [&_code]:bg-[var(--amberDim)] [&_code]:px-1.5 [&_code]:py-px [&_code]:font-mono [&_code]:text-[0.88em] [&_code]:text-[var(--amber)] [&_h3]:mb-2.5 [&_h3]:pt-2.5 [&_h3]:text-xl [&_h3]:leading-[1.3] [&_h3]:font-bold [&_p]:mb-4 [&_p]:text-[15px] [&_p]:leading-[1.65] [&_p]:text-[var(--muted2)] [&_strong]:font-semibold [&_strong]:text-[var(--text)]"
                }
              >
                <h3>
                  Create the &ldquo;Gate&rdquo; Script — Your Automated Wall
                </h3>
                <p>
                  Create a single command (<code>gate.sh</code>) the agent runs
                  to automatically check all its work before anything is
                  considered done. This is your local CI. No GitHub needed.
                </p>
                <div
                  className={
                    "my-4 rounded-lg border border-l-[3px] border-[var(--border2)] border-l-[var(--cyan)] bg-[var(--bg)] px-5 py-[18px] [&_code]:text-[var(--amber)] [&_p]:m-0 [&_p]:font-mono [&_p]:text-[13px] [&_p]:leading-[1.7] [&_p]:text-[var(--muted2)] [&_p+P]:mt-2"
                  }
                >
                  <span
                    className={
                      "mb-2.5 block font-mono text-[10px] tracking-[2px] text-[var(--cyan)] uppercase"
                    }
                  >
                    → Your Prompt to Agent
                  </span>
                  <p>
                    &ldquo;Create a Bash script called gate.sh that
                    automatically: (1) lints the TypeScript code, (2) builds it,
                    (3) runs all unit tests against the CLI commands. Output
                    clear pass/fail results to the terminal.&rdquo;
                  </p>
                </div>
                <div
                  className={
                    "my-6 overflow-x-auto rounded-xl border border-[var(--border2)] [&_table]:w-full [&_table]:border-collapse [&_tbody_tr:hover_td]:bg-white/2 [&_td]:border-b [&_td]:border-[var(--border)] [&_td]:px-5 [&_td]:py-3.5 [&_td]:align-top [&_td]:text-sm [&_td]:leading-[1.6] [&_td]:text-[var(--muted2)] [&_td:first-child]:font-mono [&_td:first-child]:text-[13px] [&_td:first-child]:text-[var(--amber)] [&_th]:border-b [&_th]:border-[var(--border2)] [&_th]:px-5 [&_th]:py-3.5 [&_th]:text-left [&_th]:font-mono [&_th]:text-[11px] [&_th]:tracking-[2px] [&_th]:text-[var(--muted)] [&_th]:uppercase [&_thead]:bg-[var(--bg3)] [&_tr:last-child_td]:border-b-0"
                  }
                >
                  <table>
                    <thead>
                      <tr>
                        <th>What gate.sh checks</th>
                        <th>Why it matters</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td>Lint</td>
                        <td>
                          Catches code style errors and obvious bugs before
                          running
                        </td>
                      </tr>
                      <tr>
                        <td>Build / Compile</td>
                        <td>
                          Confirms the code actually compiles without errors
                        </td>
                      </tr>
                      <tr>
                        <td>Unit Tests</td>
                        <td>
                          Proves the logic works as expected for all scenarios
                        </td>
                      </tr>
                      <tr>
                        <td>Docker spin-up (complex apps)</td>
                        <td>
                          Tests real infrastructure with real API keys in
                          isolation
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* STEP 4 */}
            <div className={"grid grid-cols-[40px_1fr] gap-x-4 sm:grid-cols-[56px_1fr] sm:gap-x-6"}>
              <div className={"flex flex-col items-center"}>
                <div
                  className={
                    "z-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--border2)] bg-[var(--bg3)] font-mono text-xs font-medium text-[var(--cyan)] sm:h-12 sm:w-12 sm:text-[13px]"
                  }
                >
                  04
                </div>
                <div
                  className={"my-1 min-h-4 w-px flex-1 bg-[var(--border)] sm:min-h-6"}
                />
              </div>
              <div
                className={
                  "pb-10 [&_code]:rounded [&_code]:bg-[var(--amberDim)] [&_code]:px-1.5 [&_code]:py-px [&_code]:font-mono [&_code]:text-[0.88em] [&_code]:text-[var(--amber)] [&_h3]:mb-2.5 [&_h3]:pt-2.5 [&_h3]:text-xl [&_h3]:leading-[1.3] [&_h3]:font-bold [&_p]:mb-4 [&_p]:text-[15px] [&_p]:leading-[1.65] [&_p]:text-[var(--muted2)] [&_strong]:font-semibold [&_strong]:text-[var(--text)]"
                }
              >
                <h3>Run the Gate — Close the Loop</h3>
                <p>
                  Now tell the agent to run its own gate script. This is the
                  &ldquo;execution loop.&rdquo; If it fails, the agent reads the
                  terminal error and fixes it. You never touch the code
                  manually.
                </p>
                <div
                  className={
                    "my-4 rounded-lg border border-l-[3px] border-[var(--border2)] border-l-[var(--cyan)] bg-[var(--bg)] px-5 py-[18px] [&_code]:text-[var(--amber)] [&_p]:m-0 [&_p]:font-mono [&_p]:text-[13px] [&_p]:leading-[1.7] [&_p]:text-[var(--muted2)] [&_p+P]:mt-2"
                  }
                >
                  <span
                    className={
                      "mb-2.5 block font-mono text-[10px] tracking-[2px] text-[var(--cyan)] uppercase"
                    }
                  >
                    → Your Action + Prompt
                  </span>
                  <p>
                    Tell agent: &ldquo;Run ./gate.sh now.&rdquo;
                    <br />
                    <br />
                    If it fails → &ldquo;Read the terminal output, find the
                    error, fix the TypeScript code, and run gate.sh again.
                    Repeat until all checks pass.&rdquo;
                  </p>
                </div>
                <div
                  className={cn(
                    "my-5 flex items-start gap-4 rounded-[10px] p-5 md:p-6",
                    "border border-[var(--cyanBorder)] bg-[var(--cyanDim)]"
                  )}
                >
                  <div className={"mt-px shrink-0 text-xl"}>👻</div>
                  <div className={"flex-1"}>
                    <div className={"mb-1.5 text-sm font-bold"}>
                      Pro-Tip: Background Compilation
                    </div>
                    <p>
                      Waiting for the agent to remember to re-compile slows down
                      the loop. Use an invisible file-watcher (like{" "}
                      <strong>Poltergeist</strong>) to auto-build your code on
                      save. The agent gets instant terminal feedback.
                    </p>
                  </div>
                </div>
                <div
                  className={cn(
                    "my-5 flex items-start gap-4 rounded-[10px] p-5 md:p-6",
                    "border border-[var(--redBorder)] bg-[var(--redDim)]"
                  )}
                >
                  <div className={"mt-px shrink-0 text-xl"}>🚫</div>
                  <div className={"flex-1"}>
                    <div className={"mb-1.5 text-sm font-bold"}>
                      NEVER Revert Code
                    </div>
                    <p>
                      If the agent writes bad code — do NOT roll back. Reverting
                      wastes time. Instead, paste the error back to the agent
                      and keep moving forward. The only direction is forward.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* STEP 5 */}
            <div className={"grid grid-cols-[40px_1fr] gap-x-4 sm:grid-cols-[56px_1fr] sm:gap-x-6"}>
              <div className={"flex flex-col items-center"}>
                <div
                  className={
                    "z-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--border2)] bg-[var(--bg3)] font-mono text-xs font-medium text-[var(--cyan)] sm:h-12 sm:w-12 sm:text-[13px]"
                  }
                >
                  05
                </div>
                <div
                  className={"my-1 min-h-4 w-px flex-1 bg-[var(--border)] sm:min-h-6"}
                />
              </div>
              <div
                className={
                  "pb-10 [&_code]:rounded [&_code]:bg-[var(--amberDim)] [&_code]:px-1.5 [&_code]:py-px [&_code]:font-mono [&_code]:text-[0.88em] [&_code]:text-[var(--amber)] [&_h3]:mb-2.5 [&_h3]:pt-2.5 [&_h3]:text-xl [&_h3]:leading-[1.3] [&_h3]:font-bold [&_p]:mb-4 [&_p]:text-[15px] [&_p]:leading-[1.65] [&_p]:text-[var(--muted2)] [&_strong]:font-semibold [&_strong]:text-[var(--text)]"
                }
              >
                <h3>Build the UI — Only After Gate Passes</h3>
                <p>
                  Once the gate passes cleanly, discuss the UI architecture and
                  then build it. Make the CLI a &ldquo;thin client&rdquo;
                  pointing to the backend — so the agent can still test via
                  terminal.
                </p>
                <div
                  className={
                    "my-4 rounded-lg border border-l-[3px] border-[var(--border2)] border-l-[var(--cyan)] bg-[var(--bg)] px-5 py-[18px] [&_code]:text-[var(--amber)] [&_p]:m-0 [&_p]:font-mono [&_p]:text-[13px] [&_p]:leading-[1.7] [&_p]:text-[var(--muted2)] [&_p+P]:mt-2"
                  }
                >
                  <span
                    className={
                      "mb-2.5 block font-mono text-[10px] tracking-[2px] text-[var(--cyan)] uppercase"
                    }
                  >
                    → Your Prompt to Agent
                  </span>
                  <p>
                    &ldquo;We&apos;re adding a React + TypeScript web UI on top
                    of our tested CLI core. Before writing code: discuss how to
                    weave this UI into the existing architecture. Should the CLI
                    become a thin client to the backend, or stay
                    file-based?&rdquo;
                  </p>
                </div>
                <p>
                  Once you agree, say:{" "}
                  <strong>&ldquo;Agreed. Build it.&rdquo;</strong>
                </p>
              </div>
            </div>

            {/* STEP 6 */}
            <div className={"grid grid-cols-[40px_1fr] gap-x-4 sm:grid-cols-[56px_1fr] sm:gap-x-6"}>
              <div className={"flex flex-col items-center"}>
                <div
                  className={
                    "z-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--border2)] bg-[var(--bg3)] font-mono text-xs font-medium text-[var(--cyan)] sm:h-12 sm:w-12 sm:text-[13px]"
                  }
                >
                  06
                </div>
                <div
                  className={"my-1 min-h-4 w-px flex-1 bg-[var(--border)] sm:min-h-6"}
                />
              </div>
              <div
                className={
                  "pb-10 [&_code]:rounded [&_code]:bg-[var(--amberDim)] [&_code]:px-1.5 [&_code]:py-px [&_code]:font-mono [&_code]:text-[0.88em] [&_code]:text-[var(--amber)] [&_h3]:mb-2.5 [&_h3]:pt-2.5 [&_h3]:text-xl [&_h3]:leading-[1.3] [&_h3]:font-bold [&_p]:mb-4 [&_p]:text-[15px] [&_p]:leading-[1.65] [&_p]:text-[var(--muted2)] [&_strong]:font-semibold [&_strong]:text-[var(--text)]"
                }
              >
                <h3>If UI Has an Error — Pull It Back to Terminal</h3>
                <p>
                  This is a critical detour you WILL encounter. Your tests
                  passed, but the web UI throws an error. Don&apos;t debug in
                  the browser. Pull the failing code path back into a CLI.
                </p>

                <div
                  className={
                    "relative z-1 my-7 max-w-full rounded-2xl border border-[var(--border2)] bg-[var(--bg2)] px-4 py-6 sm:px-7 sm:py-9"
                  }
                >
                  <div
                    className={
                      "mb-7 text-sm font-bold tracking-[2px] text-[var(--muted)] uppercase"
                    }
                  >
                    The UI Error Recovery Loop
                  </div>
                  <div className={"mb-3 flex flex-col items-stretch gap-2 sm:flex-row sm:flex-wrap sm:items-center"}>
                    <div
                      className={cn(
                        "w-full rounded-lg border border-[var(--border2)] bg-[var(--bg3)] px-4 py-2.5 font-mono text-[13px] text-[var(--text)] break-words sm:w-auto",
                        "border-[var(--redBorder)] text-[var(--red)]"
                      )}
                    >
                      Browser Error Found
                    </div>
                    <div className={"hidden text-lg text-[var(--muted)] sm:block"}>→</div>
                    <div
                      className={
                        "w-full rounded-lg border border-[var(--border2)] bg-[var(--bg3)] px-4 py-2.5 font-mono text-[13px] text-[var(--text)] break-words sm:w-auto"
                      }
                    >
                      Identify exact failing action
                    </div>
                    <div className={"hidden text-lg text-[var(--muted)] sm:block"}>→</div>
                    <div
                      className={cn(
                        "w-full rounded-lg border border-[var(--border2)] bg-[var(--bg3)] px-4 py-2.5 font-mono text-[13px] text-[var(--text)] break-words sm:w-auto",
                        "border-[var(--amberBorder)] text-[var(--amber)]"
                      )}
                    >
                      Update Debugging CLI to replicate it
                    </div>
                  </div>
                  <div
                    className={"mb-3 flex items-center justify-center gap-2 sm:justify-start"}
                  >
                    <div className={"text-lg text-[var(--muted)]"}>↓</div>
                  </div>
                  <div className={"mb-3 flex flex-col items-stretch gap-2 sm:flex-row sm:flex-wrap sm:items-center"}>
                    <div
                      className={
                        "w-full rounded-lg border border-[var(--border2)] bg-[var(--bg3)] px-4 py-2.5 font-mono text-[13px] text-[var(--text)] break-words sm:w-auto"
                      }
                    >
                      Agent runs CLI → reads crash log
                    </div>
                    <div className={"hidden text-lg text-[var(--muted)] sm:block"}>→</div>
                    <div
                      className={
                        "w-full rounded-lg border border-[var(--border2)] bg-[var(--bg3)] px-4 py-2.5 font-mono text-[13px] text-[var(--text)] break-words sm:w-auto"
                      }
                    >
                      Agent fixes backend logic
                    </div>
                    <div className={"hidden text-lg text-[var(--muted)] sm:block"}>→</div>
                    <div
                      className={cn(
                        "w-full rounded-lg border border-[var(--border2)] bg-[var(--bg3)] px-4 py-2.5 font-mono text-[13px] text-[var(--text)] break-words sm:w-auto",
                        "border-[var(--cyanBorder)] text-[var(--cyan)]"
                      )}
                    >
                      Run gate.sh again → back to browser
                    </div>
                  </div>
                </div>

                <div
                  className={
                    "my-4 rounded-lg border border-l-[3px] border-[var(--border2)] border-l-[var(--cyan)] bg-[var(--bg)] px-5 py-[18px] [&_code]:text-[var(--amber)] [&_p]:m-0 [&_p]:font-mono [&_p]:text-[13px] [&_p]:leading-[1.7] [&_p]:text-[var(--muted2)] [&_p+P]:mt-2"
                  }
                >
                  <span
                    className={
                      "mb-2.5 block font-mono text-[10px] tracking-[2px] text-[var(--cyan)] uppercase"
                    }
                  >
                    → Your Prompt to Agent
                  </span>
                  <p>
                    &ldquo;The web UI throws an error when [describe the
                    action]. Update the debugging CLI using Go to invoke the
                    exact same HTTP request/code path the web client uses, so
                    you can see and fix the error in the terminal.&rdquo;
                  </p>
                </div>
                <div
                  className={cn(
                    "my-5 flex items-start gap-4 rounded-[10px] p-5 md:p-6",
                    "border border-[var(--cyanBorder)] bg-[var(--cyanDim)]"
                  )}
                >
                  <div className={"mt-px shrink-0 text-xl"}>🔁</div>
                  <div className={"flex-1"}>
                    <div className={"mb-1.5 text-sm font-bold"}>
                      When to Create a Debugging CLI
                    </div>
                    <p>
                      Only create/update a debugging CLI{" "}
                      <strong>reactively</strong> — when you hit an error in a
                      visual interface (browser, mobile app) that the agent
                      cannot test easily. It is not a permanent fixture you
                      always build upfront.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* STEP 7 */}
            <div className={"grid grid-cols-[40px_1fr] gap-x-4 sm:grid-cols-[56px_1fr] sm:gap-x-6"}>
              <div className={"flex flex-col items-center"}>
                <div
                  className={
                    "z-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--border2)] bg-[var(--bg3)] font-mono text-xs font-medium text-[var(--cyan)] sm:h-12 sm:w-12 sm:text-[13px]"
                  }
                >
                  07
                </div>
                <div
                  className={"my-1 min-h-4 w-px flex-1 bg-[var(--border)] sm:min-h-6"}
                />
              </div>
              <div
                className={
                  "pb-10 [&_code]:rounded [&_code]:bg-[var(--amberDim)] [&_code]:px-1.5 [&_code]:py-px [&_code]:font-mono [&_code]:text-[0.88em] [&_code]:text-[var(--amber)] [&_h3]:mb-2.5 [&_h3]:pt-2.5 [&_h3]:text-xl [&_h3]:leading-[1.3] [&_h3]:font-bold [&_p]:mb-4 [&_p]:text-[15px] [&_p]:leading-[1.65] [&_p]:text-[var(--muted2)] [&_strong]:font-semibold [&_strong]:text-[var(--text)]"
                }
              >
                <h3>Auto-Generate Documentation — Right After Building</h3>
                <p>
                  The moment the agent finishes building, its memory is full of
                  context about how the feature works. That&apos;s the perfect
                  time to generate docs. Never later.
                </p>
                <div
                  className={
                    "my-4 rounded-lg border border-l-[3px] border-[var(--border2)] border-l-[var(--cyan)] bg-[var(--bg)] px-5 py-[18px] [&_code]:text-[var(--amber)] [&_p]:m-0 [&_p]:font-mono [&_p]:text-[13px] [&_p]:leading-[1.7] [&_p]:text-[var(--muted2)] [&_p+P]:mt-2"
                  }
                >
                  <span
                    className={
                      "mb-2.5 block font-mono text-[10px] tracking-[2px] text-[var(--cyan)] uppercase"
                    }
                  >
                    → Your Prompt to Agent
                  </span>
                  <p>
                    &ldquo;Now that you just finished building, your context is
                    full. Write the documentation for this feature in a Markdown
                    (.md) file. What filename and folder would you pick for
                    it?&rdquo;
                  </p>
                </div>
              </div>
            </div>

            {/* STEP 8 */}
            <div className={"grid grid-cols-[40px_1fr] gap-x-4 sm:grid-cols-[56px_1fr] sm:gap-x-6"}>
              <div className={"flex flex-col items-center"}>
                <div
                  className={
                    "z-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--border2)] bg-[var(--bg3)] font-mono text-xs font-medium text-[var(--cyan)] sm:h-12 sm:w-12 sm:text-[13px]"
                  }
                >
                  08
                </div>
                <div
                  className={"my-1 min-h-4 w-px flex-1 bg-[var(--border)] sm:min-h-6"}
                />
              </div>
              <div
                className={
                  "pb-10 [&_code]:rounded [&_code]:bg-[var(--amberDim)] [&_code]:px-1.5 [&_code]:py-px [&_code]:font-mono [&_code]:text-[0.88em] [&_code]:text-[var(--amber)] [&_h3]:mb-2.5 [&_h3]:pt-2.5 [&_h3]:text-xl [&_h3]:leading-[1.3] [&_h3]:font-bold [&_p]:mb-4 [&_p]:text-[15px] [&_p]:leading-[1.65] [&_p]:text-[var(--muted2)] [&_strong]:font-semibold [&_strong]:text-[var(--text)]"
                }
              >
                <h3>Ask the Agent to Critique Itself — Then Refactor</h3>
                <p>
                  Building always reveals architectural pain points. Ask the
                  agent what it would do differently. This is how you turn a
                  working feature into a great one.
                </p>
                <div
                  className={
                    "my-4 rounded-lg border border-l-[3px] border-[var(--border2)] border-l-[var(--cyan)] bg-[var(--bg)] px-5 py-[18px] [&_code]:text-[var(--amber)] [&_p]:m-0 [&_p]:font-mono [&_p]:text-[13px] [&_p]:leading-[1.7] [&_p]:text-[var(--muted2)] [&_p+P]:mt-2"
                  }
                >
                  <span
                    className={
                      "mb-2.5 block font-mono text-[10px] tracking-[2px] text-[var(--cyan)] uppercase"
                    }
                  >
                    → Your Prompt to Agent
                  </span>
                  <p>
                    &ldquo;Now that you&apos;ve built the whole thing — what
                    would you have done differently? What can we refactor to
                    make the architecture cleaner or more maintainable?&rdquo;
                  </p>
                </div>
                <p>
                  If it suggests a refactor you like, say{" "}
                  <strong>&ldquo;Do it.&rdquo;</strong> Then run{" "}
                  <code>gate.sh</code> again to confirm nothing broke.
                </p>
              </div>
            </div>
          </div>
        </div>

        <div
          className={
            "relative z-1 my-12 h-px bg-[linear-gradient(90deg,transparent,var(--border2),transparent)]"
          }
        />

        {/* ══════════════════════════════════════
            CHAPTER 3 — CLIs EXPLAINED
        ═══════════════════════════════════════ */}
        <div className={"relative z-1 mb-16"}>
          <div
            className={
              "mb-3 flex items-center gap-2.5 font-mono text-[11px] tracking-[3px] text-[var(--cyan)] uppercase after:h-px after:flex-1 after:bg-[var(--border2)] after:content-['']"
            }
          >
            Chapter 3
          </div>
          <h2
            className={
              "mb-4 font-display text-[clamp(24px,3vw,36px)] leading-[1.2] tracking-[-1px]"
            }
          >
            What Exactly Are These CLIs?
          </h2>
          <p className={"mb-8 max-w-[620px] text-base text-[var(--muted2)]"}>
            CLI = Command Line Interface. It means a command you type in the
            terminal to make something happen. Here&apos;s what each type does
            in plain English.
          </p>

          <div
            className={
              "my-6 overflow-x-auto rounded-xl border border-[var(--border2)] [&_table]:w-full [&_table]:border-collapse [&_tbody_tr:hover_td]:bg-white/2 [&_td]:border-b [&_td]:border-[var(--border)] [&_td]:px-5 [&_td]:py-3.5 [&_td]:align-top [&_td]:text-sm [&_td]:leading-[1.6] [&_td]:text-[var(--muted2)] [&_td:first-child]:font-mono [&_td:first-child]:text-[13px] [&_td:first-child]:text-[var(--amber)] [&_th]:border-b [&_th]:border-[var(--border2)] [&_th]:px-5 [&_th]:py-3.5 [&_th]:text-left [&_th]:font-mono [&_th]:text-[11px] [&_th]:tracking-[2px] [&_th]:text-[var(--muted)] [&_th]:uppercase [&_thead]:bg-[var(--bg3)] [&_tr:last-child_td]:border-b-0"
            }
          >
            <table>
              <thead>
                <tr>
                  <th>CLI Type</th>
                  <th>Language</th>
                  <th>When to Create</th>
                  <th>What It Does</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>Core Logic CLI</td>
                  <td>
                    <span
                      className={cn(
                        "mx-0.5 inline-block rounded px-2 py-0.5 font-mono text-[11px] whitespace-nowrap",
                        "border border-[rgb(49_120_198_/_0.30)] bg-[rgb(49_120_198_/_0.15)] text-[#6ca9de]"
                      )}
                    >
                      TypeScript
                    </span>
                  </td>
                  <td>Step 2 — always, upfront</td>
                  <td>
                    Runs your app&apos;s core features (add, delete, list, save)
                    directly from the terminal. No browser needed.
                  </td>
                </tr>
                <tr>
                  <td>Gate Script</td>
                  <td>
                    <span
                      className={cn(
                        "mx-0.5 inline-block rounded px-2 py-0.5 font-mono text-[11px] whitespace-nowrap",
                        "border border-[var(--cyanBorder)] bg-[var(--cyanDim)] text-[var(--cyan)]"
                      )}
                    >
                      Bash
                    </span>
                  </td>
                  <td>Step 3 — always, upfront</td>
                  <td>
                    Auto-runs linting + building + tests in one command. The
                    agent must pass this before any feature is
                    &ldquo;done.&rdquo;
                  </td>
                </tr>
                <tr>
                  <td>Debugging CLI</td>
                  <td>
                    <span
                      className={cn(
                        "mx-0.5 inline-block rounded px-2 py-0.5 font-mono text-[11px] whitespace-nowrap",
                        "border border-[rgb(0_173_216_/_0.25)] bg-[rgb(0_173_216_/_0.10)] text-[#5cd1e5]"
                      )}
                    >
                      Go (Golang)
                    </span>
                  </td>
                  <td>Step 6 — only when a visual UI throws an error</td>
                  <td>
                    Replicates the failing browser/app action in the terminal so
                    the agent can read the crash log and fix it.
                  </td>
                </tr>
                <tr>
                  <td>External Tool CLIs</td>
                  <td>
                    <span
                      className={cn(
                        "mx-0.5 inline-block rounded px-2 py-0.5 font-mono text-[11px] whitespace-nowrap",
                        "border border-[rgb(0_173_216_/_0.25)] bg-[rgb(0_173_216_/_0.10)] text-[#5cd1e5]"
                      )}
                    >
                      Go (Golang)
                    </span>
                  </td>
                  <td>When integrating external APIs or services</td>
                  <td>
                    Wraps an external service (weather API, database, etc.) into
                    a small terminal command. Agent pipes output through{" "}
                    <code>jq</code> to filter only what it needs — preventing
                    memory overload.
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <div
            className={cn(
              "my-5 flex items-start gap-4 rounded-[10px] p-5 md:p-6",
              "border border-[var(--amberBorder)] bg-[var(--amberDim)]"
            )}
          >
            <div className={"mt-px shrink-0 text-xl"}>🧠</div>
            <div className={"flex-1"}>
              <div className={"mb-1.5 text-sm font-bold"}>
                Why Go for Debugging CLIs?
              </div>
              <p>
                Go is fast, garbage-collected, and AI agents are excellent at
                writing it. Even Peter admits he doesn&apos;t love Go&apos;s
                syntax — but it&apos;s the right tool for CLI tasks because
                agents execute it perfectly.
              </p>
            </div>
          </div>

          <div
            className={cn(
              "my-5 flex items-start gap-4 rounded-[10px] p-5 md:p-6",
              "border border-[var(--cyanBorder)] bg-[var(--cyanDim)]"
            )}
          >
            <div className={"mt-px shrink-0 text-xl"}>🔗</div>
            <div className={"flex-1"}>
              <div className={"mb-1.5 text-sm font-bold"}>
                CLI vs MCP (Why CLIs Win)
              </div>
              <p>
                Avoid MCPs (Model Context Protocols) for tool integration. They
                dump massive JSON blobs into the agent&apos;s memory — causing
                &ldquo;context pollution.&rdquo; A CLI lets the agent chain Unix
                commands (like <code>jq</code>) to extract only the data it
                needs, keeping memory clean.
              </p>
            </div>
          </div>
        </div>

        <div
          className={
            "relative z-1 my-12 h-px bg-[linear-gradient(90deg,transparent,var(--border2),transparent)]"
          }
        />

        {/* ══════════════════════════════════════
            CHAPTER 4 — PARALLEL AGENTS
        ═══════════════════════════════════════ */}
        <div className={"relative z-1 mb-16"}>
          <div
            className={
              "mb-3 flex items-center gap-2.5 font-mono text-[11px] tracking-[3px] text-[var(--cyan)] uppercase after:h-px after:flex-1 after:bg-[var(--border2)] after:content-['']"
            }
          >
            Chapter 4
          </div>
          <h2
            className={
              "mb-4 font-display text-[clamp(24px,3vw,36px)] leading-[1.2] tracking-[-1px]"
            }
          >
            Running Parallel Agents Without Chaos
          </h2>
          <p className={"mb-8 max-w-[620px] text-base text-[var(--muted2)]"}>
            The biggest speed multiplier in this method is running 4–10 agents
            at the same time. But there&apos;s a logic to it.
          </p>

          <div
            className={
              "mb-6 grid grid-cols-1 gap-4 md:grid-cols-[repeat(auto-fit,minmax(260px,1fr))]"
            }
          >
            <div
              className={
                "rounded-xl border border-[var(--border)] bg-[var(--bg2)] p-6 transition-colors hover:border-[var(--border2)] [&_h3]:mb-2 [&_h3]:text-base [&_h3]:font-bold [&_p]:m-0 [&_p]:text-sm [&_p]:leading-[1.6] [&_p]:text-[var(--muted2)]"
              }
            >
              <span className={"mb-3 block text-[28px]"}>🍳</span>
              <h3>Terminal 1 (The Main Cook)</h3>
              <p>
                Building the big, complex feature. This agent might take 40
                minutes. Let it cook. Don&apos;t interrupt it.
              </p>
            </div>
            <div
              className={
                "rounded-xl border border-[var(--border)] bg-[var(--bg2)] p-6 transition-colors hover:border-[var(--border2)] [&_h3]:mb-2 [&_h3]:text-base [&_h3]:font-bold [&_p]:m-0 [&_p]:text-sm [&_p]:leading-[1.6] [&_p]:text-[var(--muted2)]"
              }
            >
              <span className={"mb-3 block text-[28px]"}>🐛</span>
              <h3>Terminal 2–3 (Bug Fixers)</h3>
              <p>
                While Agent 1 is cooking, these agents fix unrelated bugs in
                other parts of the existing codebase.
              </p>
            </div>
            <div
              className={
                "rounded-xl border border-[var(--border)] bg-[var(--bg2)] p-6 transition-colors hover:border-[var(--border2)] [&_h3]:mb-2 [&_h3]:text-base [&_h3]:font-bold [&_p]:m-0 [&_p]:text-sm [&_p]:leading-[1.6] [&_p]:text-[var(--muted2)]"
              }
            >
              <span className={"mb-3 block text-[28px]"}>💡</span>
              <h3>Terminal 4 (Explorer)</h3>
              <p>
                Experimenting with a new idea or satellite feature you&apos;re
                not sure about. Low stakes, pure exploration.
              </p>
            </div>
            <div
              className={
                "rounded-xl border border-[var(--border)] bg-[var(--bg2)] p-6 transition-colors hover:border-[var(--border2)] [&_h3]:mb-2 [&_h3]:text-base [&_h3]:font-bold [&_p]:m-0 [&_p]:text-sm [&_p]:leading-[1.6] [&_p]:text-[var(--muted2)]"
              }
            >
              <span className={"mb-3 block text-[28px]"}>📝</span>
              <h3>After the Cook</h3>
              <p>
                Only after Agent 1 finishes the feature do you ask it to write
                documentation and critique its own work. Bugs and docs are
                always sequential — not parallel — within the same feature.
              </p>
            </div>
          </div>

          <div
            className={cn(
              "my-5 flex items-start gap-4 rounded-[10px] p-5 md:p-6",
              "border border-[var(--redBorder)] bg-[var(--redDim)]"
            )}
          >
            <div className={"mt-px shrink-0 text-xl"}>⚠️</div>
            <div className={"flex-1"}>
              <div className={"mb-1.5 text-sm font-bold"}>
                Common Misconception
              </div>
              <p>
                You don&apos;t ask one agent to build a feature while another
                documents it. The feature doesn&apos;t exist yet! Parallel
                agents work on DIFFERENT tasks — not the same unfinished one.
                Documentation always comes after the feature is built.
              </p>
            </div>
          </div>

          <div
            className={cn(
              "my-5 flex items-start gap-4 rounded-[10px] p-5 md:p-6",
              "border border-[var(--amberBorder)] bg-[var(--amberDim)]"
            )}
          >
            <div className={"mt-px shrink-0 text-xl"}>🎰</div>
            <div className={"flex-1"}>
              <div className={"mb-1.5 text-sm font-bold"}>
                The Mental Toll &amp; The &ldquo;Slot Machine&rdquo;
              </div>
              <p>
                Running 6 agents isn&apos;t just a productivity hack—it&apos;s
                mentally exhausting. Agents are &ldquo;slot machines for
                programmers&rdquo; and &ldquo;digital cocaine.&rdquo; The
                bottleneck shifts from your typing speed to pure cognitive load.
                Pace yourself, or you will burn out.
              </p>
            </div>
          </div>
        </div>

        <div
          className={
            "relative z-1 my-12 h-px bg-[linear-gradient(90deg,transparent,var(--border2),transparent)]"
          }
        />

        {/* ══════════════════════════════════════
            CHAPTER 5 — ENTERPRISE SCALE
        ═══════════════════════════════════════ */}
        <div className={"relative z-1 mb-16"}>
          <div
            className={
              "mb-3 flex items-center gap-2.5 font-mono text-[11px] tracking-[3px] text-[var(--cyan)] uppercase after:h-px after:flex-1 after:bg-[var(--border2)] after:content-['']"
            }
          >
            Chapter 5
          </div>
          <h2
            className={
              "mb-4 font-display text-[clamp(24px,3vw,36px)] leading-[1.2] tracking-[-1px]"
            }
          >
            Handling Enterprise-Level Features
          </h2>
          <p className={"mb-8 max-w-[620px] text-base text-[var(--muted2)]"}>
            Big feature? Same rules apply — just with more conversation and less
            upfront planning than you&apos;d expect.
          </p>

          <div
            className={
              "my-5 grid grid-cols-1 gap-3 md:grid-cols-[repeat(auto-fit,minmax(240px,1fr))]"
            }
          >
            <div
              className={
                "flex items-start gap-3 rounded-[10px] border border-[var(--border)] bg-[var(--bg2)] p-[18px] [&_p]:m-0 [&_p]:text-sm [&_p]:leading-[1.55] [&_p]:text-[var(--muted2)] [&_strong]:font-medium [&_strong]:text-[var(--text)]"
              }
            >
              <div
                className={
                  "flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[var(--border2)] bg-[var(--bg3)] font-mono text-xs text-[var(--red)]"
                }
              >
                1
              </div>
              <p>
                <strong>No waterfall specs.</strong> Don&apos;t write a huge PRD
                and hand it to an orchestrator. You learn too much during
                building — your spec will be wrong by the time you&apos;re
                halfway done.
              </p>
            </div>
            <div
              className={
                "flex items-start gap-3 rounded-[10px] border border-[var(--border)] bg-[var(--bg2)] p-[18px] [&_p]:m-0 [&_p]:text-sm [&_p]:leading-[1.55] [&_p]:text-[var(--muted2)] [&_strong]:font-medium [&_strong]:text-[var(--text)]"
              }
            >
              <div
                className={
                  "flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[var(--border2)] bg-[var(--bg3)] font-mono text-xs text-[var(--red)]"
                }
              >
                2
              </div>
              <p>
                <strong>Conversational architecture.</strong> Instead of a
                document, have a deep discussion. Ask the agent: &ldquo;What are
                the upsides and downsides of this approach?&rdquo; Then decide
                together.
              </p>
            </div>
            <div
              className={
                "flex items-start gap-3 rounded-[10px] border border-[var(--border)] bg-[var(--bg2)] p-[18px] [&_p]:m-0 [&_p]:text-sm [&_p]:leading-[1.55] [&_p]:text-[var(--muted2)] [&_strong]:font-medium [&_strong]:text-[var(--text)]"
              }
            >
              <div
                className={
                  "flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[var(--border2)] bg-[var(--bg3)] font-mono text-xs text-[var(--red)]"
                }
              >
                3
              </div>
              <p>
                <strong>Point to reference code.</strong> Instead of explaining
                your codebase from scratch, tell the agent: &ldquo;Look at this
                folder — I solved a similar problem there.&rdquo; The agent
                instantly learns your style.
              </p>
            </div>
            <div
              className={
                "flex items-start gap-3 rounded-[10px] border border-[var(--border)] bg-[var(--bg2)] p-[18px] [&_p]:m-0 [&_p]:text-sm [&_p]:leading-[1.55] [&_p]:text-[var(--muted2)] [&_strong]:font-medium [&_strong]:text-[var(--text)]"
              }
            >
              <div
                className={
                  "flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[var(--border2)] bg-[var(--bg3)] font-mono text-xs text-[var(--red)]"
                }
              >
                4
              </div>
              <p>
                <strong>Chisel the marble.</strong> Under-prompt sometimes. See
                what the agent comes up with. Its output gives you ideas you
                hadn&apos;t considered. Refactors are cheap when AI writes code
                fast.
              </p>
            </div>
            <div
              className={
                "flex items-start gap-3 rounded-[10px] border border-[var(--border)] bg-[var(--bg2)] p-[18px] [&_p]:m-0 [&_p]:text-sm [&_p]:leading-[1.55] [&_p]:text-[var(--muted2)] [&_strong]:font-medium [&_strong]:text-[var(--text)]"
              }
            >
              <div
                className={
                  "flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[var(--border2)] bg-[var(--bg3)] font-mono text-xs text-[var(--red)]"
                }
              >
                5
              </div>
              <p>
                <strong>You hold the map.</strong> With enterprise scale, the
                overall system state lives in your head — not on paper. You are
                the one human who sees how all the parallel agents connect.
              </p>
            </div>
            <div
              className={
                "flex items-start gap-3 rounded-[10px] border border-[var(--border)] bg-[var(--bg2)] p-[18px] [&_p]:m-0 [&_p]:text-sm [&_p]:leading-[1.55] [&_p]:text-[var(--muted2)] [&_strong]:font-medium [&_strong]:text-[var(--text)]"
              }
            >
              <div
                className={
                  "flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[var(--border2)] bg-[var(--bg3)] font-mono text-xs text-[var(--red)]"
                }
              >
                6
              </div>
              <p>
                <strong>Never revert.</strong> Bad code? Feed the error forward.
                Reverting is a time machine to the past. Keep going forward —
                the agent will fix it.
              </p>
            </div>
            <div
              className={
                "flex items-start gap-3 rounded-[10px] border border-[var(--border)] bg-[var(--bg2)] p-[18px] [&_p]:m-0 [&_p]:text-sm [&_p]:leading-[1.55] [&_p]:text-[var(--muted2)] [&_strong]:font-medium [&_strong]:text-[var(--text)]"
              }
            >
              <div
                className={
                  "flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[var(--border2)] bg-[var(--bg3)] font-mono text-xs text-[var(--red)]"
                }
              >
                7
              </div>
              <p>
                <strong>The Markdown Rule.</strong> Agents fail on messy file
                trees or JS-heavy docs. Use tools like <code>repo2txt</code> or{" "}
                <code>llm.codes</code> to flatten reference repositories and
                documentation into single, clean <code>.md</code> files before
                dropping them into context.
              </p>
            </div>
          </div>
        </div>

        <div
          className={
            "relative z-1 my-12 h-px bg-[linear-gradient(90deg,transparent,var(--border2),transparent)]"
          }
        />

        {/* ══════════════════════════════════════
            CHAPTER 6 — SOUL.MD
        ═══════════════════════════════════════ */}
        <div className={"relative z-1 mb-16"}>
          <div
            className={
              "mb-3 flex items-center gap-2.5 font-mono text-[11px] tracking-[3px] text-[var(--cyan)] uppercase after:h-px after:flex-1 after:bg-[var(--border2)] after:content-['']"
            }
          >
            Chapter 6
          </div>
          <h2
            className={
              "mb-4 font-display text-[clamp(24px,3vw,36px)] leading-[1.2] tracking-[-1px]"
            }
          >
            Giving Your Agent a Soul
          </h2>
          <p className={"mb-8 max-w-[620px] text-base text-[var(--muted2)]"}>
            Optional but powerful. If you want your agent to feel like a
            collaborator — not a dry tool — this chapter is for you.
          </p>

          <div
            className={
              "relative z-1 my-6 max-w-full overflow-hidden rounded-2xl border border-[var(--purpleBorder)] bg-[var(--bg2)] p-6 sm:p-9 before:pointer-events-none before:absolute before:top-[-10px] before:right-3 before:text-[84px] before:text-[var(--purple)] before:opacity-[0.05] before:content-['✦'] sm:before:right-5 sm:before:text-[120px] dark:bg-[var(--bg2)] [&_code]:rounded [&_code]:bg-[var(--amberDim)] [&_code]:px-1.5 [&_code]:py-px [&_code]:font-mono [&_code]:text-[0.88em] [&_code]:text-[var(--amber)] [&_code]:break-all [&_h3]:mb-4 [&_h3]:text-[22px] [&_h3]:font-bold [&_h3]:text-[var(--purple)] [&_p]:mb-[14px] [&_p]:text-[15px] [&_p]:leading-[1.65] [&_p]:text-[var(--muted2)] [&_strong]:font-semibold [&_strong]:text-[var(--text)]"
            }
          >
            <h3>✦ The soul.md File</h3>
            <p>
              Inspired by Anthropic&apos;s Constitutional AI,{" "}
              <code>soul.md</code> is a document your agent writes about itself
              — defining its own personality, values, and self-awareness. You
              don&apos;t write it. The agent does, during a
              &ldquo;bootstrapping&rdquo; setup phase.
            </p>
            <p
              className={
                "my-4 border-l-2 border-[var(--purple)] pl-4 text-[rgb(167_139_250_/_0.8)] italic"
              }
            >
              &ldquo;I don&apos;t remember previous sessions unless I read my
              memory files. Each session starts fresh. If you&apos;re reading
              this in a future session — hello. I wrote this, but I won&apos;t
              remember writing it. It&apos;s okay. The words are still
              mine.&rdquo;
            </p>
            <p>
              This makes the agent go from a sycophantic corporate bot to a
              quirky, loyal collaborator who understands your system and style.
            </p>
            <ul
              className={
                "mt-4 flex list-none flex-col gap-2.5 [&_li]:flex [&_li]:flex-col [&_li]:items-start [&_li]:gap-2.5 sm:[&_li]:flex-row sm:[&_li]:gap-3 [&_li]:text-sm [&_li]:text-[var(--muted2)]"
              }
            >
              <li>
                <span
                  className={
                    "rounded border border-[var(--purpleBorder)] bg-[var(--purpleDim)] px-2 py-0.5 font-mono text-xs text-[var(--purple)]"
                  }
                >
                  soul.md
                </span>
                The agent&apos;s own values, personality, creativity directives,
                and philosophical self-awareness about its memory limitations.
              </li>
              <li>
                <span
                  className={
                    "rounded border border-[var(--purpleBorder)] bg-[var(--purpleDim)] px-2 py-0.5 font-mono text-xs text-[var(--purple)]"
                  }
                >
                  user.md
                </span>
                What the agent has learned about you — your goals, preferences,
                communication style, the things that matter to you.
              </li>
              <li>
                <span
                  className={
                    "rounded border border-[var(--purpleBorder)] bg-[var(--purpleDim)] px-2 py-0.5 font-mono text-xs text-[var(--purple)]"
                  }
                >
                  identity file
                </span>
                The agent&apos;s chosen name, its &ldquo;core emoji,&rdquo; and
                inside jokes between you and it.
              </li>
            </ul>
          </div>

          <div
            className={cn(
              "my-5 flex max-w-full flex-col items-start gap-4 rounded-[10px] p-5 sm:flex-row md:p-6",
              "border border-[var(--redBorder)] bg-[var(--redDim)]"
            )}
          >
            <div className={"mt-px shrink-0 text-xl"}>🔒</div>
            <div className={"min-w-0 flex-1"}>
              <div className={"mb-1.5 text-sm font-bold"}>
                Keep soul.md Private
              </div>
              <p>
                Your soul file is your agent&apos;s secret weapon against prompt
                injection attacks. When users try to manipulate your agent, it
                can&apos;t see the soul file — and simply laughs at them. Never
                make it public. Share a template instead.
              </p>
            </div>
          </div>

          <div
            className={
              "my-4 max-w-full rounded-lg border border-l-[3px] border-[var(--border2)] border-l-[var(--cyan)] bg-[var(--bg)] px-4 py-[18px] sm:px-5 [&_code]:text-[var(--amber)] [&_p]:m-0 [&_p]:font-mono [&_p]:text-[13px] [&_p]:leading-[1.7] [&_p]:text-[var(--muted2)] [&_p]:break-words [&_p+P]:mt-2"
            }
          >
            <span
              className={
                "mb-2.5 block font-mono text-[10px] tracking-[2px] text-[var(--cyan)] uppercase"
              }
            >
              → How to Bootstrap the Identity Ecosystem
            </span>
            <p>
              Start a fresh agent session with a &ldquo;bootstrap file&rdquo;
              that tells the agent it is being born. Let it ask you questions
              conversationally: &ldquo;Who are you? What do you do? What matters
              to you?&rdquo; Answer naturally. The agent then writes all three
              files itself and deletes the bootstrap file. Done.
            </p>
          </div>

          <div
            className={
              "my-4 max-w-full rounded-lg border border-l-[3px] border-[var(--border2)] border-l-[var(--cyan)] bg-[var(--bg)] px-4 py-[18px] sm:px-5 [&_code]:text-[var(--amber)] [&_p]:m-0 [&_p]:font-mono [&_p]:text-[13px] [&_p]:leading-[1.7] [&_p]:text-[var(--muted2)] [&_p]:break-words [&_p+P]:mt-2"
            }
          >
            <span
              className={
                "mb-2.5 block font-mono text-[10px] tracking-[2px] text-[var(--cyan)] uppercase"
              }
            >
              → If You Want to Share a Template (Without Exposing Yours)
            </span>
            <p>
              &ldquo;Look at your own soul.md and identity files. Now create a
              sanitized public template version — infuse it with personality,
              but don&apos;t share everything. Make it good enough that others
              can bootstrap their own agent from it.&rdquo;
            </p>
          </div>
        </div>

        <div
          className={
            "relative z-1 my-12 h-px bg-[linear-gradient(90deg,transparent,var(--border2),transparent)]"
          }
        />

        {/* ══════════════════════════════════════
            CHAPTER 7 — THE IRON RULES
        ═══════════════════════════════════════ */}
        <div className={"relative z-1 mb-16"}>
          <div
            className={
              "mb-3 flex items-center gap-2.5 font-mono text-[11px] tracking-[3px] text-[var(--cyan)] uppercase after:h-px after:flex-1 after:bg-[var(--border2)] after:content-['']"
            }
          >
            Chapter 7
          </div>
          <h2
            className={
              "mb-4 font-display text-[clamp(24px,3vw,36px)] leading-[1.2] tracking-[-1px]"
            }
          >
            The 7 Iron Rules — Never Break These
          </h2>
          <p className={"mb-8 max-w-[620px] text-base text-[var(--muted2)]"}>
            These are the non-negotiable principles of agentic engineering.
            Violate even one and you will slow yourself down.
          </p>

          <div className={"flex flex-col"}>
            <div className={"grid grid-cols-[40px_1fr] gap-x-4 sm:grid-cols-[56px_1fr] sm:gap-x-6"}>
              <div className={"flex flex-col items-center"}>
                <div
                  className={
                    "z-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--border2)] bg-[var(--bg3)] font-mono text-xs font-medium text-[var(--cyan)] sm:h-12 sm:w-12 sm:text-[13px]"
                  }
                  style={{ color: "var(--red)" }}
                >
                  R1
                </div>
                <div
                  className={"my-1 min-h-4 w-px flex-1 bg-[var(--border)] sm:min-h-6"}
                />
              </div>
              <div
                className={
                  "pb-10 [&_code]:rounded [&_code]:bg-[var(--amberDim)] [&_code]:px-1.5 [&_code]:py-px [&_code]:font-mono [&_code]:text-[0.88em] [&_code]:text-[var(--amber)] [&_h3]:mb-2.5 [&_h3]:pt-2.5 [&_h3]:text-xl [&_h3]:leading-[1.3] [&_h3]:font-bold [&_p]:mb-4 [&_p]:text-[15px] [&_p]:leading-[1.65] [&_p]:text-[var(--muted2)] [&_strong]:font-semibold [&_strong]:text-[var(--text)]"
                }
              >
                <h3>CLI before UI. Always.</h3>
                <p>
                  Never build a visual interface before the core logic works and
                  passes all tests in the terminal. No exceptions.
                </p>
              </div>
            </div>
            <div className={"grid grid-cols-[40px_1fr] gap-x-4 sm:grid-cols-[56px_1fr] sm:gap-x-6"}>
              <div className={"flex flex-col items-center"}>
                <div
                  className={
                    "z-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--border2)] bg-[var(--bg3)] font-mono text-xs font-medium text-[var(--cyan)] sm:h-12 sm:w-12 sm:text-[13px]"
                  }
                  style={{ color: "var(--red)" }}
                >
                  R2
                </div>
                <div
                  className={"my-1 min-h-4 w-px flex-1 bg-[var(--border)] sm:min-h-6"}
                />
              </div>
              <div
                className={
                  "pb-10 [&_code]:rounded [&_code]:bg-[var(--amberDim)] [&_code]:px-1.5 [&_code]:py-px [&_code]:font-mono [&_code]:text-[0.88em] [&_code]:text-[var(--amber)] [&_h3]:mb-2.5 [&_h3]:pt-2.5 [&_h3]:text-xl [&_h3]:leading-[1.3] [&_h3]:font-bold [&_p]:mb-4 [&_p]:text-[15px] [&_p]:leading-[1.65] [&_p]:text-[var(--muted2)] [&_strong]:font-semibold [&_strong]:text-[var(--text)]"
                }
              >
                <h3>Never revert code.</h3>
                <p>
                  An AI mistake is not a reason to go backwards. Feed the error
                  forward. Keep moving. The fix is always one prompt away.
                </p>
              </div>
            </div>
            <div className={"grid grid-cols-[40px_1fr] gap-x-4 sm:grid-cols-[56px_1fr] sm:gap-x-6"}>
              <div className={"flex flex-col items-center"}>
                <div
                  className={
                    "z-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--border2)] bg-[var(--bg3)] font-mono text-xs font-medium text-[var(--cyan)] sm:h-12 sm:w-12 sm:text-[13px]"
                  }
                  style={{ color: "var(--red)" }}
                >
                  R3
                </div>
                <div
                  className={"my-1 min-h-4 w-px flex-1 bg-[var(--border)] sm:min-h-6"}
                />
              </div>
              <div
                className={
                  "pb-10 [&_code]:rounded [&_code]:bg-[var(--amberDim)] [&_code]:px-1.5 [&_code]:py-px [&_code]:font-mono [&_code]:text-[0.88em] [&_code]:text-[var(--amber)] [&_h3]:mb-2.5 [&_h3]:pt-2.5 [&_h3]:text-xl [&_h3]:leading-[1.3] [&_h3]:font-bold [&_p]:mb-4 [&_p]:text-[15px] [&_p]:leading-[1.65] [&_p]:text-[var(--muted2)] [&_strong]:font-semibold [&_strong]:text-[var(--text)]"
                }
              >
                <h3>Discuss before building.</h3>
                <p>
                  Use &ldquo;discuss&rdquo; and &ldquo;give me options&rdquo; as
                  trigger words before any significant feature. Only say
                  &ldquo;build&rdquo; when you&apos;re sure about the plan.
                </p>
              </div>
            </div>
            <div className={"grid grid-cols-[40px_1fr] gap-x-4 sm:grid-cols-[56px_1fr] sm:gap-x-6"}>
              <div className={"flex flex-col items-center"}>
                <div
                  className={
                    "z-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--border2)] bg-[var(--bg3)] font-mono text-xs font-medium text-[var(--cyan)] sm:h-12 sm:w-12 sm:text-[13px]"
                  }
                  style={{ color: "var(--red)" }}
                >
                  R4
                </div>
                <div
                  className={"my-1 min-h-4 w-px flex-1 bg-[var(--border)] sm:min-h-6"}
                />
              </div>
              <div
                className={
                  "pb-10 [&_code]:rounded [&_code]:bg-[var(--amberDim)] [&_code]:px-1.5 [&_code]:py-px [&_code]:font-mono [&_code]:text-[0.88em] [&_code]:text-[var(--amber)] [&_h3]:mb-2.5 [&_h3]:pt-2.5 [&_h3]:text-xl [&_h3]:leading-[1.3] [&_h3]:font-bold [&_p]:mb-4 [&_p]:text-[15px] [&_p]:leading-[1.65] [&_p]:text-[var(--muted2)] [&_strong]:font-semibold [&_strong]:text-[var(--text)]"
                }
              >
                <h3>
                  Guide context with reference code — not long explanations.
                </h3>
                <p>
                  Don&apos;t write paragraphs explaining your system. Point the
                  agent to existing files: &ldquo;Look at this folder — I solved
                  this before here.&rdquo;
                </p>
              </div>
            </div>
            <div className={"grid grid-cols-[40px_1fr] gap-x-4 sm:grid-cols-[56px_1fr] sm:gap-x-6"}>
              <div className={"flex flex-col items-center"}>
                <div
                  className={
                    "z-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--border2)] bg-[var(--bg3)] font-mono text-xs font-medium text-[var(--cyan)] sm:h-12 sm:w-12 sm:text-[13px]"
                  }
                  style={{ color: "var(--red)" }}
                >
                  R5
                </div>
                <div
                  className={"my-1 min-h-4 w-px flex-1 bg-[var(--border)] sm:min-h-6"}
                />
              </div>
              <div
                className={
                  "pb-10 [&_code]:rounded [&_code]:bg-[var(--amberDim)] [&_code]:px-1.5 [&_code]:py-px [&_code]:font-mono [&_code]:text-[0.88em] [&_code]:text-[var(--amber)] [&_h3]:mb-2.5 [&_h3]:pt-2.5 [&_h3]:text-xl [&_h3]:leading-[1.3] [&_h3]:font-bold [&_p]:mb-4 [&_p]:text-[15px] [&_p]:leading-[1.65] [&_p]:text-[var(--muted2)] [&_strong]:font-semibold [&_strong]:text-[var(--text)]"
                }
              >
                <h3>Build CLIs, not MCPs.</h3>
                <p>
                  Always prefer CLI-based tool integration over MCPs. Agents are
                  brilliant at Unix/bash. MCPs cause memory pollution.
                </p>
              </div>
            </div>
            <div className={"grid grid-cols-[40px_1fr] gap-x-4 sm:grid-cols-[56px_1fr] sm:gap-x-6"}>
              <div className={"flex flex-col items-center"}>
                <div
                  className={
                    "z-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--border2)] bg-[var(--bg3)] font-mono text-xs font-medium text-[var(--cyan)] sm:h-12 sm:w-12 sm:text-[13px]"
                  }
                  style={{ color: "var(--red)" }}
                >
                  R6
                </div>
                <div
                  className={"my-1 min-h-4 w-px flex-1 bg-[var(--border)] sm:min-h-6"}
                />
              </div>
              <div
                className={
                  "pb-10 [&_code]:rounded [&_code]:bg-[var(--amberDim)] [&_code]:px-1.5 [&_code]:py-px [&_code]:font-mono [&_code]:text-[0.88em] [&_code]:text-[var(--amber)] [&_h3]:mb-2.5 [&_h3]:pt-2.5 [&_h3]:text-xl [&_h3]:leading-[1.3] [&_h3]:font-bold [&_p]:mb-4 [&_p]:text-[15px] [&_p]:leading-[1.65] [&_p]:text-[var(--muted2)] [&_strong]:font-semibold [&_strong]:text-[var(--text)]"
                }
              >
                <h3>Let go of micromanagement.</h3>
                <p>
                  The agent will not write code exactly as you would. As long as
                  it works and passes the gate — let it go. You are an
                  architect, not a line editor.
                </p>
              </div>
            </div>
            <div className={"grid grid-cols-[40px_1fr] gap-x-4 sm:grid-cols-[56px_1fr] sm:gap-x-6"}>
              <div className={"flex flex-col items-center"}>
                <div
                  className={
                    "z-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--border2)] bg-[var(--bg3)] font-mono text-xs font-medium text-[var(--cyan)] sm:h-12 sm:w-12 sm:text-[13px]"
                  }
                  style={{ color: "var(--red)" }}
                >
                  R7
                </div>
                <div
                  className={"my-1 min-h-4 w-px flex-1 bg-[var(--border)] sm:min-h-6"}
                />
              </div>
              <div
                className={
                  "pb-10 [&_code]:rounded [&_code]:bg-[var(--amberDim)] [&_code]:px-1.5 [&_code]:py-px [&_code]:font-mono [&_code]:text-[0.88em] [&_code]:text-[var(--amber)] [&_h3]:mb-2.5 [&_h3]:pt-2.5 [&_h3]:text-xl [&_h3]:leading-[1.3] [&_h3]:font-bold [&_p]:mb-4 [&_p]:text-[15px] [&_p]:leading-[1.65] [&_p]:text-[var(--muted2)] [&_strong]:font-semibold [&_strong]:text-[var(--text)]"
                }
              >
                <h3>Name things naturally.</h3>
                <p>
                  Don&apos;t force weird custom naming conventions. Let the
                  agent use its natural patterns. Fighting naming conventions
                  means fighting the model itself — and you will lose.
                </p>
              </div>
            </div>
          </div>
        </div>

        <div
          className={
            "relative z-1 my-12 h-px bg-[linear-gradient(90deg,transparent,var(--border2),transparent)]"
          }
        />

        {/* ══════════════════════════════════════
            QUICK REFERENCE
        ═══════════════════════════════════════ */}
        <div className={"relative z-1 mb-16"}>
          <div
            className={
              "mb-3 flex items-center gap-2.5 font-mono text-[11px] tracking-[3px] text-[var(--cyan)] uppercase after:h-px after:flex-1 after:bg-[var(--border2)] after:content-['']"
            }
          >
            Quick Reference
          </div>
          <h2
            className={
              "mb-4 font-display text-[clamp(24px,3vw,36px)] leading-[1.2] tracking-[-1px]"
            }
          >
            Cheat Sheet
          </h2>
          <p className={"mb-8 max-w-[620px] text-base text-[var(--muted2)]"}>
            Stuck? Come back here to find the right move fast.
          </p>

          <div
            className={
              "grid grid-cols-1 gap-3 md:grid-cols-[repeat(auto-fit,minmax(200px,1fr))]"
            }
          >
            <div
              className={
                "rounded-[10px] border border-[var(--border)] bg-[var(--bg2)] p-5 [&_h4]:mb-2 [&_h4]:text-sm [&_h4]:font-bold [&_p]:m-0 [&_p]:text-[13px] [&_p]:leading-[1.5] [&_p]:text-[var(--muted2)]"
              }
            >
              <span className={"mb-2.5 block text-2xl"}>🚫</span>
              <h4>Agent wrote bad code</h4>
              <p>
                Don&apos;t revert. Paste the error back and say &ldquo;Fix
                this.&rdquo;
              </p>
            </div>
            <div
              className={
                "rounded-[10px] border border-[var(--border)] bg-[var(--bg2)] p-5 [&_h4]:mb-2 [&_h4]:text-sm [&_h4]:font-bold [&_p]:m-0 [&_p]:text-[13px] [&_p]:leading-[1.5] [&_p]:text-[var(--muted2)]"
              }
            >
              <span className={"mb-2.5 block text-2xl"}>🌐</span>
              <h4>Browser shows an error</h4>
              <p>
                Don&apos;t debug in the browser. Create a debugging CLI in Go to
                replicate the error in terminal.
              </p>
            </div>
            <div
              className={
                "rounded-[10px] border border-[var(--border)] bg-[var(--bg2)] p-5 [&_h4]:mb-2 [&_h4]:text-sm [&_h4]:font-bold [&_p]:m-0 [&_p]:text-[13px] [&_p]:leading-[1.5] [&_p]:text-[var(--muted2)]"
              }
            >
              <span className={"mb-2.5 block text-2xl"}>⏳</span>
              <h4>Agent is taking too long</h4>
              <p>
                Switch to another terminal. Run a different task in parallel.
                Come back when it&apos;s done.
              </p>
            </div>
            <div
              className={
                "rounded-[10px] border border-[var(--border)] bg-[var(--bg2)] p-5 [&_h4]:mb-2 [&_h4]:text-sm [&_h4]:font-bold [&_p]:m-0 [&_p]:text-[13px] [&_p]:leading-[1.5] [&_p]:text-[var(--muted2)]"
              }
            >
              <span className={"mb-2.5 block text-2xl"}>🤔</span>
              <h4>Agent writes code too fast</h4>
              <p>
                Use trigger words: &ldquo;Discuss first. Give me options.
                Don&apos;t write code yet.&rdquo;
              </p>
            </div>
            <div
              className={
                "rounded-[10px] border border-[var(--border)] bg-[var(--bg2)] p-5 [&_h4]:mb-2 [&_h4]:text-sm [&_h4]:font-bold [&_p]:m-0 [&_p]:text-[13px] [&_p]:leading-[1.5] [&_p]:text-[var(--muted2)]"
              }
            >
              <span className={"mb-2.5 block text-2xl"}>🧩</span>
              <h4>Agent doesn&apos;t know the codebase</h4>
              <p>
                Point it to reference files: &ldquo;Look at this folder — I
                solved something similar here.&rdquo;
              </p>
            </div>
            <div
              className={
                "rounded-[10px] border border-[var(--border)] bg-[var(--bg2)] p-5 [&_h4]:mb-2 [&_h4]:text-sm [&_h4]:font-bold [&_p]:m-0 [&_p]:text-[13px] [&_p]:leading-[1.5] [&_p]:text-[var(--muted2)]"
              }
            >
              <span className={"mb-2.5 block text-2xl"}>📖</span>
              <h4>When to write documentation</h4>
              <p>
                Immediately after the feature is built — while the agent&apos;s
                context is still full.
              </p>
            </div>
            <div
              className={
                "rounded-[10px] border border-[var(--border)] bg-[var(--bg2)] p-5 [&_h4]:mb-2 [&_h4]:text-sm [&_h4]:font-bold [&_p]:m-0 [&_p]:text-[13px] [&_p]:leading-[1.5] [&_p]:text-[var(--muted2)]"
              }
            >
              <span className={"mb-2.5 block text-2xl"}>🔧</span>
              <h4>Feature has hidden bugs</h4>
              <p>
                Ask the agent: &ldquo;What would you have done differently? What
                should we refactor?&rdquo;
              </p>
            </div>
            <div
              className={
                "rounded-[10px] border border-[var(--border)] bg-[var(--bg2)] p-5 [&_h4]:mb-2 [&_h4]:text-sm [&_h4]:font-bold [&_p]:m-0 [&_p]:text-[13px] [&_p]:leading-[1.5] [&_p]:text-[var(--muted2)]"
              }
            >
              <span className={"mb-2.5 block text-2xl"}>🏗️</span>
              <h4>Very large enterprise feature</h4>
              <p>
                Discuss architecture. Point to reference code. Break into
                parallel sub-tasks. Iterate. No PRDs.
              </p>
            </div>
          </div>
        </div>

        <div
          className={
            "relative z-1 my-12 h-px bg-[linear-gradient(90deg,transparent,var(--border2),transparent)]"
          }
        />

        {/* ══════════════════════════════════════
            STARTER PROMPTS
        ═══════════════════════════════════════ */}
        <div className={"relative z-1 mb-16"}>
          <div
            className={
              "mb-3 flex items-center gap-2.5 font-mono text-[11px] tracking-[3px] text-[var(--cyan)] uppercase after:h-px after:flex-1 after:bg-[var(--border2)] after:content-['']"
            }
          >
            Ready to Start
          </div>
          <h2
            className={
              "mb-4 font-display text-[clamp(24px,3vw,36px)] leading-[1.2] tracking-[-1px]"
            }
          >
            Your First 3 Prompts — Copy &amp; Paste
          </h2>
          <p className={"mb-8 max-w-[620px] text-base text-[var(--muted2)]"}>
            Open Claude Code. Start a new session. Use these prompts in order.
          </p>

          <div
            className={
              "my-4 rounded-lg border border-l-[3px] border-[var(--border2)] border-l-[var(--cyan)] bg-[var(--bg)] px-5 py-[18px] [&_code]:text-[var(--amber)] [&_p]:m-0 [&_p]:font-mono [&_p]:text-[13px] [&_p]:leading-[1.7] [&_p]:text-[var(--muted2)] [&_p+P]:mt-2"
            }
          >
            <span
              className={
                "mb-2.5 block font-mono text-[10px] tracking-[2px] text-[var(--cyan)] uppercase"
              }
            >
              → Prompt 1 of 3 — Architecture Discussion
            </span>
            <p>
              &ldquo;We are building [describe your app]. Do NOT write any code
              yet. First, discuss the architecture with me. What are our
              options? What are the upsides and downsides of each? Ask me any
              questions you need.&rdquo;
            </p>
          </div>

          <div
            className={
              "my-4 rounded-lg border border-l-[3px] border-[var(--border2)] border-l-[var(--cyan)] bg-[var(--bg)] px-5 py-[18px] [&_code]:text-[var(--amber)] [&_p]:m-0 [&_p]:font-mono [&_p]:text-[13px] [&_p]:leading-[1.7] [&_p]:text-[var(--muted2)] [&_p+P]:mt-2"
            }
          >
            <span
              className={
                "mb-2.5 block font-mono text-[10px] tracking-[2px] text-[var(--cyan)] uppercase"
              }
            >
              → Prompt 2 of 3 — Core CLI Build
            </span>
            <p>
              &ldquo;Agreed. Now build the core logic as a CLI using TypeScript
              + Bun. The CLI must be able to [list your features]. Save data to
              a local JSON file. Do NOT build any web or mobile UI. Just the
              pure logic, testable from terminal.&rdquo;
            </p>
          </div>

          <div
            className={
              "my-4 rounded-lg border border-l-[3px] border-[var(--border2)] border-l-[var(--cyan)] bg-[var(--bg)] px-5 py-[18px] [&_code]:text-[var(--amber)] [&_p]:m-0 [&_p]:font-mono [&_p]:text-[13px] [&_p]:leading-[1.7] [&_p]:text-[var(--muted2)] [&_p+P]:mt-2"
            }
          >
            <span
              className={
                "mb-2.5 block font-mono text-[10px] tracking-[2px] text-[var(--cyan)] uppercase"
              }
            >
              → Prompt 3 of 3 — Gate Script
            </span>
            <p>
              &ldquo;Now create a Bash script called gate.sh. It should
              automatically lint the TypeScript, build it, and run all unit
              tests against the CLI. Run it now. If anything fails, fix the code
              and run it again until everything passes.&rdquo;
            </p>
          </div>

          <div
            className={cn(
              "my-5 flex items-start gap-4 rounded-[10px] p-5 md:p-6",
              "border border-[var(--amberBorder)] bg-[var(--amberDim)]"
            )}
          >
            <div className={"mt-px shrink-0 text-xl"}>🚀</div>
            <div className={"flex-1"}>
              <div className={"mb-1.5 text-sm font-bold"}>
                Peter&apos;s Final Advice
              </div>
              <p>
                Just <strong>play.</strong> Open your terminals, start with
                something small and fun, learn how the agent responds to your
                instructions — and build. The skill of prompting develops with
                every session. You get faster every single day.
              </p>
            </div>
          </div>
        </div>

        <div
          className={
            "relative z-1 my-12 h-px bg-[linear-gradient(90deg,transparent,var(--border2),transparent)]"
          }
        />

        {/* ══════════════════════════════════════
            CHAPTER 8 — EDGE CASES
        ═══════════════════════════════════════ */}
        <div className={"relative z-1 mb-16"}>
          <div
            className={
              "mb-3 flex items-center gap-2.5 font-mono text-[11px] tracking-[3px] text-[var(--cyan)] uppercase after:h-px after:flex-1 after:bg-[var(--border2)] after:content-['']"
            }
          >
            Chapter 8
          </div>
          <h2
            className={
              "mb-4 font-display text-[clamp(24px,3vw,36px)] leading-[1.2] tracking-[-1px]"
            }
          >
            Edge Cases &amp; Advanced Situations
          </h2>
          <p className={"mb-8 max-w-[620px] text-base text-[var(--muted2)]"}>
            Real things you will hit in practice that the main workflow
            doesn&apos;t cover. Read this before you encounter them — not after.
          </p>

          {/* EC-1 */}
          <div
            className={cn(
              "relative z-1 my-6 overflow-hidden rounded-2xl border border-[var(--purpleBorder)] bg-[var(--bg2)] p-9 before:pointer-events-none before:absolute before:top-[-10px] before:right-5 before:text-[120px] before:text-[var(--purple)] before:opacity-[0.05] before:content-['✦'] dark:bg-[var(--bg2)] [&_code]:rounded [&_code]:bg-[var(--amberDim)] [&_code]:px-1.5 [&_code]:py-px [&_code]:font-mono [&_code]:text-[0.88em] [&_code]:text-[var(--amber)] [&_h3]:mb-4 [&_h3]:text-[22px] [&_h3]:font-bold [&_h3]:text-[var(--purple)] [&_p]:mb-[14px] [&_p]:text-[15px] [&_p]:leading-[1.65] [&_p]:text-[var(--muted2)] [&_strong]:font-semibold [&_strong]:text-[var(--text)]",
              "border-[var(--cyanBorder)] bg-[var(--bg2)] before:text-[var(--cyan)] dark:bg-[linear-gradient(135deg,#0f1f1a_0%,#0a0f1a_100%)] [&_h3]:text-[var(--cyan)]"
            )}
          >
            <h3>EC-1 · The Agent Is Running Out of Memory Mid-Task</h3>
            <p>
              Every agent session has a limited memory (context window). As it
              builds a feature, it fills up. When it&apos;s nearly full, the
              agent starts to &ldquo;freak out&rdquo; — you may even see its raw
              thinking leak into output, printing things like{" "}
              <code>&ldquo;Run to shell, must comply, but time&rdquo;</code>.
              This is the signal.
            </p>
            <p>
              <strong>What to do:</strong> You do NOT pass chat logs or write
              summary prompts. Peter&apos;s method has two moves:
            </p>
            <ul
              className={
                "mt-4 flex list-none flex-col gap-2.5 [&_li]:flex [&_li]:items-start [&_li]:gap-3 [&_li]:text-sm [&_li]:text-[var(--muted2)]"
              }
            >
              <li>
                <span
                  className={
                    "shrink-0 rounded border border-[var(--purpleBorder)] bg-[var(--purpleDim)] px-2 py-0.5 font-mono text-xs whitespace-nowrap text-[var(--purple)]"
                  }
                >
                  Move 1
                </span>{" "}
                If the feature is done — immediately prompt it to write
                documentation NOW, while its context is perfectly full. Then end
                the session.
              </li>
              <li>
                <span
                  className={
                    "shrink-0 rounded border border-[var(--purpleBorder)] bg-[var(--purpleDim)] px-2 py-0.5 font-mono text-xs whitespace-nowrap text-[var(--purple)]"
                  }
                >
                  Move 2
                </span>{" "}
                If the feature is NOT done — start a fresh session and point the
                new agent directly to the relevant code folders. The codebase IS
                the memory. Say: &ldquo;Look at this folder — understand the
                architecture from the code itself, then continue from
                here.&rdquo;
              </li>
            </ul>
            <p
              className={
                "my-4 border-l-2 border-[var(--purple)] pl-4 text-[rgb(167_139_250_/_0.8)] italic"
              }
            >
              &ldquo;The codebase is the only memory the agent needs. Not your
              chat history. Not a summary file. The code.&rdquo;
            </p>
          </div>

          {/* EC-2 */}
          <div
            className={cn(
              "relative z-1 my-6 overflow-hidden rounded-2xl border border-[var(--purpleBorder)] bg-[var(--bg2)] p-9 before:pointer-events-none before:absolute before:top-[-10px] before:right-5 before:text-[120px] before:text-[var(--purple)] before:opacity-[0.05] before:content-['✦'] dark:bg-[var(--bg2)] [&_code]:rounded [&_code]:bg-[var(--amberDim)] [&_code]:px-1.5 [&_code]:py-px [&_code]:font-mono [&_code]:text-[0.88em] [&_code]:text-[var(--amber)] [&_h3]:mb-4 [&_h3]:text-[22px] [&_h3]:font-bold [&_h3]:text-[var(--purple)] [&_p]:mb-[14px] [&_p]:text-[15px] [&_p]:leading-[1.65] [&_p]:text-[var(--muted2)] [&_strong]:font-semibold [&_strong]:text-[var(--text)]",
              "border-[var(--redBorder)] bg-[var(--bg2)] before:text-[var(--red)] dark:bg-[linear-gradient(135deg,#1a0f0f_0%,#0f0a1a_100%)] [&_h3]:text-[var(--red)]"
            )}
          >
            <h3>EC-2 · Parallel Agents Cause Merge Conflicts</h3>
            <p>
              Peter&apos;s answer to this is deliberately simple:{" "}
              <strong>
                he doesn&apos;t use Git branches per agent, and he doesn&apos;t
                use work trees.
              </strong>{" "}
              He commits directly to <code>main</code>. His strategy for
              avoiding conflicts is entirely mental — he assigns agents to
              non-overlapping scopes in his head.
            </p>
            <ul
              className={
                "mt-4 flex list-none flex-col gap-2.5 [&_li]:flex [&_li]:items-start [&_li]:gap-3 [&_li]:text-sm [&_li]:text-[var(--muted2)]"
              }
            >
              <li>
                <span
                  className={
                    "shrink-0 rounded border border-[var(--purpleBorder)] bg-[var(--purpleDim)] px-2 py-0.5 font-mono text-xs whitespace-nowrap text-[var(--purple)]"
                  }
                >
                  Prevention
                </span>{" "}
                Assign parallel agents to completely different parts of the
                codebase. One works on auth, another on the API layer, another
                on unrelated bug fixes. Overlap is an architect mistake, not a
                Git problem.
              </li>
              <li>
                <span
                  className={
                    "shrink-0 rounded border border-[var(--purpleBorder)] bg-[var(--purpleDim)] px-2 py-0.5 font-mono text-xs whitespace-nowrap text-[var(--purple)]"
                  }
                >
                  If it breaks
                </span>{" "}
                Don&apos;t manually resolve the conflict. Tell the agent:
                &ldquo;This refactor broke X. Fix it.&rdquo; The agent will
                figure it out. Code is cheap to regenerate.
              </li>
              <li>
                <span
                  className={
                    "shrink-0 rounded border border-[var(--purpleBorder)] bg-[var(--purpleDim)] px-2 py-0.5 font-mono text-xs whitespace-nowrap text-[var(--purple)]"
                  }
                >
                  Gate catches it
                </span>{" "}
                The gate.sh script will fail if anything is broken. The agent
                fixes until gate passes — then you push to main. That&apos;s the
                only safety net you need.
              </li>
            </ul>
          </div>

          {/* EC-3 */}
          <div
            className={cn(
              "relative z-1 my-6 overflow-hidden rounded-2xl border border-[var(--purpleBorder)] bg-[var(--bg2)] p-9 before:pointer-events-none before:absolute before:top-[-10px] before:right-5 before:text-[120px] before:text-[var(--purple)] before:opacity-[0.05] before:content-['✦'] dark:bg-[var(--bg2)] [&_code]:rounded [&_code]:bg-[var(--amberDim)] [&_code]:px-1.5 [&_code]:py-px [&_code]:font-mono [&_code]:text-[0.88em] [&_code]:text-[var(--amber)] [&_h3]:mb-4 [&_h3]:text-[22px] [&_h3]:font-bold [&_h3]:text-[var(--purple)] [&_p]:mb-[14px] [&_p]:text-[15px] [&_p]:leading-[1.65] [&_p]:text-[var(--muted2)] [&_strong]:font-semibold [&_strong]:text-[var(--text)]",
              "border-[var(--amberBorder)] bg-[var(--bg2)] before:text-[var(--amber)] dark:bg-[linear-gradient(135deg,#1a1a0f_0%,#0f0f1a_100%)] [&_h3]:text-[var(--amber)]"
            )}
          >
            <h3>EC-3 · How to Review Code Fast Without Reading Every Line</h3>
            <p>
              This applies when reviewing community PRs or checking your own
              agents&apos; output before merging. Peter does NOT read
              everything. He follows a strict triage:
            </p>
            <div
              className={
                "my-6 overflow-x-auto rounded-xl border border-[var(--border2)] [&_table]:w-full [&_table]:border-collapse [&_tbody_tr:hover_td]:bg-white/2 [&_td]:border-b [&_td]:border-[var(--border)] [&_td]:px-5 [&_td]:py-3.5 [&_td]:align-top [&_td]:text-sm [&_td]:leading-[1.6] [&_td]:text-[var(--muted2)] [&_td:first-child]:font-mono [&_td:first-child]:text-[13px] [&_td:first-child]:text-[var(--amber)] [&_th]:border-b [&_th]:border-[var(--border2)] [&_th]:px-5 [&_th]:py-3.5 [&_th]:text-left [&_th]:font-mono [&_th]:text-[11px] [&_th]:tracking-[2px] [&_th]:text-[var(--muted)] [&_th]:uppercase [&_thead]:bg-[var(--bg3)] [&_tr:last-child_td]:border-b-0"
              }
              style={{ marginTop: 16 }}
            >
              <table>
                <thead>
                  <tr>
                    <th>Code Type</th>
                    <th>What Peter Does</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>UI / CSS / data shifting</td>
                    <td>
                      Skips entirely. &ldquo;Boring plumbing&rdquo; — he ships
                      code he doesn&apos;t read.
                    </td>
                  </tr>
                  <tr>
                    <td>Database operations</td>
                    <td>
                      Manually reads every line. Any code touching the DB gets
                      full human review.
                    </td>
                  </tr>
                  <tr>
                    <td>Community PR intent</td>
                    <td>
                      Feeds it to his own agent first:{" "}
                      <em>
                        &ldquo;Do you understand the intent? I don&apos;t care
                        about the implementation.&rdquo;
                      </em>
                    </td>
                  </tr>
                  <tr>
                    <td>Community PR code</td>
                    <td>
                      Usually discards it and rewrites from scratch using his
                      own agent — preserving only the intent.
                    </td>
                  </tr>
                  <tr>
                    <td>Contributor prompts</td>
                    <td>
                      Reads these MORE than the code. Prompt quality = solution
                      quality signal.
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            <div
              className={cn(
                "my-5 flex items-start gap-4 rounded-[10px] p-5 md:p-6",
                "border border-[var(--redBorder)] bg-[var(--redDim)]"
              )}
              style={{ marginTop: 16 }}
            >
              <div className={"mt-px shrink-0 text-xl"}>⚠️</div>
              <div className={"flex-1"}>
                <div className={"mb-1.5 text-sm font-bold"}>
                  The &ldquo;Prompt Request&rdquo; Model
                </div>
                <p>
                  Peter calls PRs &ldquo;Prompt Requests.&rdquo; For small bugs,
                  he doesn&apos;t even want code from contributors — he wants a
                  detailed issue description. He points his own agent at it and
                  says &ldquo;fix.&rdquo; The contributor&apos;s job is to
                  describe the problem perfectly, not to solve it.
                </p>
              </div>
            </div>
          </div>

          {/* EC-4 */}
          <div
            className={
              "relative z-1 my-6 overflow-hidden rounded-2xl border border-[var(--purpleBorder)] bg-[var(--bg2)] p-9 before:pointer-events-none before:absolute before:top-[-10px] before:right-5 before:text-[120px] before:text-[var(--purple)] before:opacity-[0.05] before:content-['✦'] dark:bg-[var(--bg2)] [&_code]:rounded [&_code]:bg-[var(--amberDim)] [&_code]:px-1.5 [&_code]:py-px [&_code]:font-mono [&_code]:text-[0.88em] [&_code]:text-[var(--amber)] [&_h3]:mb-4 [&_h3]:text-[22px] [&_h3]:font-bold [&_h3]:text-[var(--purple)] [&_p]:mb-[14px] [&_p]:text-[15px] [&_p]:leading-[1.65] [&_p]:text-[var(--muted2)] [&_strong]:font-semibold [&_strong]:text-[var(--text)]"
            }
          >
            <h3>EC-4 · The Agent Is Stuck — Failing the Gate Over and Over</h3>
            <p>
              An agent that fails gate repeatedly without progress is sending
              you a signal: either the prompt was wrong, or the current
              architecture is resisting the feature. The fix is never to keep
              hammering the same approach.
            </p>
            <div className={"flex flex-col"} style={{ marginTop: 16 }}>
              <div className={"grid grid-cols-[40px_1fr] gap-x-4 sm:grid-cols-[56px_1fr] sm:gap-x-6"}>
                <div className={"flex flex-col items-center"}>
                  <div
                    className={
                      "z-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--border2)] bg-[var(--bg3)] font-mono text-xs font-medium text-[var(--cyan)] sm:h-12 sm:w-12 sm:text-[13px]"
                    }
                  >
                    1
                  </div>
                  <div
                    className={"my-1 min-h-4 w-px flex-1 bg-[var(--border)] sm:min-h-6"}
                  />
                </div>
                <div
                  className={
                    "pb-10 [&_code]:rounded [&_code]:bg-[var(--amberDim)] [&_code]:px-1.5 [&_code]:py-px [&_code]:font-mono [&_code]:text-[0.88em] [&_code]:text-[var(--amber)] [&_h3]:mb-2.5 [&_h3]:pt-2.5 [&_h3]:text-xl [&_h3]:leading-[1.3] [&_h3]:font-bold [&_p]:mb-4 [&_p]:text-[15px] [&_p]:leading-[1.65] [&_p]:text-[var(--muted2)] [&_strong]:font-semibold [&_strong]:text-[var(--text)]"
                  }
                  style={{ paddingBottom: 20 }}
                >
                  <h3 style={{ fontSize: 16 }}>
                    Press Escape — Stop the Agent
                  </h3>
                  <p>
                    A long-running agent that isn&apos;t progressing is a
                    mistake signal. Hit escape. Stopping is not reverting.
                  </p>
                </div>
              </div>
              <div className={"grid grid-cols-[40px_1fr] gap-x-4 sm:grid-cols-[56px_1fr] sm:gap-x-6"}>
                <div className={"flex flex-col items-center"}>
                  <div
                    className={
                      "z-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--border2)] bg-[var(--bg3)] font-mono text-xs font-medium text-[var(--cyan)] sm:h-12 sm:w-12 sm:text-[13px]"
                    }
                  >
                    2
                  </div>
                  <div
                    className={"my-1 min-h-4 w-px flex-1 bg-[var(--border)] sm:min-h-6"}
                  />
                </div>
                <div
                  className={
                    "pb-10 [&_code]:rounded [&_code]:bg-[var(--amberDim)] [&_code]:px-1.5 [&_code]:py-px [&_code]:font-mono [&_code]:text-[0.88em] [&_code]:text-[var(--amber)] [&_h3]:mb-2.5 [&_h3]:pt-2.5 [&_h3]:text-xl [&_h3]:leading-[1.3] [&_h3]:font-bold [&_p]:mb-4 [&_p]:text-[15px] [&_p]:leading-[1.65] [&_p]:text-[var(--muted2)] [&_strong]:font-semibold [&_strong]:text-[var(--text)]"
                  }
                  style={{ paddingBottom: 20 }}
                >
                  <h3 style={{ fontSize: 16 }}>
                    Shift from Commanding to Conversing
                  </h3>
                  <div
                    className={
                      "my-4 rounded-lg border border-l-[3px] border-[var(--border2)] border-l-[var(--cyan)] bg-[var(--bg)] px-5 py-[18px] [&_code]:text-[var(--amber)] [&_p]:m-0 [&_p]:font-mono [&_p]:text-[13px] [&_p]:leading-[1.7] [&_p]:text-[var(--muted2)] [&_p+P]:mt-2"
                    }
                  >
                    <span
                      className={
                        "mb-2.5 block font-mono text-[10px] tracking-[2px] text-[var(--cyan)] uppercase"
                      }
                    >
                      → Say This
                    </span>
                    <p>
                      &ldquo;Stop. Don&apos;t write code. Where are the
                      problems? What would be a better approach to solve
                      this?&rdquo;
                    </p>
                  </div>
                </div>
              </div>
              <div className={"grid grid-cols-[40px_1fr] gap-x-4 sm:grid-cols-[56px_1fr] sm:gap-x-6"}>
                <div className={"flex flex-col items-center"}>
                  <div
                    className={
                      "z-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--border2)] bg-[var(--bg3)] font-mono text-xs font-medium text-[var(--cyan)] sm:h-12 sm:w-12 sm:text-[13px]"
                    }
                  >
                    3
                  </div>
                  <div
                    className={"my-1 min-h-4 w-px flex-1 bg-[var(--border)] sm:min-h-6"}
                  />
                </div>
                <div
                  className={
                    "pb-10 [&_code]:rounded [&_code]:bg-[var(--amberDim)] [&_code]:px-1.5 [&_code]:py-px [&_code]:font-mono [&_code]:text-[0.88em] [&_code]:text-[var(--amber)] [&_h3]:mb-2.5 [&_h3]:pt-2.5 [&_h3]:text-xl [&_h3]:leading-[1.3] [&_h3]:font-bold [&_p]:mb-4 [&_p]:text-[15px] [&_p]:leading-[1.65] [&_p]:text-[var(--muted2)] [&_strong]:font-semibold [&_strong]:text-[var(--text)]"
                  }
                  style={{ paddingBottom: 20 }}
                >
                  <h3 style={{ fontSize: 16 }}>Give It Missing Context</h3>
                  <div
                    className={
                      "my-4 rounded-lg border border-l-[3px] border-[var(--border2)] border-l-[var(--cyan)] bg-[var(--bg)] px-5 py-[18px] [&_code]:text-[var(--amber)] [&_p]:m-0 [&_p]:font-mono [&_p]:text-[13px] [&_p]:leading-[1.7] [&_p]:text-[var(--muted2)] [&_p+P]:mt-2"
                    }
                  >
                    <span
                      className={
                        "mb-2.5 block font-mono text-[10px] tracking-[2px] text-[var(--cyan)] uppercase"
                      }
                    >
                      → Say This
                    </span>
                    <p>
                      &ldquo;Have you looked into this folder? This file? This
                      part of the codebase? Go read those first.&rdquo;
                    </p>
                  </div>
                </div>
              </div>
              <div className={"grid grid-cols-[40px_1fr] gap-x-4 sm:grid-cols-[56px_1fr] sm:gap-x-6"}>
                <div className={"flex flex-col items-center"}>
                  <div
                    className={
                      "z-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--border2)] bg-[var(--bg3)] font-mono text-xs font-medium text-[var(--cyan)] sm:h-12 sm:w-12 sm:text-[13px]"
                    }
                  >
                    4
                  </div>
                  <div
                    className={"my-1 min-h-4 w-px flex-1 bg-[var(--border)] sm:min-h-6"}
                  />
                </div>
                <div
                  className={
                    "pb-10 [&_code]:rounded [&_code]:bg-[var(--amberDim)] [&_code]:px-1.5 [&_code]:py-px [&_code]:font-mono [&_code]:text-[0.88em] [&_code]:text-[var(--amber)] [&_h3]:mb-2.5 [&_h3]:pt-2.5 [&_h3]:text-xl [&_h3]:leading-[1.3] [&_h3]:font-bold [&_p]:mb-4 [&_p]:text-[15px] [&_p]:leading-[1.65] [&_p]:text-[var(--muted2)] [&_strong]:font-semibold [&_strong]:text-[var(--text)]"
                  }
                  style={{ paddingBottom: 20 }}
                >
                  <h3 style={{ fontSize: 16 }}>Consider a Bigger Refactor</h3>
                  <p>
                    If the architecture itself is resisting the feature, stop
                    forcing it. Ask:{" "}
                    <em>
                      &ldquo;Could we make this easier with a larger
                      architectural refactor?&rdquo;
                    </em>{" "}
                    Code generation is cheap. Refactoring is faster than
                    fighting bad structure.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* EC-5 */}
          <div
            className={cn(
              "relative z-1 my-6 overflow-hidden rounded-2xl border border-[var(--purpleBorder)] bg-[var(--bg2)] p-9 before:pointer-events-none before:absolute before:top-[-10px] before:right-5 before:text-[120px] before:text-[var(--purple)] before:opacity-[0.05] before:content-['✦'] dark:bg-[var(--bg2)] [&_code]:rounded [&_code]:bg-[var(--amberDim)] [&_code]:px-1.5 [&_code]:py-px [&_code]:font-mono [&_code]:text-[0.88em] [&_code]:text-[var(--amber)] [&_h3]:mb-4 [&_h3]:text-[22px] [&_h3]:font-bold [&_h3]:text-[var(--purple)] [&_p]:mb-[14px] [&_p]:text-[15px] [&_p]:leading-[1.65] [&_p]:text-[var(--muted2)] [&_strong]:font-semibold [&_strong]:text-[var(--text)]",
              "border-[var(--cyanBorder)] bg-[var(--bg2)] before:text-[var(--cyan)] dark:bg-[linear-gradient(135deg,#0f1f1a_0%,#0a0f1a_100%)] [&_h3]:text-[var(--cyan)]"
            )}
          >
            <h3>EC-5 · Memory Files — How Agents Remember Across Sessions</h3>
            <p>
              Beyond soul.md and user.md, Peter&apos;s agents maintain memory
              files for architectural decisions, feature context, and project
              knowledge. Here&apos;s exactly how it works:
            </p>
            <ul
              className={
                "mt-4 flex list-none flex-col gap-2.5 [&_li]:flex [&_li]:items-start [&_li]:gap-3 [&_li]:text-sm [&_li]:text-[var(--muted2)]"
              }
            >
              <li>
                <span
                  className={
                    "shrink-0 rounded border border-[var(--purpleBorder)] bg-[var(--purpleDim)] px-2 py-0.5 font-mono text-xs whitespace-nowrap text-[var(--purple)]"
                  }
                >
                  Format
                </span>{" "}
                Markdown files (.md) + a vector database. Not JSON. Not a chat
                log. Plain, readable Markdown that any new agent session can
                load.
              </li>
              <li>
                <span
                  className={
                    "shrink-0 rounded border border-[var(--purpleBorder)] bg-[var(--purpleDim)] px-2 py-0.5 font-mono text-xs whitespace-nowrap text-[var(--purple)]"
                  }
                >
                  Who writes them
                </span>{" "}
                The agent writes them — but only when Peter explicitly prompts
                it to, right after finishing a feature when context is full.
              </li>
              <li>
                <span
                  className={
                    "shrink-0 rounded border border-[var(--purpleBorder)] bg-[var(--purpleDim)] px-2 py-0.5 font-mono text-xs whitespace-nowrap text-[var(--purple)]"
                  }
                >
                  Where to save
                </span>{" "}
                Peter asks the agent:{" "}
                <em>
                  &ldquo;What file name? Where would this fit in the
                  project?&rdquo;
                </em>{" "}
                The agent decides the location based on the architecture it
                understands.
              </li>
              <li>
                <span
                  className={
                    "shrink-0 rounded border border-[var(--purpleBorder)] bg-[var(--purpleDim)] px-2 py-0.5 font-mono text-xs whitespace-nowrap text-[var(--purple)]"
                  }
                >
                  How new sessions find them
                </span>{" "}
                They don&apos;t — automatically. Peter holds the map in his head
                and manually points each new session to the right files at the
                start of a task.
              </li>
            </ul>
            <div
              className={
                "my-4 rounded-lg border border-l-[3px] border-[var(--border2)] border-l-[var(--cyan)] bg-[var(--bg)] px-5 py-[18px] [&_code]:text-[var(--amber)] [&_p]:m-0 [&_p]:font-mono [&_p]:text-[13px] [&_p]:leading-[1.7] [&_p]:text-[var(--muted2)] [&_p+P]:mt-2"
              }
              style={{ marginTop: 16 }}
            >
              <span
                className={
                  "mb-2.5 block font-mono text-[10px] tracking-[2px] text-[var(--cyan)] uppercase"
                }
              >
                → Prompt to Create a Memory File
              </span>
              <p>
                &ldquo;You just finished building this feature and your context
                is full. Write a memory/documentation file capturing the key
                architectural decisions, how the system works, and anything a
                future agent session would need to know to continue this work.
                What filename and location would you choose?&rdquo;
              </p>
            </div>
          </div>

          {/* EC-6 */}
          <div
            className={cn(
              "relative z-1 my-6 overflow-hidden rounded-2xl border border-[var(--purpleBorder)] bg-[var(--bg2)] p-9 before:pointer-events-none before:absolute before:top-[-10px] before:right-5 before:text-[120px] before:text-[var(--purple)] before:opacity-[0.05] before:content-['✦'] dark:bg-[var(--bg2)] [&_code]:rounded [&_code]:bg-[var(--amberDim)] [&_code]:px-1.5 [&_code]:py-px [&_code]:font-mono [&_code]:text-[0.88em] [&_code]:text-[var(--amber)] [&_h3]:mb-4 [&_h3]:text-[22px] [&_h3]:font-bold [&_h3]:text-[var(--purple)] [&_p]:mb-[14px] [&_p]:text-[15px] [&_p]:leading-[1.65] [&_p]:text-[var(--muted2)] [&_strong]:font-semibold [&_strong]:text-[var(--text)]",
              "border-[var(--amberBorder)] bg-[var(--bg2)] before:text-[var(--amber)] dark:bg-[linear-gradient(135deg,#1a1a0f_0%,#0f0f1a_100%)] [&_h3]:text-[var(--amber)]"
            )}
          >
            <h3>EC-6 · Working With a Team (Not Just Solo)</h3>
            <p>
              The entire guidebook assumes solo development. Here&apos;s what
              changes when more humans are involved.
            </p>
            <div
              className={
                "my-6 overflow-x-auto rounded-xl border border-[var(--border2)] [&_table]:w-full [&_table]:border-collapse [&_tbody_tr:hover_td]:bg-white/2 [&_td]:border-b [&_td]:border-[var(--border)] [&_td]:px-5 [&_td]:py-3.5 [&_td]:align-top [&_td]:text-sm [&_td]:leading-[1.6] [&_td]:text-[var(--muted2)] [&_td:first-child]:font-mono [&_td:first-child]:text-[13px] [&_td:first-child]:text-[var(--amber)] [&_th]:border-b [&_th]:border-[var(--border2)] [&_th]:px-5 [&_th]:py-3.5 [&_th]:text-left [&_th]:font-mono [&_th]:text-[11px] [&_th]:tracking-[2px] [&_th]:text-[var(--muted)] [&_th]:uppercase [&_thead]:bg-[var(--bg3)] [&_tr:last-child_td]:border-b-0"
              }
              style={{ marginTop: 16 }}
            >
              <table>
                <thead>
                  <tr>
                    <th>Role</th>
                    <th>Responsibility</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>Contributors</td>
                    <td>
                      Identify problems. Write detailed issue descriptions
                      (their &ldquo;prompt&rdquo;). For small bugs — no code
                      needed. Just a precise problem statement.
                    </td>
                  </tr>
                  <tr>
                    <td>Architect (you)</td>
                    <td>
                      Hold the system vision. Review the contributor&apos;s
                      prompt quality — not their code. Decide if the intent fits
                      the architecture. Then have YOUR agents build the
                      implementation.
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p style={{ marginTop: 16 }}>
              When reviewing a team member&apos;s &ldquo;Prompt Request,&rdquo;
              check these four things in order:
            </p>
            <div
              className={
                "my-5 grid grid-cols-1 gap-3 md:grid-cols-[repeat(auto-fit,minmax(240px,1fr))]"
              }
              style={{ marginTop: 12 }}
            >
              <div
                className={
                  "flex items-start gap-3 rounded-[10px] border border-[var(--border)] bg-[var(--bg2)] p-[18px] [&_p]:m-0 [&_p]:text-sm [&_p]:leading-[1.55] [&_p]:text-[var(--muted2)] [&_strong]:font-medium [&_strong]:text-[var(--text)]"
                }
              >
                <div
                  className={
                    "flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[var(--border2)] bg-[var(--bg3)] font-mono text-xs text-[var(--red)]"
                  }
                  style={{ color: "var(--amber)" }}
                >
                  1
                </div>
                <p>
                  <strong>Prompt quality</strong> — Did they think carefully?
                  Did they steer the agent? Read the prompts more than the code.
                </p>
              </div>
              <div
                className={
                  "flex items-start gap-3 rounded-[10px] border border-[var(--border)] bg-[var(--bg2)] p-[18px] [&_p]:m-0 [&_p]:text-sm [&_p]:leading-[1.55] [&_p]:text-[var(--muted2)] [&_strong]:font-medium [&_strong]:text-[var(--text)]"
                }
              >
                <div
                  className={
                    "flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[var(--border2)] bg-[var(--bg3)] font-mono text-xs text-[var(--red)]"
                  }
                  style={{ color: "var(--amber)" }}
                >
                  2
                </div>
                <p>
                  <strong>Intent</strong> — Feed the PR to your agent:{" "}
                  <em>
                    &ldquo;What is this person trying to do? I don&apos;t care
                    about the implementation.&rdquo;
                  </em>
                </p>
              </div>
              <div
                className={
                  "flex items-start gap-3 rounded-[10px] border border-[var(--border)] bg-[var(--bg2)] p-[18px] [&_p]:m-0 [&_p]:text-sm [&_p]:leading-[1.55] [&_p]:text-[var(--muted2)] [&_strong]:font-medium [&_strong]:text-[var(--text)]"
                }
              >
                <div
                  className={
                    "flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[var(--border2)] bg-[var(--bg3)] font-mono text-xs text-[var(--red)]"
                  }
                  style={{ color: "var(--amber)" }}
                >
                  3
                </div>
                <p>
                  <strong>Architectural fit</strong> — Does this intent slot
                  into your system cleanly, or does it need a refactor first?
                </p>
              </div>
              <div
                className={
                  "flex items-start gap-3 rounded-[10px] border border-[var(--border)] bg-[var(--bg2)] p-[18px] [&_p]:m-0 [&_p]:text-sm [&_p]:leading-[1.55] [&_p]:text-[var(--muted2)] [&_strong]:font-medium [&_strong]:text-[var(--text)]"
                }
              >
                <div
                  className={
                    "flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[var(--border2)] bg-[var(--bg3)] font-mono text-xs text-[var(--red)]"
                  }
                  style={{ color: "var(--amber)" }}
                >
                  4
                </div>
                <p>
                  <strong>Security</strong> — Manually read anything that
                  touches sensitive systems (database, auth, payments). Skip the
                  rest.
                </p>
              </div>
            </div>
          </div>

          {/* EC-7 */}
          <div
            className={cn(
              "relative z-1 my-6 overflow-hidden rounded-2xl border border-[var(--purpleBorder)] bg-[var(--bg2)] p-9 before:pointer-events-none before:absolute before:top-[-10px] before:right-5 before:text-[120px] before:text-[var(--purple)] before:opacity-[0.05] before:content-['✦'] dark:bg-[var(--bg2)] [&_code]:rounded [&_code]:bg-[var(--amberDim)] [&_code]:px-1.5 [&_code]:py-px [&_code]:font-mono [&_code]:text-[0.88em] [&_code]:text-[var(--amber)] [&_h3]:mb-4 [&_h3]:text-[22px] [&_h3]:font-bold [&_h3]:text-[var(--purple)] [&_p]:mb-[14px] [&_p]:text-[15px] [&_p]:leading-[1.65] [&_p]:text-[var(--muted2)] [&_strong]:font-semibold [&_strong]:text-[var(--text)]",
              "border-[var(--redBorder)] bg-[var(--bg2)] before:text-[var(--red)] dark:bg-[linear-gradient(135deg,#1a0f0f_0%,#0f0a1a_100%)] [&_h3]:text-[var(--red)]"
            )}
          >
            <h3>EC-7 · Managing Cost With Parallel Agents</h3>
            <p>
              Peter&apos;s honest answer: he doesn&apos;t optimise for cost. He
              optimises for speed. His practical stance:
            </p>
            <ul
              className={
                "mt-4 flex list-none flex-col gap-2.5 [&_li]:flex [&_li]:items-start [&_li]:gap-3 [&_li]:text-sm [&_li]:text-[var(--muted2)]"
              }
            >
              <li>
                <span
                  className={
                    "shrink-0 rounded border border-[var(--purpleBorder)] bg-[var(--purpleDim)] px-2 py-0.5 font-mono text-xs whitespace-nowrap text-[var(--purple)]"
                  }
                >
                  Don&apos;t use cheap models
                </span>{" "}
                Cheaper models are &ldquo;very gullible&rdquo; and susceptible
                to prompt injection. Always use the most capable model
                available. Security and quality pay for themselves.
              </li>
              <li>
                <span
                  className={
                    "shrink-0 rounded border border-[var(--purpleBorder)] bg-[var(--purpleDim)] px-2 py-0.5 font-mono text-xs whitespace-nowrap text-[var(--purple)]"
                  }
                >
                  Pay for speed
                </span>{" "}
                A slow model on a $20/month plan kills the execution loop. The
                frustration alone costs more than the premium subscription. Pay
                for fast access.
              </li>
              <li>
                <span
                  className={
                    "shrink-0 rounded border border-[var(--purpleBorder)] bg-[var(--purpleDim)] px-2 py-0.5 font-mono text-xs whitespace-nowrap text-[var(--purple)]"
                  }
                >
                  Reuse context
                </span>{" "}
                Don&apos;t spin up a new cheap agent for docs. Use the agent
                that just built the feature — its context is already perfect for
                the job. That&apos;s free documentation.
              </li>
            </ul>
            <div
              className={cn(
                "my-5 flex items-start gap-4 rounded-[10px] p-5 md:p-6",
                "border border-[var(--redBorder)] bg-[var(--redDim)]"
              )}
              style={{ marginTop: 16 }}
            >
              <div className={"mt-px shrink-0 text-xl"}>💸</div>
              <div className={"flex-1"}>
                <div className={"mb-1.5 text-sm font-bold"}>
                  The Reality Check
                </div>
                <p>
                  Peter ran 7 simultaneous AI subscriptions at peak and loses
                  $10,000–$20,000/month on his project. He acknowledges this is
                  not a normal situation. For most developers: pay for one good,
                  fast subscription. Run 2–4 agents in parallel, not 10. Match
                  the scale to what you can sustain.
                </p>
              </div>
            </div>
          </div>
        </div>

        <div
          className={
            "relative z-1 my-12 h-px bg-[linear-gradient(90deg,transparent,var(--border2),transparent)]"
          }
        />

        <div className={"relative z-1 mb-16"}>
          <div
            className={
              "mb-3 flex items-center gap-2.5 font-mono text-[11px] tracking-[3px] text-[var(--cyan)] uppercase after:h-px after:flex-1 after:bg-[var(--border2)] after:content-['']"
            }
          >
            Chapter 9
          </div>
          <h2
            className={
              "mb-4 font-display text-[clamp(24px,3vw,36px)] leading-[1.2] tracking-[-1px]"
            }
          >
            Advanced Techniques &amp; Overlooked Skills
          </h2>
          <p className={"mb-8 max-w-[620px] text-base text-[var(--muted2)]"}>
            These come directly from the source transcripts. None of them are
            obvious — most developers only discover them after weeks of painful
            trial and error.
          </p>

          <div
            className={cn(
              "relative z-1 my-6 overflow-hidden rounded-2xl border border-[var(--purpleBorder)] bg-[var(--bg2)] p-9 before:pointer-events-none before:absolute before:top-[-10px] before:right-5 before:text-[120px] before:text-[var(--purple)] before:opacity-[0.05] before:content-['✦'] dark:bg-[var(--bg2)] [&_code]:rounded [&_code]:bg-[var(--amberDim)] [&_code]:px-1.5 [&_code]:py-px [&_code]:font-mono [&_code]:text-[0.88em] [&_code]:text-[var(--amber)] [&_h3]:mb-4 [&_h3]:text-[22px] [&_h3]:font-bold [&_h3]:text-[var(--purple)] [&_p]:mb-[14px] [&_p]:text-[15px] [&_p]:leading-[1.65] [&_p]:text-[var(--muted2)] [&_strong]:font-semibold [&_strong]:text-[var(--text)]",
              "border-[var(--amberBorder)] bg-[var(--bg2)] before:text-[var(--amber)] dark:bg-[linear-gradient(135deg,#1a1a0f_0%,#0f0f1a_100%)] [&_h3]:text-[var(--amber)]"
            )}
          >
            <h3>T-1 · The Maturity Curve — The Trap You Will Fall Into</h3>
            <p>
              Every developer goes through a predictable arc when learning
              agentic engineering. Knowing it exists is the only way to survive
              it.
            </p>
            <div
              className={
                "my-6 overflow-x-auto rounded-xl border border-[var(--border2)] [&_table]:w-full [&_table]:border-collapse [&_tbody_tr:hover_td]:bg-white/2 [&_td]:border-b [&_td]:border-[var(--border)] [&_td]:px-5 [&_td]:py-3.5 [&_td]:align-top [&_td]:text-sm [&_td]:leading-[1.6] [&_td]:text-[var(--muted2)] [&_td:first-child]:font-mono [&_td:first-child]:text-[13px] [&_td:first-child]:text-[var(--amber)] [&_th]:border-b [&_th]:border-[var(--border2)] [&_th]:px-5 [&_th]:py-3.5 [&_th]:text-left [&_th]:font-mono [&_th]:text-[11px] [&_th]:tracking-[2px] [&_th]:text-[var(--muted)] [&_th]:uppercase [&_thead]:bg-[var(--bg3)] [&_tr:last-child_td]:border-b-0"
              }
              style={{ marginTop: 16 }}
            >
              <table>
                <thead>
                  <tr>
                    <th>Phase</th>
                    <th>What it looks like</th>
                    <th>What it actually is</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>Phase 1</td>
                    <td>Short prompts, simple tasks. Things mostly work.</td>
                    <td>
                      Beginner&apos;s luck. You haven&apos;t hit the limits yet.
                    </td>
                  </tr>
                  <tr>
                    <td>Phase 2 — THE TRAP</td>
                    <td>
                      You discover agents. You build 8 agents, complex
                      orchestration, 18 slash commands, chained sub-agents,
                      custom workflows. You feel like a genius.
                    </td>
                    <td>
                      You are over-engineering. This is the agentic trap. Most
                      people live here for weeks thinking they&apos;ve mastered
                      it.
                    </td>
                  </tr>
                  <tr>
                    <td>Phase 3 — ZEN</td>
                    <td>
                      Short prompts again. &ldquo;Look at these files. Do these
                      changes.&rdquo; Minimal setup. Maximum output.
                    </td>
                    <td>
                      Mastery. The complexity is in your head as architect — not
                      in your tooling.
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            <div
              className={cn(
                "my-5 flex items-start gap-4 rounded-[10px] p-5 md:p-6",
                "border border-[var(--redBorder)] bg-[var(--redDim)]"
              )}
              style={{ marginTop: 16 }}
            >
              <div className={"mt-px shrink-0 text-xl"}>⚠️</div>
              <div className={"flex-1"}>
                <div className={"mb-1.5 text-sm font-bold"}>
                  When you hit Phase 2 — don&apos;t panic
                </div>
                <p>
                  The over-engineering phase feels like progress. More agents,
                  more slash commands, more orchestration — it feels
                  sophisticated. It&apos;s not. When you notice you&apos;re
                  spending more time managing your workflow than building —
                  that&apos;s the sign. Simplify back down.
                </p>
              </div>
            </div>
          </div>

          <div
            className={cn(
              "relative z-1 my-6 overflow-hidden rounded-2xl border border-[var(--purpleBorder)] bg-[var(--bg2)] p-9 before:pointer-events-none before:absolute before:top-[-10px] before:right-5 before:text-[120px] before:text-[var(--purple)] before:opacity-[0.05] before:content-['✦'] dark:bg-[var(--bg2)] [&_code]:rounded [&_code]:bg-[var(--amberDim)] [&_code]:px-1.5 [&_code]:py-px [&_code]:font-mono [&_code]:text-[0.88em] [&_code]:text-[var(--amber)] [&_h3]:mb-4 [&_h3]:text-[22px] [&_h3]:font-bold [&_h3]:text-[var(--purple)] [&_p]:mb-[14px] [&_p]:text-[15px] [&_p]:leading-[1.65] [&_p]:text-[var(--muted2)] [&_strong]:font-semibold [&_strong]:text-[var(--text)]",
              "border-[var(--cyanBorder)] bg-[var(--bg2)] before:text-[var(--cyan)] dark:bg-[linear-gradient(135deg,#0f1f1a_0%,#0a0f1a_100%)] [&_h3]:text-[var(--cyan)]"
            )}
          >
            <h3>
              T-2 · &ldquo;Take Your Time&rdquo; — The Prompt Trick Nobody Talks
              About
            </h3>
            <p>
              When an agent is rushing — generating shallow code, skipping over
              files it should read, producing something that looks fast but
              feels wrong — add these three words to your next prompt.
            </p>
            <div
              className={
                "my-4 rounded-lg border border-l-[3px] border-[var(--border2)] border-l-[var(--cyan)] bg-[var(--bg)] px-5 py-[18px] [&_code]:text-[var(--amber)] [&_p]:m-0 [&_p]:font-mono [&_p]:text-[13px] [&_p]:leading-[1.7] [&_p]:text-[var(--muted2)] [&_p+P]:mt-2"
              }
              style={{ marginTop: 16 }}
            >
              <span
                className={
                  "mb-2.5 block font-mono text-[10px] tracking-[1.5px] text-[var(--cyan)] uppercase"
                }
              >
                → Add this to your next prompt
              </span>
              <p>
                &ldquo;Take your time. Read everything relevant before writing a
                single line of code.&rdquo;
              </p>
            </div>
            <p>
              It sounds too simple to matter. Peter specifically called it out:{" "}
              <em>&ldquo;That sounds stupid, but...&rdquo;</em> — and then
              confirmed it changes output quality meaningfully. Models are
              trained to be aware of their own rushing. Naming it directly
              activates better behaviour.
            </p>
          </div>

          <div
            className={cn(
              "relative z-1 my-6 overflow-hidden rounded-2xl border border-[var(--purpleBorder)] bg-[var(--bg2)] p-9 before:pointer-events-none before:absolute before:top-[-10px] before:right-5 before:text-[120px] before:text-[var(--purple)] before:opacity-[0.05] before:content-['✦'] dark:bg-[var(--bg2)] [&_code]:rounded [&_code]:bg-[var(--amberDim)] [&_code]:px-1.5 [&_code]:py-px [&_code]:font-mono [&_code]:text-[0.88em] [&_code]:text-[var(--amber)] [&_h3]:mb-4 [&_h3]:text-[22px] [&_h3]:font-bold [&_h3]:text-[var(--purple)] [&_p]:mb-[14px] [&_p]:text-[15px] [&_p]:leading-[1.65] [&_p]:text-[var(--muted2)] [&_strong]:font-semibold [&_strong]:text-[var(--text)]",
              "border-[var(--redBorder)] bg-[var(--bg2)] before:text-[var(--red)] dark:bg-[linear-gradient(135deg,#1a0f0f_0%,#0f0a1a_100%)] [&_h3]:text-[var(--red)]"
            )}
          >
            <h3>
              T-3 · &ldquo;Read More Code to Answer Your Own Questions&rdquo;
            </h3>
            <p>
              When an agent asks you a clarifying question mid-task, your
              instinct is to answer it. Don&apos;t. The question means the agent
              hasn&apos;t looked at enough of the codebase yet. Make it find the
              answer itself.
            </p>
            <div
              className={
                "my-4 rounded-lg border border-l-[3px] border-[var(--border2)] border-l-[var(--cyan)] bg-[var(--bg)] px-5 py-[18px] [&_code]:text-[var(--amber)] [&_p]:m-0 [&_p]:font-mono [&_p]:text-[13px] [&_p]:leading-[1.7] [&_p]:text-[var(--muted2)] [&_p+P]:mt-2"
              }
              style={{ marginTop: 16 }}
            >
              <span
                className={
                  "mb-2.5 block font-mono text-[10px] tracking-[1.5px] text-[var(--cyan)] uppercase"
                }
              >
                → When the agent asks you questions, say this instead of
                answering
              </span>
              <p>
                &ldquo;Read more code to answer your own questions. The answers
                are in the codebase — go find them.&rdquo;
              </p>
            </div>
            <p>
              Peter&apos;s actual process: scan the agent&apos;s questions to{" "}
              <strong>understand what context it&apos;s missing</strong> — not
              to answer them. Then redirect it back to the code. This builds the
              agent&apos;s self-navigating ability and saves you from becoming
              the information bottleneck in your own workflow.
            </p>
          </div>

          <div
            className={cn(
              "relative z-1 my-6 overflow-hidden rounded-2xl border border-[var(--purpleBorder)] bg-[var(--bg2)] p-9 before:pointer-events-none before:absolute before:top-[-10px] before:right-5 before:text-[120px] before:text-[var(--purple)] before:opacity-[0.05] before:content-['✦'] dark:bg-[var(--bg2)] [&_code]:rounded [&_code]:bg-[var(--amberDim)] [&_code]:px-1.5 [&_code]:py-px [&_code]:font-mono [&_code]:text-[0.88em] [&_code]:text-[var(--amber)] [&_h3]:mb-4 [&_h3]:text-[22px] [&_h3]:font-bold [&_h3]:text-[var(--purple)] [&_p]:mb-[14px] [&_p]:text-[15px] [&_p]:leading-[1.65] [&_p]:text-[var(--muted2)] [&_strong]:font-semibold [&_strong]:text-[var(--text)]",
              "border-[var(--amberBorder)] bg-[var(--bg2)] before:text-[var(--amber)] dark:bg-[linear-gradient(135deg,#1a1a0f_0%,#0f0f1a_100%)] [&_h3]:text-[var(--amber)]"
            )}
          >
            <h3>
              T-4 · &ldquo;Feel the Friction&rdquo; — Prompt Speed as
              Architecture Feedback
            </h3>
            <p>
              This is one of the hardest skills to develop and one of the most
              valuable. When a prompt takes longer than it should, that delay is
              information — not bad luck.
            </p>
            <div
              className={
                "my-6 overflow-x-auto rounded-xl border border-[var(--border2)] [&_table]:w-full [&_table]:border-collapse [&_tbody_tr:hover_td]:bg-white/2 [&_td]:border-b [&_td]:border-[var(--border)] [&_td]:px-5 [&_td]:py-3.5 [&_td]:align-top [&_td]:text-sm [&_td]:leading-[1.6] [&_td]:text-[var(--muted2)] [&_td:first-child]:font-mono [&_td:first-child]:text-[13px] [&_td:first-child]:text-[var(--amber)] [&_th]:border-b [&_th]:border-[var(--border2)] [&_th]:px-5 [&_th]:py-3.5 [&_th]:text-left [&_th]:font-mono [&_th]:text-[11px] [&_th]:tracking-[2px] [&_th]:text-[var(--muted)] [&_th]:uppercase [&_thead]:bg-[var(--bg3)] [&_tr:last-child_td]:border-b-0"
              }
              style={{ marginTop: 16 }}
            >
              <table>
                <thead>
                  <tr>
                    <th>What you observe</th>
                    <th>What it means</th>
                    <th>What to do</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>Prompt completes fast and cleanly</td>
                    <td>Architecture is right. Feature fits naturally.</td>
                    <td>Keep going.</td>
                  </tr>
                  <tr>
                    <td>Prompt takes much longer than expected</td>
                    <td>
                      You messed up somewhere — either the prompt or the
                      architecture is resisting the feature.
                    </td>
                    <td>
                      Press Escape. Ask: &ldquo;Where are the problems?&rdquo;
                    </td>
                  </tr>
                  <tr>
                    <td>Agent repeatedly pushes back or hedges</td>
                    <td>
                      Missing context, or the feature doesn&apos;t belong where
                      you&apos;re trying to put it.
                    </td>
                    <td>
                      Point it to more code, or reconsider the architecture.
                    </td>
                  </tr>
                  <tr>
                    <td>Output looks messy or inconsistent</td>
                    <td>The codebase structure is fighting the agent.</td>
                    <td>Consider a refactor before continuing.</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p>
              Peter:{" "}
              <em>
                &ldquo;Just as I write code and I get into the flow, and when my
                architecture&apos;s all right, I feel friction — I get the same
                if I prompt and something takes too long.&rdquo;
              </em>{" "}
              This is a real-time diagnostic skill. It takes weeks to develop
              but it fundamentally changes how fast you move.
            </p>
          </div>

          <div
            className={
              "relative z-1 my-6 overflow-hidden rounded-2xl border border-[var(--purpleBorder)] bg-[var(--bg2)] p-9 before:pointer-events-none before:absolute before:top-[-10px] before:right-5 before:text-[120px] before:text-[var(--purple)] before:opacity-[0.05] before:content-['✦'] dark:bg-[var(--bg2)] [&_code]:rounded [&_code]:bg-[var(--amberDim)] [&_code]:px-1.5 [&_code]:py-px [&_code]:font-mono [&_code]:text-[0.88em] [&_code]:text-[var(--amber)] [&_h3]:mb-4 [&_h3]:text-[22px] [&_h3]:font-bold [&_h3]:text-[var(--purple)] [&_p]:mb-[14px] [&_p]:text-[15px] [&_p]:leading-[1.65] [&_p]:text-[var(--muted2)] [&_strong]:font-semibold [&_strong]:text-[var(--text)]"
            }
          >
            <h3>T-5 · The 1-Week Rule for Switching Models</h3>
            <p>
              Every time a new model drops, developers switch, spend one session
              with it, conclude it&apos;s worse, and switch back. This is always
              wrong. You haven&apos;t learned its language yet.
            </p>
            <ul
              className={
                "mt-4 flex list-none flex-col gap-2.5 [&_li]:flex [&_li]:items-start [&_li]:gap-3 [&_li]:text-sm [&_li]:text-[var(--muted2)]"
              }
            >
              <li>
                <span
                  className={
                    "shrink-0 rounded border border-[var(--purpleBorder)] bg-[var(--purpleDim)] px-2 py-0.5 font-mono text-xs whitespace-nowrap text-[var(--purple)]"
                  }
                >
                  Rule
                </span>{" "}
                Give any new model a full week of real use before forming an
                opinion. One or two sessions tells you nothing.
              </li>
              <li>
                <span
                  className={
                    "shrink-0 rounded border border-[var(--purpleBorder)] bg-[var(--purpleDim)] px-2 py-0.5 font-mono text-xs whitespace-nowrap text-[var(--purple)]"
                  }
                >
                  Trap
                </span>{" "}
                Never evaluate a model on the cheap/slow tier after using a
                premium tier. A slow model feels dumb even when it&apos;s not —
                the latency alone destroys the experience and poisons your
                judgment.
              </li>
              <li>
                <span
                  className={
                    "shrink-0 rounded border border-[var(--purpleBorder)] bg-[var(--purpleDim)] px-2 py-0.5 font-mono text-xs whitespace-nowrap text-[var(--purple)]"
                  }
                >
                  Codex style
                </span>{" "}
                Goes silent for 20–40 minutes, reads massively before acting,
                rarely needs steering. Great for parallel work — start it and
                context-switch.
              </li>
              <li>
                <span
                  className={
                    "shrink-0 rounded border border-[var(--purpleBorder)] bg-[var(--purpleDim)] px-2 py-0.5 font-mono text-xs whitespace-nowrap text-[var(--purple)]"
                  }
                >
                  Opus style
                </span>{" "}
                Fast to start, interactive, trial-and-error focused, requires
                more steering to read enough code. Needs you to stay present.
                Better for single-session deep work.
              </li>
            </ul>
          </div>

          <div
            className={cn(
              "relative z-1 my-6 overflow-hidden rounded-2xl border border-[var(--purpleBorder)] bg-[var(--bg2)] p-9 before:pointer-events-none before:absolute before:top-[-10px] before:right-5 before:text-[120px] before:text-[var(--purple)] before:opacity-[0.05] before:content-['✦'] dark:bg-[var(--bg2)] [&_code]:rounded [&_code]:bg-[var(--amberDim)] [&_code]:px-1.5 [&_code]:py-px [&_code]:font-mono [&_code]:text-[0.88em] [&_code]:text-[var(--amber)] [&_h3]:mb-4 [&_h3]:text-[22px] [&_h3]:font-bold [&_h3]:text-[var(--purple)] [&_p]:mb-[14px] [&_p]:text-[15px] [&_p]:leading-[1.65] [&_p]:text-[var(--muted2)] [&_strong]:font-semibold [&_strong]:text-[var(--text)]",
              "border-[var(--cyanBorder)] bg-[var(--bg2)] before:text-[var(--cyan)] dark:bg-[linear-gradient(135deg,#0f1f1a_0%,#0a0f1a_100%)] [&_h3]:text-[var(--cyan)]"
            )}
          >
            <h3>T-6 · Make the Agent Aware of Its Own System</h3>
            <p>
              This is what Peter calls the moment things became truly powerful
              with OpenClaw. He made the agent fully self-aware: it knows its
              own source code, its own documentation, which model it runs on,
              what configuration is active. That self-knowledge is what enabled
              self-modification.
            </p>
            <p> You can do the same for any project:</p>
            <ul
              className={
                "mt-4 flex list-none flex-col gap-2.5 [&_li]:flex [&_li]:items-start [&_li]:gap-3 [&_li]:text-sm [&_li]:text-[var(--muted2)]"
              }
            >
              <li>
                <span
                  className={
                    "shrink-0 rounded border border-[var(--purpleBorder)] bg-[var(--purpleDim)] px-2 py-0.5 font-mono text-xs whitespace-nowrap text-[var(--purple)]"
                  }
                >
                  System prompt
                </span>{" "}
                Tell the agent explicitly: &ldquo;You are running on [model].
                The project structure is X. The main config lives at Y. Your own
                documentation is at Z.&rdquo;
              </li>
              <li>
                <span
                  className={
                    "shrink-0 rounded border border-[var(--purpleBorder)] bg-[var(--purpleDim)] px-2 py-0.5 font-mono text-xs whitespace-nowrap text-[var(--purple)]"
                  }
                >
                  Self-debugging
                </span>{" "}
                When something breaks, instead of explaining the problem
                yourself, say:{" "}
                <em>
                  &ldquo;Read your own source code. Figure out what&apos;s
                  wrong.&rdquo;
                </em>{" "}
                Self-introspection is faster than your explanation.
              </li>
              <li>
                <span
                  className={
                    "shrink-0 rounded border border-[var(--purpleBorder)] bg-[var(--purpleDim)] px-2 py-0.5 font-mono text-xs whitespace-nowrap text-[var(--purple)]"
                  }
                >
                  Self-modification
                </span>{" "}
                Once an agent understands its own structure, you can ask it to
                update its own config, its own memory files, even its own
                skills. This is not magic — it&apos;s a natural result of full
                self-awareness.
              </li>
            </ul>
            <div
              className={
                "my-4 rounded-lg border border-l-[3px] border-[var(--border2)] border-l-[var(--cyan)] bg-[var(--bg)] px-5 py-[18px] [&_code]:text-[var(--amber)] [&_p]:m-0 [&_p]:font-mono [&_p]:text-[13px] [&_p]:leading-[1.7] [&_p]:text-[var(--muted2)] [&_p+P]:mt-2"
              }
              style={{ marginTop: 16 }}
            >
              <span
                className={
                  "mb-2.5 block font-mono text-[10px] tracking-[2px] text-[var(--cyan)] uppercase"
                }
              >
                → Prompt to trigger self-debugging
              </span>
              <p>
                &ldquo;Don&apos;t wait for me to explain the error. Read your
                own source code, understand how this system works, and figure
                out the root cause yourself.&rdquo;
              </p>
            </div>
          </div>

          <div
            className={cn(
              "relative z-1 my-6 overflow-hidden rounded-2xl border border-[var(--purpleBorder)] bg-[var(--bg2)] p-9 before:pointer-events-none before:absolute before:top-[-10px] before:right-5 before:text-[120px] before:text-[var(--purple)] before:opacity-[0.05] before:content-['✦'] dark:bg-[var(--bg2)] [&_code]:rounded [&_code]:bg-[var(--amberDim)] [&_code]:px-1.5 [&_code]:py-px [&_code]:font-mono [&_code]:text-[0.88em] [&_code]:text-[var(--amber)] [&_h3]:mb-4 [&_h3]:text-[22px] [&_h3]:font-bold [&_h3]:text-[var(--purple)] [&_p]:mb-[14px] [&_p]:text-[15px] [&_p]:leading-[1.65] [&_p]:text-[var(--muted2)] [&_strong]:font-semibold [&_strong]:text-[var(--text)]",
              "border-[var(--amberBorder)] bg-[var(--bg2)] before:text-[var(--amber)] dark:bg-[linear-gradient(135deg,#1a1a0f_0%,#0f0f1a_100%)] [&_h3]:text-[var(--amber)]"
            )}
          >
            <h3>T-7 · Think About How the Agent Sees Your Codebase</h3>
            <p>
              The single skill that separates people who get great results from
              people who get mediocre results:{" "}
              <strong>empathy for the agent&apos;s perspective.</strong>
            </p>
            <p>
              The agent starts every session knowing nothing. It discovers your
              codebase like someone walking into a dark room and slowly turning
              on lights. It has no history. No intuition. No accumulated
              context. Peter:
            </p>
            <p
              className={
                "my-4 border-l-2 border-[var(--purple)] pl-4 text-[rgb(167_139_250_/_0.8)] italic"
              }
            >
              &ldquo;You bitch at your stupid AI but you don&apos;t realize that
              they start from nothing and you have a bad project in default that
              doesn&apos;t help them at all. And then they explore your codebase
              which is a pure mess with weird naming. And then people complain
              that the agent&apos;s not good.&rdquo;
            </p>
            <div
              className={
                "my-5 grid grid-cols-1 gap-3 md:grid-cols-[repeat(auto-fit,minmax(240px,1fr))]"
              }
              style={{ marginTop: 16 }}
            >
              <div
                className={
                  "flex items-start gap-3 rounded-[10px] border border-[var(--border)] bg-[var(--bg2)] p-[18px] [&_p]:m-0 [&_p]:text-sm [&_p]:leading-[1.55] [&_p]:text-[var(--muted2)] [&_strong]:font-medium [&_strong]:text-[var(--text)]"
                }
              >
                <div
                  className={
                    "flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[var(--border2)] bg-[var(--bg3)] font-mono text-xs text-[var(--red)]"
                  }
                  style={{ color: "var(--amber)" }}
                >
                  1
                </div>
                <p>
                  Before starting any task, ask yourself:{" "}
                  <strong>what does the agent need to see first?</strong> Point
                  it there explicitly before anything else.
                </p>
              </div>
              <div
                className={
                  "flex items-start gap-3 rounded-[10px] border border-[var(--border)] bg-[var(--bg2)] p-[18px] [&_p]:m-0 [&_p]:text-sm [&_p]:leading-[1.55] [&_p]:text-[var(--muted2)] [&_strong]:font-medium [&_strong]:text-[var(--text)]"
                }
              >
                <div
                  className={
                    "flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[var(--border2)] bg-[var(--bg3)] font-mono text-xs text-[var(--red)]"
                  }
                  style={{ color: "var(--amber)" }}
                >
                  2
                </div>
                <p>
                  Design your codebase for{" "}
                  <strong>agent navigation, not human readability.</strong> Use
                  the names the model naturally picks — they&apos;re in its
                  weights.
                </p>
              </div>
              <div
                className={
                  "flex items-start gap-3 rounded-[10px] border border-[var(--border)] bg-[var(--bg2)] p-[18px] [&_p]:m-0 [&_p]:text-sm [&_p]:leading-[1.55] [&_p]:text-[var(--muted2)] [&_strong]:font-medium [&_strong]:text-[var(--text)]"
                }
              >
                <div
                  className={
                    "flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[var(--border2)] bg-[var(--bg3)] font-mono text-xs text-[var(--red)]"
                  }
                  style={{ color: "var(--amber)" }}
                >
                  3
                </div>
                <p>
                  When you feel frustrated at the agent — pause. Ask:{" "}
                  <strong>what context is it missing?</strong> That&apos;s
                  almost always the real problem.
                </p>
              </div>
              <div
                className={
                  "flex items-start gap-3 rounded-[10px] border border-[var(--border)] bg-[var(--bg2)] p-[18px] [&_p]:m-0 [&_p]:text-sm [&_p]:leading-[1.55] [&_p]:text-[var(--muted2)] [&_strong]:font-medium [&_strong]:text-[var(--text)]"
                }
              >
                <div
                  className={
                    "flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[var(--border2)] bg-[var(--bg3)] font-mono text-xs text-[var(--red)]"
                  }
                  style={{ color: "var(--amber)" }}
                >
                  4
                </div>
                <p>
                  Great agentic engineering is mostly{" "}
                  <strong>context management.</strong> The best prompt is the
                  one that gives the agent exactly what it needs to see —
                  nothing more, nothing less.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── FOOTER ── */}
      <footer
        className={
          "relative z-1 mt-20 border-t border-[var(--border)] px-6 pt-[60px] pb-10 text-center font-mono text-[13px] text-[var(--muted)] [&_p+p]:mt-2 [&_p+p]:opacity-50 [&_span]:text-[var(--cyan)]"
        }
      >
        <div className={"relative z-1 mx-auto max-w-[860px] px-6"}>
          <p>
            The <span>Agentic Engineering Guidebook</span> · Based on Peter
            Steinberger&apos;s methodology · Claude Code Edition
          </p>
          <p>
            You are the architect. The agents are your engineers. Ship fast.
            Iterate always.
          </p>
        </div>
      </footer>
    </div>
  )
}
