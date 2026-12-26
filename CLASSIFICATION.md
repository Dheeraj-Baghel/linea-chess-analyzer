> **Historical document.** This describes the earlier review system, which was removed on the
> `rebuild-game-review` branch in December 2026. It is not current behaviour. The old code is
> in Git at `fa968bc` and on `backup/game-review-hosted`. The new review is described in
> `src/review/README.md`.

# Move classification

How Linea decides what to call a move, what was measured before anything was
changed, and what changed in `linea-classifier-4`. The numeric accuracy of a
move and the experimental game estimate are described in `ACCURACY_MODEL.md`;
labels never alter them.

Code: `classify` in `src/chess.js`, the rules in `src/classificationRules.js`,
the searches in `src/moveReview.js`, versions in `src/reviewPolicy.js`.
Tests: `tests/unit/classification-baseline.test.js`.
Audit tool: `node scripts/classification-audit.mjs <run label>`.

## 1. Evidence for one move

1. **Two searches** with the shipped Stockfish 19 lite build: the position
   before the move and the position after it (target depth 16 and 1100 ms in the
   default quality, a fresh hash table each time). Checkmate, stalemate and
   automatic draws are exact and are not searched.
2. **Loss.** Each evaluation becomes a winning chance for White,
   `100 / (1 + exp(-0.00368208 * cp))`, with centipawns clamped to +-1000 and a
   forced mate placed at the same point as +-1000. The loss of a move is the
   drop of the mover's chance, never negative.
3. **Verification** when the first two searches leave doubt: a loss above 7
   points, a swing above 12, a lost mate, a loss within 0.35 of a threshold, the
   engine's own move apparently losing more than 1 point, or a move that follows
   an opponent's error. Both the best move and the played move are then
   searched from the same root, deeper and longer. If the two disagree by more
   than the measured search noise, reach less than depth 12, or turn a mild
   loss into a blunder, the verdict is **provisional**.
4. **Gap.** For a verified engine move, or a verified error after an opponent's
   error, a two-line search measures how much worse the second-best move is.
   Both lines must come from one completed iteration of depth 12 or more.
5. **Only-move probe** (policy 5). An engine move that nothing above verifies
   gets a short two-line search (depth 10, 150 ms). Only a gap of 10 points or
   more starts step 3 and 4. Obvious captures are not probed.

## 2. Labels

In this order; the first that applies wins.

| Label | Rule |
| --- | --- |
| Forced | exactly one legal move |
| Miss (mate in one) | a checkmate in one was on the board and was not played. Read from the legal moves, so it holds at any depth |
| Book | a documented opening move that loses at most 3 points (not on provisional evidence) |
| Great | the engine's move, a gap of 12 points or more to the second move, and not an obvious capture (not on provisional evidence) |
| Miss | a forced mate given away with a loss above 3 points; or, after an opponent's error, a chance of 65% or more before the move, a gap of 12 or more and a loss above 7 (not on provisional evidence) |
| Best | the engine's move with a loss of at most 1 point |
| Excellent / Good / Inaccuracy / Mistake / Blunder | loss up to 1 / 3 / 7 / 15 / above 15 points |
| Allowed mate | after all of the above: a move after which the mover is mated by force, when no such mate existed before, is at least a Mistake, and a Blunder if the mover stood at -700 centipawns or better (not on provisional evidence, never for a forced move) |
| Brilliant | separately: a verified sound sacrifice of the engine's move (section 5) |

An **obvious capture** is a recapture on the square where the opponent has just
captured, or the capture of a piece that has no defender or is worth more than
the piece that takes it.

## 3. Baseline before any change

Commit `f921ed3`, `linea-classifier-3`, `linea-review-policy-4`, default
quality, five games of the comparison set (480 moves), reviewed twice with the
shipped engine through the real review session
(`scripts/review-comparison/run-review.mjs --label stage6-baseline --runs 2`).

| Question | Result |
| --- | --- |
| Do repeated reviews agree? | 480 of 480 labels equal; both accuracy figures equal to two decimals in all five games |
| Was the depth sufficient? | both runs together, 956 searched moves: 0 below depth 12, 4 below the target of 16; 224 verifications, 0 unresolved, 0 provisional |
| How are moves labelled in decided positions? | 240 of 480 moves were played with a chance of 90% or more, or 10% or less. 13 of the 91 errors fell there |
| Which Best moves had a gap search? | 14 of 157. A Best move could become Great only after an opponent's error |

### Against the transcribed reference labels

51 moves of the five games carry a readable Chess.com icon in the screenshots
of the comparison set. They come from another engine with unknown settings and
are **not ground truth**. Disagreements were then checked with the official
Stockfish 19 (full network, 8 million nodes per search, depth 23 to 45; the same
loss formula), which is independent of the shipped lite build but is still a
bounded search.

| | Baseline | With classifier 4 |
| --- | --- | --- |
| Same label | 29 of 51 | 35 of 51 |
| Serious error (mistake, miss, blunder) in both | 18 | 20 |
| Serious in the reference only | 10 | 8 |
| Serious in Linea only | 0 | 0 |

The 10 moves the reference calls serious and the baseline did not:

