import type { Metadata } from "next"

import { AgenticEngineeringGuidebook } from "@/components/guidebooks/agentic-engineering-guidebook"

export const metadata: Metadata = {
  title: "The Agentic Engineering Guidebook | Sagar Mandal",
  description:
    "How to build any app — fast — by acting as the architect and letting AI agents do all the work. Based on Peter Steinberger's methodology.",
}

export default function Page() {
  return <AgenticEngineeringGuidebook />
}
