# Illustrated Scenes Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the text cards of _First Contact_ with illustrated scenes, so a new player sees who is in danger, what each person needs and who can help before reading a sentence.

**Architecture:** Only the display changes. New SVG components in `src/features/mission/art/` draw the state they are given. Today's full wording moves into visually hidden text and hover labels, so screen readers and most existing tests keep working. One pure function compares two game states to decide which effects to show.

**Tech Stack:** Unchanged: React 19, strict TypeScript, CSS modules, Vitest, React Testing Library, Playwright, axe-core.

**Spec:** [2026-12-27-illustrated-scenes-design.md](../specs/2026-12-27-illustrated-scenes-design.md), over [2026-12-26-cluster-design.md](../specs/2026-12-26-cluster-design.md)

## Global Constraints

- Nothing in `src/features/mission/rules/` or `session/` changes, and their tests pass unedited.
- Never edit, stage or commit `Sense 8 - Open World/`. Stage files by name, never with `git add -A` or `git add .`.
- No new dependencies, image files, web fonts or security policy changes. Pictures are SVG in code.
- Skill colours: Fight `#ff7a3d`, Treat `#7fd8ff`, Slip `#b18cff`, Hack `#ffd84a`. Links are white. Red `#ff6b6b` means danger only, always with a jagged badge or thick frame.
- Colour is never the only sign: each skill symbol has its one-word name beside it.
- Button accessible names, `h2` text ("Ada, Lagos") and announcements stay as they are now. Visible button words must appear in the accessible name.
- Pictures are `aria-hidden`. Words sit on solid dark backing.
- At most 90 visible words on turn 1, outside the tutorial.
- Nothing changes position between turns at 1024 px and up. The page fits 1280x800, and scrolls at most 22 px at 1024x768.
- Animations are finite, last at most 900 ms, and never delay input. With reduced motion nothing animates and the result still shows.
- Halcyra's names, characters and story do not appear in the game.
- Follow `~/.claude/standards/react.md`: no `any`, no disabled lint rules. Conventional Commits. No push or merge without the owner's approval.

## Review Focus

1. **Undo after a borrow or a hit:** its beam, floating number and shield must go away at once and not replay. (Task 5)
2. **Several states on one person:** exposed, struck by crisis and hunter, and in cover together must all be readable without overlapping. (Task 3)
3. **A person who is clear but hunted:** the crisis is gone, yet the hunter and the red frame must still show. (Task 3)
4. **Hover labels:** Escape hides them without also closing a preview by surprise, and they never cover the button being pointed at. (Task 4)
5. **Forced colours and 200% zoom:** symbols, hearts and dots stay visible, and nothing is cut off. (Task 8)

## Files

| File in `src/features/mission/` | Responsibility |
|---|---|
| `art/SkillSymbol.tsx` | The four skill symbols on their coloured discs |
| `art/Icon.tsx` | Shield, eye, undo, end-turn, quiet and sync symbols, tick, danger badge |
| `art/Person.tsx` | The four figures, as full body or face |
| `art/Threat.tsx` | Each person's danger, and the hunter |
| `art/Backdrop.tsx` | The four places |
| `components/ScenePicture.tsx` | Puts those together for one character's state |
| `components/Tip.tsx` | The label shown on hover and keyboard focus |
| `components/effects.ts` | What visibly happened between two game states |

---

### Task 1: Clean baseline and skill colours

**Files:** Modify `eslint.config.js`, `.prettierignore`, `src/app/global.css`, `LinkLines.module.css`, `SceneCard.module.css`, `MissionSummary.module.css`, `content/howToPlay.ts`, `content/tutorial.ts`, `e2e/mission.spec.ts`. Create `art/SkillSymbol.tsx`, `art/SkillSymbol.module.css`, `art/SkillSymbol.test.tsx`.

**Interfaces — produces:**
- CSS variables `--skill-fight`, `--skill-treat`, `--skill-slip`, `--skill-hack`, `--link: #ffffff`
- Global rule `[data-skill='fight'] { --skill: var(--skill-fight); }`, and the same for the others
- `SkillSymbol({ skill, size }: { skill: Skill; size: 'large' | 'small' }): JSX.Element`