| Move | Linea loss | Deeper search | Verdict |
| --- | --- | --- | --- |
| 12...Nge7 (185433524714) | 6.1 | 10.2 | a real under-call at the review depth: inaccuracy instead of mistake |
| 48...Qxa5 | 4.0 | 1.5 | not serious |
| 46...Kc7, 55.Nf1, 61.Rxh6, 65.Kg1 (185382284602) | 0.2 to 2.1 | 0.0 to 3.0 | not serious; all four played at a 2% to 7% chance |
| 46...h6, 48...Kh7 (185297812650) | 3.5, 0.0 | 1.6, 0.0 | not serious; played at 5% to 6% |
| 89.Qd6+, 91.Qxe5+ | 0.0 | 0.0 | mate in one was available; another mate was played. Now a Miss |

So in 7 of the 10 cases the deeper independent search sides with Linea, 1 is a
depth limit, and 2 were a real gap in the rules. No move was called serious by
Linea and harmless by the reference.

## 4. What changed, and why

Every change was first applied to the stored baseline evidence without running
the engine (section G of the audit tool), then confirmed by a fresh review
(`stage6-classifier4`). All 13 predicted changes occurred; the probe of 4.5,
which needs new searches, added two more. Numeric accuracy is identical before
and after.

### 4.1 A move that allows a forced mate

Because a mate sits at the clamp of the scale, the loss shrinks as the position
gets worse. By the loss alone, allowing a forced mate was:

| Mover before the move | Classifier 3 | Classifier 4 |
| --- | --- | --- |
| -420 cp or better | blunder | blunder |
| -425 to -613 | mistake | blunder |
| -614 to -700 | inaccuracy | blunder |
| -701 to -774 | inaccuracy | mistake |
| -775 to -904 | good | mistake |
| -905 to -999 | excellent | mistake |
| -1000 or worse | excellent | excellent (unchanged) |

A forced mate is something the engine has found, not an estimate, so the label
follows the consequence. The two bands are those of the mate-created rule in
lila's analysis advice (lichess-org/lila, AGPL-3.0-or-later). Below -999 that
rule gives an inaccuracy; Linea leaves the label alone there, because the
position was already at the floor of its scale and a label would only add noise
(82...g5 in 185297812650, at -1149).

Evidence: 72...Qe6 in 185433524714 (-827, allows mate in 5) was Good and is now
a Mistake. In `3r2k1/5ppp/8/8/3N4/8/5PPP/6K1 w`, 40.Nf3 (-638, allows mate in 2)
was an Inaccuracy and is now a Blunder.

### 4.2 A mate in one that was not played

Playing a longer mate loses nothing on the scale, so the move was Excellent and
the coach had nothing to say. Five such moves occur in the baseline; the
reference marks the two it shows as misses. The rule reads the legal moves of
the position, so it does not depend on the search.

### 4.3 Great needs a move that is not obvious

6 of the 9 Great moves in the baseline were recaptures or captures of an
undefended or more valuable piece (20...Nxd2, 27.fxg3, 57.Qxf4, 67.Bxc5,
35.Qxf5, 24...Qxc3). The reference labels the two of them it shows as Best. The
gap was real in each case, but taking a piece that is simply there is not a
find.

### 4.4 Accepting a measured gap (policy 5)

A gap was discarded when the first line of the two-line search differed from
the single-line search by more than 1 point. The measured disagreement between
two searches of the same root has a median of 0.71 and a 95th percentile of
3.22 (`SAME_ROOT_NOISE_TOLERANCE = 3`, measured 22 October 2026). In the
baseline 13 of 50 gap searches were discarded for differences between 1.1 and
5.5 points. The limit is now the noise tolerance itself. One label changes:
14...Qb4+ in 185273768642 becomes Great (gap 21.8; reference Great; deeper
search gap 24.1). Three searches with a larger difference stay discarded.

### 4.5 The only-move probe (policy 5)

An engine move could be Great only after an opponent's error, because no gap
was measured otherwise. The probe found 3 candidates in 480 moves; the full
verification made 2 of them Great and both are confirmed by the deeper search:
31.Nh2 in 185382284602 (gap 17.4, deeper 21.2, reference Great) and 20...Qd7 in
185297812650 (gap 17.3, deeper 15.4), the latter a defensive only move in a
worse position. The third (44...dxe4, gap 6.0, deeper 5.3) stayed Best. Review
time for the five games rose from 387.7 s to 394.8 s (1.8%).

### 4.6 A move that gives checkmate is Best (classifier 5)

When two moves both mate, the search lists one of them first. The other one
cost nothing and was labelled Excellent, because Best was reserved for the
search's first move. A move that ends the game by checkmate cannot be improved
on, so it is now Best whichever mate the search preferred. Great and Brilliant
still need their own conditions.

Found by the Stage 10 benchmark (case `mate-queen-takes`: Qxd8# played, Rxd8#
listed first). None of the 480 moves of the baseline games and none of the 707
moves of the held-out games is affected: no checkmating move there had a
different label than Best.

### Label changes on the baseline (15 of 480)

