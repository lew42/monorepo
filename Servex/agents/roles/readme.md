# Roles: one readme per agent role, and the procedure they all share

A **role** is the job an agent is started for: a minion does one narrow job, a mastermind decides and splits work, a voice agent talks with the owner and relays. Each role has one readme in this folder, and that readme is everything the agent is told about its job. What every agent reads first, whatever its role, is [`agents.md`](../../../public/framework/ai/agents.md); where each kind of agent gets its instructions, checked against the code, is the [instructions map](../../../public/framework/ai/system/instructions/readme.md).

**How an agent gets its readme.** The role's row in [`../roles.js`](../roles.js) names it (`readme: "minion"`). When Servex spawns the agent, the readme and the role's skills go into its **system prompt** (`roles.js role_system()`, `Agent.role_prompt()`), so they survive compaction; a mastermind spawned at a `path` also gets that path's readme chain and its `mastermind.md` there. A short role reminder (the path, the top rules, the brief) follows each compaction ([context-drift.md](../../../public/framework/ai/doc/context-drift.md)). A VS Code tab reads its readme by hand; `/minion`, `/mastermind` in a tab load a skill that points here.

## The procedure every working role shares

One line each; the rule lives where the link points, never restated in a role readme.

1. **Read before you work:** agents.md, then the readme of every folder you work in, root down to leaf ([agents.md](../../../public/framework/ai/agents.md), "Read, in this order"; a hook names an unread readme when you touch its folder).
2. **Look before you build:** the `past-work.md` beside your brief, or `node Server/PastWork.mjs <topic>` ([past-work skill](../../../public/framework/ai/skills/past-work/readme.md)).
3. **Work as a task:** your task is open (or open one), log a line at least every ~5 minutes, findings in the log ([task-buckets.md](../../../public/framework/ai/doc/task-buckets.md)).
4. **Build in a worktree, commit by exact path after each working step**; never push, never stash, never restart the dev server or Servex by hand ([agent-rules.md](../../../public/framework/ai/doc/agent-rules.md)).
5. **Check it:** `node --check`, the class's core test, `lint.mjs` for web work, screenshots for a page.
6. **Docs in the same commit:** the readme or doc your change makes stale ([documentation skill](../../../.claude/skills/documentation/SKILL.md)).
7. **Review and merge** (a mastermind does this, never the builder): a fresh reviewer for a big or page change, then `merge.mjs` ([mastermind.md](mastermind.md), "Reviewing and landing").
8. **Close the task with an outcome and evidence** (`close_task`); `git status` clean of your files.
9. **Never wait on the owner:** decide, say the alternative, keep going (agents.md law 5); tell the owner through a card or `owner_note`, not chat.

Voice and front-desk roles do steps 1, 3 and 9 and hand everything else to a mastermind.

## The roles

| Role | Readme or brief | Does | Model (tier in [`../tiers.js`](../tiers.js)) |
|---|---|---|---|
| `mastermind` (Servex spawn, or a tab after `/mastermind`; words `task-mastermind`, `sub-mastermind`, `ai-system-mastermind`, `servex-mastermind` mean it too) | [mastermind.md](mastermind.md); at a `path`, also that folder's `mastermind.md` (the AI system's: [ai/mastermind.md](../../../public/framework/ai/mastermind.md)) | decides, briefs and spawns workers, reviews, merges; owns one project or one folder | architect (Opus, high) |
| `core-page-mastermind` | [core-page-mastermind.md](core-page-mastermind.md) | the page system: `core/Page`, `core/Item`, `core/Router`, `ext/JSONL` | architect (high) |
| `minion` | [minion.md](minion.md) | one narrow job from a brief: a scan, a fix, a build | scan (Haiku, low); Sonnet for UI or class code |
| `reviewer`, `checker` | [reviewer.md](reviewer.md) | fresh-eyes review before a merge (`Server/review.mjs`) | manager (Sonnet, medium) |
| `clarity` | [clarity.md](clarity.md) | checks what a brief or landing says to the owner is clear | manager (Sonnet, medium) |
| the owner's VS Code tab | [vscode-mastermind.md](vscode-mastermind.md) | answers fast, files each ask, hands the work to a deputy mastermind | the tab's own |
| **cloud voice agent** (Claude app on the phone, caller `voice-app`) | [cloud-voice-agent.md](../../ext/remote/doc/cloud-voice-agent.md) + the `/mcp/remote` server instructions (`RemoteMCP.js`) | talks with the owner, relays asks to masterminds, reads replies through `updates`, shows the topic on `/live/` | the app's |
| **cloud text agent** (claude.ai chat, Claude Code on the web) | the same guide and door; Servex cannot tell it from voice yet | the same relay, in text | the app's |
| **local voice seats** (website dictation): `session-fast`, `session-smart`, `voice-assistant`, `single-voice-assistant` | their own briefs: [`../session-fast.md`](../session-fast.md), [`../session-smart.md`](../session-smart.md), [`../single-voice-assistant.md`](../single-voice-assistant.md), skill `voice-assistant`; spawned by `Sessions.js` | answer and refine the owner's dictation in the browser | fast / `voice_smart` / `voice_single` |
| `master-assistant`, `fixer`, `voter`, `directory-mastermind` | skill `master-assistant` (`Global.js`), [`../fixer.md`](../fixer.md), skill `research`, `directory.js` | the standing supervisor, the quick-fix pool, research votes, one-folder questions | per row in `roles.js` |

Retired rows still in `roles.js` for old callers: `assistant` / `page-assistant` (skill `every-prompt`, replaced by `voice-assistant` 2026-10-17), `manager`. The two files `ai-system-mastermind.md` and `servex-mastermind.md` here are one-line pointers to `mastermind.md`.

## Subject masterminds: one per system

A **subject mastermind** owns one system: it decides what changes there, keeps that system's readme true, and splits the work. Ask the one that owns the subject.

| Subject | Role | Owns |
|---|---|---|
| The AI system | `mastermind` at `public/framework/ai/` (id `mastermind-ai`, or the standing `mastermind-system-architect`) | sessions, tasks, roles, skills, the SDK, spawning, processes, the maps |
| The page system | `core-page-mastermind` | pages, routing, parts, `core/Item`, JSONL streaming |
| Figma | `mastermind` at `public/framework/ext/Figma/` ([its mastermind.md](/framework/ext/Figma/mastermind.md)) | Figma files, the Lew42 v3 kit, the `figma` MCP |

A new subject gets a row here and a readme (a row in `../roles.js` is what puts the text in the system prompt).

## Open

- ⬜ The readmes are long (words, 2026-12-07: mastermind 8,488 · minion 3,150 · reviewer 932 · clarity 709). The mastermind readme rides in every mastermind's system prompt, about 11k tokens; trimming it to the rules a mastermind acts on is the next pass, with the long form one click down.
- Which skills and roles are used (counts, retire and merge proposals): [../../doc/skills-and-roles.md](../../doc/skills-and-roles.md). Improvements to a role go in its skill folder's `improvements.md`.