- [ ] **Step 1:** Add `Sense 8 - Open World/` to `.prettierignore` and `'Sense 8 - Open World'` to `globalIgnores`. Run lint and format check. Expected: both exit 0 (they fail today only because of that folder).
- [ ] **Step 2:** Run all checks, then commit the finished tutorial on its own: `feat: add a guided tutorial and How to play`. Commit the two ignore entries, the spec and this plan separately.
- [ ] **Step 3:** Write the failing test: for each skill, `SkillSymbol` renders one `aria-hidden` SVG with `data-skill` equal to the skill, and all four drawings differ.
- [ ] **Step 4:** Draw the symbols: fist, medical cross, running figure, keypad. Dark `#0b1a30` marks on a disc filled with `var(--skill)`. Large is 48 px, small is 24 px.
- [ ] **Step 5:** Replace the `--city-*` variables. Cards, nodes and summary members set `data-skill` from the mission's own data, so a colour can never disagree with a skill. Change the body font to `ui-rounded, system-ui, sans-serif`.
- [ ] **Step 6:** Change "Purple lines" to "White lines" in the help, the tutorial and the browser test.
- [ ] **Step 7:** Run lint, types, unit and browser tests. Commit `feat: give each skill one colour and symbol`.

### Task 2: People, places and dangers

**Files:** Create `art/Person.tsx`, `art/Threat.tsx`, `art/Backdrop.tsx`, `art/art.test.tsx`.

**Interfaces — produces:**
- `Person({ id, crop }: { id: CharacterId; crop: 'body' | 'face' })`
- `Threat({ id, near }: { id: CharacterId; near: boolean })`
- `Hunter(): JSX.Element`
- `Backdrop({ id }: { id: CharacterId })`

`Backdrop` fills a 480x180 view. The other three are SVG groups placed by their parent, except a `face` crop, which is a complete 32 px SVG for buttons.

- [ ] **Step 1:** Write failing tests: every character has a distinct figure, face, danger and place; `near` changes the danger's position; every SVG is `aria-hidden`.
- [ ] **Step 2:** Draw the figures in the prototype's style: flat facets, a light and a dark side, about 110 units tall. Each outfit uses `var(--skill)`. Give each its own silhouette: Ada a medical coat and bag, Ren wrapped fists, Sol a hood, Nils headphones.
- [ ] **Step 3:** Draw places and dangers from the spec's table: clinic and armed men; neon street and attackers; vault door and air gauge; snowy tower and red shutters. The hunter is a tall dark figure with a single white visor. No blood or gore.
- [ ] **Step 4:** Run tests, view all four at 1x and 2x in the browser, and commit `feat: draw the people, places and dangers`.

### Task 3: The scene card

**Files:** Create `components/ScenePicture.tsx`, `.module.css`, `ScenePicture.test.tsx`. Modify `SceneCard.tsx`, `SceneCard.module.css`, `MissionScreen.test.tsx`, `LinkLines.module.css`.

**Interfaces:**
- Consumes: Tasks 1 and 2; `currentStep`, `strikeOutlook`
- Produces: `ScenePicture({ game, id }: { game: GameState; id: CharacterId })`; CSS variables `--node-x` and `--node-y`, the figure's chest, which `LinkLines` uses to place its corners

- [ ] **Step 1:** Write failing tests with these exact cases. State is read from `data-*` on the picture and wording from the hidden text.

| Game state | Picture shows | Hidden text, as today |
|---|---|---|
| Start, Ren | large Fight, small Slip, Treat, Fight; three hearts; danger near; badge "Now" | "Now: Fight", "Next: Slip, Treat, Fight", "Strike this turn", "Health 3 of 3" |
| Start, Ada | danger far; badge "1" | "Strike in 1 turn" |
| Lent | cracked outline and "x2" | "Exposed" |
| In cover | shield; frame not red | "In cover", "Strike blocked" |
| Lent, then covered | shield only | "In cover", not "Exposed" |
| Clear | tick; no danger or steps | "Clear", "Crisis over" |
| Clear and hunted | tick, hunter, red frame | "Hunter strike" |

