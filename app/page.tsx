import type { Metadata } from "next"

import { PortfolioPage } from "@/components/portfolio-page"

export const metadata: Metadata = {
  title: "Sagar Mandal | Full Stack & AI Engineer",
  description:
    "Portfolio for Sagar Mandal, focused on AI systems, enterprise SaaS, and full-stack engineering.",
}

export default function Page() {
  return <PortfolioPage />
}
