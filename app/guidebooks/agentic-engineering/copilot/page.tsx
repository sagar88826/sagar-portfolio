import type { Metadata } from "next"

import { AgenticCopilot } from "@/components/guidebooks/agentic-copilot"

export const metadata: Metadata = {
  title: "Agentic Co-Pilot | The Agentic Engineering Guidebook | Sagar Mandal",
  description:
    "Interactive co-pilot companion for The Agentic Engineering Guidebook, with prompt selection, debugging loops, and workflow routing.",
}

export default function Page() {
  return <AgenticCopilot />
}
