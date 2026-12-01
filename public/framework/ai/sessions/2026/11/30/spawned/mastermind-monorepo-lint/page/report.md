# Monorepo layout audit page

**URL:** http://design.localhost/system/audit/ (design repo, pushed: `c5096c7..537eb60`)

What's on it: the 243-page `l42-lint` run (1000/1920, light) — totals (17807 P0, 6486 P1), a
per-check breakdown, the top 10 root causes (title, P0, pages affected, verdict, fix status,
linked to a live example), and the worst 20 pages by total P0, each with its outlined
screenshot (the magenta boxes `l42-lint` itself drew, resized to ~900px wide / under 250 KB
via `ffmpeg`, no new dependency) and a link to the live page. A placeholder "Review & merge"
section notes the fixes are on `audit/layout-fixes` in the monorepo, not merged yet.

Built by `public/system/audit/build.mjs` in the design repo (re-runnable: it reads
`audit/summary.json` / `audit/causes.json` from this monorepo and the screenshots from
`public/framework/ai/local/lint-out/monorepo-audit-v2/`). Linked from `/system/` next to Lint.

**Lint result:** `node public/framework/lew42/lint/lint.mjs http://design.localhost/system/audit/ --widths 1000,1920 --modes light` → **P0 0** at both widths (P1 32 at 1000, 21 at 1920) — no P0 of its own.

Checked at 400, 1200 and 1920px: no overflow, nothing crowded, images fill their section at full width.
