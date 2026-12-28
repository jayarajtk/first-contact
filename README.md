# First Contact

A single-player, turn-based tactics game for the desktop browser. Four strangers in four cities
can borrow each other's skills while a private security group hunts them. One mission takes
about 10 to 15 minutes and exists to answer one question: is lending skills between characters
fun?

"Cluster" (as in the package name `cluster-game`) is only a working title. Sense8 uses the term,
so it must be replaced before any release.

## Setup

You need Node `^22.13.0`, `^24.0.0` or `>=26.0.0`, and pnpm. The exact pnpm version is pinned in
`package.json`; install that version, or let Corepack (`corepack enable`) fetch it.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

The end-to-end tests also need Playwright's own copies of three browsers, installed once:

```sh
pnpm exec playwright install chromium firefox webkit
```

## Commands

| Command                  | What it does                                                     |
| ------------------------ | ---------------------------------------------------------------- |
| `pnpm dev`               | Runs the game while you work on it                               |
| `pnpm build`             | Checks types and writes the production build to `dist/`          |
| `pnpm exec vite preview` | Serves the production build, at <http://localhost:4173>          |
| `pnpm test`              | Unit and component tests (Vitest)                                |
| `pnpm e2e`               | Builds the game and plays it in three browsers (Playwright, axe) |
| `pnpm lint`              | ESLint, with no warnings allowed                                 |
| `pnpm typecheck`         | TypeScript                                                       |
| `pnpm format:check`      | Prettier                                                         |
| `pnpm audit`             | Known vulnerabilities in the dependencies                        |

`pnpm e2e` serves its own build on port 4317, so it does not disturb `pnpm dev`. The three browsers are Chromium (as
in Chrome and Edge), Firefox and WebKit (as in Safari). For a quicker run in one of them, add `--project=chromium`.
Playwright's Firefox cannot act as a phone, and only Chromium can be given a larger text size, so those tests run
where they can.

## Changing the balance

Every number is in [`rules/firstContact.ts`](src/features/mission/rules/firstContact.ts): health,
Focus, trace costs, the hunter and loss limits, each character's steps and when they are struck.
The briefing, hints and result text are in [`content/copy.ts`](src/features/mission/content/copy.ts), each
crisis and its story sentences in [`content/crises.ts`](src/features/mission/content/crises.ts), the tutorial in
[`content/tutorial.ts`](src/features/mission/content/tutorial.ts) and the How to play text in
[`content/howToPlay.ts`](src/features/mission/content/howToPlay.ts). Hints, advice and tutorial
steps describe the rules, so read them again after changing a number. The tutorial plays fixed
moves for five turns and gives a reason for each, so also play it through after changing anyone's
steps or strikes. Its numbers light up whatever has a matching `data-light`.

After a change, run `pnpm test` and `pnpm e2e`. Several tests replay the worked example from the
design and will fail if it no longer wins; decide whether the change or the example is wrong.

## New missions

Every game but the tutorial is a new mission. [`rules/randomMission.ts`](src/features/mission/rules/randomMission.ts)
shuffles who needs which skills and when each person is struck, then offers only missions that
[`rules/solveMission.ts`](src/features/mission/rules/solveMission.ts) can win in 6 to 8 turns. The
search follows only the most promising positions, so it is quick, and any win it finds is real.
After changing the balance, run `pnpm test`: if fair missions become rare, those tests fail.

The length of the win it finds is the mission's `target`, so it can always be met.
[`rules/stars.ts`](src/features/mission/rules/stars.ts) rates a win against it. First Contact has no target,
as the tutorial fixes its first turns.

Everyone also gets another of their three crises, which changes the story and the pictures but not the
rules. To add one, name it in `CrisisId` and [`rules/crises.ts`](src/features/mission/rules/crises.ts). The
compiler then asks for its words in `content/crises.ts`, its place in `art/Backdrop.tsx` and its danger in
`art/Threat.tsx`.

## Phones

[`useLayout`](src/features/mission/components/useLayout.ts) picks the layout, and `data-layout` on `main` drives
the styles. Phones get all four scenes two by two, with the moves of the one that is tapped in a tray underneath.
To try it, narrow the browser window until it is taller than it is wide. For a phone on its side, use the browser's
device tools, as that layout needs a touch screen.

Sizes, and the size rules in the styles, are in `rem` and `em`, so they follow the player's own text size. Where
larger text or zoom leaves no room for the phone board, the full board takes over in one column, which can grow as
long as it needs to. `e2e/large-text.spec.ts` checks this up to 200%.

