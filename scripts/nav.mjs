// The sidebar's navigation list (plugins/marble-sidebar/src/nav.json), shared by the
// marble-sidebar plugin, the homepage sidebar (build-home-nav.mjs) and the sync check.
import fs from "node:fs/promises"
import path from "node:path"
import { fileURLToPath } from "node:url"

export const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
export const navPath = path.join(repoRoot, "plugins", "marble-sidebar", "src", "nav.json")

export async function loadNav() {
  return JSON.parse(await fs.readFile(navPath, "utf8"))
}

export function navSlugs(nav) {
  const slugs = new Set()
  for (const section of nav) {
    for (const link of section.standalone ?? []) slugs.add(link.slug)
    for (const group of section.groups) for (const link of group.links) slugs.add(link.slug)
  }
  return slugs
}

// A content file's URL slug, as the sidebar writes it: lower case, spaces as hyphens.
export function slugOf(relativePath) {
  return relativePath
    .replace(/\\/g, "/")
    .replace(/\.md$/i, "")
    .toLowerCase()
    .replace(/&/g, "-and-")
    .replace(/ /g, "-")
}

async function markdownFiles(dir, base = dir) {
  const out = []
  for (const entry of await fs.readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) out.push(...(await markdownFiles(full, base)))
    else if (entry.name.toLowerCase().endsWith(".md")) out.push(path.relative(base, full))
  }
  return out
}

// Synced pages (in content/) that the sidebar doesn't list, and sidebar links with no page.
export async function checkNav(nav) {
  const contentDir = path.join(repoRoot, "content")
  const pages = new Map((await markdownFiles(contentDir)).map((f) => [slugOf(f), f]))
  const listed = navSlugs(nav)
  const unlisted = [...pages].filter(([slug]) => !listed.has(slug)).map(([, file]) => file)
  const broken = [...listed].filter((slug) => !pages.has(slug))
  return { unlisted: unlisted.sort(), broken: broken.sort() }
}
