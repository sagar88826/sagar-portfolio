"use client"

import * as React from "react"
import {
  ArrowRight,
  ArrowUpRight,
  Bot,
  BriefcaseBusiness,
  Building2,
  FolderGit2,
  Globe,
  Menu,
  Mail,
  Moon,
  SunMedium,
  X,
  type LucideIcon,
} from "lucide-react"
import Link from "next/link"
import { useTheme } from "next-themes"

import { cn } from "@/lib/utils"

import styles from "./portfolio-page.module.css"

type HeroStat = {
  label: string
  value: number
  suffix?: string
}

type BuildTone = "cyan" | "amber"

type BuildItem = {
  id: string
  icon: "ai" | "saas"
  title: string
  description: string
  tags: string[]
  tone: BuildTone
}

type ProjectTone = "ai" | "saas" | "oss" | "full"

type Project = {
  title: string
  subtitle: string
  description: string
  stack: string[]
  tone: ProjectTone
  label: string
  href?: string
}

type SkillGroup = {
  label: string
  tone?: "amber"
  items: Array<{
    label: string
    hot?: boolean
  }>
}

type ExperienceItem = {
  company: string
  role: string
  location: string
  period: string
  bullets: React.ReactNode[]
}

type EducationItem = {
  institution: string
  title: string
  subtitle: string
  period: string
}

type CertificationItem = {
  issuer: string
  title: string
  href: string
}

type ContactLink = {
  label: string
  handle: string
  href: string
  icon: "email" | "linkedin" | "github" | "portfolio"
}

const NAV_LINKS = [
  { href: "#build", label: "What I Build" },
  { href: "#projects", label: "Projects" },
  { href: "#skills", label: "Skills" },
  { href: "#experience", label: "Experience" },
  { href: "/guidebooks", label: "Guidebook" },
] as const

const HERO_STATS: HeroStat[] = [
  { value: 93, suffix: "+", label: "tRPC Procedures" },
  { value: 400, suffix: "+", label: "Employees Served" },
  { value: 15, label: "AI Prototype Chains" },
  { value: 14, label: "DB Tables (SQLite)" },
]

const MARQUEE_ITEMS = [
  "RAG Pipelines",
  "Text-to-SQL",
  "LlamaIndex",
  "NVIDIA NIM LLM",
  "tRPC",
  "FastAPI",
  "TypeScript",
  "React 18",
  "Socket.io",
  "MongoDB",
  "Docker",
  "AWS EC2",
  "Casbin RBAC",
  "Turborepo",
  "Pydantic v2",
  "SSE Streaming",
] as const

const BUILD_ITEMS: BuildItem[] = [
  {
    id: "01",
    icon: "ai",
    title: "AI & LLM Systems",
    description:
      "End-to-end RAG pipelines, Text-to-SQL engines with semantic layers, intent classifiers, hallucination mitigation stacks, and real-time SSE token streaming. Powered by NVIDIA NIM, LlamaIndex, and FastAPI.",
    tags: [
      "RAG Pipelines",
      "Text-to-SQL",
      "LlamaIndex",
      "NVIDIA NIM",
      "FastAPI",
      "Pydantic v2",
      "OCR / LlamaParse",
    ],
    tone: "cyan",
  },
  {
    id: "02",
    icon: "saas",
    title: "Enterprise Full-Stack SaaS",
    description:
      "Production-grade monorepo platforms with end-to-end type safety, real-time WebSocket communication, multi-role RBAC, CI/CD pipelines, and cross-platform mobile delivery from a single codebase.",
    tags: [
      "React 18 + TypeScript",
      "tRPC v11",
      "Casbin RBAC",
      "Socket.io",
      "Turborepo",
      "MongoDB",
      "Docker + AWS EC2",
    ],
    tone: "amber",
  },
]

