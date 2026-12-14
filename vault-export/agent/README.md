# IFS Cust Developer Docs (Obsidian vault)

An offline copy of the [IFS Cust Developer Docs](https://phbronson999.github.io/ifs-dev-docs/) as an Obsidian vault, with Marble syntax highlighting and agent skills included.

> [!warning] Not affiliated with IFS
> This is independent, community-written documentation. It is not affiliated with, endorsed by, or sponsored by IFS AB. "IFS", "IFS Cloud", and "Marble" are used only to describe what the docs cover.

## Open it in Obsidian

1. Unzip the download. Windows **Extract All** puts it in a folder named `IFS-Dev-Docs-Vault`; on other systems, unzip it into a new, empty folder.
2. In Obsidian, choose **Open folder as vault** and pick that folder: the one with this README in it.
3. When Obsidian asks whether to trust the vault's plugins, choose **Trust author and enable plugins**. This turns on the bundled **Marble Syntax Highlighting** plugin, which colors ` ```marble ` code blocks in reading view.

The section README notes list their pages with Obsidian **Bases**, a core plugin that's turned on in the bundled settings.

## Use it with an AI agent

- `AGENTS.md` (and `CLAUDE.md`, which loads it for Claude Code) tells an agent how the vault is organized and which writing conventions to follow.
- `.claude/skills/` holds the agent skills: Marble client, projection and fragment syntax; Base Server entity, enumeration, utility, PL/SQL, views and storage files; vault structure; and Obsidian formatting. Claude Code picks them up when you start it in this folder; other agents can read them as plain markdown.

## Versions

The content was checked against **IFS Cloud 25R1 (25.1.16)**. Some details may differ in other releases.

This download is rebuilt every time the site is published, so download it again to get the latest notes.
