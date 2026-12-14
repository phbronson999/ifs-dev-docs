#!/usr/bin/env node
// Builds public/IFS-Dev-Docs-Vault.zip: the published notes as an Obsidian vault,
// with the Marble syntax highlighting plugin and the agent skills.
// Run after `npx quartz build` (which empties public/). Inputs:
//   content/                   published notes (already filtered by scripts/sync-content.mjs)
//   vault-export/agent/        AGENTS.md, CLAUDE.md, README.md  -> vault root
//   vault-export/obsidian/     minimal settings                 -> .obsidian/
//   vault-export/plugins/      Obsidian plugins                 -> .obsidian/plugins/
//   vault-export/skills/       agent skills                     -> .claude/skills/
// Refresh vault-export/skills and vault-export/plugins with `npm run sync`.
import { promises as fs } from "node:fs"
import path from "node:path"
import { zipSync } from "fflate"

const repoRoot = process.cwd()
// No wrapper folder: Windows "Extract All" already unzips into a folder named
// after the zip, and that folder has to be the vault root for Obsidian to find
// .obsidian/ (and the bundled plugin).
const outFile = path.join(repoRoot, "public", "IFS-Dev-Docs-Vault.zip")

// [source folder, folder inside the vault]
const sources = [
  ["content", ""],
  ["vault-export/agent", ""],
  ["vault-export/obsidian", ".obsidian"],
  ["vault-export/plugins", ".obsidian/plugins"],
  ["vault-export/skills", ".claude/skills"],
]

const IGNORED = new Set([".DS_Store", "Thumbs.db", ".gitkeep"])

async function walk(dir) {
  const files = []
  for (const entry of await fs.readdir(dir, { withFileTypes: true })) {
    if (IGNORED.has(entry.name)) continue
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) files.push(...(await walk(full)))
    else files.push(full)
  }
  return files
}

const entries = {}
const counts = {}
for (const [src, dest] of sources) {
  const srcDir = path.join(repoRoot, src)
  let files
  try {
    files = await walk(srcDir)
  } catch {
    throw new Error(`Missing ${src}/. Run \`npm run sync\` first.`)
  }
  if (files.length === 0) throw new Error(`${src}/ is empty. Run \`npm run sync\` first.`)
  for (const file of files) {
    const rel = path.relative(srcDir, file).split(path.sep).join("/")
    const zipPath = [dest, rel].filter(Boolean).join("/")
    if (entries[zipPath]) throw new Error(`Two sources write ${zipPath}`)
    entries[zipPath] = new Uint8Array(await fs.readFile(file))
  }
  counts[src] = files.length
}

await fs.mkdir(path.dirname(outFile), { recursive: true })
const zip = zipSync(entries, { level: 9 })
await fs.writeFile(outFile, zip)

for (const [src, n] of Object.entries(counts)) console.log(`  ${src}: ${n} file(s)`)
console.log(
  `Wrote ${path.relative(repoRoot, outFile)} (${(zip.length / 1024 / 1024).toFixed(1)} MB)`,
)
