# System tab: the maps of the AI system

The AI page's **System** tab ([/framework/ai/system/](/framework/ai/system/)). Each folder here is one map you can open as a page:

- [`instructions/`](instructions/readme.md): **where every kind of agent gets its instructions**, checked against the code (VS Code tab, Servex spawn by role, voice seats, cloud agents, the design repo), what is logged about it, and which agents get the readme rule. The system architect keeps it true.
- [`models/`](models/): `now.json`, which agent runs on which model (computed by `node Server/ModelsNow.mjs --write` from roles, the live registry and spend).
- `tasks/`, `ai/`: this folder's task and log records.

Other maps, not yet pages: [`../systems-map.md`](../systems-map.md) (where each system lives, how fresh its readme is), [`../readme.md`](../readme.md) ("Every system, one line each"), [`../doc/readme.md`](../doc/readme.md) (all docs by subsystem, with the [maps](../doc/readme.md#maps-read-one-before-you-dig)), and [`/Servex/agents/roles/readme.md`](/Servex/agents/roles/readme.md) (the roles and the procedure they share). The System tab's own text is [`../concepts.js`](../concepts.js) / [`../AIOverview.js`](../AIOverview.js).

## Notes from your asks

- Docs are written for an AI reader first, and the owner views the same docs through the System tab or the readme index. ([your words](/framework/ai/sessions/730e8a7b-4cbf-4d09-90bd-d61d2bf9384a/?tab=coverage#p728), 2026-10-13)
