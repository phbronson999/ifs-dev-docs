#!/usr/bin/env node
// Installs the Quartz plugins, including the local ones in plugins/.
// quartz.lock.json records a local plugin by the absolute path of the folder it
// was added from, which breaks on any other machine or folder (and in CI). This
// points those entries at this checkout, runs `quartz plugin install`, then puts
// the lockfile back so it doesn't show up as changed.
import { execSync } from "node:child_process"
import { readFileSync, writeFileSync } from "node:fs"
import path from "node:path"

const lockPath = "quartz.lock.json"
const original = readFileSync(lockPath, "utf8")
const lock = JSON.parse(original)
for (const plugin of Object.values(lock.plugins ?? {})) {
  if (plugin.commit === "local") plugin.resolved = path.resolve(plugin.source)
}

writeFileSync(lockPath, JSON.stringify(lock, null, 2) + "\n")
try {
  execSync(`npx quartz plugin install ${process.argv.slice(2).join(" ")}`, { stdio: "inherit" })
} finally {
  writeFileSync(lockPath, original)
}
