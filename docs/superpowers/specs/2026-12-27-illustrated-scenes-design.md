# Illustrated scenes: design

Status: approved on 2026-12-27. Changes section 5 of [the first design](2026-12-26-cluster-design.md); its rules, numbers and story stay as they are.

## Why

The owner could not tell what to do, and named the cause: "The overall textual indicators are not really catchy." The first turn shows 214 words and no pictures. The designer's Halcyra prototype shows the same kinds of information with coloured powers, character figures and visible effects.

## Goal

A new player can look at the board and see who is in danger, which skill each person needs, and who can lend it, before reading a sentence.

- The first turn shows at most 90 words, down from 214.
- Nothing playable is lost: the same moves, previews, undo, tutorial lessons and keyboard play.

**Not in this change:** rule or balance changes, 3D, walking around, sound, phone layouts, and Halcyra's names, characters or story. The designer's folder is not edited.

**It has failed if** players must learn the symbols from a list before they can play, or the scenes are attractive but the next move is still unclear.

## Approaches

| Approach | Trade-off | Outcome |
|---|---|---|
| **Illustrated scenes** | Drawn from scratch in the designer's style; no new library | **Picked by the owner** |
| Real 3D scenes | Closest to the prototype; large library, slower computers struggle, needs a fallback | Possible later |
| Move into the Halcyra world | A different, real-time game | Not picked |

## One colour and symbol per skill

This is the main idea. A person's outfit, name and skill symbol share one colour, so "Ada needs orange, and Ren is orange" is visible.

| Skill | Person | Colour | Symbol | From the designer's |
|---|---|---|---|---|
| Fight | Ren | Orange `#ff7a3d` | Fist | Kindle |
| Treat | Ada | Light blue `#7fd8ff` | Medical cross | Still |
| Slip | Sol | Purple `#b18cff` | Running figure | Pull |
| Hack | Nils | Yellow `#ffd84a` | Keypad | Echo |

- These replace today's city colours everywhere, including the summary.
- Each symbol keeps its one-word name beside it. Colour is never the only sign.
- **Links between people become white.** Today's purple would look like Slip.
- **Red means danger only.** It is close to Fight's orange, so danger always has its own shape too: a jagged badge and a thick frame. Orange appears only on Ren and on round Fight symbols.

## A scene

Each text card becomes a low-poly picture, flat-shaded like the prototype:

| Person | Place | Their danger |
|---|---|---|
| Ada, Lagos | Clinic in warm afternoon light | Armed men at the door |
| Ren, Osaka | Neon back street at night | Attackers closing in |
| Sol, Lima | Grey-green vault | Sealed vault door and an air gauge |
| Nils, Oslo | Snowy tower block | Red lockdown shutters |

Over the picture, always in the same places:

- **Top left:** name and city.
- **Top right:** health as three hearts.
- **Middle:** the person, and their danger facing them.
- **Bottom left:** the skill needed now as a large symbol, then smaller ones for later steps.
- **Bottom right:** a countdown to the next strike. On the turn it lands, the danger moves close and the badge and frame turn red.
- **Below the picture:** the two buttons.

| Today's words | What replaces them |
|---|---|
| "Trapped in a clinic by armed men" | The picture |
| "Now: Fight. Next: Treat, Hack" | One large symbol, then small ones |
| "Borrow Fight from Ren" | Ren's face, the Fight symbol and "Fight" |
| "Use Fight" | The person's own face, the Fight symbol and "Fight" |
| "Take cover" | A shield and "Cover" |
| "In cover" | A shield in front of the person |
| "Exposed" | A cracked outline and "x2" |
| "Clear" and "Crisis over" | The danger is gone and the person stands safe, with a tick |
| "Hunter strike" | A dark Meridian figure steps into the scene |

## Actions you can see

- **Borrowing:** pressing the button shows the preview. A dotted beam in the skill's colour joins the two people, the lender's outline cracks, and the trace meter shows where it will move. Confirm and Cancel stay. On Confirm the beam turns solid and the danger recoils.
- **Linked pairs** keep a thin white line.
- **Cover** raises a shield.
- **End turn:** each person hit shakes once, a floating number such as "-1" rises, and a heart empties. A blocked strike hits the shield.
- **Sync:** all four links flare and every scene reacts together.

Animations last under a second and never delay the next move. With reduced motion on, nothing moves: the beam, number and result simply appear.

## Around the scenes

- **Focus** is three glowing dots that go out as they are spent.
- **Trace** is a bar with an eye at 50%, where the hunter wakes, and a red end at 100%.
- **Sync** is four small faces that join up as people link.
- **Go quiet, Sync, Undo and End turn** get a symbol with their name.
- **The line above End turn stays as text.** It is the clearest warning in the game. Small faces of anyone about to be hurt appear beside it.
- **The story sentence stays.** It is the reward for borrowing.

## Tutorial and help

The 16 lessons keep their order and moves. Each line is cut to about 20 words and describes what is on screen, such as "Ada needs orange. Ren is orange. Press Ren's face." How to play gains the symbols beside its explanations.

The briefing shows the four people with their symbols and shorter text.

## Accessibility

Still WCAG 2.2 AA.

- Screen readers get the full wording used today: button names such as "Borrow Fight from Ren", the crisis descriptions, steps and strikes. The pictures themselves are silent.
- The same wording appears as a small label on hover and on keyboard focus. Escape hides it.
- Words sit on solid dark backing, never directly on a picture.
- Nothing on the board moves out of place between turns at 1024 px and up.

## How it is built

- Pictures are SVG drawn in code as small React components: one figure per person and one background per place. No image files, new libraries or changes to the security policy.
- They only draw the state they are given. The rules folder is not touched.
- Skill colours are defined once, and everything reads them from there.
- The font becomes the system's rounded font where there is one. The designer's Nunito would need a bundled font file and a security policy change, so it is left out.

### Tests

- Existing rule tests pass unchanged. Screen tests change only where visible wording changed.
- New tests: each skill's symbol and colour match everywhere; each state in the table above is shown; full wording reaches screen readers; the first turn has at most 90 visible words.
- In the browser: the full win by keyboard, accessibility checks, reduced motion, no layout movement, and 200% zoom.

## Did it work?

Show someone new the first turn for ten seconds, without the tutorial. Ask who is in danger, and who can help Ada. The change works if most of five people answer "Ren" to both.

## Left to the builder

Exact drawings, poses, animation timing and shortened wording.