| Change | Moves |
| --- | --- |
| Best to Great | 14...Qb4+, 31.Nh2, 20...Qd7 |
| Great to Best | 20...Nxd2, 67.Bxc5, 27.fxg3, 35.Qxf5, 57.Qxf4, 24...Qxc3 |
| Excellent to Miss | 89.Qd6+, 91.Qxe5+, 101.a7, 111.Nf2, 117.Qec5+ |
| Good to Mistake | 72...Qe6 |

## 5. Sacrifices and Brilliant

Unchanged in this stage. A Brilliant move must be the engine's move with a loss
of at most 1.5 points, not a pawn or king move, not played from a position
already better than +500, and must put at least 1.5 points at risk in a bounded
legal exchange on its square (or give a piece for pawns at a net cost of 1
point). The capture that accepts it is then searched on its own; the label
needs depth 12 or an exact result, a mover evaluation of -50 or better and no
drop of more than 75 centipawns against the main line. One move in the baseline
qualifies (9...Bxa3 in 185626013138), as in the reference.

## 6. Versions and older reviews

| Version | Meaning |
| --- | --- |
| `linea-classifier-3` | labels from the loss, Forced, Book, Great, Miss |
| `linea-classifier-4` | adds 4.1 to 4.3 |
| `linea-classifier-5` | adds 4.6 |
| `linea-review-policy-4` | searches and verification as in section 1, steps 1 to 4, gap accepted within 1 point |
| `linea-review-policy-5` | adds 4.4 and 4.5 |

Every stored review records its classifier, policy, accuracy and engine
versions. A review made with other versions is never mixed with new records: it
fails the checkpoint validation and the game is reviewed again when opened. The
accuracy model (`linea-accuracy-2`) did not change.

## 7. Calibration on games the rules never saw

The frozen validation set (`tests/fixtures/review-comparison/validation-set.json`,
37 public games in six rating bands, split before any tuning) has an evaluation
split of 10 games, 707 moves, from players rated about 200 to 3100. It was
reviewed once with classifier 4 and policy 5 (`stage6-eval`).

| Measure | Result |
| --- | --- |
| Depth | 704 searched moves: 0 below depth 12, 2 below the target; 3 provisional verdicts, all from unresolved verifications |
| Accuracy against the published Chess.com accuracy, 20 player sides | signed difference -0.29, mean absolute 5.32, median 2.70, worst 21.48, correlation 0.73 |
| By time class (sides / signed / absolute) | rapid 10 / -0.3 / 4.2; blitz 4 / +2.3 / 2.3; bullet 4 / +3.8 / 7.2; daily 2 / -13.4 / 13.4 |
| Game estimate | available for 14 of 20 sides; Brier score against the result 0.153, against 0.292 for the PGN rating alone |
| Allowed-mate rule | applied to 3 moves (from -738, -749 and -782 centipawns), each now a Mistake |
| Special labels | 22 Great, 2 Brilliant, 1 Miss, 60 Book in 707 moves |

The published accuracies come from another engine and model; they are a point
of comparison, not a target, and nothing was fitted to them. The accuracy model
did not change in this stage: the earlier figure on all 37 games was a signed
difference of +0.18 and a mean absolute difference of 7.6. The two daily sides
are one game against a bot and carry the largest difference.

### Across search depths

The five comparison games reviewed at the other two qualities and compared
move by move with the default (Balanced, median depth 16):

| | Quick | Deeper |
| --- | --- | --- |
| Depth reached (minimum / median / maximum) | 12 / 12 / 12 | 17 / 20 / 20 |
| Review time, five games | 56.9 s | 1498.5 s (Balanced: 394.8 s) |
| Same label as Balanced | 321 of 480 (67%) | 385 of 480 (80%) |
| Same side of the serious-error line | 470 of 480 (98%) | 470 of 480 (98%) |
| Serious errors: Balanced / this quality / both | 51 / 49 / 45 | 51 / 49 / 45 |
| Accuracy difference per side (mean / largest) | 1.22 / 3.49 | 0.64 / 1.34 |
| Provisional verdicts | 1 | 0 |

The exact label moves most between neighbors that differ by a point or two of
loss (Best, Excellent, Good): those make up most of the changes at both
qualities. Whether a move is a serious error is stable: 98% at either depth,
where 6 of the 51 serious errors are not serious at the other depth and 4 new
ones appear. So the fine labels should
be read as estimates at the chosen depth, and the serious ones as robust.

## 8. Known limits

- The review depth is limited. 12...Nge7 above is an example of a mistake read
  as an inaccuracy; the Deeper quality narrows this.
- The scale compresses differences in decided positions on purpose. Half the
  moves of the baseline games were played there, and apart from forced mates
  the labels there stay mild.
- A "defensive miss" has no label of its own: missing the only move that holds
  is a Mistake or a Blunder by its loss. The explanation says what would have
  held when that can be established.
- The reference labels cover 51 moves of five games by players rated near
  1200. The numbers above describe agreement on that sample, not accuracy in
  general.
- The search is budgeted by time as well as depth. On a busy machine fewer
  positions reach the target depth; evidence below depth 12 is marked
  provisional, but a search between 12 and the target is not.
