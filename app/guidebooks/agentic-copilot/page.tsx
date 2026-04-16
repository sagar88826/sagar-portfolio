import type { Metadata } from "next"
import { redirect } from "next/navigation"

export const metadata: Metadata = {
  title: "Agentic Co-Pilot | Sagar Mandal",
  description:
    "Interactive decision-tree co-pilot for agentic engineering workflows, prompt selection, debugging loops, and architecture guidance.",
}

export default function Page() {
  redirect("/guidebooks/agentic-engineering/copilot")
}
