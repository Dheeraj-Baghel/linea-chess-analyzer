> **Historical document.** This describes the earlier review system, which was removed on the
> `rebuild-game-review` branch in December 2026. It is not current behaviour. The old code is
> in Git at `fa968bc` and on `backup/game-review-hosted`. The new review is described in
> `src/review/README.md`.

# Final benchmark report

See the [follow-up audit](STAGE_AUDIT.md) for the latest local fixes, benchmark scores and remaining verification gaps.


Stage 10 of `MASTER_ROADMAP.md`. Every figure here was produced by a script in
this repository from a recorded run; the commands are at the end. Where
something was not measured, it says so.

## Summary

| Measure | Result |
| --- | --- |
| Curated positions: label agrees with the ground truth | 63 of 63 scored (64 positions, 1 unclear) |
| Curated positions: recommended move is one of the true best moves | 27 of 27 |
| Curated positions: the author's expected words appear in the explanation | 22 of 33 on the first run, 28 of 33 after corrections |
| Held-out real games: reference errors labelled Mistake, Blunder or Miss | 40 of 42 (95.2%); all 42 flagged at least as Inaccuracy |
| Held-out real games: reference-sound moves not flagged | 480 of 489 (98.2%); 486 of 489 (99.4%) not called a serious error |
| Held-out real games: recommended move for an error | 40 of 41 |
| Accuracy against the published Chess.com values | mean absolute difference 5.36 points over 20 player-games (mean difference -0.26) |
| Review speed, default quality | 818 ms per ply on the held-out games, 628 ms per ply on the curated fragments |
| Defects found by reading the explanations | 10 fixed with regression tests, 8 documented as remaining |

The labels and the recommended moves held up on both sets. The explanations did
not: reading all 64 curated explanations found ten real defects that no earlier
test had caught, among them four kinds of false statement. They are fixed. The
weakest area that remains is the explanation of quiet moves.

## 1. What was measured against what

**Curated set.** 64 positions in 11 categories
(`tests/fixtures/benchmark`), each a short legal game fragment with one move
under test. The right answer comes from the rules of chess (4 positions), from
Syzygy tablebases (29) or from an official Stockfish 19 binary searching
3,000,000 nodes (31). The set was frozen and committed (`68ac6b5`) before Linea
was run on it. See its README for how it was built and for its limits.

**Held-out real games.** The ten games of the evaluation split of the frozen
validation set: 707 moves, players rated 885 to 3075, one daily, five rapid,
two blitz and two bullet games. Nothing was ever developed or tuned on these
games. The reference is the
same Stockfish 19 binary at 2,000,000 nodes per position, three lines.

**Verdicts.** On Linea's own win-chance scale, a reference loss of 12 points or
more is an error, 2 points or less is sound, and anything between is unclear
and its label is not scored. Linea calls a move a Mistake above 7 points and an
Inaccuracy above 3.

**Other products.** The only outside references available were the accuracy
figures Chess.com publishes for the validation games, and category counts
transcribed from screenshots of five games (analysed in `CLASSIFICATION.md`,
section 3). No explanations from any other product were available, so nothing
in this report compares Linea's explanations, board or user experience with
another product. Those are judged against ground truth and by reading.

## 2. Curated set

Run `final2`, default review quality, shipped engine.

| Category | Positions | Label correct | Best move correct | Expected words (first run / final) |
| --- | --- | --- | --- | --- |
| Opening mistakes | 10 | 10 of 10 | 8 of 8 | 4 of 5 / 5 of 5 |
| Quiet positional decisions | 5 | 4 of 4 (1 unclear) | 1 of 1 | none set |
| Tactical combinations | 8 | 8 of 8 | 3 of 3 | 6 of 8 / 8 of 8 |
| Sacrifices | 4 | 4 of 4 | 1 of 1 | 1 of 2 / 2 of 2 |
| Defensive resources | 6 | 6 of 6 | 3 of 3 | 2 of 2 / 2 of 2 |
| Forced moves | 3 | 3 of 3 | none scored | none set |
| Pawn endings | 8 | 8 of 8 | 4 of 4 | 1 of 2 / 1 of 2 |
| Rook endings | 6 | 6 of 6 | 2 of 2 | 0 of 3 / 0 of 3 |
| Difficult drawing positions | 4 | 4 of 4 | 1 of 1 | 4 of 4 / 4 of 4 |
| Promotion decisions | 5 | 5 of 5 | 2 of 2 | 0 of 2 / 1 of 2 |
| Checkmates and stalemates | 5 | 5 of 5 | 2 of 2 | 4 of 5 / 5 of 5 |
| **All** | **64** | **63 of 63** | **27 of 27** | **22 of 33 / 28 of 33** |

