# Maintaining the site

How the site is built, updated, and deployed. For what the docs cover, see the [README](README.md). Known problems and planned work are tracked as [GitHub issues](https://github.com/phbronson999/ifs-dev-docs/issues).

## Updating the content

Content in `content/` is synced from a private Obsidian vault (`IFS-Tech-Docs`), not edited directly in this repo. To publish vault updates:

```
npm run sync
```

This does two things:

- It mirrors the sections listed in `sync.config.json` (`include`) from the vault into `content/`. A note only syncs if its frontmatter has `publish: true` (opt-in; notes without it are skipped).
- It refreshes `vault-export/` for the Obsidian vault download: the agent skills listed in `sync.config.json` (`export.skills`), copied from the vault's `.claude/skills/`, and the Marble Syntax Highlighting plugin, copied from the `obsidian-ifs-syntax-highlighting` repo.

The sync is local-only and never commits or pushes. Review the result, then commit and push to `v5` (the default branch) when ready. Pushing runs the GitHub Actions workflow (`.github/workflows/deploy.yml`) that builds and deploys the site.

To publish a new vault section, add its folder name to the `include` list in `sync.config.json`.

## Obsidian vault download

The deploy workflow runs `npm run build:vault-zip` after the site build. `scripts/build-vault-zip.mjs` writes `public/IFS-Dev-Docs-Vault.zip`, with the vault files at the top level of the zip (no wrapper folder, so the folder Windows "Extract All" creates is the vault). The zip contains:

| In the zip | From |
|---|---|
| The note folders | `content/` |
| `AGENTS.md`, `CLAUDE.md`, `README.md` | `vault-export/agent/` (written by hand) |
| `.obsidian/` settings | `vault-export/obsidian/` (written by hand; only the Marble plugin is enabled) |
| `.obsidian/plugins/marble-syntax/` | `vault-export/plugins/` (copied by `npm run sync`) |
| `.claude/skills/` | `vault-export/skills/` (copied by `npm run sync`) |

The download link sits under the site title in the `marble-sidebar` plugin and on the homepage (`Common Patterns.html`).

## Site setup (Quartz 5)

The site runs on [Quartz 5](https://quartz.jzhao.xyz/). Settings are in `quartz.config.yaml`, which only lists the changes from Quartz's defaults. Three customizations are local plugins in `plugins/`:

- `marble-syntax-highlighting`: a fork of `@quartz-community/syntax-highlighting` that also loads `marble-syntax.json` and `plsql-syntax.json`, so ` ```marble ` code blocks are highlighted.
- `marble-sidebar`: the hand-written navigation sidebar.
- `collapsible-backlinks`: a fork of `@quartz-community/backlinks` with a header that collapses the list.

The homepage is `Common Patterns.html`, which the deploy copies over `public/index.html`.

To build locally:

```
npm ci
npm run plugins
npx quartz build --serve
```

`npm run plugins` wraps `npx quartz plugin install`: `quartz.lock.json` stores local plugins by the absolute path they were added from, so the script points them at the current folder first and restores the lockfile afterwards. After changing a local plugin's source, run `npm run build` in its folder (or `npm run plugins -- --latest`) and rebuild the site. The deploy builds the plugins from scratch, so this step is only needed locally.
