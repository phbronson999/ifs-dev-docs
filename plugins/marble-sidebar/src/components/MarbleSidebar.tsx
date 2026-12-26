import type { QuartzComponent, QuartzComponentConstructor, QuartzComponentProps } from "@quartz-community/types"
import { classNames, pathToRoot, resolveRelative } from "@quartz-community/utils"
import type { FullSlug } from "@quartz-community/utils"
import style from "./styles/marbleSidebar.scss"
// @ts-ignore
import script from "./scripts/marblesidebar.inline"

// The navigation list is shared with the homepage (Common Patterns.html), whose sidebar
// scripts/build-home-nav.mjs writes from the same file. `npm run sync` warns about synced
// pages it doesn't list.
import nav from "../nav.json"

interface NavLink {
  label: string
  slug: string
}

interface NavGroup {
  icon: string
  label: string
  /** Open on every page (otherwise only on pages in the group) */
  open?: boolean
  /** Open on the homepage */
  homeOpen?: boolean
  links: NavLink[]
}

interface NavSection {
  /** CSS class for the section's accent color */
  key: string
  label: string
  standalone?: { icon: string; label: string; slug: string }[]
  groups: NavGroup[]
}

const sections: NavSection[] = nav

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
                <details class="marble-nav-group" open={isActive || group.open}>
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