const PROJECTS: Project[] = [
  {
    title: "TISuite",
    subtitle: "HR & Expense Management Platform",
    description:
      "Production HR SaaS serving 400+ employees. 93 end-to-end type-safe tRPC procedures, 429 UI components, Casbin RBAC with 4 role tiers, full audit logging, and real-time bidirectional chat via Socket.io.",
    stack: [
      "React 18",
      "TypeScript",
      "tRPC v11",
      "Socket.io",
      "Casbin",
      "MongoDB",
      "Turborepo",
      "Docker",
      "Capacitor",
    ],
    tone: "saas",
    label: "Enterprise SaaS",
  },
  {
    title: "Invoice Intelligence",
    subtitle: "RAG + Text-to-SQL for B2B Procurement",
    description:
      "6-step Text-to-SQL pipeline with governed semantic layer. 3-tier hybrid NLU classifier (~40 intents), multi-backend PDF OCR, real-time SSE streaming, and multi-layer hallucination mitigation.",
    stack: [
      "FastAPI",
      "LlamaIndex",
      "NVIDIA NIM",
      "LlamaParse",
      "Pydantic v2",
      "SQLAlchemy",
      "Docling",
      "SQLite",
    ],
    tone: "ai",
    label: "AI / LLM",
  },
  {
    title: "Santra CLI",
    subtitle: "AI Coding Assistant - Mar 2026",
    description:
      "Open-source AI CLI coding assistant with Bun and TypeScript supporting code generation, refactoring, and prompt management. Companion Next.js web interface with real-time prompt editing.",
    stack: [
      "Bun",
      "TypeScript",
      "Ink",
      "Next.js",
      "Turborepo",
      "Tailwind CSS 4",
    ],
    tone: "oss",
    label: "Open Source",
    href: "https://github.com/santra-ai/santra-cli",
  },
  {
    title: "Rental Property System",
    subtitle: "Airbnb-style Platform - Feb 2026",
    description:
      "Full-stack rental platform with 40+ listings, calendar-based booking, Leaflet/Google Maps integration, Recharts analytics, PostHog tracking, and JWT auth backed by MongoDB.",
    stack: [
      "React 18",
      "TypeScript",
      "tRPC",
      "TanStack Query",
      "MongoDB",
      "Leaflet",
      "PostHog",
    ],
    tone: "full",
    label: "Full-Stack",
    href: "https://new-beta-ruby.vercel.app/",
  },
  {
    title: "Saan Makhana",
    subtitle: "Headless E-Commerce - Jan 2026",
    description:
      "Headless e-commerce platform with 15+ product SKUs, cart, and checkout. Next.js frontend connected to Shopify headless CMS via REST API with full TypeScript coverage and Zod validation.",
    stack: [
      "Next.js",
      "TypeScript",
      "Shopify",
      "Zod",
      "Tailwind CSS",
      "React Hook Form",
    ],
    tone: "full",
    label: "E-Commerce",
  },
  {
    title: "Startup Social Platform",
    subtitle: "Investor Matching - 2023",
    description:
      "Social media platform for fundraising with post feeds, investor matching, community engagement, and real-time notifications. Page load times under 2 seconds with full TypeScript coverage.",
    stack: [
      "Next.js",
      "Node.js",
      "MongoDB",
      "Tailwind CSS",
      "Zod",
      "TypeScript",
    ],
    tone: "full",
    label: "Full-Stack",
  },
]

const SKILL_GROUPS: SkillGroup[] = [
  {
    label: "Languages",
    items: [
      { label: "TypeScript", hot: true },
      { label: "Python", hot: true },
      { label: "JavaScript" },
      { label: "SQL" },
    ],
  },
  {
    label: "Frontend",
    items: [
      { label: "React 18", hot: true },
      { label: "Next.js" },
      { label: "Tailwind CSS" },
      { label: "TanStack Query" },
      { label: "Redux Toolkit" },
      { label: "Radix UI" },
      { label: "Framer Motion" },
      { label: "Zod" },
    ],
  },
  {
    label: "Backend & APIs",
    items: [
      { label: "tRPC v11", hot: true },
      { label: "FastAPI", hot: true },
      { label: "Node.js" },
      { label: "Express" },
      { label: "Pydantic v2" },
      { label: "Socket.io" },
      { label: "REST" },
      { label: "SSE Streaming" },
      { label: "JWT" },
    ],
  },
  {
    label: "AI & ML",
    tone: "amber",
    items: [
      { label: "RAG Pipelines", hot: true },
      { label: "Text-to-SQL", hot: true },
      { label: "LlamaIndex", hot: true },
      { label: "NVIDIA NIM" },
      { label: "LlamaParse" },
      { label: "Docling" },
      { label: "BM25" },
      { label: "OpenAI SDK" },
      { label: "Ollama" },
    ],
  },
  {
    label: "Databases & ORM",
    items: [
      { label: "MongoDB", hot: true },
      { label: "SQLite" },
      { label: "PostgreSQL" },
      { label: "MySQL" },
      { label: "Redis" },
      { label: "Mongoose" },
      { label: "SQLAlchemy" },
      { label: "Prisma" },
    ],
  },
  {
    label: "DevOps & Tools",
    items: [
      { label: "Docker" },
      { label: "Turborepo" },
      { label: "CircleCI" },
      { label: "AWS EC2" },
      { label: "AWS S3" },
      { label: "Vitest" },
      { label: "pytest" },
      { label: "MSW" },
      { label: "Vite" },
      { label: "Bun" },
    ],
  },
]

