---
title: Temporary Core Fix
publish: true
tags:
  - ifs-lifecycle
  - ifs-lifecycle/build-place
aliases:
  - Core fix
  - Temporary fix
  - Patching a core file
related:
  - '[[Customization Development Flow]]'
  - '[[Service and Release Updates]]'
---

# Temporary Core Fix

When a defect in IFS core code can't wait for the service update that fixes it, IFS documents a way to commit the fixed core file to the Customer Solution repository yourself. The fix is delivered like any customization, and removed again once the official fix arrives.

> [!warning] A workaround, not the normal route
> IFS's recommended path is to wait for the next service update with the fix. Use this only when the business can't wait. The fix replaces the whole core file, so it has to come from IFS (or match IFS's fix exactly), and it has to be removed later.

> [!info] Source and version
> From the IFS Lifecycle Experience documentation, [Taking temporary fix for a defect in core file/s](https://docs.ifs.com/techdocs/ale/en/010_getting_started/120_taking_temporary_core_fix/), checked in December 2026.

---

## Applying the Fix

1. Create a topic branch:
   - from `master`, for a defect found in the Build Place (for example while applying a service update), or
   - from `release-update`, for a defect found during a release update.
2. **Commit the unmodified core file first.** Download the core code zip for the repository's current version from the Build Place (or the Release Update view), and copy the original file into the same path in your clone. Commit it on its own.
3. Replace it with the fixed file. The file must contain only the fix, with no other changes. Commit and push.
4. Open a pull request into `master` (or `release-update`), and get it approved and merged.

Committing the original first means the history shows exactly what the fix changed, the same way [[Customization Development Flow#Non-Layered Files|non-layered files]] are handled.

### During a Release Update

After merging a fix into `release-update`, check that each fixed file is actually different between the baseline delivery's tag and the head of `release-update` (for example with `git diff --name-only` against the tag). If a file isn't listed as changed, make a trivial change to it (such as adding a blank line) on a topic branch and merge that before ordering the sanity build. Otherwise the release update delivery may take the release's version of the file instead of your fix.

---

## Removing the Fix

When you apply the service update that contains the official fix, delete the temporary core files on the service update's topic branch (see [[Service and Release Updates#Applying a Service Update]]), then commit and push as part of that update.

---

## See Also

- [[Service and Release Updates]]: applying the service update that replaces the fix
- [[Customization Development Flow]]: topic branches and pull requests
