# Focus — where the owner is right now in the browser, in memory only

A cloud voice agent (`voice-app`, the Claude app, `/mcp/remote`) only runs when the owner
speaks and cannot poll the site. This answers "the owner is on /system/mouse/, selected
SM2-06" with one call, so "this mouse" needs no question.

## What it is

One class, [`Servex/Focus.js`](../Focus.js): a LAST-VALUE store, nothing more. `set()`
replaces whatever was there; a burst of navigations collapses to the one value an agent
sees next. There is no history and no per-caller cursor — every caller reading it at the
same moment sees the same thing.

## On-disk structure: none

**Nothing is written to a file.** `this.value` lives in Servex's own process memory and is
gone on restart. The owner said no files for this (2026-12-07); the alternatives considered,
and rejected, are below.

## Who writes

The browser, through [`public/framework/dev/Focus/Focus.js`](../../public/framework/dev/Focus/Focus.js) —
one shared module, not per-site code. It is wired in from a single place:
`core/Router/Router.js`'s `activate()` calls a static hook, `Router.on_navigate?.(page, from)`,
after every navigation; `dev/Focus.js` sets that hook on import (a side-effect import, same
shape as `ext/demo/app.js`), and `public/app.js` imports it for that effect. On a plain
click it also listens for `[data-focus-id]` (optional `data-focus-label`) — no existing
"this is the selected card" convention was found to piggyback on, so this is the fallback
convention the brief allowed. With no `data-focus-id`, a click inside any card (`.card` or a
class containing `card`) reports that card, its title as the id ("SM2-06 · Classic" → `SM2-06`). Either event is a fire-and-forget `POST /api/focus` to
Servex (`http://servex.localhost/api/focus`; swallowed on any error — no server, no
network, production). Both monorepo.localhost and design.localhost get this for free:
design's `public/framework` is a directory junction onto the monorepo's, so `Router.js` and
`dev/Focus.js` are the same file on disk for both. **Follow-up, not built here:** design's
own `public/app.js` (a separate repo, outside this worktree) needs the matching one-line
side-effect import added — nothing here reaches it automatically.

## Who reads

A cloud voice agent calls `call({tool: "focus"})` — `Servex/Focus.js`'s `tool()`, reached
through the generic dispatcher. It answers `{ok: true, focus: {site, page, title, item, at}}`
or `{ok: true, focus: null}` when nothing has been reported yet. No cursor: call it any
time, such as when the owner says "this" or "here".

## Alternatives rejected

- **A line in a session file**, the way the local voice seats already record navigation
  (`Servex/agents/Sessions.js`'s `nav()`) — refused: the owner said no files for this.
- **A `follow` on a log** — same reason; it would need the line to exist on disk first.
- **Attaching `focus` to `updates()`'s own result, and to the "N new updates" hint line**,
  each the first time a caller had seen a change (a per-key cursor, `since()`/`hint_line()`)
  — built, then cut on "keep it simple" (2026-12-07 22:40): one plain `get()` is enough: a
  single value, read on demand, needs no cursor to tell "new" from "already seen".

## The long poll: `updates({wait_s})`

Unrelated to Focus itself, but asked for the same day: `External.updates()`
(`Servex/agents/External.js`) now takes `wait_s` (0-45, default 0 = today's behaviour).
When there is nothing new, it holds the call open until `External.deliver()` wakes it (a
line actually landed in that id's inbox) or `wait_s` runs out, then reads once more and
returns that, empty or not. The wake is one in-memory `EventEmitter` per `External`
instance (`this.events`, keyed by caller id) — never a poll loop over the file, and no
request ids or job plumbing. A `peek` call never waits (it is the fast "is there anything?"
check `pending()` uses on every hint). Say a sentence, then `updates({wait_s: 30})` instead
of guessing when to check again.

## Proof

- `node Servex/Focus.test.mjs` — `set()` validates and coalesces, `get()` is always the
  latest, the `focus` tool matches it.
- `node Servex/agents/External.wait.test.mjs` — an empty `updates({wait_s})` waits out the
  full window; a `deliver()` 200ms into a 45s wait wakes it at once; something already
  pending, or a `peek`, never waits.
- Headless (Playwright, scratch, not committed): a page load and a synthetic
  `[data-focus-id]` click produced the exact `{site,page,title}` then `{site,page,item}`
  POSTs to `/api/focus`; a scratch express server mounting `Focus.routes()` answered the
  `focus` tool with the clicked item, and `updates({wait_s:10})` on an empty inbox returned
  a delivered line about 210ms later.
