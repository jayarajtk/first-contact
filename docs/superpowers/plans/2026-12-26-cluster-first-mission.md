# Cluster First Mission Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build *First Contact*, one complete 10-15 minute browser mission that tests whether lending skills between characters is fun.

**Architecture:** Pure TypeScript functions hold all the rules and never import React. A small session reducer adds undo and restart. React components display the state and send actions; they never calculate rules themselves.

**Tech Stack:** Vite, React 19, TypeScript (strict), pnpm, ESLint, Prettier, Vitest, React Testing Library, Playwright, axe-core.

**Spec:** [2026-12-26-cluster-design.md](../specs/2026-12-26-cluster-design.md)

## Global Constraints

- One player controls all four characters. No co-op, randomness, saved progress, accounts, tracking, server or music.
- Characters and lore are original. Never use Sense8's title, characters, terms or plot in the game. The package name is `cluster-game`.
- Every number comes from `firstContact.ts`; rules and components contain no balance values.
- Follow `~/.claude/standards/react.md`: strict TypeScript with `noUncheckedIndexedAccess`, `noImplicitOverride` and `verbatimModuleSyntax`; no `any`; no disabled lint rules.
- WCAG 2.2 AA: keyboard playable, nothing by colour alone, announced results, reduced motion respected.
- Designed for widths of 1024 px and up.
- Runtime dependencies are `react` and `react-dom` only. Use current stable versions and commit the lock file.
- Conventional Commits. Do not push or deploy without the owner's approval.

## Review Focus

1. **Double-clicking End turn:** must not silently skip a turn. Ending a turn with all Focus unspent asks for confirmation. (Task 6)
2. **Actions with no effect:** covering someone already covered, or going quiet at 0% trace, is blocked and costs nothing. (Task 2)
3. **Local and hunter strikes on one character:** they add up, exposure doubles both, and health never shows below 0. (Task 3)
4. **Keyboard focus after an action:** focus must not disappear when a button becomes unavailable or a panel closes. (Tasks 6 and 7)
5. **Browser zoom at 200%:** scenes stack and scroll; no control is cut off. (Task 9)

## File Structure

```
src/
  main.tsx                         start the app
  app/App.tsx, ErrorBoundary.tsx   shell and restart screen
  app/global.css                   colours, focus style, reduced motion
  features/mission/
    index.ts                       exports MissionScreen
    rules/types.ts                 all rule types
    rules/firstContact.ts          mission data and numbers
    rules/createGame.ts            starting state
    rules/applyAction.ts           validates and applies actions
    rules/forecast.ts              hunter and damage calculation
    rules/endTurn.ts               end-of-turn order
    rules/links.ts                 link and network checks
    session/sessionReducer.ts      undo, restart, history
    content/copy.ts                story sentences, hints, result text
    components/                    MissionScreen, StatusBar, SceneCard,
                                   BorrowPreview, LinkLines, Hint,
                                   Announcer, MissionSummary
e2e/mission.spec.ts                full win, full loss, zoom
```

Unit tests sit beside the file they test as `*.test.ts(x)`.

---

### Task 1: Project setup and mission data

**Files:** Create the project configuration, `.gitignore`, `src/main.tsx`, `src/app/App.tsx`, `rules/types.ts`, `rules/firstContact.ts`, `rules/createGame.ts`. Test: `rules/createGame.test.ts`.

**Interfaces produced:**

```ts
type CharacterId = 'ada' | 'ren' | 'sol' | 'nils';
type Skill = 'treat' | 'fight' | 'slip' | 'hack';
type CharacterDef = {
  name: string; city: string; skill: Skill; crisis: string;
  steps: readonly Skill[]; strikeEvery: number; // struck when turn % strikeEvery === strikeOffset
  strikeOffset: number;
};
type MissionDef = {
  title: string; characters: Record<CharacterId, CharacterDef>;
  maxHealth: number; focusPerTurn: number; borrowTrace: number; quietTrace: number;
  syncTrace: number; syncFocus: number; hunterAt: number; lossAt: number;
};
type CharacterState = {
  health: number; stepsCleared: number;
  activity: 'idle' | 'acted' | 'lent'; covered: boolean; // 'lent' means exposed
};
type Link = readonly [CharacterId, CharacterId]; // in CHARACTER_IDS order
type Outcome =
  | { status: 'playing' } | { status: 'won' }
  | { status: 'lost'; reason: 'trace' }
  | { status: 'lost'; reason: 'captured'; captured: readonly CharacterId[] };
type GameState = {
  mission: MissionDef; turn: number; focus: number; trace: number;
  characters: Record<CharacterId, CharacterState>; links: readonly Link[];
  mostRecentLender: CharacterId | null; hunterCity: CharacterId | null;
  syncUsed: boolean; syncedThisTurn: boolean; outcome: Outcome;
};
const CHARACTER_IDS: readonly CharacterId[]; // ada, ren, sol, nils
const FIRST_CONTACT: MissionDef;
function createGame(mission: MissionDef): GameState;
function currentStep(state: GameState, id: CharacterId): Skill | null; // null when clear
```

