@AGENTS.md

## Claude Code specifics

- Load the matching skill before editing: `marble-client`, `marble-projection`, `marble-fragment` for Marble syntax; `vault-structure` when adding or moving notes; `obsidian-markdown` for formatting.
- To look something up in a large IFS source folder, spawn an `Explore` agent and have it return only the relevant excerpts and file paths, which keeps the main context small.
