# Phone board

**Status:** approved on 2026-12-27 ("Build the board of four").

## Why

On a phone the four scenes stacked in one column 1,690 px tall. The player saw one or two people at a
time, End turn was two screens down, and the link lines were not drawn. Every turn is about comparing
four people, so all four must be in view together.

## Approaches

| Approach | Good | Bad |
| --- | --- | --- |
| **Board of four (chosen)** | Same arrangement as desktop, link lines fit | Narrow scenes |
| Four strips | Keeps wide pictures | Tiny people, links hard to read |
| One big scene | Best art | Hides three people |

## What the player gets

- **Scenes:** two by two, always in view. Each shows the person, the danger, hearts, the skill needed now
  with its word, later skills as symbols, and the strike badge. Tapping a scene selects it.
- **Tray:** the selected person's situation and later skills in words, and their moves: Use or Borrow, and
  Cover. Each turn starts on whoever is in the most danger.
- **Borrowing:** both people are outlined and the line is drawn before Confirm. The question lies over the
  tray and the buttons, never over the board.
- **Bottom:** the forecast, Go quiet, Sync, Undo and End turn. "End turn anyway" never lands where End turn
  was.
- **Big moments:** the hardest strike of a turn grows its scene over the board for under a second. Motion
  turns that off. Sync moves all four at once, as before, since no single scene is the one to grow.
- **Sideways:** board on the left, everything else on the right.
- **Tutorial:** says "Tap Ren, then press Fight", and outlines the scene to tap.
- **Motion** moves into How to play, to leave room for the board.

## Which screens

- Portrait and narrower than 1024 px: the upright board.
- Landscape, 640 to 1023 px wide, with a touch screen: the sideways board.
- Everything else is unchanged. A desktop window at 200% zoom keeps its single column.

## Constraints

- Rules, story, colours and the wide layout do not change. No new dependencies.
- The board does not scroll at 360 x 640, 390 x 664, 390 x 844 or 844 x 390, with or without the tutorial, and nothing moves
  through a full win. Shorter screens may scroll rather than squash the scenes.
- Buttons are at least 44 px tall. Red still means danger only.
- The tray's moves stay inside their person's section, so a screen reader hears whose they are.

## Build order

1. Choose the layout, select a scene, pick who is in the most danger.
2. The upright board at 360 px, then the tray and bottom buttons.
3. Preview, links and the growing scene.
4. Sideways, tutorial, Motion inside How to play.
5. Checks at every size above, then one independent review.

## Settled while building

- Later skills show as symbols in a scene. The tray has their words for the selected person.
- On a phone lying on its side with the browser's bars showing (about 331 px tall), the board fits but the
  tutorial scrolls a little.
- On turns 1 and 2 the hint has the strip over the scenes until it is dismissed or a story line replaces it.
  The scenes show what the last turn did.
- The opening page may scroll, with its buttons always in view.
- Where a scene is too narrow for the city beside the hearts, only the name shows.
- A warning that ending the turn loses the mission drops its faces, as the words need the room.
