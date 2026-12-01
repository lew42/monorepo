# Item tool: write pages on other Servex sites (design.localhost)

Owner's ask (relayed): make `item({path: "design.localhost/", ...})` write `C:\Code\lew42\design\public\page.jsonl`, not a stray
`monorepo/public/design.localhost/` folder.

1. `<name>.localhost/` and `http://<name>.localhost/...` map to that registered Servex project's `public/`; monorepo paths unchanged.
2. Only registered roots; no `..`; no absolute paths; an unknown host is a clear error and creates nothing.
3. Servex/doc/item-tool.md says how a write works (load Item, check, then append) and the trade-off.
4. Live proof on design.localhost: a card streams in without reload; pages.add then a sub-page write.
5. design repo docs/process/agents-and-tools.md "Show results as pages" has the exact working call.
6. Tests beside the existing ones.
