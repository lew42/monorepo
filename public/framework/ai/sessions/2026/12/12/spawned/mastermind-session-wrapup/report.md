# Wrap-up of the voice session cloud-voice-rkct-20261212

The session's record is now committed, its open items are on the to-do list, and the left nav's active icon passes the contrast check. Nothing was left half-done.

## What landed

- **The handoff is committed and pushed** ([handoff.md](../../cloud-voice-rkct-20261212/handoff.md), commit `211d9f6ae1`). The commit that was already waiting to go up went with it.
- **Every open item is on [ai/todo.md](../../../../todo.md)**, under "Layout system: what the 2026-12-12 voice session left open". Each one links its doc. The lead panel pages and the sticky tab bar bug were already there, so they were not added twice.
- **The left nav's active icon now passes contrast** (commit `10b44946a`, merged into compliance/dev and pushed).
  - **The change:** two lines. `core/Sidebar/Sidebar.css` (the active row's icon) and `ext/drawer/rail.css` (the AI ✦ button on the phone rail) went from `var(--prime)` to `var(--prime-ink)`. That token already existed in `framework.css`: the same orange, mixed 30% toward black in light mode and left as it is in dark mode. Page previews already use it for the same reason.
  - **The result:** in light mode the icon was 2.59:1 and is now about 4.9:1. Dark mode is unchanged (still `rgb(255,121,80)` on the dark sidebar).
  - **The gate:** it passed with no override. P0 findings went from 10 to 8 on `/framework/core/Sidebar/` and from 9 to 7 on `/framework/ext/drawer/`.

## Proof

The pictures are on this PC only. Screenshots in the AI log are gitignored on purpose, to keep the repo small ([repo-size.md](../../../../../doc/repo-size.md)). The lint numbers below are the record that survives.

| | Before | After |
|---|---|---|
| Active row, light (1920) | ![](proof/sidebar-active-before-light.png) | ![](proof/sidebar-active-after-light.png) |
| Active row, dark (1920) | ![](proof/sidebar-active-before-dark.png) | ![](proof/sidebar-active-after-dark.png) |
| Phone rail ✦ (400, light) | ![](proof/drawer-rail-400-before-light.png) | ![](proof/drawer-rail-400-after-light.png) |

Lint at 400, 1920 and 3440, light and dark, before and after, on /blog/, /framework/ux/ and /framework/styles/layouts/which/:

- **Fixed:** the left nav's 2.59:1 finding is gone at 1920 and 3440 on /framework/ux/ and on Which layout when.
- **Also fixed:** the 2.59:1 finding left at 400 on all three pages was the AI ✦ on the phone rail. That is the second line of the change.
- **Not touched:** a dark-mode finding inside a page preview's orange button on /framework/ux/ (white at 70% on the orange fill). It was there before the change, the gate does not lint dark mode, and it is not the left nav.
- **The design site** (`design.localhost/system/`) does not use the core Sidebar. It lints at P0 0, before and after.

seen: [after-framework-ux-1920-light-top.png](proof/after-framework-ux-1920-light-top.png) and [after-framework-ux-3440-light-top.png](proof/after-framework-ux-3440-light-top.png). The UX row's icon is a darker orange, and the layout is unchanged at both sizes.

## What was chosen, and the alternatives

1. **Chosen:** use the `--prime-ink` token that already exists. It changes nothing new, keeps the orange, and matches page previews.
2. A 3:1 rule for icons in the linter (WCAG asks only 3:1 for non-text). That would hide the finding rather than fix it, and lint treats a Material icon ligature as text.
3. A grey icon with an orange bar instead. That loses the orange icon the owner already knows.
