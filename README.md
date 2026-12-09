# 📚 IFS Cust Developer Docs

### Customer-focused, always-editable documentation for IFS Cloud `-Cust` layer development

[![License: MIT](https://img.shields.io/badge/license-MIT-green)](LICENSE)
[![Status](https://img.shields.io/badge/status-work%20in%20progress-yellow)](TODO.md)
[![Affiliated with IFS](https://img.shields.io/badge/affiliated%20with%20IFS-No-red)](#-disclaimer)

*Fill the gaps IFS's own docs leave open — explained by comparison to languages and patterns you may already know.*

📖 [**Read the Docs**](https://phbronson999.github.io/ifs-dev-docs/)
---

![IFS Cust Developer Docs screenshot](docs/screenshot.png)

## 🎯 What's Covered

This isn't just a Marble reference — it spans everything a customer developer runs into at the `-Cust` layer:

- 🧠 **Marble** (`.client` / `.projection`) — screens, layout, controls, entities, attributes, actions & functions
- 🔷 **Base Server** — entities, enumerations, utilities, PL/SQL annotations
- 📊 **Analytics** — Lobby, Tabular Model (analysis/dimension/fact/filter models)
- 🗂 **Other model types** — Business Object, Database Change, Mobile App, Outbound, Portlet, Scheduling, Searchdomain, Server Package, Test Case, Transformer, Webservice

**Scope:** only the **`-Cust` layer** — the customization layer where customer-written code lives. IFS's own Core/base layer development isn't covered.

**Not covered (yet):** more advanced topics like plugins and Java are largely out of scope for now.

## 🤖 Where This Comes From

Some of this content was gathered using the **[IFS Cloud MCP VS Code Extension](https://marketplace.visualstudio.com/items?itemName=IFS.ifsclouddevelopmentkit)**, which gives AI coding agents an MCP (Model Context Protocol) server with deep knowledge of the IFS Cloud codebase. Where that's the case, the content was produced by AI agents querying that MCP server, not hand-written from personal experience. The rest comes from experience and reading between the lines of IFS's own documentation.

For the official, authoritative source, always defer to:
- 📘 [IFS TechDocs](https://docs.ifs.com/techdocs)
- 🌐 [IFS Developer Portal](https://developer.ifs.com/)

## 🔄 Updating the Site

Content in `content/` is synced from a private Obsidian vault (`IFS-Tech-Docs`), not edited directly in this repo. To publish vault updates:

```
npm run sync
```

This mirrors the sections listed in `sync.config.json` from the vault into `content/` — a note only syncs if its frontmatter has `publish: true` (opt-in; notes without it are skipped). It's local-only and never commits or pushes — review the result with `git status`/`git diff`, then commit and push to `v5` (the default branch) when ready. Pushing triggers the GitHub Actions workflow that builds and deploys the site automatically.

To publish a new vault section, add its folder name to `sync.config.json`'s `include` list.

## 🧩 Site Setup (Quartz 5)

The site runs on [Quartz 5](https://quartz.jzhao.xyz/). Settings are in `quartz.config.yaml`, which only lists the changes from Quartz's defaults. Three customizations are local plugins in `plugins/`:

- `marble-syntax-highlighting`: a fork of `@quartz-community/syntax-highlighting` that also loads `marble-syntax.json` and `plsql-syntax.json`, so ` ```marble ` code blocks are highlighted.
- `marble-sidebar`: the hand-written navigation sidebar.
- `collapsible-backlinks`: a fork of `@quartz-community/backlinks` with a header that collapses the list.

To build locally:

```
npm ci
npm run plugins
npx quartz build --serve
```

`npm run plugins` wraps `npx quartz plugin install`: `quartz.lock.json` stores local plugins by the absolute path they were added from, so the script points them at the current folder first and restores the lockfile afterwards. After changing a local plugin's source, run `npm run build` in its folder (or `npm run plugins -- --latest`) and rebuild the site.

## 🚧 Status

This is a **work in progress**. Some explanations, examples, or opinions here may be incomplete or outright wrong — they'll be corrected as they're found. The goal isn't to be authoritative; it's to fill in real gaps that customer developers hit at every skill level, using whatever's actually been useful in practice. See [TODO.md](TODO.md) for known issues.

## ⚠️ Disclaimer

This project is **not affiliated with, endorsed by, or sponsored by IFS AB or IFS Cloud**. "IFS", "IFS Cloud", "Marble", and related terms are used solely to describe compatibility with that language/product; all related trademarks belong to their respective owners.