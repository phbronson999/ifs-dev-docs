import type { QuartzComponent, QuartzComponentConstructor, QuartzComponentProps } from "@quartz-community/types"
import { classNames, pathToRoot, resolveRelative } from "@quartz-community/utils"
import type { FullSlug } from "@quartz-community/utils"
import style from "./styles/marbleSidebar.scss"
// @ts-ignore
import script from "./scripts/marblesidebar.inline"

interface NavLink {
  label: string
  slug: string
}

interface NavGroup {
  icon: string
  label: string
  links: NavLink[]
}

interface NavSection {
  key: "learn" | "client" | "proj" | "base"
  label: string
  standalone?: { icon: string; label: string; slug: string }[]
  groups: NavGroup[]
}

const sections: NavSection[] = [
  {
    key: "learn",
    label: "Start Here",
    standalone: [
      { icon: "🧠", label: "Thinking in Marble", slug: "marble-language-reference/thinking-in-marble" },
      { icon: "📖", label: "Glossary", slug: "marble-language-reference/glossary" },
    ],
    groups: [
      {
        icon: "📚",
        label: "Learn Path",
        links: [
          { label: "Build Your First Screen", slug: "marble-language-reference/learn/build-your-first-screen" },
          { label: "Common Patterns", slug: "marble-language-reference/learn/common-patterns" },
          { label: "Build a Complete Feature", slug: "marble-language-reference/learn/build-a-complete-feature" },
        ],
      },
    ],
  },
  {
    key: "client",
    label: "Client Layer",
    standalone: [
      { icon: "📋", label: "Property Index", slug: "marble-language-reference/client/property-index" },
    ],
    groups: [
      {
        icon: "📂",
        label: "Overview",
        links: [
          { label: "Client File Structure", slug: "marble-language-reference/client/overview/client-file-structure" },
          { label: "Fragment", slug: "marble-language-reference/client/overview/fragment" },
          { label: "Declaration Order Rules", slug: "marble-language-reference/client/overview/declaration-order-rules" },
        ],
      },
      {
        icon: "🖥",
        label: "Screens",
        links: [
          { label: "Pages", slug: "marble-language-reference/client/screens/pages" },
          { label: "Dialog", slug: "marble-language-reference/client/screens/dialog" },
          { label: "Assistant", slug: "marble-language-reference/client/screens/assistant" },
          { label: "Navigator", slug: "marble-language-reference/client/screens/navigator" },
        ],
      },
      {
        icon: "⬜",
        label: "Layout",
        links: [
          { label: "List", slug: "marble-language-reference/client/layout/list" },
          { label: "Group", slug: "marble-language-reference/client/layout/group" },
          { label: "Layout Controls", slug: "marble-language-reference/client/layout/layout-controls" },
          { label: "Card and Sheet", slug: "marble-language-reference/client/layout/card-and-sheet" },
        ],
      },
      {
        icon: "🧩",
        label: "Controls",
        links: [
          { label: "Fields and LOV", slug: "marble-language-reference/client/controls/fields-and-lov" },
          { label: "Advanced Controls", slug: "marble-language-reference/client/controls/advanced-controls" },
          { label: "Display Controls", slug: "marble-language-reference/client/controls/display-controls" },
          { label: "Input Controls", slug: "marble-language-reference/client/controls/input-controls" },
          { label: "Charts", slug: "marble-language-reference/client/controls/charts" },
          { label: "Data Views", slug: "marble-language-reference/client/controls/data-views" },
          { label: "Utility Controls", slug: "marble-language-reference/client/controls/utility-controls" },
        ],
      },
      {
        icon: "💡",
        label: "Concepts",
        links: [
          { label: "Commands and Expressions", slug: "marble-language-reference/client/concepts/commands-and-expressions" },
          { label: "Emphasis and Colors", slug: "marble-language-reference/client/concepts/emphasis-and-colors" },
          { label: "Selector and Search Context", slug: "marble-language-reference/client/concepts/selector-and-search-context" },
        ],
      },
    ],
  },
  {
    key: "proj",
    label: "Projection Layer",
    groups: [
      {
        icon: "📄",
        label: "Overview",
        links: [
          { label: "Projection File Structure", slug: "marble-language-reference/projection/overview/projection-file-structure" },
        ],
      },
      {
        icon: "🗄",
        label: "Entities",
        links: [
          { label: "Entity", slug: "marble-language-reference/projection/entities/entity" },
          { label: "Entityset", slug: "marble-language-reference/projection/entities/entityset" },
          { label: "Virtual", slug: "marble-language-reference/projection/entities/virtual" },
          { label: "Query", slug: "marble-language-reference/projection/entities/query" },
          { label: "Structure", slug: "marble-language-reference/projection/entities/structure" },
        ],
      },
      {
        icon: "🏷",
        label: "Attributes",
        links: [
          { label: "Enumeration", slug: "marble-language-reference/projection/attributes/enumeration" },
          { label: "References and Arrays", slug: "marble-language-reference/projection/attributes/references-and-arrays" },
          { label: "Attribute Modifiers", slug: "marble-language-reference/projection/attributes/attribute-modifiers" },
        ],
      },
      {
        icon: "⚡",
        label: "Operations",
        links: [
          { label: "Action", slug: "marble-language-reference/projection/operations/action" },
          { label: "Function", slug: "marble-language-reference/projection/operations/function" },
        ],
      },
    ],
  },
  {
    key: "base",
    label: "Base Server",
    standalone: [{ icon: "📑", label: "README", slug: "base-server-reference/readme" }],
    groups: [
      {
        icon: "🔷",
        label: "Constructs",
        links: [
          { label: "Entity", slug: "base-server-reference/constructs/entity-(base-server)" },
          { label: "Enumeration", slug: "base-server-reference/constructs/enumeration-(base-server)" },
          { label: "Utility", slug: "base-server-reference/constructs/utility-(base-server)" },
          { label: "Overview Diagram", slug: "base-server-reference/constructs/overview-diagram" },
        ],
      },
      {
        icon: "🔖",
        label: "Metadata",
        links: [
          { label: "Attribute Control Flags", slug: "base-server-reference/metadata/attribute-control-flags" },
          { label: "PL/SQL Annotations", slug: "base-server-reference/metadata/pl-sql-annotations" },
        ],
      },
    ],
  },
]