const EXPERIENCE: ExperienceItem[] = [
  {
    company: "Techinterio Private Limited",
    role: "Full Stack Engineer",
    location: "Noida, Uttar Pradesh",
    period: "Sep 2023 - Present",
    bullets: [
      <>
        Architected <strong>TISuite</strong>, a production-grade enterprise HR &
        Expense SaaS serving <strong>400+ employees</strong> across attendance,
        leave, expense, and performance modules.
      </>,
      <>
        Designed a fully type-safe API layer with{" "}
        <strong>93 tRPC procedures</strong>, <strong>429 UI components</strong>{" "}
        across 30 routes, and <strong>24+ Mongoose models</strong> for
        full-stack data consistency.
      </>,
      <>
        Implemented <strong>Casbin RBAC</strong> with 4 role tiers and full
        audit logging; real-time bidirectional chat via{" "}
        <strong>Socket.io 4</strong> with JWT authentication.
      </>,
      <>
        Engineered a <strong>6-step Text-to-SQL pipeline</strong> with a
        governed semantic layer and{" "}
        <strong>3-tier hybrid NLU intent classifier</strong> (~40 intents)
        powered by <strong>NVIDIA NIM LLM + LlamaIndex RAG</strong>, reducing
        report generation time by <strong>60%</strong>.
      </>,
      <>
        Built a <strong>RAG invoice intelligence API</strong> (async FastAPI,
        Pydantic v2, 14-table schema) with multi-backend PDF OCR, multi-layer
        hallucination mitigation, and real-time SSE token streaming.
      </>,
    ],
  },
  {
    company: "Techinterio Private Limited",
    role: "Full Stack Developer Intern",
    location: "Noida, Uttar Pradesh",
    period: "Jun 2023 - Aug 2023",
    bullets: [
      <>
        Developed a <strong>social media platform</strong> for fundraising and
        startups with post feeds, investor matching, and real-time notifications
        using <strong>Next.js, Node.js, and MongoDB</strong>.
      </>,
      <>
        Achieved page load times <strong>under 2 seconds</strong> with full{" "}
        <strong>TypeScript</strong> coverage, plus Tailwind CSS, Zod schema
        validation, and React Hook Form throughout.
      </>,
    ],
  },
]

const EDUCATION: EducationItem[] = [
  {
    institution: "GLA University - Mathura, UP",
    title: "Master of Computer Applications (MCA)",
    subtitle: "Computer Software Engineering",
    period: "Oct 2024 - Oct 2026",
  },
  {
    institution: "Glocal University - Saharanpur, UP",
    title: "Bachelor of Computer Applications (BCA)",
    subtitle: "Information Technology - CGPA: 8+/10",
    period: "Sep 2020 - Aug 2023",
  },
]

const CERTIFICATIONS: CertificationItem[] = [
  {
    issuer: "LinkedIn Learning - Dec 2025",
    title: "Hands-On AI: RAG using LlamaIndex",
    href: "https://www.linkedin.com/learning/certificates/bcd68f53fbb35387b3b5476e183635b10bf31aaa30ca4dd518d6140ee0f0ee0a",
  },
  {
    issuer: "MongoDB - Jul 2025",
    title: "Building AI-Powered Search with MongoDB Vector Search",
    href: "https://www.credly.com/badges/222a7319-b400-4c68-92e6-244d05bd3299/linked_in_profile",
  },
]

