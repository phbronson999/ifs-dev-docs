// Writes the homepage's sidebar (Common Patterns.html, between the nav:start and nav:end
// markers) from the navigation list the marble-sidebar plugin uses, so the two can't differ.
// Run by `npm run sync` and the deploy workflow; `--check` only reports whether it's current.
import fs from "node:fs/promises"
import path from "node:path"
import { loadNav, repoRoot } from "./nav.mjs"

const homePath = path.join(repoRoot, "Common Patterns.html")
const START = "<!-- nav:start (written by scripts/build-home-nav.mjs from plugins/marble-sidebar/src/nav.json) -->"
const END = "<!-- nav:end -->"

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")

function render(nav) {
  let html = ""
  for (const section of nav) {
    html += `    <div class="nav-section ${section.key}">\n`
    html += `      <div class="nav-section-label">${esc(section.label)}</div>\n`
    for (const link of section.standalone ?? []) {
      html += `      <a class="nav-link-standalone" href="${esc(link.slug)}">\n`
      html += `        <span style="font-size:13px;">${link.icon}</span> ${esc(link.label)}\n`
      html += `      </a>\n`
    }
    for (const group of section.groups) {
      const open = group.open || group.homeOpen ? " open" : ""
      html += `      <details class="nav-group"${open}>\n`
      html += `        <summary><span style="font-size:11px;">${group.icon}</span> ${esc(group.label)} <span class="chevron">▶</span></summary>\n`
      html += `        <div class="nav-sub">\n`
      for (const link of group.links) {
        html += `          <a class="nav-link" href="${esc(link.slug)}"><span class="dot"></span>${esc(link.label)}</a>\n`
      }
      html += `        </div>\n`
      html += `      </details>\n`
    }
    html += `    </div>\n\n`
  }
  return html
}

async function main() {
  const check = process.argv.includes("--check")
  const text = await fs.readFile(homePath, "utf8")
  const a = text.indexOf(START)
  const b = text.indexOf(END)
  if (a < 0 || b < a) throw new Error(`${homePath}: the nav:start / nav:end markers are missing`)
  const nl = text.includes("\r\n") ? "\r\n" : "\n"
  const block = (START + "\n" + render(await loadNav()) + "    ").replace(/\r?\n/g, nl)
  const next = text.slice(0, a) + block + text.slice(b)
  if (next === text) {
    console.log("Homepage sidebar is current.")
  } else if (check) {
    console.error("Homepage sidebar differs from nav.json: run `node scripts/build-home-nav.mjs`.")
    process.exit(1)
  } else {
    await fs.writeFile(homePath, next, "utf8")
    console.log("Homepage sidebar written from nav.json.")
  }
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