- [ ] **Step 1:** Run `git init -b main`, commit the existing `docs/` as `docs: add design and plan`, then `git switch -c feat/first-mission`.
- [ ] **Step 2:** Run `corepack enable pnpm`. If that fails for lack of permission, use `corepack pnpm` in place of `pnpm` throughout. Set up Vite's React TypeScript configuration without replacing `docs/`.
- [ ] **Step 3:** Add the scripts `dev`, `build`, `lint` (zero warnings allowed), `format:check`, `typecheck`, `test` (`vitest run`) and `e2e`. Enable the lint plugins `typescript-eslint`, `react-hooks`, `jsx-a11y` and `import`.
- [ ] **Step 4:** Write the failing tests:

```ts
it('starts with full resources', () => {
  const g = createGame(FIRST_CONTACT);
  expect(g).toMatchObject({ turn: 1, focus: 3, trace: 0, links: [], outcome: { status: 'playing' } });
  expect(CHARACTER_IDS.map((id) => g.characters[id].health)).toEqual([3, 3, 3, 3]);
});
it('needs exactly two borrowed steps per character', () => {
  for (const id of CHARACTER_IDS) {
    const c = FIRST_CONTACT.characters[id];
    expect(c.steps.filter((s) => s !== c.skill)).toHaveLength(2);
  }
});
```

- [ ] **Step 5:** Run `pnpm test`. Expected: FAIL, missing modules.
- [ ] **Step 6:** Add the types and `createGame`. Fill `FIRST_CONTACT` from sections 3 and 4 of the spec. `strikeEvery`/`strikeOffset`: Ada 2/0, Ren 2/1, Sol 3/0, Nils 4/0. Numbers: health 3, Focus 3, borrow 15, quiet 15, Sync 30 trace and 3 Focus, hunter 50, loss 100.
- [ ] **Step 7:** Run `pnpm test && pnpm typecheck && pnpm lint && pnpm build`. Expected: all pass.
- [ ] **Step 8:** Commit `feat: set up project and mission data`.

### Task 2: Player actions

**Files:** Create `rules/applyAction.ts`, `rules/links.ts`, `rules/testHelpers.ts`. Test: `rules/applyAction.test.ts`.

**Interfaces produced:**

```ts
type PlayerAction =
  | { type: 'use'; actor: CharacterId }
  | { type: 'borrow'; actor: CharacterId; lender: CharacterId }
  | { type: 'cover'; target: CharacterId }
  | { type: 'quiet' } | { type: 'sync' };
type ActionResult = { ok: true; state: GameState } | { ok: false; reason: string };
function applyAction(state: GameState, action: PlayerAction): ActionResult;
function addLink(links: readonly Link[], a: CharacterId, b: CharacterId): readonly Link[];
function allConnected(links: readonly Link[]): boolean;
// testHelpers: applies in order and throws the reason if one is blocked
function play(state: GameState, ...actions: PlayerAction[]): GameState;
```

`sync` returns `{ ok: false, reason: 'Sync is not ready.' }` until Task 4.

- [ ] **Step 1:** Write failing tests for each successful action from a new game:
  - Ren uses Fight: Focus 2, Ren `stepsCleared` 1 and `acted`, trace 0.
  - Sol borrows from Nils: Focus 2, trace 15, Sol `acted`, Nils `lent`, links `[['sol','nils']]`, `mostRecentLender` `'nils'`.
  - Borrowing between the same pair again adds no second link.
  - Cover Nils after he lends: allowed, `covered` true.
  - Quiet from 45% gives 30%; from 10% gives 0%.
  - Clearing the last remaining step gives `won`, even when that borrow takes trace from 90 to 105.
  - The input state is unchanged after every action.
- [ ] **Step 2:** Write one failing test per blocked action, checking the exact reason and that no state is returned:

| Situation | Reason |
|---|---|
| Mission over | `The mission is over.` |
| Focus is 0 | `Not enough Focus.` |
| Actor is clear | `Ada is already clear.` |
| Actor already acted | `Ada has already acted this turn.` |
| Actor or lender already lent | `Ren has already lent this turn.` |
| Lender already acted | `Ren has already acted this turn.` |
| Own skill does not match | `Ada needs Fight, not Treat.` |
| Lender's skill does not match | `Ada needs Fight, but Sol has Slip.` |
| Actor borrows from themselves | `Ada cannot borrow from themselves.` |
| Already covered | `Nils is already in cover.` |
| Quiet at 0% | `There is no trace to reduce.` |

Check in table order, and check the actor before the lender.

- [ ] **Step 3:** Run `pnpm test applyAction`. Expected: FAIL.
- [ ] **Step 4:** Implement the functions. `allConnected` is true when a walk along the links from any character reaches all four.
- [ ] **Step 5:** Run `pnpm test && pnpm typecheck && pnpm lint`. Expected: PASS.
- [ ] **Step 6:** Commit `feat: add player actions`.

### Task 3: Strikes, hunter and end of turn

**Files:** Create `rules/forecast.ts`, `rules/endTurn.ts`. Test: `rules/endTurn.test.ts`.

**Interfaces produced:**

```ts
type Forecast = {
  traceLoss: boolean; hunterCity: CharacterId | null;
  damage: Record<CharacterId, number>; // before limiting to remaining health
};
function forecast(state: GameState): Forecast; // what ending the turn now would do
function turnsUntilStrike(state: GameState, id: CharacterId): number | null; // 0 = this turn; null = clear
function endTurn(state: GameState): GameState; // unchanged if the mission is over
```

`endTurn` must use `forecast`, so previews always match results.

- [ ] **Step 1:** Write failing tests:
  - Ending turn 1 with no actions: Ren has 2 health, the others 3; turn 2; Focus 3.
  - An exposed Ren takes 2 on turn 1; a covered, exposed Ren takes 0.
  - Clear characters take no local strike.
  - At 45% there is no hunter. At 50% the hunter goes to `mostRecentLender` and deals 1.
  - The hunter follows a new lender, and leaves when trace drops below 50%.
  - The hunter can hit a clear character.
  - Turn 3, trace 60%, exposed Sol was the last lender: `damage.sol` is 4; ending the turn gives Sol 0 health and `captured: ['sol']`.
  - Two characters falling together are both listed in `captured`.
  - Trace of 100% gives a `trace` loss and nobody loses health.
  - Activity, cover and `syncedThisTurn` reset; links, trace and `syncUsed` remain.
  - Ending every turn with no actions loses Ren at the end of turn 5.
- [ ] **Step 2:** Run `pnpm test endTurn`. Expected: FAIL.
- [ ] **Step 3:** Implement in the exact order from the spec's "End of turn, in order". `syncedThisTurn` makes all damage 0. On a loss, keep the turn number for the summary.
- [ ] **Step 4:** Run `pnpm test && pnpm typecheck && pnpm lint`. Expected: PASS.
- [ ] **Step 5:** Commit `feat: add strikes and the hunter`.

### Task 4: Sync and proof that teamwork is required

**Files:** Modify `rules/applyAction.ts`. Test: `rules/sync.test.ts`, `rules/mission.test.ts`.

**Interfaces consumed:** `applyAction`, `allConnected`, `play`, `endTurn`.

- [ ] **Step 1:** Write failing Sync tests:
  - Success clears one step for each character who is not clear, uses 3 Focus, adds 30 trace, sets both Sync flags and leaves `mostRecentLender` unchanged.
  - Clear characters are unaffected, nobody takes damage that turn, and Sync can win the mission.
  - Blocked reasons, checked in this order after `The mission is over.`: `Sync can only be used once.`, `Link all four characters first.`, `Sync needs all 3 Focus.` Three links that leave someone out do not count.
- [ ] **Step 2:** Write the worked example as a failing test, checking after each turn:

| After turn | Trace | Health (Ada, Ren, Sol, Nils) | Hunter |
|---|---|---|---|
| 1 | 15 | 3, 3, 3, 3 | none |
| 2 | 30 | 2, 3, 3, 3 | none |
| 3 | 45 | 2, 2, 3, 3 | none |
| 4 | 75 | 2, 2, 3, 3 | `sol` |
| 5 | 90 | 2, 2, 3, 3 | `ada` |
| 6 | 90 | 2, 2, 3, 3 | `won` on turn 6 |