const MarbleSidebar: QuartzComponent = ({ fileData, displayClass }: QuartzComponentProps) => {
  const currentSlug = fileData.slug ?? ""

  return (
    <div class={classNames(displayClass, "marble-sidebar")} id="marble-sidebar">
      <button
        type="button"
        id="marble-menu-btn"
        aria-label="Toggle navigation"
        aria-controls="marble-sidebar-nav"
      >
        ☰
      </button>
      <div class="marble-sidebar-brand">
        <div class="marble-sidebar-brand-name">IFS Cust Developer Docs</div>
        <div class="marble-sidebar-brand-sub">Marble &amp; PLVC Language Reference</div>
        {/* Built by scripts/build-vault-zip.mjs into the site root */}
        <a
          class="marble-sidebar-download"
          href={`${pathToRoot(fileData.slug!)}/IFS-Dev-Docs-Vault.zip`}
          download
        >
          ⬇ Download as Obsidian vault
        </a>
      </div>
      <div class="marble-sidebar-nav" id="marble-sidebar-nav">
        {sections.map((section) => (
          <div class={classNames(undefined, "marble-nav-section", section.key)}>
            <div class="marble-nav-section-label">{section.label}</div>
            {section.standalone?.map((link) => (
              <a
                class={classNames(
                  undefined,
                  "marble-nav-link-standalone",
                  ...(currentSlug === link.slug ? ["active"] : []),
                )}
                href={resolveRelative(fileData.slug!, link.slug as FullSlug)}
              >
                <span style="font-size:13px;">{link.icon}</span> {link.label}
              </a>
            ))}
            {section.groups.map((group) => {
              const isActive = group.links.some((l) => l.slug === currentSlug)
              return (
                <details class="marble-nav-group" open={isActive || group.label === "Learn Path"}>
                  <summary>
                    <span style="font-size:11px;">{group.icon}</span> {group.label}{" "}
                    <span class="marble-chevron">▶</span>
                  </summary>
                  <div class="marble-nav-sub">
                    {group.links.map((link) => (
                      <a
                        class={classNames(
                          undefined,
                          "marble-nav-link",
                          ...(link.slug === currentSlug ? ["active"] : []),
                        )}
                        href={resolveRelative(fileData.slug!, link.slug as FullSlug)}
                      >
                        <span class="marble-dot"></span>
                        {link.label}
                      </a>
                    ))}
                  </div>
                </details>
              )
            })}
          </div>
        ))}
      </div>
    </div>
  )
}

MarbleSidebar.css = style
MarbleSidebar.afterDOMLoaded = script

export default (() => MarbleSidebar) satisfies QuartzComponentConstructor
