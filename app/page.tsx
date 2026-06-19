import type { Metadata } from "next"

import { PortfolioPage } from "@/components/portfolio-page"

export const metadata: Metadata = {
  title: "Sagar Mandal | Full Stack & AI Engineer",
  description:
    "Portfolio for Sagar Mandal, focused on AI systems, enterprise SaaS, and full-stack engineering.",
  icons: {
    icon: [
      { url: "/favicon-16x16.png", sizes: "16x16", type: "image/png" },
      { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
    ],
    apple: [
      { url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
    other: [
      {
        rel: "android-chrome",
        url: "/android-chrome-192x192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        rel: "android-chrome",
        url: "/android-chrome-512x512.png",
        sizes: "512x512",
        type: "image/png",
      },
    ],
  },
  manifest: "/site.webmanifest",
}

export default function Page() {
  return <PortfolioPage />
}
