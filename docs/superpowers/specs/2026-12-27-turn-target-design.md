# Turn target and stars

Approved in conversation on 2026-12-27.

**Why.** Careful players won every simulated mission almost unhurt, so there was little tension and
nothing to come back for. Playing safe should still win, but finishing fast should earn more.

- **Target.** Every shuffled mission carries the number of turns in which `solveMission` won it (6 to 8).
  A win that search finds is real, so the target can always be met. It may not be the fastest win.
- **During play.** "Turn 4 · target 7" in the top bar. Going past it never loses the mission.
- **Stars, for a win only.** Three at or under the target, two up to 2 turns over, one for any other.
  The result says how many turns sooner would earn the next star.
- **Play it again** starts the same mission after a rated win.
- **Total stars** are kept in this browser only. A replay adds only what it improves on. If the browser
  refuses to store them, or what is stored makes no sense, the game carries on and counts from what it has.
- **First Contact**, the tutorial's mission, has no target or stars, as its first turns are fixed.

**Not chosen.** A hard turn limit mostly punishes beginners. Rating by health left rewards the safe play
that made the game dull. Harder numbers did not touch careful players: six variants all left them at 100%.
