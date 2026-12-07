# Brief: a "Start here" frame on the Navigation page (one batched push)

Budget: $6. Model Opus, effort high. Load the `minion` skill, then `figma-use` (mandatory before any `use_figma`); read design `docs/figma/figma.md`. Claim the file (`call({tool:"claim_topic", args:{thing:"figma:JYGQX0WaBO4HcGMZTkL2rx"}})`) and `create_session` first. Before you write, read the page once: its row headings, the master components and the row ids below (one read script). The page is `315:2`, root `315:3`, file Lew42 v3 `JYGQX0WaBO4HcGMZTkL2rx`; an earlier builder made all of it; the owner looked at it and said "there's a lot of stuff, and it's not really clear what I'm looking at." Make the page self-explaining. ONE batched `use_figma` push (figma.md batch rule), screenshot inside it, a second push only if the shot shows a defect.

Another builder (`minion-minion-generations-figma`) is working on a different page of the same file ("Generations") and may hold the `figma:` claim. Do not wait for it: touch only page `315:2`. Never `setCurrentPageAsync`. Before you edit, list root's children and check none are the owner's hand-made nodes (anything you didn't create): never move or delete those.

## 1. "Start here" frame, the first child of root (above Intro `315:4`)

- **The recommended nav as one clean frame at 500, 1000 and 1920**, side by side, built from your masters (Title Header `315:114`, Menu Sheet `315:115`, Logo Mark `326:2`, pin icon `325:2`). It combines the picks: `[logo] › [page title] ▾` header with the chevron separator, pinned by default with the pin icon; logo opens the site menu (four topics: System, Characters, Results, Docs, Status as the utility); title opens the page menu (children + a way up). Show one realistic page, e.g. Results › Shoulder Mouse. At 1920 the menu opens as the dropdown anchored under the title (same system as mobile).
- **3–5 numbered callouts** (orange number badge on the part + a matching numbered line in a list beside or under it): 1 logo: opens the site menu; 2 the title: opens this page's menu (its children and a way up); 3 the pin: header stays on screen, tap to let it scroll away (per page, default pinned); 4 the parent crumb on deep pages: tap to go up and reach siblings; 5 (optional) Status: always one tap away.
- **Legend line** under it: "Below: the alternatives for each decision, one row per question. The recommended answer is marked in every row."

## 2. Every row titled as a plain question, recommended answer marked

Rename each row's heading text (keep the old label as a small caption if useful) and put an orange "Recommended" pill on the recommended column (some rows have it already: row 7 B, outline A):

| Row | Question title | Recommended |
|---|---|---|
| 1 `316:2` | Does the header stay on screen when you scroll? | Pinned (per page, default) |
| 1b `325:41` | How do you pin or unpin the header? | the pin icon |
| 1c `326:4` | How does the header show where you are? | chevron, small logo, parent crumb shown on deep pages at 1000+, title only at 500 |
| 2 `316:573`, 3 `317:2`, 4 `317:605` | How big does the menu get? (one question, three sizes) | the menu sizes to its content: mark all three as one system, caption "same menu, more items" |
| 5 `318:2` | What do the logo and the title each open? | logo = site menu, title = page menu |
| 6 `318:1601` | What does the header show on home, a topic and a deep page? | as drawn |
| 7 `319:2` | What does tapping the title show? | children + a way up (B) |
| 8 `319:1807` | Is a topic page a list or a dashboard? | the list (TOC) |
| 9 `321:2` | How does the menu open on a wide screen? | A, the dropdown anchored under the title |
| Site outline `315:146` | What are the top sections? | four topics (A) |

Collapse the Open questions band (`315:7`) to one line "All four questions are answered; the answers are marked in the rows below", or leave it if shorter is not cleaner; your call.

## 3. In the same script: delete the page "Generations"

The owner moved that work to the web (Dec 7). A builder made the page today, and only agents have touched it; version history keeps it. Find it with `figma.root.children.find(p => p.name === "Generations")` and call `remove()` on it. Skip the delete and report if the page isn't there, or if anything on it looks older than today. Never call `setCurrentPageAsync`. If `remove()` fails because the owner is viewing that page, report it.

## Check and report

`node.screenshot()` of the Start here frame and two renamed rows inside the push; save under `minion-nav-figma/shots/start-here*.png` and read them (LAYOUT-LAW: cropped text, text on an edge, voids). Report to your parent in 2 lines: the node link of the Start here frame, anything not done.

Never: kill the dev server, drive the owner's tabs, `git stash`, touch any other page.