- [ ] **Step 2:** Build the picture. Name and city top left, hearts top right, steps bottom left, badge bottom right, figure left of centre, danger right of centre, hunter at the far right. "x2" sits above the figure, clear of the hearts. The badge is jagged, and red only when a strike lands this turn.
- [ ] **Step 3:** Put it in `SceneCard`: a 180 px picture above one row of buttons, with the card's total height no more than today's 245 px. Keep the heading, focus handling, `inert` and preview logic as they are.
- [ ] **Step 4:** Move the link nodes to the figures and check lines at 1024 and 1280 px. Lines pass behind words and in front of places. `MissionSummary` sets its own node position.
- [ ] **Step 5:** Run unit tests, the "steady board" and link browser tests. Commit `feat: turn each scene into a picture`.

### Task 4: Picture buttons and hover labels

**Files:** Create `components/Tip.tsx`, `.module.css`, `Tip.test.tsx`, `art/Icon.tsx`. Modify `ActionButton.tsx`, `.module.css`, `SceneCard.tsx`, `MissionScreen.tsx`, their tests, `e2e/mission.spec.ts`.

**Interfaces — produces:**
- `ActionButton` gains `visual?: ReactNode` and `word?: string`. When `word` is set it is the visible text and `label` becomes `aria-label`.
- `Tip({ id, children }: { id: string; children: ReactNode })`

- [ ] **Step 1:** Write failing tests:
  - Ada's borrow button shows Ren's face, the Fight symbol and "Fight", and is still named "Borrow Fight from Ren".
  - Ren's shows Ren's face and is named "Use Fight". Cover shows a shield and "Cover", named "Take cover".
  - The label appears on hover and on focus, holding the full name, the effect and any reason the button is unavailable. Escape hides it, and leaving and returning shows it again.
  - Escape with a preview open closes the preview, as today.
  - The accessible descriptions asserted today are unchanged.
- [ ] **Step 2:** Implement. The label sits above its button, is reachable by the pointer, and is laid over the board so it moves nothing. The visible effect and reason lines under buttons are removed; both stay as the accessible description. A blocked press still announces its reason, and now keeps the label open so sighted players see why.
- [ ] **Step 3:** Show the crisis sentence and current statuses over the top of a picture while it is hovered, or while a button in its card has keyboard focus.
- [ ] **Step 4:** Give Go quiet, Sync, Undo and End turn a symbol. Keep "-15%" and "+30%" beside the first two.
- [ ] **Step 5:** In `recordLayouts`, match buttons by accessible name instead of text. Run unit and browser tests. Commit `feat: show actions as pictures with labels on demand`.

### Task 5: Beams, hits and shields

**Files:** Create `components/effects.ts`, `effects.test.ts`. Modify `ScenePicture.tsx`, `.module.css`, `LinkLines.tsx`, `.module.css`, `BorrowPreview.tsx`, `.module.css`, `MissionScreen.tsx`, `Feedback.test.tsx`, `BorrowPreview.test.tsx`, `e2e/mission.spec.ts`.

**Interfaces — produces:**

```ts
export type SceneEffect =
  | { type: 'hit'; damage: number }
  | { type: 'blocked' }
  | { type: 'cleared' };

export type Effects = {
  scenes: Partial<Record<CharacterId, SceneEffect>>;
  beam: { from: CharacterId; to: CharacterId; skill: Skill } | null;
};

export function effectsOf(before: GameState, action: SessionAction, after: GameState): Effects;
```

- `LinkLines` gains `beam?: { from: CharacterId; to: CharacterId; skill: Skill; preview: boolean } | null`

- [ ] **Step 1:** Write failing tests for `effectsOf`:
  - Turn 1 ended without acting: `{ ren: hit 1 }`, no beam.
  - Ren covered, then turn ended: `{ ren: blocked }`.
  - An exposed character struck: the hit is 2.
  - Ada borrows Fight from Ren: `{ ada: cleared }` and a beam from Ren to Ada in `fight`.
  - Sync: everyone who advanced is `cleared`.
  - Undo and restart: nothing.
