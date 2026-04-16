import type { Metadata } from "next"

import { GuidebooksIndex } from "@/components/guidebooks/guidebooks-index"

export const metadata: Metadata = {
  title: "Guidebooks | Sagar Mandal",
  description:
    "Deep-dive playbooks on agentic development, AI systems, and software architecture.",
}

export default function Page() {
  return <GuidebooksIndex />
}
