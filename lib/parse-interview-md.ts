/**
 * Parses raw Markdown interview Q&A files into structured data.
 *
 * Handles patterns like:
 *   ## 17. JavaScript Fundamentals        → section heading
 *   # Category 1: HTML, CSS & Web...      → section heading (alternative)
 *   ### Monorepo Design                   → sub-section heading (optional)
 *   **Q187. Where is the best place...?** → question
 *   ### Q1. What is the difference...     → question (alternative)
 *   **A:** The `<script>` tag...          → answer start (runs until next Q or section)
 *   (or answer starts without **A:** marker)
 */

export type ParsedQA = {
  /** e.g. "Q187" */
  id: string
  /** Full question text (without the Q###. prefix) */
  question: string
  /** Full answer text (may include markdown for code blocks, tables, lists) */
  answer: string
}

export type ParsedSection = {
  id: string
  title: string
  questions: ParsedQA[]
}

export function parseInterviewMarkdown(source: string): ParsedSection[] {
  const lines = source.split("\n")
  const sections: ParsedSection[] = []

  let currentSection: ParsedSection | null = null
  let currentQA: { id: string; question: string; answerLines: string[] } | null = null
  let collectingAnswer = false
  let inFrontmatter = false

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    const trimmed = line.trim()

    // Handle frontmatter blocks (--- ... ---)
    // These appear at the start of the file and between category sections
    if (trimmed === "---") {
      // Check if this starts a frontmatter block by looking at next lines
      if (i + 1 < lines.length && /^(title|icon|track|category):/.test(lines[i + 1].trim())) {
        // Flush current Q&A before frontmatter
        if (currentQA && currentSection) {
          currentSection.questions.push(flushQA(currentQA))
          currentQA = null
          collectingAnswer = false
        }
        inFrontmatter = true
        continue
      }
      if (inFrontmatter) {
        inFrontmatter = false
        continue
      }
      // Regular --- separator between Q&A blocks
      if (currentQA && currentSection && collectingAnswer) {
        currentSection.questions.push(flushQA(currentQA))
        currentQA = null
        collectingAnswer = false
      }
      continue
    }

    // Skip lines inside frontmatter
    if (inFrontmatter) continue

    // Section heading: ## 17. JavaScript Fundamentals OR # Category 1: HTML, CSS & Web Fundamentals
    const sectionMatch = line.match(/^(?:##\s+(\d+)\.\s+(.+)|#\s+Category\s+(\d+):\s+(.+))/)
    if (sectionMatch) {
      // Flush current Q&A
      if (currentQA && currentSection) {
        currentSection.questions.push(flushQA(currentQA))
        currentQA = null
      }
      collectingAnswer = false

      const sectionNum = sectionMatch[1] || sectionMatch[3]
      const sectionTitle = (sectionMatch[2] || sectionMatch[4]).trim()
      currentSection = {
        id: `section-${sectionNum}`,
        title: sectionTitle,
        questions: [],
      }
      sections.push(currentSection)
      continue
    }

    // Sub-section heading: ### Monorepo Design (Ignore if it's a question like ### Q1.)
    if (/^###\s+(?!Q\d)/.test(line)) {
      // Flush current Q&A
      if (currentQA && currentSection) {
        currentSection.questions.push(flushQA(currentQA))
        currentQA = null
      }
      collectingAnswer = false
      continue // we fold sub-section questions into the parent section
    }

    // Question line: **Q187. Where is the best place...?** OR ### Q1. What is...
    const qMatch = line.match(/^(?:\*\*Q|###\s+Q)(\d+)[\.\s]+(.+?)(?:\*\*|)\s*$/)
    if (qMatch) {
      // Flush previous Q&A
      if (currentQA && currentSection) {
        currentSection.questions.push(flushQA(currentQA))
      }
      collectingAnswer = false
      currentQA = {
        id: `Q${qMatch[1]}`,
        question: qMatch[2].trim(),
        answerLines: [],
      }
      continue
    }

    // Answer start line: **A:** The `<script>` tag...
    const aMatch = line.match(/^\*\*A:\*\*\s*(.*)/)
    if (aMatch && currentQA) {
      collectingAnswer = true
      if (aMatch[1].trim()) {
        currentQA.answerLines.push(aMatch[1].trim())
      }
      continue
    }

    // If we have a currentQA but haven't seen **A:** yet, and the line has
    // non-trivial content, start collecting as answer (implicit answer start)
    if (currentQA && !collectingAnswer && trimmed.length > 0) {
      collectingAnswer = true
      currentQA.answerLines.push(line)
      continue
    }

    // Collect answer lines
    if (collectingAnswer && currentQA) {
      currentQA.answerLines.push(line)
    }
  }

  // Flush final Q&A
  if (currentQA && currentSection) {
    currentSection.questions.push(flushQA(currentQA))
  }

  return sections.filter((s) => s.questions.length > 0)
}

function flushQA(raw: {
  id: string
  question: string
  answerLines: string[]
}): ParsedQA {
  const cleanedLines: string[] = []
  let inTable = false
  let inCodeBlock = false

  for (const line of raw.answerLines) {
    const trimmed = line.trim()

    // Track code block boundaries
    if (trimmed.startsWith("```")) {
      inCodeBlock = !inCodeBlock
      cleanedLines.push(line)
      continue
    }

    // Inside code blocks: collapse consecutive empty lines to max 1
    if (inCodeBlock) {
      if (trimmed === "") {
        const lastLine = cleanedLines[cleanedLines.length - 1]
        if (lastLine !== undefined && lastLine.trim() === "") {
          continue // Skip consecutive blank lines in code blocks
        }
      }
      cleanedLines.push(line)
      continue
    }

    // Fix markdown tables with blank lines: GFM tables break if there are empty lines between rows.
    if (trimmed.startsWith("|")) {
      inTable = true
      cleanedLines.push(line)
    } else if (trimmed === "" && inTable) {
      // Skip empty lines inside a table
      continue
    } else {
      inTable = false
      cleanedLines.push(line)
    }
  }

  // Trim leading and trailing blank lines
  const answer = cleanedLines.join("\n").replace(/\n+$/, "").replace(/^\n+/, "")
  return {
    id: raw.id,
    question: raw.question,
    answer,
  }
}
