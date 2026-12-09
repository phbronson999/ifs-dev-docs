# TODO

Tracking known issues and follow-ups across the docs content and the GitHub Pages site itself.

## Content

- [ ] `Marble Language Reference/Glossary.md` has a broken wikilink: `[[Emphasis]]` should be `[[Emphasis and Colors]]` (found 2026-07-10; there may be other similarly-broken wikilinks elsewhere that haven't been swept for yet)
- [ ] General accuracy pass — this is a work in progress; opinions/explanations that turn out to be wrong should be corrected as they're found
- [ ] Consider covering plugins and Java at some point (currently explicitly out of scope)

## Site / design

- [x] Section `README.md` index tables rendered as plain code on the site (Dataview is Obsidian-only). Fixed 2026-12-09: the vault READMEs now use inline Obsidian Bases, which Quartz 5 renders with the `bases-page` plugin.- [ ] TOC entries jump to `#heading` anchors, but headings don't currently have `scroll-margin-top` set to account for the fixed breadcrumb bar's height — clicking a TOC link may land the heading partially or fully hidden behind the breadcrumb bar. Fix: add `scroll-margin-top` (matching `$crumbBarHeight`, currently `4rem`) to heading elements in the article body.
- [ ] The `plugins/marble-sidebar` plugin's section/link structure is hand-written and hardcoded to match `Common Patterns.html`'s current set of pages. If content notes get renamed, moved, or added, both files need to be manually kept in sync — there's no single source of truth driving both.
- [ ] Mobile layout (sidebar toggle, fixed breadcrumb bar behavior) has been sanity-checked but not thoroughly tested across real devices/viewport sizes.
- [ ] Add a link on the site (header or footer) back to the source repo on GitHub (https://github.com/phbronson999/ifs-dev-docs), so visitors can get from the published pages to the actual repo.
- [ ] Add a way to export the published site as a local Obsidian vault — e.g. a downloadable zip of `content/`'s markdown (with wikilinks/frontmatter intact) so a visitor can drop it straight into their own vault instead of only reading it as a website.