const CONTACT_LINKS: ContactLink[] = [
  {
    label: "Email",
    handle: "sagarmandal88826@gmail.com",
    href: "mailto:sagarmandal88826@gmail.com",
    icon: "email",
  },
  {
    label: "LinkedIn",
    handle: "linkedin.com/in/sagarmandal88826",
    href: "https://linkedin.com/in/sagarmandal88826",
    icon: "linkedin",
  },
  {
    label: "GitHub",
    handle: "github.com/sagar88826",
    href: "https://github.com/sagar88826",
    icon: "github",
  },
  {
    label: "Portfolio",
    handle: "sagarmandal.in",
    href: "https://sagarmandal.in",
    icon: "portfolio",
  },
]

const BUILD_ICON_MAP: Record<BuildItem["icon"], LucideIcon> = {
  ai: Bot,
  saas: Building2,
}

const CONTACT_ICON_MAP: Record<ContactLink["icon"], LucideIcon> = {
  email: Mail,
  linkedin: BriefcaseBusiness,
  github: FolderGit2,
  portfolio: Globe,
}

const PARTICLES = Array.from({ length: 18 }, (_, index) => ({
  size: 1.8 + (index % 4) * 0.7,
  left: `${(index * 13 + 7) % 100}%`,
  top: `${(index * 17 + 11) % 100}%`,
  duration: `${11 + (index % 6) * 3}s`,
  delay: `${index * -1.35}s`,
}))

function getProjectToneClass(tone: ProjectTone) {
  switch (tone) {
    case "ai":
      return styles.projectTagAi
    case "saas":
      return styles.projectTagSaas
    case "oss":
      return styles.projectTagOss
    case "full":
      return styles.projectTagFull
    default:
      return ""
  }
}