- [ ] **Step 3:** Write the test `cannot be won without borrowing`: search every reachable state using all actions except `borrow`, and expect no `won` state. Treat states as the same when they match on everything except `turn`, with `turn % 12` equal; strikes repeat every 12 turns, so the search finishes.
- [ ] **Step 4:** Run `pnpm test sync mission`. Expected: Sync and the worked example FAIL; the no-borrowing search passes already and guards against later changes.
- [ ] **Step 5:** Implement Sync. Run `pnpm test && pnpm typecheck && pnpm lint`. Expected: PASS.
- [ ] **Step 6:** Commit `feat: add sync and prove the mission is winnable`.

### Task 5: Undo and restart

**Files:** Create `session/sessionReducer.ts`. Test: `session/sessionReducer.test.ts`.

**Interfaces produced:**

```ts
type SessionState = {
  game: GameState; undoStack: readonly GameState[];
  lastAction: PlayerAction | { type: 'endTurn' } | null; notice: string | null;
};
type SessionAction =
  | { type: 'play'; action: PlayerAction }
  | { type: 'endTurn' } | { type: 'undo' } | { type: 'restart' };
function createSession(mission: MissionDef): SessionState;
function sessionReducer(state: SessionState, action: SessionAction): SessionState;
```

- [ ] **Step 1:** Write failing tests:
  - Two plays then two undos restores the starting game exactly, including links and trace.
  - A blocked play leaves `game` and `undoStack` unchanged and puts the reason in `notice`; the next success clears it.
  - `endTurn` and winning both empty `undoStack`; undo with an empty stack changes nothing.
  - `restart` equals `createSession` for the same mission.
- [ ] **Step 2:** Run `pnpm test sessionReducer`. Expected: FAIL.
- [ ] **Step 3:** Implement the reducer. Undo sets `lastAction` to null.
- [ ] **Step 4:** Run `pnpm test && pnpm typecheck && pnpm lint`. Expected: PASS.
- [ ] **Step 5:** Commit `feat: add undo and restart`.

### Task 6: Mission board

**Files:** Create `components/MissionScreen.tsx`, `StatusBar.tsx`, `SceneCard.tsx`, their CSS Modules, `app/global.css`, `features/mission/index.ts`. Modify `app/App.tsx`. Test: `components/MissionScreen.test.tsx`.

**Interfaces produced:** `MissionScreen({ initialSession }: { initialSession?: SessionState })`. It holds the session in `useReducer`; the optional prop lets tests start mid-mission.

Follow the layout in section 5 of the spec. Each scene is a `section` named "Ada, Lagos" and shows skill, crisis, health as text, current and next steps, strike timing and status (Exposed, In cover, Hunter here, Clear). Give each city one colour, always paired with text.

Unavailable buttons use `aria-disabled="true"`, stay focusable and show their reason through `aria-describedby`. Get the reason by calling `applyAction`, never by repeating a rule.

- [ ] **Step 1:** Write failing tests, querying by role and name:
  - Four scenes appear, with `Turn 1`, `Focus 3 of 3` and `Trace 0%`.
  - `Use Fight` in Ren's scene changes Focus to `2 of 3`; Undo restores `3 of 3`.
  - Ada's own skill is hidden while she needs Fight and appears when she needs Treat.
  - After Nils lends, his scene shows `Exposed`, and activating an unavailable action shows its reason.
  - After an action makes its button unavailable, that button still has focus. If the button is removed, focus moves to that scene's heading.
  - End turn with 3 unspent Focus shows `End turn without acting?` with `End turn anyway` and `Keep playing`; the turn has not changed. Double-clicking End turn after spending Focus advances only one turn.
- [ ] **Step 2:** Run `pnpm test MissionScreen`. Expected: FAIL.
- [ ] **Step 3:** Implement the components. Borrow dispatches directly for now.
- [ ] **Step 4:** Run `pnpm test && pnpm typecheck && pnpm lint && pnpm build`. Expected: PASS. Play the worked example in the browser.
- [ ] **Step 5:** Commit `feat: add the mission board`.

### Task 7: Make borrowing feel like teamwork

**Files:** Create `components/BorrowPreview.tsx`, `LinkLines.tsx`, `Hint.tsx`, `Announcer.tsx`, `content/copy.ts`. Modify `MissionScreen.tsx`, `SceneCard.tsx`. Test: `components/BorrowPreview.test.tsx`, `components/Feedback.test.tsx`.

**Interfaces produced:**

```ts
function borrowLine(actor: CharacterId, skill: Skill): string;
function describeTurn(before: GameState, after: GameState): string;
const HINTS: Record<1 | 2, string>;
```

