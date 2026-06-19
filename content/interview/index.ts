/**
 * Interview Prep — MDX Content Manifest
 *
 * Maps each interview track to its MDX file path and metadata.
 * Used by the MDX renderer pages in /app/guidebooks/interview-prep/.
 */

export type Track = {
  id: string
  label: string
  icon: string
  color: string
  file: string          // relative to /content/interview/
  description: string
  sections: string[]
  questionCount: number
}

export const INTERVIEW_TRACKS: Track[] = [
  {
    id: "js",
    label: "JavaScript",
    icon: "📜",
    color: "#b45309",   // amber
    file: "js-fundamentals.mdx",
    description: "Core JS concepts: data types, hoisting, closures, the event loop, scope, ES6+ features, arrays, and more.",
    sections: ["HTML & CSS", "JS Fundamentals", "Exact Output & Tricks", "Coding Challenges & Polyfills"],
    questionCount: 88,
  },
  {
    id: "node",
    label: "Node.js",
    icon: "🟩",
    color: "#1a9e5f",   // green
    file: "nodejs.mdx",
    description: "Node.js internals, event loop, streams, modules, databases, backend patterns, and scalability.",
    sections: ["Node.js, Databases & Backend", "Web Storage & Architecture", "Node.js Follow-up Questions"],
    questionCount: 24,
  },
  {
    id: "react",
    label: "React.js",
    icon: "⚛️",
    color: "#009981",   // cyan
    file: "reactjs.mdx",
    description: "React hooks, lifecycle, reconciliation, Fiber, state management, Next.js, SSR/SSG, and framework comparisons.",
    sections: ["React & Frontend Frameworks", "Advanced Framework Comparisons"],
    questionCount: 38,
  },
  {
    id: "santra",
    label: "Santra CLI",
    icon: "🤖",
    color: "#7c3aed",   // purple
    file: "santra-cli.mdx",
    description: "Deep-dive into the Santra CLI project: architecture, TypeScript, AI agents, streaming, error handling, CLI/TUI, testing, and system design.",
    sections: [
      "Architecture & System Design",
      "TypeScript & Language Features",
      "AI / LLM Agent System Design",
      "Prompt Classification",
      "Streaming & Parsing",
      "Error Handling & Resilience",
      "CLI / TUI",
      "Programmatic Agent Runner",
      "Tool Execution",
      "Web Application",
      "Authentication & Security",
      "Testing",
      "Build & Tooling",
      "Design Patterns",
      "Performance & Scalability",
      "General Software Engineering",
      "Code Deep Dives",
      "Hypothetical / Design",
      "Data Structures & Algorithms Patterns",
      "System Design for Junior–Mid Engineers",
    ],
    questionCount: 300,
  },
]

export function getTrackById(id: string): Track | undefined {
  return INTERVIEW_TRACKS.find((t) => t.id === id)
}
