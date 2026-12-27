# Fresh Missions and Motion Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans (inline, one review at the end).

**Goal:** a new winnable mission each game, and pictures that move.

**Spec:** docs/superpowers/specs/2026-12-27-fresh-missions-and-motion-design.md

## Global Constraints

- The rules of play do not change. `rules/` gains files; it stays free of React.
- No new dependencies. The Content Security Policy stays as it is.
- Moves last at most 900 ms and block nothing. With Motion off, no animation runs at all.
- Accessible names and announcements stay as they are. Pictures stay `aria-hidden`.

## Review Focus

1. A generator that finds nothing must still start a game.
2. Try again keeps the same mission; New mission never repeats the one just played.
3. Undo and cancelling a preview must not play a move again.
4. Turning Motion off stops the loops at once, and results still show.
5. Two people who move together must do so only for a borrow, and Sync must move all four.

## Tasks

- [x] **1. Missions.** `rules/solveMission.ts`: `turnsToWin(mission): number | null`.
  `rules/randomMission.ts`: `randomMission(previous: MissionDef | null, random?: () => number): MissionDef`.
  Four new borrow sentences.
- [x] **2. Starting and ending.** `restart` carries its mission. Summary buttons. `Mission` starts a
  shuffled game without the tutorial. The browser tests reach First Contact by skipping the tutorial.
- [x] **3. Switch.** `components/useMotion.ts`, `data-motion` on `main`, and all animation CSS under it.
- [x] **4. Loops.** People, attackers, gauge, snow, neon.
- [x] **5. Moves.** `Effects` gains `moves` and `quiet`; strikes say whether crisis or hunter struck.
- [x] **6. Check.** Browser tests for the switch and a second mission, play through by eye, README and
  playtest guide, all checks, one fresh reviewer, one fix pass.
