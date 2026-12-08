# Notify — a page reaches an agent's inbox, with one POST

A page (a star button, a note form) sometimes needs to tell a specific agent something —
"the owner starred this generation" — without going through the chat or card path, and
without the page knowing whether that agent is a live SDK session, a registered external
id (a VS Code tab, `voice-app`), or queued at the spawn gate. `POST /api/notify` is the one
door for that: it is `Agents.send()` (the same call `send_to_agent` makes) behind a loopback
HTTP route, so a page can call it with a plain `fetch()`.

## What it is

`POST /api/notify` (`Servex/Servex.js`, beside `POST /api/item`). Body:

```js
{ to: "minion-gen-explorer", text: "a star landed", title: "Generations", link: "/results/x/" }
```

- `to` and `text` are required strings; `title` and `link` are optional.
- `from` defaults to `"owner"` (a page post is the owner's own action, unlike a headless
  write through `/api/item` — see `doc/item-tool.md`, "A headless write is stamped").
- The message delivered is `title ? title + ": " : ""` + `text` + (`link` ? `"\n" + link` : `""`),
  capped at 2000 characters.
- Loopback only (the same check `/api/item` makes); a worktree page's post is stubbed
  (`this.via(req)`), never delivered, like every other write door.

## Who receives it

Whatever `Agents.send(to, message, {from})` already does (`Servex/agents/Agents.js:685`) —
nothing new was built for delivery, only the HTTP door onto it:

- **A live or dormant SDK agent**: woken with the message as its next turn.
- **A registered external id** (`register_session`: a VS Code tab, `voice-app`): appended to
  its inbox file, and `updates({wait_s})` waiting on that id stops waiting (`External.deliver()`).
- **A queued spawn**: held until it starts, then delivered.
- **An unknown `to`**: `send()` throws; the route answers `{ok: false, why}` with a 200, never
  a 500 — the caller is a page, not a tool call that expects a throw.

Answer: `{ok: true, to, state}` (the agent's state after delivery — `"external"` for an inbox
drop) or `{ok: false, why}`.

## Try it

```sh
curl -X POST http://127.0.0.1:8090/api/notify -H "content-type: application/json" \
  -d '{"to":"voice-app","text":"a star landed","title":"Generations","link":"/results/x/"}'
```

## Proof

`node Servex/proof/notify-proof.mjs` — a private Servex (scratch ports and `LOCALAPPDATA`,
never the live one): registers an external id, notifies it, reads its inbox file back;
notifies an unknown id and checks the answer is `{ok:false, why}` at 200, not a 500. The same
run also proves the headless `by` stamp (`doc/item-tool.md`), since both landed together.

## Source

Two asks from `minion-gen-explorer` (the Generations explorer on design.localhost,
2026-12-07): its workaround is `public/framework/ai/sessions/2026/12/07/spawned/minion-gen-explorer/owner-notes/`.