- By source of truth: 4 of 4 by the rules, 29 of 29 by tablebase, 30 of 30 by
  the reference search.
- The 26 errors and the missed mate were labelled Blunder (20), Miss (5) and
  Mistake (2). The 36 sound moves were labelled Best (15), Great (9), Excellent
  (3), Book (3), Good (2), Brilliant (2) and Forced (2). The unclear position
  was labelled Excellent.
- One label changed between the first run and the final one: a checkmating
  move that was Excellent is now Best (section 5).
- All 64 moves received an explanation.
- A perfect label score on this set means less than it sounds. The positions
  are clear-cut by construction: an error here costs a piece, a result or the
  game. Subtle moves are in the held-out games.

The five expected-word misses that remain: three rook-ending and one
pawn-ending explanation do not use the word "draw" (they say the win is thrown
away, or describe the move without naming the result), and one promotion
explanation names the move `b8=N+` without the word "knight". The word list is
the author's judgement; the misses are reported as they are.

## 3. Held-out real games

Run `final2`, 10 games, 707 moves, default review quality.

| | Moves | Reference errors | Labelled serious | Flagged at all | Reference sound | Not flagged | Not called serious |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **All** | 707 | 42 | 40 (95.2%) | 42 | 489 | 480 (98.2%) | 486 (99.4%) |
| Opening (moves 1 to 10) | 200 | 5 | 5 | 5 | 144 | 144 | 144 |
| Middlegame | 261 | 27 | 26 | 27 | 160 | 155 (96.9%) | 158 |
| Endgame | 246 | 10 | 9 | 10 | 185 | 181 (97.8%) | 184 |
| Daily | 22 | 3 | 3 | 3 | 13 | 13 | 13 |
| Rapid | 292 | 15 | 14 | 15 | 192 | 185 (96.4%) | 189 |
| Blitz | 143 | 19 | 18 | 19 | 86 | 85 | 86 |
| Bullet | 250 | 5 | 5 | 5 | 198 | 197 | 198 |
| Mover rated under 1300 | 33 | 4 | 3 | 4 | 15 | 13 | 14 |
| 1300 to 1899 | 98 | 5 | 5 | 5 | 68 | 66 | 67 |
| 1900 to 2499 | 326 | 28 | 27 | 28 | 208 | 204 | 207 |
| 2500 and over | 250 | 5 | 5 | 5 | 198 | 197 | 198 |

176 moves are unclear (a reference loss between 2 and 12 points) and are not
scored. The small groups (daily, under 1300) hold too few moves for their
percentages to mean anything.

**The disagreements, read one by one.**

- *Two errors labelled Inaccuracy.* Reference loss 12.6 and 13.2 points; Linea
  measured 6.0 and 6.6 at its depth. Both sit just above the error limit, and
  Linea recommended the right move in both.
- *Three sound moves labelled Mistake.* All three are the same rule. The mover
  was already lost by more than seven pawns, and the move allowed a forced
  mate. Classifier rule 4.1 calls that at least a Mistake; the reference says
  nothing better was available (a loss of 0.6 to 1.9 points). This is a product
  rule working as designed, and it is the whole of the false-alarm count.
- *One wrong recommendation.* Linea suggested Nd7 where the reference prefers
  Rb8; the played move was an error by both.
- *Linea's 66 serious labels:* the reference calls 40 of them errors, 23
  unclear and 3 sound.

