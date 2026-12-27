# Cluster: design for the first playable mission

Status: approved on 2026-12-26. "Cluster" is a working title.

## 1. Intent

A single-player, turn-based tactics game for the browser, inspired by the broad idea behind Sense8: strangers in different cities who can share their skills while someone hunts them.

The feeling to deliver is **teaming up to win**. The player should finish a mission thinking "none of them could have done that alone."

This first version is one complete mission of about 10-15 minutes. It exists to answer one question: **is lending skills between characters fun?**

### Decided in conversation

- The core feeling is teaming up to win.
- One player controls all four characters.
- It is a browser game.

Everything else here is a proposal, including names, numbers and story.

### Goals

- Every crisis needs skills its character does not have.
- Every act of help has a visible cost.
- A new player understands borrowing within the first two turns.

### Not in this version

Co-op, randomized runs, stories between missions, rescues, more characters, accounts, saved progress, music and phone-sized layouts.

### It has failed if

- The player can win while ignoring the links.
- One obvious move is best every turn.
- Losing feels random or unexplained.

## 2. Approaches considered

| Approach | Trade-off | Outcome |
|---|---|---|
| **Browser game (TypeScript + React)** | Easy to share and test; less suited to heavy effects | **Picked:** the quickest way to test the rules with players |
| Godot | Strong visuals and a natural Steam path; slower to a first version | Not now; possible later |
| Flutter | Good for phones; four scenes are cramped on a small screen | Not picked |

## 3. Characters and story

All characters and lore are original. Do not use Sense8's title, characters, terms or plot in the game.

Four strangers wake with the same headache and start hearing each other. That night a private security group called **Meridian** moves on all of them at once. The mission, *First Contact*, is getting all four out.

| Character | City | Skill | Crisis |
|---|---|---|---|
| **Ada** | Lagos | Treat | Trapped in a clinic by armed men |
| **Ren** | Osaka | Fight | Ambushed after a match |
| **Sol** | Lima | Slip (stealth and locks) | Sealed in a vault with little air |
| **Nils** | Oslo | Hack | His building is locked down around him |

## 4. Rules

There is no randomness. The player can see every upcoming step and strike.

### Setup

- Each character has 3 health.
- Trace starts at 0%.
- Each character must clear their steps in order:

| Character | Step 1 | Step 2 | Step 3 | Step 4 | Struck at the end of turns |
|---|---|---|---|---|---|
| Ada | Fight | Treat | Hack | - | 2, 4, 6, and every 2 after |
| Ren | Fight | Slip | Treat | Fight | 1, 3, 5, and every 2 after |
| Sol | Hack | Slip | Fight | - | 3, 6, 9, and every 3 after |
| Nils | Hack | Slip | Treat | Hack | 4, 8, 12, and every 4 after |

A character with no steps left is **clear**. Their local strikes stop, but they can still lend, and the hunter can still reach them.

### Actions

The player gets **3 Focus** each turn. Unused Focus is lost.

| Action | Focus | Effect |
|---|---|---|
| **Use own skill** | 1 | Clear the character's current step if it matches their skill |
| **Borrow** | 1 | Clear the current step using another character whose skill matches it. Trace +15. The lender becomes exposed, and the pair becomes linked for the mission |
| **Take cover** | 1 | One character takes no damage this turn |
| **Go quiet** | 1 | Trace -15, to a minimum of 0 |
| **Sync** | 3 | See below |

Each turn, a character can **either** clear one step **or** lend once, not both. Taking cover does not count toward this limit, so a lender can be protected. **Exposed** lasts until the end of the turn and doubles all damage taken.

### Sync

Sync is available once per mission, when the links made so far connect all four characters in one network. This takes at least three different pairs.

- Every character who is not clear clears their current step, whatever skill it needs.
- Nobody takes damage this turn.
- Trace +30.
- Sync does not count as lending, so the most recent lender stays the same.

### The hunter

At the end of a turn, if trace is 50% or more, the hunter goes to the city of the **most recent lender** and strikes there every turn. If trace falls below 50%, the hunter leaves.

### End of turn, in order

1. If trace is 100% or more, the mission is lost.
2. Place, move or remove the hunter.
3. Apply local strikes and the hunter's strike. Each deals 1 damage, or 2 to an exposed character. Cover or Sync blocks both.
4. If anyone has 0 health, they are captured and the mission is lost.
5. Clear cover and exposed, restore 3 Focus, and start the next turn.

**Winning:** the mission is won the moment all four characters are clear, before any strikes. This applies even if that last move pushes trace past 100%, which allows a desperate final play.

### Why these numbers