## Folder layout

```
src/
  main.tsx                 starts the app
  app/                     shell, error screen, global styles
  features/mission/
    rules/                 plain functions and mission data; no React
    session/               undo, restart, history, the total of stars
    content/               briefing, tutorial, How to play, story and result text
    art/                   the people, places, dangers and symbols, drawn in code
    components/            what the player sees
public/                    the icon, and the picture for shared links
tools/                     draws the picture for shared links
e2e/                       full playthroughs in a browser
docs/                      design, plan and the playtest guide
```

Unit tests sit beside the files they test.

## Pictures

Every picture is an SVG drawn in [`art/`](src/features/mission/art), and the game loads nothing from elsewhere. The
one image file is `public/link-preview.png`, which other sites show with a shared link. It is drawn from the same
art: after changing the four people, the logo or the title, run `pnpm link-preview` to draw it again. Each skill has one colour and one symbol, and always shows
its one-word name too, so nothing depends on colour alone. Red only ever means danger.

Screen readers skip the pictures. The full wording is still on the page for them, and shows for
everyone on pointing at a scene or button, or on reaching it with the Tab key. After changing what
a picture shows, change its wording to match.

## Motion

All animation is CSS, and runs only inside `[data-motion='true']`, which the **Motion** switch sets.
It starts off for anyone whose system asks for less motion. Moves last under a second, block nothing,
and add nothing that cannot be seen without them. Nothing repeats faster than once a second.

The end of a turn plays one scene after another. Each scene's animations wait for `--wait`, which its
place in the order sets, and any press settles them all at once. A move waits the same way for its Focus to
arrive. A player who stops for 20 seconds is shown a move (`components/useNudge.ts`), found by the same
search that sets the targets (`rules/solveMission.ts`).

## Sharing a build

`pnpm build` writes a static site to `dist/`. There is no server code, account or tracking.
The only stored data is the player's total of stars and their unfinished mission, both kept in their own
browser. The mission is stored as its moves, which the rules make again when it is continued
(`session/savedMission.ts`): raise `VERSION` there when a change to the rules would make old moves come
out differently.

Set `SITE_URL` to the address the game will be at, so that a shared link shows its picture:

```bash
SITE_URL=https://your-address.example pnpm build
```

It can also go in a `.env` file; see `.env.example`. Without it the build still works, and shared links show the title
and description only.

Copy the whole folder to any static file host, or run `pnpm exec vite preview` to
serve it from your own computer. It must be served over HTTP from the root of its address:
opening `dist/index.html` straight from disk does not work.

The production build carries a Content Security Policy in a `meta` tag (see `vite.config.ts`).
A `meta` tag cannot set `frame-ancestors`, and HSTS is only ever a response header, so whoever
hosts the game must send both as real HTTP headers. `firebase.json` does so for Firebase Hosting.

To watch people play, see the [playtest guide](docs/playtest-guide.md).

## Publishing on Firebase Hosting

Once only:

1. Create a project in the [Firebase console](https://console.firebase.google.com). Its ID becomes the address,
   `https://<project-id>.web.app`. The game needs no other Firebase product, and works on the no-cost plan.
2. Install Firebase's command-line tool and sign in:

   ```bash
   npm install -g firebase-tools
   ```

   ```bash
   firebase login
   ```

3. In this folder, choose the project. This writes `.firebaserc`, which holds only the project's ID:

   ```bash
   firebase use --add
   ```

4. Copy `.env.example` to `.env` and put the game's address in it.

To show a version to a few people first, publish it at a temporary address. Anyone with that address can open it:

```bash
firebase hosting:channel:deploy playtest
```

To publish it, or to publish a change:

```bash
firebase deploy --only hosting
```

Both build the game first, and stop if there is no address. To go back to an earlier version, use **Rollback** in the
console's list of releases.

The headers are in `firebase.json`, and `e2e/hosting.spec.ts` plays the game under them. `firebase init` would
overwrite them, so do not run it here, except as below.

### From GitHub

`.github/workflows/publish.yml` runs every check on each pull request. On each push to `main` it does the same, then
publishes if they all pass. It needs one secret in the repository, `FIREBASE_SERVICE_ACCOUNT_PLAYFIRSTCONTACT`, which
this command makes:

```bash
firebase init hosting:github
```

Answer no to its build script and to its automatic deployment, and delete the pull request workflow it adds: ours covers
all three. Never put the key itself in the project.

To approve each release by hand, add yourself as a required reviewer of the `production` environment, in the repository's
settings on GitHub.