**Explanations on these games.** All 707 moves were explained. 15 explanations
mention mate. In 10 the reference search has a mate score for that position. The
other 5 were read: each names a mate in one that is a legal move on the board
(a threat that existed and could be parried), not a claim about a forced mate.
One of them carried a sentence that said more than was known ("the check only
delays it"); it now says only that the check comes first.

**Accuracy.** Over the 20 player-games with a published Chess.com accuracy,
Linea's accuracy differs by 5.36 points on average (absolute), and by -0.26
points on average with sign. The two numbers measure different models; this is
a comparison of scales, not of correctness.

**Repeatability.** The same ten games were reviewed in Stage 6 with the same
review policy. 706 of 707 labels are identical in the two runs, and the engine's
first move is the same for all 707.

## 4. Speed

| | Measured |
| --- | --- |
| Held-out games, default quality, Node harness | 578 s for 707 plies: 818 ms per ply |
| Curated fragments | 207 s for 330 plies: 628 ms per ply |
| A 99-ply game in the browser, production build | 54.3 s: 549 ms per ply |
| Explanation of one move | 24 ms on average (50 ms before Stage 9; 21 ms before the line facts of the correction cycle) |

Stage 9 of `VALIDATION_REPORT.md` has the remaining performance figures.

### By dimension

| Dimension | What the evidence says |
| --- | --- |
| Explanation correctness | Four kinds of false statement were found by reading and fixed (section 5). After the fixes, every mate mentioned on the held-out games is either backed by the reference or a legal mate in one on the board. Not proven free of other false statements: only the curated explanations and the changed real-game sentences were read in full. |
| Explanation usefulness | Expected words 28 of 33. Errors that lose material now say what is lost. Quiet moves and some theoretical endings still get generic sentences (section 5, remaining 1 to 3). Not measured with learners. |
| Classification consistency | Curated labels 63 of 63; held-out 95.2% of errors and 98.2% of sound moves; 706 of 707 labels repeat across sessions; 97 of 99 with every core busy. |
| Tactical recognition | Tactics category 8 of 8 labels, 8 of 8 expected words after the fixes (6 of 8 before). Forks by a knight, a checking double attack, pins, skewers and discovered attacks are named; a trapped piece lost late in the line is not. |
| Positional understanding | Labels 4 of 4 on quiet positions, but the explanations are the weakest part: two of five are a bare "better was", none explains a plan in the way a coach would. |
| Endgame intelligence | 29 of 29 tablebase positions labelled correctly, best move 12 of 12. Named ideas (opposition, key squares, Lucena, wrong bishop, rook pawn, stalemate) appear where an exact result exists; the Philidor defence and pawn endings with pawns on both sides are described generically. |
| Accuracy reliability | 5.36 points mean absolute difference from the published Chess.com values on 20 player-games, mean difference -0.26. |
| Analysis speed | 818 ms per ply at the default quality; 549 ms per ply for a 99-ply game in the browser. |
| Board interaction | Not benchmarked against anything. Verified by browser workflows only: moves on the board during an exercise, stepping through a game, the phone layout of the exercise (Chromium, Firefox, WebKit). |
| Overall user experience | Not measured. No user study was done and no other product was compared. |

## 5. What the first run found, and what was done

Reading the 64 explanations of the first run, and the changed explanations on
real games after each fix, produced this list. Severity is the author's
judgement: a false statement is critical, an explanation that misses the point
of an error is high.

### Fixed, each with a regression test (`tests/unit/benchmark-corrections.test.js`)

| # | Severity | Defect | Now |
| --- | --- | --- | --- |
| 1 | Critical | A pawn was said to be pinned along its own file (`Qa4+` "pins the pawn on a7 to the rook") | A pinned pawn must have a move the pin stops, for a pin to a piece as well as to the king |
| 2 | Critical | A piece that could simply be taken was said to pin (`Bxf6` "pins the pawn on g7", which can take the bishop) | No pin or skewer while the attacking piece can simply be taken |
| 3 | Critical | The same piece was said to threaten the queen that takes it | A piece that can simply be taken creates no threat |
| 4 | Critical | "Takes it for free" when the capture lets the other side take the queen (Elephant trap) | The whole line is used: "After Nxd5, Black comes out 2 points of material ahead in the main line: ..." |
| 5 | Critical | A queen sacrifice that mates next move was described as a check that "only delays" the opponent's threat | "Qg8+ forces checkmate: Rxg8 is the only reply, and Nf7# ends the game." |
| 6 | High | An error was explained by a side detail of the better move, not by what it lost (`4...Nxe4`: "g6 opens a path for the bishop") | "After Nxe4, White wins the knight on e4 in the main line: Qa4+ Nc6 Qxe4. Qa4+ checks the king and attacks the knight on e4." |
| 7 | High | A check that also wins a second piece was described by the number of replies | Named as a double attack when the second target is worth a piece |
| 8 | High | A garbled sentence: "Qg7# was checkmate ends the game." | "Qg7# was checkmate." |
| 9 | Medium | A stalemate was described but not named | "... throws away the win with stalemate!" |
| 10 | Medium | A checkmating move was Excellent when the search listed another mate first | Best (classifier 5; none of 1,187 recorded real-game moves is affected) |

The fixes changed the coach's main sentence on 50 of the 1,187 recorded
real-game moves (4.2%) and one or more teaching points on another 36. The
changed sentences were read after each round of fixes. Two rounds were needed:
the first version counted the material of a line wrongly when the played move
was itself a capture, and treated any possible retake as an unfinished
exchange. Both are covered by the regression tests.

### Remaining

| # | Severity | Limit |
| --- | --- | --- |
| 1 | Medium | Quiet moves often get a generic sentence ("Better was Bb3. Play through both lines to see the difference."), and the Philidor defence is described as "an active rook" without its idea. The labels are right; the explanation teaches little. |
| 2 | Medium | A piece that is trapped and lost only after more than eight plies (Noah's Ark) is still explained by a side detail. |
| 3 | Medium | A losing king move in a pawn ending with pawns on both sides is explained only as a change in the evaluation. Exact results exist only for king and pawn against king. |
| 4 | Medium | In a lost position, a move that allows a forced mate is called a Mistake even when nothing better existed (3 of 489 sound moves on the held-out games). |
| 5 | Low | Errors just above the limit can be labelled Inaccuracy, because a review search sees less than the reference (2 of 42). |
| 6 | Low | After a queen trade, the recapturing-side explanation can still say the queen "attacks both rooks" although it is about to be retaken. |
| 7 | Low | Légal's trap is described as a knight sacrifice: the line where the knight is taken is explained, not the one where the queen is. |
| 8 | Low | 13 of 99 steps through a reviewed game take longer than 50 ms; a review on a machine with every core busy changed 2 of 99 labels (Stage 9). |

## 6. Regression after the corrections

- Unit tests: 974 pass (960 before the correction cycle, plus 14 regression
  tests).
- Curated set rerun: label 63 of 63 and best move 27 of 27 unchanged; expected
  words 22 to 28 of 33.
- Held-out games: reviewed after the corrections; the figures in section 3 are
  from that run.
- Browser suites: no test that passed on the baseline commit fails; the
  coaching workflows pass in Chromium, Firefox and WebKit. Counts are in
  `VALIDATION_REPORT.md`, Stage 9.

### Maintainability

The coaching code was reviewed for structure at the end (`COACHING_ARCHITECTURE.md`
describes it): fact producers are separate modules that return facts and never
rank themselves; one module chooses the explanation; wording, teaching points
and level are separate layers on top; exercises, practice and the player
profile do not touch the review. The correction cycle fitted that structure:
one new producer (`src/coachLines.js`, 114 lines), one new rule in the
selection, and guards inside two existing producers.

Debts that remain: `App.jsx` (about 600 very long lines) holds all screen state;
`moveMeaning.js` (about 470 lines) has grown one condition at a time and its
order of checks is hard to follow; the older browser suites are stale against
the redesigned interface (97 failing tests, none of which passed at baseline).

## 7. Limits of this benchmark

- The curated set is small: a category has 3 to 10 positions.
- The person who wrote the set also wrote the coach. The label and best-move
  checks do not depend on that person's judgement; the expected words, the
  severity ranking and the reading of explanations do.
- The reference engine is the same engine family that Linea ships, given about
  twenty times as many nodes on the curated set and about fifteen times as many
  on the held-out games. It is better informed, not independent. The 33
  tablebase and rules positions do not depend on any engine.
- A quarter of the held-out moves (176 of 707) fall between the two limits and
  are not scored. Linea's labels in that band (Inaccuracy against Good, for
  example) are therefore untested here.
- Ten real games is a small sample of play, and it has one game by a player
  rated under 1000.
- Usefulness of an explanation to a learner was not measured with learners.
- No other product's review output was available for comparison.

## 8. Reproduce

```
# Curated set (the frozen truth is in tests/fixtures/benchmark)
node scripts/review-comparison/run-review.mjs --set benchmark --label <label>
node scripts/benchmark/score.mjs <label>

# Held-out games
node scripts/review-comparison/run-review.mjs --set validation --split evaluation --label <label>
node scripts/benchmark/heldout-score.mjs <label> tests/fixtures/benchmark/heldout-reference.json

# Rebuilding the references needs a native Stockfish binary and Syzygy tables
node scripts/benchmark/reference.mjs <stockfish> cases tests/fixtures/benchmark/cases.json <out.json> 3000000
node scripts/benchmark/heldout-games.mjs <games.json>
node scripts/benchmark/reference.mjs <stockfish> games <games.json> <out.json> 2000000
```

Recorded runs are under `artifacts/testing/review-comparison/` (`benchmark-final1`,
`benchmark-final2`, `validation-final2`); that folder is not tracked by git.
