#!/usr/bin/env node
// Mirrors the files the Obsidian vault download needs from outside this repo
// into vault-export/, so CI can build the zip (see scripts/build-vault-zip.mjs):
//   - the agent skills listed in sync.config.json (export.skills), from the vault's .claude/skills/
//   - the Marble syntax highlighting plugin, from its own repo
// Local, on-demand only — never commits or pushes.
import { promises as fs } from "node:fs"
import path from "node:path"

const repoRoot = process.cwd()
const config = JSON.parse(await fs.readFile(path.join(repoRoot, "sync.config.json"), "utf8"))
const vaultPath = path.resolve(repoRoot, config.vaultPath)
const pluginRepo = path.resolve(repoRoot, config.export.pluginRepoPath)
const exportDir = path.join(repoRoot, "vault-export")

async function walk(dir) {
  const files = []
  for (const entry of await fs.readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) files.push(...(await walk(full)))
    else files.push(full)
  }
  return files
}

// The vault checkout may use CRLF; this repo stores LF.
async function readNormalized(file) {
  const content = await fs.readFile(file)
  if (!/\.(md|js|json|css)$/i.test(file)) return content
  return Buffer.from(content.toString("utf8").replace(/\r\n/g, "\n"), "utf8")
}

let changed = 0
async function copyIfChanged(src, dest) {
  const content = await readNormalized(src)
  try {
    if (Buffer.compare(await fs.readFile(dest), content) === 0) return
  } catch {
    // dest doesn't exist yet
  }
  await fs.mkdir(path.dirname(dest), { recursive: true })
  await fs.writeFile(dest, content)
  console.log(`  updated ${path.relative(repoRoot, dest)}`)
  changed++
}

// Skills: mirror each listed skill folder, and remove anything no longer listed or present.
const skillsDest = path.join(exportDir, "skills")
const kept = new Set()
for (const skill of config.export.skills) {
  const srcDir = path.join(vaultPath, ".claude", "skills", skill)
  for (const src of await walk(srcDir)) {
    const rel = path.join(skill, path.relative(srcDir, src))
    kept.add(rel)
    await copyIfChanged(src, path.join(skillsDest, rel))
  }
}
for (const dest of await walk(skillsDest).catch(() => [])) {
  if (!kept.has(path.relative(skillsDest, dest))) {
    await fs.rm(dest)
    console.log(`  removed ${path.relative(repoRoot, dest)}`)
    changed++
  }
}

// Marble syntax highlighting plugin
for (const file of config.export.pluginFiles) {
  await copyIfChanged(
    path.join(pluginRepo, file),
    path.join(exportDir, "plugins", "marble-syntax", file),
  )
}

console.log(`Export assets: ${changed} file(s) changed. Nothing was committed.`)
