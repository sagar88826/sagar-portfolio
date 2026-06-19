import path from "path"
import { readFile } from "fs/promises"
import { compileMDX } from "next-mdx-remote/rsc"
import remarkGfm from "remark-gfm"

const CONTENT_DIR = path.join(process.cwd(), "content", "interview")

export async function getMDXSource(filename: string): Promise<string> {
  const filePath = path.join(CONTENT_DIR, filename)
  return readFile(filePath, "utf-8")
}

export type MDXFrontmatter = {
  title: string
  description: string
  icon: string
  track: string
  sections: string[]
}

export async function compileMDXFile(
  filename: string,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  components?: Record<string, any>
) {
  const source = await getMDXSource(filename)
  return compileMDX<MDXFrontmatter>({
    source,
    components,
    options: {
      parseFrontmatter: true,
      mdxOptions: {
        // remark-gfm enables: tables, strikethrough, task lists, autolinks
        remarkPlugins: [remarkGfm],
        rehypePlugins: [],
        format: "md", // treat as plain Markdown (not MDX) so curly braces don't error
      },
    },
  })
}