- [ ] **Step 1:** Write failing preview tests:
  - Sol's `Borrow Hack from Nils` opens a preview showing `Trace 0% to 15%`, `Nils will be exposed` and the damage forecast for ending the turn now. The game has not changed.
  - From 45%, the preview says the hunter will go to the lender's city. At 85% or more, it says `Trace will reach 100%. Go quiet or win before ending the turn.`
  - Confirm applies the borrow; Cancel and Escape do not. Focus enters the preview when it opens and returns to the Borrow button when it closes, or to the scene heading if that button is gone.
- [ ] **Step 2:** Write failing feedback tests:
  - Confirming shows the story sentence and an accessible link description, `Sol and Nils are linked`.
  - The borrowing hint appears on turn 1 and the exposure hint on turn 2. Both can be dismissed and stay dismissed; neither appears on turn 3.
  - Ending turn 1 with only a borrow from Nils announces `Turn 2. Ren took 1 damage.` in a polite live region.
- [ ] **Step 3:** Run `pnpm test BorrowPreview Feedback`. Expected: FAIL.
- [ ] **Step 4:** Implement the preview with `applyAction` followed by `forecast`. Draw links as decorative SVG lines between fixed scene positions. Animate only when `prefers-reduced-motion` is `no-preference`.
- [ ] **Step 5:** Write one sentence for each of the 8 possible borrows. Ada borrowing Fight uses the spec's exact line: `Ada's hands close into fists she never learned to make.` Hints:
  1. `No one can do this alone. When someone needs a skill they don't have, borrow it.`
  2. `Lending leaves a character exposed. If they are struck this turn, damage doubles. Take cover to protect them.`
- [ ] **Step 6:** Run `pnpm test && pnpm typecheck && pnpm lint`. Expected: PASS.
- [ ] **Step 7:** Commit `feat: add borrow previews and story feedback`.

### Task 8: Endings and recovery

**Files:** Create `components/MissionSummary.tsx`, `app/ErrorBoundary.tsx`. Modify `MissionScreen.tsx`, `App.tsx`, `content/copy.ts`. Test: `components/MissionSummary.test.tsx`, `app/ErrorBoundary.test.tsx`.

**Interfaces produced:** `MissionSummary({ game, onRestart }: { game: GameState; onRestart: () => void })`.

- [ ] **Step 1:** Write failing tests:
  - Win: heading `Everyone got out`, turns taken and links made.
  - Trace loss: `The hunter found all of you`, with `Trace reached 100%.`
  - Capture: `Ren was captured`; if two are captured, both are named.
  - The summary heading receives focus, and `Play again` returns to turn 1 with hints showing again.
  - A component that throws shows `Something broke` and a working `Restart mission` button.
- [ ] **Step 2:** Run `pnpm test MissionSummary ErrorBoundary`. Expected: FAIL.
- [ ] **Step 3:** Implement both. React only supports error boundaries as class components, so `ErrorBoundary` is a documented exception to the function-components-only standard; it avoids adding a dependency.
- [ ] **Step 4:** Run `pnpm test && pnpm typecheck && pnpm lint`. Expected: PASS.
- [ ] **Step 5:** Commit `feat: add mission endings and error recovery`.

### Task 9: Full playthroughs and playtest guide

**Files:** Create `playwright.config.ts`, `e2e/mission.spec.ts`, `README.md`, `docs/playtest-guide.md`. Modify `vite.config.ts`.

- [ ] **Step 1:** Write Playwright tests against the production build:
  - Win the worked example using only the keyboard; expect `Everyone got out`.
  - End five turns without acting using only the keyboard; expect `Ren was captured`.
  - Run axe on the opening board, an open borrow preview and the summary; expect no violations.
  - At 640 by 400 pixels (1280 by 800 at 200% zoom), there is no horizontal scrolling and every button can be scrolled into view.
- [ ] **Step 2:** Run `pnpm exec playwright install chromium`, then `pnpm e2e`. Fix the game, not the tests, for any failure. Expected at the end: PASS.
- [ ] **Step 3:** Add a Content Security Policy meta tag to production builds only, starting from `default-src 'self'`, and confirm `pnpm e2e` still passes.
- [ ] **Step 4:** Write a README covering setup, commands and where to change balance numbers. Write a playtest guide with the four success signs from section 7 of the spec, a no-help instruction and space for notes on five players.
- [ ] **Step 5:** Run `pnpm install --frozen-lockfile && pnpm format:check && pnpm lint && pnpm typecheck && pnpm test && pnpm build && pnpm e2e && pnpm audit`. Expected: all pass, with no critical vulnerabilities.
- [ ] **Step 6:** Commit `test: cover full missions and add playtest guide`.

## After this plan

Putting the game online for playtesters needs the owner's choice of host and approval. Balance changes and new content wait for playtest results.
