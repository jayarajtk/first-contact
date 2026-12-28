# Playtest guide

The game exists to answer one question: **is lending skills between characters fun?** You find
out by watching at least five people play without help. You do not need to know anything about
programming to run a session.

## Before the first session

- A computer with a wide browser window works best, so that everyone sees the same board. The game also runs on
  phones; if you test on one, write that down, as the layout is different.
- The first time only, install what the game needs. In the Terminal, go to the game's folder and
  run:

  ```sh
  pnpm install --frozen-lockfile
  ```

  If the Terminal says it cannot find `pnpm`, see "Setup" in the [README](../README.md).

- Start the game. In the same folder, run these two commands:

  ```sh
  pnpm build
  pnpm exec vite preview
  ```

  Then open the address the Terminal prints, which is usually <http://localhost:4173>. Leave the
  Terminal window open while people play. If this does not work, ask whoever built the game to
  start it for you.

- To stop the game when you have finished, click the Terminal window and press Control+C.
- Play it once yourself, so that nothing surprises you. Then forget your strategy: you will not
  be sharing it.
- Print one note form for each player.

## The ten-second test

This checks whether the pictures explain themselves. Use five people who have not seen the game, and
do not use them again for a full session if you can avoid it.

1. Press **Start tutorial** and then **Skip tutorial** yourself. That always gives the same turn 1,
   which **Play without it** does not. Do not touch anything else.
2. Show the screen for ten seconds, then cover it.
3. Ask: "Who is in danger right now?" and then "Who can help Awa?"
4. Write down the answers. Do not say whether they are right.

The answer to both is **Kai**. The pictures work if at least 3 of the 5 people say so both times.

## Running a session (about 30 minutes)

1. **Ask before recording.** If you want to record the screen, their voice or their face, ask
   first and only record if they say yes. Notes on paper are enough.
2. **Do not collect personal details.** Call people Player 1 to Player 5. Do not write down
   names, email addresses, ages or anything else that identifies them.
3. Tell them: "This is an early version of a game. I am testing the game, not you. Please say
   out loud what you are thinking. I will not be able to help while you play."
4. Refresh the page and hand over the computer. If it offers **Continue from turn ...**, the last
   person left a mission unfinished: open the game in a new private window instead. The game opens on a short briefing with two
   buttons, **Start tutorial** and **Play without it**. Let them read it by themselves: do not read
   it out, add to it or choose for them. Write down which they press.

   The tutorial plays turns 1 to 5 with them. It darkens everything but the button to press and
   what to notice, and says why each move is a good one. From turn 6 they are on their own. After
   that, the **How to play** button explains every word on the screen whenever they like.
5. Watch and write. Note the turn number when something happens. If they stop for 20 seconds, the
   game itself points at a move: write down when, and whether they noticed and took it.
6. When the mission ends, stay quiet for about 30 seconds and see whether they press
   **New mission**, **Play it again** or **Try again** by themselves. If they do, let them play. A new mission has the same
   people in different trouble, with different steps and strikes. The briefing does not come back.
7. Then ask the questions on the form.

## What not to say

Give no help. Your silence is the test: a player at home has nobody to ask.

- Do not explain borrowing, linking, Sync, trace, cover or exposure.
- Do not suggest a move, or react to a good or bad one.
- Do not say what the game is meant to feel like, or mention "teaming up".
- Do not ask leading questions such as "Did you like saving each other?"
- If they ask a question, answer only: "What do you think?" or "Do what you would do if I were
  not here."

If the game itself breaks, restart it and write down what happened.

## Reading the results

The idea is worth expanding if **most players** (at least 3 of 5):

1. borrow a skill by themselves after the tutorial, without help from you
2. can explain why they lost
3. choose to play again
4. describe a moment when the characters saved each other

**Sign 1.** The tutorial makes everyone borrow three times, so those borrows do not count. Count the
first one the player chooses, from turn 6 on or in a later mission, and note whether they could say
why they chose it. If they play without the tutorial, count a borrow by turn 2. If someone skips the
tutorial and gets lost, write that down too.

**Sign 2.** A player who never loses cannot show this sign, so judge it only among the players who
lost: most of them should be able to explain why. If fewer than three players lost, you cannot
judge it. Write "not tested", not "no", and decide on the other three signs. Losing rarely may
also mean the mission is too easy, so note that, and invite more players if you need an answer.

**Sign 3.** Count it only if they pressed **New mission**, **Play it again** or **Try again** without being asked. Saying "yes" when
you ask is often politeness, so write that answer down separately and do not count it.

**Watch for one routine.** The idea has also failed if one obvious way of playing is best every
turn. If most players repeat the same routine each turn and win with it, or nobody finds a reason
to use Sync, tell whoever maintains the game before adding any new content.

**Warning sign: borrowing feels like a chore.** Sighing, clicking through the borrow preview
without reading it, or saying things like "I have to do this again" all count. If you see it,
change what borrowing costs before adding any new content. The costs can be changed by whoever
maintains the game.

## Note form

Print one for each player. Player number: ______

Did you record this session? Yes / No. If yes, did they agree first? ______

**While they play**

| Look for                            | Notes (include the turn number) |
| ----------------------------------- | ------------------------------- |
| Tutorial: finished, skipped, where? |                                 |
| Opened How to play? For what?       |                                 |
| First own borrow: turn? Any help?   |                                 |
| Read the briefing, or skipped it?   |                                 |
| Read the preview before confirming? |                                 |
| Took cover for someone exposed?     |                                 |
| Used Sync? On which turn, and why?  |                                 |
| Went quiet?                         |                                 |
| Same routine every turn? What?      |                                 |
| Moments of confusion                |                                 |
| Signs of enjoyment                  |                                 |
| Signs that borrowing is a chore     |                                 |

Result: won / lost / gave up. Turns taken: ______ Target, if there was one: ______

Pressed **New mission**, **Play it again** or **Try again** without being asked? Which? Yes / No (only this counts for sign 3)

**After they play** (write their words, not your summary)

1. "Tell me what happened in that game."

   &nbsp;

2. If they lost: "Why do you think you lost?"

   &nbsp;

3. "Was there a moment you remember? What happened?"

   &nbsp;

4. "What was lending a skill like?"

   &nbsp;

5. If they used Sync: "Why did you use Sync when you did?" If not: "Was there anything you
   noticed but did not use?"

   &nbsp;

6. "How did you decide what to do each turn?"

   &nbsp;

7. "Would you like to play again?" (Write the answer down, but do not count it for sign 3.)

   &nbsp;

**Your verdict for this player**

| Sign                                      | Yes / No |
| ----------------------------------------- | -------- |
| 1. Borrowed by themselves, without help   |          |
| 2. Explained why they lost (or: not lost) |          |
| 3. Started another game without being asked |          |
| 4. Described the characters saving others |          |
| Borrowing felt like a chore (warning)     |          |
| Same routine every turn (warning)         |          |