- [ ] **Step 2:** Implement it from health, `stepsCleared` and `strikeOutlook(before, id)`.
- [ ] **Step 3:** `MissionScreen` keeps the latest `Effects` with a rising number used as a React key, so the same effect can play twice running. Every action replaces them.
- [ ] **Step 4:** Show them. A hit shakes the figure, floats "-1" and empties a heart. A block flashes the shield. A cleared step makes the danger recoil. The resting style is the visible result, so reduced motion shows "-1" still until the next move.
- [ ] **Step 5:** An open preview draws a still, dotted beam in the skill's colour, cracks the lender's outline, and leads with the two faces, the symbol and "x2". Its sentences stay, shortened only where a picture says the same. Confirm and Cancel do not move.
- [ ] **Step 6:** Browser tests: no animation runs with reduced motion, "-1" is visible after turn 1 in both modes, and undo removes the beam. Commit `feat: show borrowing, hits and cover as they happen`.

### Task 6: Status bar and warning

**Files:** Modify `StatusBar.tsx`, `.module.css`, `MissionScreen.tsx`, `.module.css`, their tests.

**Interfaces — consumes:** `Person` faces, `Icon`; `forecast`, `linkGroups`. **Produces:** `StatusBar` gains `previewTrace?: number | null`.

- [ ] **Step 1:** Write failing tests: three lit dots become two after a move; the trace bar shows an eye at `hunterAt`, open once trace reaches it; a preview marks 15% while the text still reads "Trace 0%"; Sync shows four faces, joined only for linked people; the faces of those who would be hurt appear beside the warning, and none when nobody would be.
- [ ] **Step 2:** Implement. "Turn 1" and "Trace 0%" stay visible. "Focus 3 of 3" and "Sync: no one is linked yet" become hidden text beside the visible words "Focus" and "Sync". The trace marks sentence moves to a label.
- [ ] **Step 3:** Run tests, including 200% zoom. Commit `feat: draw focus, trace and sync`.

### Task 7: Shorter words

**Files:** Modify `content/tutorial.ts`, `content/copy.ts`, `content/howToPlay.ts`, `Briefing.tsx`, `.module.css`, `HowToPlay.tsx`, `Coach.tsx`, `MissionSummary.tsx`, their tests, `e2e/mission.spec.ts`.

**Interfaces — produces:** `TutorialStep` gains `skill?: Skill`, shown as a symbol beside the instruction.

- [ ] **Step 1:** Write failing tests: every tutorial line and confirm line is at most 25 words, averaging 20 or fewer; any line that names a colour names its skill too; the 16 expected moves are the same as before; every number in the lines comes from the mission.
- [ ] **Step 2:** Rewrite the lines to describe the picture. The pattern for a borrow is: "Ada needs orange: Fight. Ren is orange. Press Ren's face on Ada's card."
- [ ] **Step 3:** Shorten the two hints to at most 15 words each. The first: "Need a colour you don't have? Borrow it from the person wearing it."
- [ ] **Step 4:** The briefing shows the four people with their symbols and three short lines: the story, the goal, how you lose. The summary shows their figures. How to play puts symbols beside its terms and describes the new pictures.
- [ ] **Step 5:** Add the browser test that counts words a sighted player sees on turn 1, leaving out visually hidden text, closed dialogs and hidden labels. Expected: 90 or fewer.
- [ ] **Step 6:** Run all tests. Commit `feat: say less and point at the pictures`.

### Task 8: Final check

**Files:** Modify `e2e/mission.spec.ts`, `README.md`, `docs/playtest-guide.md`.

- [ ] **Step 1:** Add browser tests: axe on a scene that is exposed and struck, on an open label, and on a clear but hunted scene; symbols, hearts and dots visible with `forcedColors: 'active'`; no cut-off content at 640x400 with a label open.
- [ ] **Step 2:** Play the tutorial through to a win by eye at 1280x800 and 1024x768. Compare each screen with the spec, and view the board in greyscale to confirm that skills and danger can still be told apart.
- [ ] **Step 3:** Add the ten-second test from the spec to the playtest guide, and describe the art folder in the README.
- [ ] **Step 4:** Run typecheck, lint, format, unit, build, browser tests and audit. Expected: all exit 0. Commit `docs: describe the illustrated scenes`.
- [ ] **Step 5:** Have one fresh reviewer check the whole change against the spec. Fix what they find, with a test for each bug, and run everything again.
