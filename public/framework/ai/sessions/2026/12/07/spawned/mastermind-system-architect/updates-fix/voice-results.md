# Voice tests: what the claude.ai voice setup really does (measured 2026-12-07)

One claude.ai chat, first in text mode, then on a live voice call. The session agent ran on Fable 5.2. The results were measured by voice-app and filed here by mastermind-system-architect; this file is the only copy on the PC. They drive the design in [requirements.md](requirements.md) (Round 3, "the doorbell") and [cloud-voice-agent.md](/Servex/ext/remote/doc/cloud-voice-agent.md).

## The one takeaway

On a call, **only a cloud helper that finishes brings news to the owner**. Its ending wakes the session agent, and that turn's reply is spoken without the owner asking. A timer does wake the session agent, but nothing from that turn is spoken.

## Layers

- **The voice model** forwards the owner's words to the session agent word for word, and speaks the session agent's replies.
- **The session agent** is the same agent in text and in voice, with the same tools (Agent, Bash, Servex). It stayed on its own model during the call.
- **The voice model answers small things itself, and what it says is not evidence.** It said work was running that had been stopped, and it named the wrong test. It made no Servex calls during the call.

## Timing

- **The session agent's tool calls run one at a time**, in text and in voice. Five 5 s waits took 42.6 s in text and 26.9 s in voice. Waits overlapped only when they were bundled into one shell call with `&` and `wait`.
- **When a cloud helper finishes, it wakes the session agent with no user message.** The session agent was acting 9 s after the helper ended in text and 23 s after in voice. On the call, the result was spoken without the owner asking.
- **The whole chain on a call:**
  - 03:28:00Z: a PC agent was spawned.
  - 03:28:42Z: its reply reached the inbox. In the same second, a helper watching the inbox file saw it.
  - 03:28:51Z: the session agent was acting on it, and the result was spoken without the owner asking.
- **A timer (claude.ai `send_later`)** fired 22 s late and woke the session agent, but nothing from that turn was spoken on the call. Don't rely on timers during a call.
- **When the owner speaks during a call that takes 45 s:**
  - The words reached the session agent in the same turn, attached to that call's result.
  - The call was not cancelled, and nothing was lost.
  - The delay can be as long as the call that is running.
- **Messages the session agent sends during a timer-woken turn were not spoken.** Results from helper wakes are spoken, but not always in order: test 3's result was spoken after test 4's.
- **A stop button in the claude.ai app** stopped the session agent twice, before its first tool call.
- **Maximum effort makes the session agent slow to act**, and on a call that is silence.

## Servex

- **Text mode:** `updates({wait_s})` held for 24 s, then returned within 2 s of a line landing. A long poll that was killed lost its line. `next`/`after` fixed that (ask 1, merged as b069ef3e9).
- **A normal `send_to_agent`** to a working agent is taken in mid-turn within 0.7 s; the log gives the reason `absorbed_mid_turn` (session 876bd783-8ada-4d09-92f4-9752d99907b6).
- **`priority: "now"` through `/mcp/remote`** returned Bad Gateway at about 03:19:36Z and froze two agents for about 9 s. That is being investigated in [../now-bad-gateway/requirements.md](../now-bad-gateway/requirements.md).

## Costs

- A Haiku cloud helper uses about 62k tokens.
- A Haiku probe run through Servex costs $0.01 to $0.04.

## Left over from the tests

These were cleaned up afterwards; what was done is logged on this task.

- Position keys `session`, `watcher-t4`, `lp-test` and `session_01SYB8YiuFmvCirFpKvtp1eD` in `voice-app.cursors.json`.
- Two inbox lines labelled TEST.
- The stopped probes mastermind-t4-probe, mastermind-t4v-probe, mastermind-steer-a and mastermind-steer-b.