There are 14 steps: 6 match their character's own skill and 8 do not. Every character has exactly 2 steps they cannot clear alone, so ignoring the links cannot win. Borrowing all 8 adds 120% trace, so the player must use Sync, go quiet, or save borrowing for a final push.

### Worked example: a win in 6 turns

| Turn | Player's moves | Trace | Result |
|---|---|---|---|
| 1 | Ren fights; Sol borrows Hack from Nils; Ren takes cover | 15% | Ren's strike is blocked |
| 2 | Ada borrows Fight from Ren; Sol slips; Nils hacks | 30% | Ada drops to 2 health |
| 3 | Ada treats; Ren borrows Slip from Sol; Sol takes cover | 45% | Ren drops to 2; Sol's strike is blocked; all four are now linked |
| 4 | **Sync** | 75% | Ada and Sol are clear; the hunter reaches Lima; no damage |
| 5 | Ren fights; Nils borrows Treat from Ada; Ada takes cover | 90% | Ren is clear; the hunter moves to Lagos and is blocked |
| 6 | Nils hacks | 90% | All four are clear: mission won |

This shows the mission can be won. It does not show that the balance is right, which needs playtesting.

## 5. What the player sees

One desktop screen, designed for widths of 1024 px and up:

```
TURN 3      FOCUS o o o      TRACE [###-------] 30%      SYNC: Sol and Nils not yet linked to Ada and Ren
+--------------------------------+--------------------------------+
| LAGOS   Ada, Treat     HP 2/3  | OSAKA   Ren, Fight     HP 3/3  |
| Now: Treat   Next: Hack        | Now: Slip   Next: Treat, Fight |
| Strike in 1 turn               | STRIKE THIS TURN               |
| [Use Treat] [Borrow] [Cover]   | [Borrow] [Cover]               |
+--------------------------------+--------------------------------+
| LIMA    Sol, Slip      HP 3/3  | OSLO    Nils, Hack     HP 3/3  |
| Now: Fight                     | Now: Slip   Next: Treat, Hack  |
| STRIKE THIS TURN               | Strike in 1 turn               |
| [Borrow] [Cover]               | [Borrow] [Cover]               |
+--------------------------------+--------------------------------+
[Go quiet]  [Sync]                         [Undo]  [End turn]
```

The sketch shows the start of turn 3 in the worked example.

- **Previews:** before confirming a borrow, the player sees the new trace, who is exposed, and the expected damage.
- **Undo:** any move can be undone until End turn. Winning ends the mission at once.
- **Unavailable actions** explain why, such as "Ren has already lent this turn."
- **Borrowing** draws a line between the two scenes and shows one sentence of story, such as "Ada's hands close into fists she never learned to make."
- **First two turns:** short hints introduce borrowing, then exposure. They can be dismissed.
- **Tutorial (added 2026-12-27):** the owner could not tell what to do from the hints alone, so the briefing now offers a tutorial. It plays turns 1 to 3 of the worked example with one button open at a time, and can be skipped. A How to play button explains every word and button at any time.
- **Ending:** win or lose, a summary shows turns taken, links made and what decided the result, with a button to play again.
- **Style:** dark background, one colour per city, simple shapes and text. No illustration is needed for this version.

### Accessibility

Aim for WCAG 2.2 AA. The game is fully playable by keyboard, never relies on colour alone, announces turn results to screen readers, and respects the reduced-motion setting.

## 6. How it is built

These are proposed technical choices, following the project owner's React standards.

- Vite, React 19 and strict TypeScript, managed with pnpm.
- **Rules stay separate from visuals.** They are plain functions that take a game state and an action and return either a new state or the reason the action is not allowed. They do not import React.
- The mission's steps, strikes and numbers live in one typed data file, so balance changes do not touch the rules.
- `useReducer` holds the game state. No extra state library is needed.
- There is no server, account, tracking or stored data. The result is a static site that can be hosted anywhere.
- An error screen offers a restart if something breaks.

### Tests

- Vitest: every rule, every blocked action, the order of end-of-turn events, and the worked example replayed turn by turn.
- Vitest: an automated search confirms that the mission cannot be won without borrowing.
- React Testing Library: previews, undo and unavailable actions.
- Playwright: one full win and one full loss by keyboard, with an automated accessibility check.

## 7. Is it fun? How we find out

Have at least five people play without help. The idea is worth expanding if most of them:

- borrow a skill by themselves after the tutorial, without help (before the tutorial was added on 2026-12-27: by turn 2 without being told how)
- can explain why they lost
- choose to play again
- describe a moment when the characters saved each other

If borrowing feels like a chore, change its costs before adding content.

## 8. Left to the builder

Exact colours, animation timing, story sentences, hint wording and component structure.