export function PortfolioPage() {
  const [glitchActive, setGlitchActive] = React.useState(false)
  const [mobileNavOpen, setMobileNavOpen] = React.useState(false)

  React.useEffect(() => {
    let timeoutId = 0

    const intervalId = window.setInterval(() => {
      setGlitchActive(true)
      timeoutId = window.setTimeout(() => {
        setGlitchActive(false)
      }, 220)
    }, 3500)

    return () => {
      window.clearInterval(intervalId)
      window.clearTimeout(timeoutId)
    }
  }, [])

  return (
    <main className={styles.page}>
      {PARTICLES.map((particle, index) => (
        <span
          key={index}
          aria-hidden="true"
          className={styles.particle}
          style={{
            width: `${particle.size}px`,
            height: `${particle.size}px`,
            left: particle.left,
            top: particle.top,
            animationDuration: particle.duration,
            animationDelay: particle.delay,
          }}
        />
      ))}

      <nav className={styles.nav}>
        <div className={styles.navLogo}>sm.</div>
        <div className={styles.navLinks}>
          {NAV_LINKS.map((link) => (
            <Link key={link.href} href={link.href}>
              {link.label}
            </Link>
          ))}
        </div>
        <div className={styles.navRight}>
          <ThemeToggle />
          <a href="#contact" className={styles.navCta}>
            Get in Touch
            <ArrowRight className={styles.inlineIcon} />
          </a>
          <button
            type="button"
            className={styles.mobileNavToggle}
            aria-expanded={mobileNavOpen}
            aria-controls="mobile-nav"
            aria-label={mobileNavOpen ? "Close navigation menu" : "Open navigation menu"}
            onClick={() => setMobileNavOpen((open) => !open)}
          >
            {mobileNavOpen ? (
              <X className={styles.mobileNavIcon} />
            ) : (
              <Menu className={styles.mobileNavIcon} />
            )}
          </button>
        </div>
        <div
          id="mobile-nav"
          className={cn(
            styles.mobileNavPanel,
            mobileNavOpen && styles.mobileNavPanelOpen
          )}
        >
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={styles.mobileNavLink}
              onClick={() => setMobileNavOpen(false)}
            >
              {link.label}
            </Link>
          ))}
          <a
            href="#contact"
            className={styles.mobileNavCta}
            onClick={() => setMobileNavOpen(false)}
          >
            Get in Touch
            <ArrowRight className={styles.inlineIcon} />
          </a>
        </div>
      </nav>

      <section className={styles.heroSection}>
        <div className={styles.hero}>
          <div className={styles.heroContent}>
            <div className={styles.availabilityPill}>
              <span className={styles.availabilityDot} />
              Available for opportunities
            </div>

            <div className={styles.heroEyebrow}>
              Full Stack Engineer - AI Systems
            </div>

            <h1 className={styles.heroName}>
              <span
                className={cn(
                  styles.glitchWrap,
                  glitchActive && styles.glitchActive
                )}
                data-text="Sagar"
              >
                Sagar
              </span>
              <br />
              <em>Mandal</em>
            </h1>

            <div className={styles.heroRoleCode}>
              <span className={styles.codeKeyword}>const</span> role ={" "}
              <span className={styles.codeString}>
                &quot;Full Stack &amp; AI Engineer&quot;
              </span>
              <span className={styles.cursor} />
            </div>

            <p className={styles.heroDescription}>
              Full Stack Engineer at Techinterio, building RAG pipelines,
              Text-to-SQL engines, and enterprise HR SaaS. Based in Noida,
              India.
            </p>

            <div className={styles.heroActions}>
              <a
                href="https://github.com/sagar88826"
                target="_blank"
                rel="noreferrer"
                className={styles.primaryButton}
              >
                View GitHub
                <ArrowUpRight className={styles.inlineIcon} />
              </a>
              <a
                href="https://linkedin.com/in/sagarmandal88826"
                target="_blank"
                rel="noreferrer"
                className={styles.ghostButton}
              >
                LinkedIn
              </a>
              <a
                href="https://sagarmandal.in"
                target="_blank"
                rel="noreferrer"
                className={styles.ghostButton}
              >
                Portfolio
                <ArrowUpRight className={styles.inlineIcon} />
              </a>
            </div>

            <div className={styles.heroStats}>
              {HERO_STATS.map((stat) => (
                <AnimatedStat key={stat.label} {...stat} />
              ))}
            </div>
          </div>

          <div className={styles.heroTerminal}>
            <div className={styles.terminalBar}>
              <span className={styles.dotRed} />
              <span className={styles.dotYellow} />
              <span className={styles.dotGreen} />
              <span className={styles.terminalFilename}>trpc-router.ts</span>
            </div>

            <div className={styles.terminalBody}>
              <div className={styles.codeLine}>
                <span className={styles.lineNumber}>01</span>
                <span>
                  <span className={styles.codeKeyword}>import</span>{" "}
                  <span className={styles.codeText}>
                    {"{ router, publicProcedure }"}
                  </span>{" "}
                  <span className={styles.codeKeyword}>from</span>{" "}
                  <span className={styles.codeString}>&quot;./trpc&quot;</span>
                </span>
              </div>
              <div className={styles.codeLine}>
                <span className={styles.lineNumber}>02</span>
                <span>
                  <span className={styles.codeKeyword}>import</span>{" "}
                  <span className={styles.codeText}>{"{ z }"}</span>{" "}
                  <span className={styles.codeKeyword}>from</span>{" "}
                  <span className={styles.codeString}>&quot;zod&quot;</span>
                </span>
              </div>
              <div className={styles.codeLine}>
                <span className={styles.lineNumber}>03</span>
                <span />
              </div>
              <div className={styles.codeLine}>
                <span className={styles.lineNumber}>04</span>
                <span>
                  <span className={styles.codeKeyword}>export const</span>{" "}
                  <span className={styles.codeFunction}>appRouter</span>{" "}
                  <span className={styles.codeText}>{"= router({"}</span>
                </span>
              </div>
              <div className={styles.codeLine}>
                <span className={styles.lineNumber}>05</span>
                <span className={styles.indent1}>
                  <span className={styles.codeFunction}>getInvoice</span>
                  <span className={styles.codeText}>: publicProcedure</span>
                </span>
              </div>
              <div className={styles.codeLine}>
                <span className={styles.lineNumber}>06</span>
                <span className={styles.indent2}>
                  <span className={styles.codeText}>.input(z.string())</span>
                </span>
              </div>
              <div className={styles.codeLine}>
                <span className={styles.lineNumber}>07</span>
                <span className={styles.indent2}>
                  <span className={styles.codeText}>.query(</span>
                  <span className={styles.codeKeyword}>async</span>{" "}
                  <span className={styles.codeText}>{"({ input }) => {"}</span>
                </span>
              </div>
              <div className={styles.codeLine}>
                <span className={styles.lineNumber}>08</span>
                <span className={cn(styles.indent3, styles.codeComment)}>
                  {"// RAG -> Text-to-SQL pipeline"}
                </span>
              </div>
              <div className={styles.codeLine}>
                <span className={styles.lineNumber}>09</span>
                <span className={styles.indent3}>
                  <span className={styles.codeKeyword}>return await</span>{" "}
                  <span className={styles.codeFunction}>rag</span>
                  <span className={styles.codeText}>.query(input);</span>
                </span>
              </div>
              <div className={styles.codeLine}>
                <span className={styles.lineNumber}>10</span>
                <span className={styles.indent2}>
                  <span className={styles.codeText}>{"}),"}</span>
                </span>
              </div>
              <div className={styles.codeLine}>
                <span className={styles.lineNumber}>11</span>
                <span>
                  <span className={styles.codeText}>{"});"}</span>
                </span>
              </div>
              <div className={styles.codeLine}>
                <span className={styles.lineNumber}>12</span>
                <span />
              </div>
              <div className={styles.codeLine}>
                <span className={styles.lineNumber}>13</span>
                <span>
                  <span className={styles.codeKeyword}>export type</span>{" "}
                  <span className={styles.codeFunction}>AppRouter</span>{" "}
                  <span className={styles.codeText}>=</span>{" "}
                  <span className={styles.codeKeyword}>typeof</span>{" "}
                  <span className={styles.codeFunction}>appRouter</span>
                </span>
              </div>
            </div>

            <div className={styles.terminalBadge}>AI_ENGINE_READY</div>
          </div>
        </div>
      </section>

      <div className={styles.marqueeWrap}>
        <div className={styles.marqueeTrack}>
          {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map((item, index) => (
            <div key={`${item}-${index}`} className={styles.marqueeItem}>
              <span className={styles.marqueeDot} />
              {item}
            </div>
          ))}
        </div>
      </div>

      <div className={styles.divider} />

      <section
        id="build"
        className={cn(styles.anchorSection, styles.sectionWrap)}
      >
        <div className={styles.sectionLabel}>Expertise</div>
        <h2 className={styles.sectionHeading}>
          What I <em>build</em>
        </h2>

        <div className={styles.buildGrid}>
          {BUILD_ITEMS.map((item) => {
            const Icon = BUILD_ICON_MAP[item.icon]

            return (
              <article
                key={item.id}
                className={cn(
                  styles.buildCard,
                  item.tone === "amber" && styles.buildCardAmber
                )}
              >
                <div className={styles.buildNumber}>{item.id}</div>
                <div
                  className={cn(
                    styles.buildIcon,
                    item.tone === "amber"
                      ? styles.buildIconAmber
                      : styles.buildIconCyan
                  )}
                >
                  <Icon className={styles.buildIconSvg} />
                </div>
                <h3>{item.title}</h3>
                <p>{item.description}</p>
                <div className={styles.tagList}>
                  {item.tags.map((tag) => (
                    <span
                      key={tag}
                      className={cn(
                        styles.tag,
                        item.tone === "amber" ? styles.tagAmber : styles.tagCyan
                      )}
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </article>
            )
          })}
        </div>
      </section>

      <div className={styles.divider} />

      <section
        id="projects"
        className={cn(styles.anchorSection, styles.sectionWrap)}
      >
        <div className={styles.sectionLabel}>Work</div>
        <h2 className={styles.sectionHeading}>
          Selected <em>projects</em>
        </h2>

        <div className={styles.projectsGrid}>
          {PROJECTS.map((project) => (
            <article key={project.title} className={styles.projectCard}>
              <div className={styles.projectHeader}>
                <span
                  className={cn(
                    styles.projectTag,
                    getProjectToneClass(project.tone)
                  )}
                >
                  {project.label}
                </span>
                {project.href ? (
                  <a
                    href={project.href}
                    target="_blank"
                    rel="noreferrer"
                    className={styles.projectLink}
                    aria-label={`Open ${project.title}`}
                  >
                    <ArrowUpRight className={styles.projectLinkIcon} />
                  </a>
                ) : (
                  <span className={styles.projectLinkMuted} aria-hidden="true">
                    <ArrowUpRight className={styles.projectLinkIcon} />
                  </span>
                )}
              </div>
              <h3 className={styles.projectTitle}>{project.title}</h3>
              <div className={styles.projectSubtitle}>{project.subtitle}</div>
              <p className={styles.projectDescription}>{project.description}</p>
              <div className={styles.projectStack}>
                {project.stack.map((item) => (
                  <span key={item} className={styles.stackChip}>
                    {item}
                  </span>
                ))}
              </div>
            </article>
          ))}
        </div>
      </section>

      <div className={styles.divider} />

      <section
        id="skills"
        className={cn(styles.anchorSection, styles.sectionWrap)}
      >
        <div className={styles.sectionLabel}>Toolkit</div>
        <h2 className={styles.sectionHeading}>
          Technical <em>skills</em>
        </h2>

        <div className={styles.skillsGrid}>
          {SKILL_GROUPS.map((group) => (
            <article key={group.label} className={styles.skillGroup}>
              <div
                className={cn(
                  styles.skillGroupLabel,
                  group.tone === "amber" && styles.skillGroupLabelAmber
                )}
              >
                {group.label}
              </div>
              <div className={styles.skillItems}>
                {group.items.map((item) => (
                  <span
                    key={item.label}
                    className={cn(
                      styles.skillPill,
                      item.hot && styles.skillPillHot
                    )}
                  >
                    {item.label}
                  </span>
                ))}
              </div>
            </article>
          ))}
        </div>
      </section>

      <div className={styles.divider} />

      <section
        id="experience"
        className={cn(styles.anchorSection, styles.sectionWrap)}
      >
        <div className={styles.sectionLabel}>History</div>
        <h2 className={styles.sectionHeading}>
          Work <em>experience</em>
        </h2>

        {EXPERIENCE.map((item) => (
          <article
            key={`${item.company}-${item.role}`}
            className={styles.experienceBlock}
          >
            <div className={styles.experienceHeader}>
              <div>
                <div className={styles.experienceCompany}>{item.company}</div>
                <div className={styles.experienceRole}>{item.role}</div>
                <div className={styles.experienceLocation}>{item.location}</div>
              </div>
              <div className={styles.experiencePeriod}>{item.period}</div>
            </div>
            <ul className={styles.experienceBullets}>
              {item.bullets.map((bullet, index) => (
                <li key={index}>{bullet}</li>
              ))}
            </ul>
          </article>
        ))}
      </section>

      <div className={styles.divider} />

      <section className={styles.sectionWrap}>
        <div className={styles.sectionLabel}>Background</div>
        <h2 className={styles.sectionHeading}>
          Education &amp; <em>certifications</em>
        </h2>

        <div className={styles.twoColumnGrid}>
          {EDUCATION.map((item) => (
            <article key={item.title} className={styles.educationCard}>
              <div className={styles.experienceCompany}>{item.institution}</div>
              <h4 className={styles.educationTitle}>{item.title}</h4>
              <div className={styles.educationSubtitle}>{item.subtitle}</div>
              <div className={styles.periodText}>{item.period}</div>
            </article>
          ))}

          {CERTIFICATIONS.map((item) => (
            <article key={item.title} className={styles.certificationCard}>
              <div className={styles.experienceCompany}>{item.issuer}</div>
              <h4 className={styles.educationTitle}>{item.title}</h4>
              <a
                href={item.href}
                target="_blank"
                rel="noreferrer"
                className={styles.credentialLink}
              >
                View Credential
                <ArrowRight className={styles.inlineIcon} />
              </a>
            </article>
          ))}
        </div>
      </section>

      <div className={styles.divider} />

      <section
        id="contact"
        className={cn(styles.anchorSection, styles.contactSection)}
      >
        <div className={styles.contactLeft}>
          <div className={styles.contactLabel}>Contact</div>
          <h2 className={styles.contactHeading}>
            Let&apos;s build something <em>great</em>
          </h2>
          <p className={styles.contactDescription}>
            Open to full-time roles, freelance projects, and interesting
            collaborations in AI systems and full-stack engineering.
          </p>
        </div>

        <div className={styles.contactLinks}>
          {CONTACT_LINKS.map((item) => {
            const Icon = CONTACT_ICON_MAP[item.icon]

            return (
              <a
                key={item.label}
                href={item.href}
                target={item.href.startsWith("mailto:") ? undefined : "_blank"}
                rel={item.href.startsWith("mailto:") ? undefined : "noreferrer"}
                className={styles.contactLink}
              >
                <div className={styles.contactLinkLeft}>
                  <div className={styles.contactIcon}>
                    <Icon className={styles.contactIconSvg} />
                  </div>
                  <div>
                    <div className={styles.contactName}>{item.label}</div>
                    <div className={styles.contactHandle}>{item.handle}</div>
                  </div>
                </div>
                <ArrowUpRight className={styles.contactArrow} />
              </a>
            )
          })}
        </div>
      </section>

      <footer className={styles.footer}>
        <p>
          &copy; 2026 <span>Sagar Mandal</span>. Full Stack &amp; AI Engineer.
        </p>
        <p className={styles.footerMeta}>
          Noida, India - <span>+91 8506020984</span>
        </p>
      </footer>
    </main>
  )
}

function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme()
  const [mounted, setMounted] = React.useState(false)

  React.useEffect(() => {
    setMounted(true)
  }, [])

  const activeTheme = mounted ? (resolvedTheme ?? "dark") : "dark"

  return (
    <div className={styles.themeToggle} role="group" aria-label="Theme toggle">
      <button
        type="button"
        aria-label="Dark mode"
        aria-pressed={activeTheme === "dark"}
        className={cn(
          styles.themeButton,
          activeTheme === "dark" && styles.themeButtonActive
        )}
        onClick={() => setTheme("dark")}
      >
        <Moon className={styles.themeIcon} />
      </button>
      <button
        type="button"
        aria-label="Light mode"
        aria-pressed={activeTheme === "light"}
        className={cn(
          styles.themeButton,
          activeTheme === "light" && styles.themeButtonActive
        )}
        onClick={() => setTheme("light")}
      >
        <SunMedium className={styles.themeIcon} />
      </button>
    </div>
  )
}

function AnimatedStat({ label, value, suffix }: HeroStat) {
  const ref = React.useRef<HTMLDivElement | null>(null)
  const [inView, setInView] = React.useState(false)
  const [displayValue, setDisplayValue] = React.useState(0)

  React.useEffect(() => {
    const node = ref.current

    if (!node || inView) {
      return
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0]

        if (!entry?.isIntersecting) {
          return
        }

        setInView(true)
        observer.disconnect()
      },
      { threshold: 0.6 }
    )

    observer.observe(node)

    return () => {
      observer.disconnect()
    }
  }, [inView])

  React.useEffect(() => {
    if (!inView) {
      return
    }

    let frameId = 0
    const startedAt = performance.now()
    const duration = 1600

    const tick = (now: number) => {
      const progress = Math.min((now - startedAt) / duration, 1)
      setDisplayValue(Math.round(progress * value))

      if (progress < 1) {
        frameId = window.requestAnimationFrame(tick)
      }
    }

    frameId = window.requestAnimationFrame(tick)

    return () => {
      window.cancelAnimationFrame(frameId)
    }
  }, [inView, value])

  return (
    <div ref={ref} className={styles.stat}>
      <div className={styles.statValue}>
        {displayValue}
        {suffix ? <span className={styles.statSuffix}>{suffix}</span> : null}
      </div>
      <div className={styles.statLabel}>{label}</div>
    </div>
  )
}
