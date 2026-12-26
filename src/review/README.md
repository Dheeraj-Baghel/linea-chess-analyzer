# Game review

The new game review, built in the phases of `BUILD_PLAN.md` (one level above this repository).
`engine/`, `grading/`, `facts/` and the controls, labels and graph in `ui/` exist. The facts are
shown only in a development panel. `coach/` is empty until its phase is approved.

## Data flow

```
parsed game (src/chess.js)
  -> engine/    searches each position; saves raw results
  -> grading/   raw results -> winning chances, labels, accuracy
  -> facts/     raw results + board -> verified facts about each move
  -> coach/     label + facts + engine lines -> comment
  -> ui/        shows saved results; the only folder with React
```

Data moves one way. A folder may read from those above it, never from those below it.

## Rules

1. Only `engine/` talks to Stockfish. `grading/`, `facts/` and `coach/` are pure functions over
   saved results, so changing a rule never needs a new search.
2. Review searches are limited by depth and nodes, never by time, and start with `fresh: true`.
   Every device and worker count must give the same result.
3. Scores are stored from White's point of view. Mate is stored separately from centipawns.
4. Raw results, grading rules and settings each carry a version.
5. Every coach statement comes from a board fact or an engine line. If unsure, say less.
6. Nothing runs until the user starts a review. A review and live position analysis never search
   at the same time.
7. Old records in the `reviews` store are never read as new ones, overwritten or deleted.
8. Do not restore the old review wholesale. Read it with `git show fa968bc:<path>`.

## Engine (Phase 1)

| File | Does |
|---|---|
| `settings.js` | Depth, node limit, versions, and how many workers a device gets |
| `positions.js` | Every position of a game with its history; the shape of one result |
| `record.js` | The saved form, its key, and what makes a saved record acceptable |
| `session.js` | Start, pause, resume, cancel, crash recovery and saving |

Two files outside this folder take part: `src/engineCoordinator.js` owns the workers and the
browser-wide lock, and `src/library.js` reads and writes the records.

- **Finished positions** (checkmate, stalemate, dead draws) get their result from the rules. A
  threefold repetition or fifty-move position is not finished, so it is searched and marked with
  `claimableDraw`.
- **Interrupted searches** are thrown away. Only finished ones are saved.
- **`info`** in a record (times, worker count, crashes) is for people. Never compare or grade it.
- **Workers:** half the processor cores, at most 4, or at most 2 on a phone or with 4 GB of memory
  or less. `localStorage['linea-review-workers'] = 1..4` overrides it. It changes only the speed.
- **Node limit:** 400,000. Without a limit, depth 12 needed a median of 20,426 nodes on the 2,956
  open positions of the 42 comparison games, 104,855 at the 99th percentile and 477,959 at most.
  One position reached the limit. It was stopped during depth 12 and scored +6.25 instead of +7.51.
  Such a result has `capped: true`.
- **Time**, from pressing Review on the built site to the finished review. Median of 3 runs on
  25 December 2026, desktop Chromium, in a virtual machine on an i5-1240P laptop:

  | Game | 4 workers | 2 workers | 1 worker |
  |---|---|---|---|
  | 59 half-moves | 2.7 s | 3.2 s | 4.3 s |
  | 99 half-moves | 2.1 s | 2.3 s | 3.7 s |
  | 121 half-moves | 1.8 s | 1.9 s | 3.0 s |

  The time follows the nodes, not the length. The same search took from 3.0 to 7.7 microseconds a
  node on this machine, so compare versions only in alternating runs. The times reported for
  Phase 1 (mean 3.2, 4.0 and 6.0 s with 4, 2 and 1 workers) were for the engine session without
  the screen. No phone has been measured.
- **Drawing:** `ui/progress.js` shows new results at most five times a second. Drawing the app for
  every position kept the main thread busy, and the workers wait for it between searches.
- **Changing** the depth, the limit or anything else that affects a result needs a new
  `REVIEW_SETTINGS.version`. Reviews made with the old settings then stay saved beside new ones.

### Deep check (Phase 4)

`deep/rules.js` decides which moves of a finished quick scan are searched again, and which label they
get; `deep/record.js` is the saved form; `engine/session.js` runs the searches. It starts by itself
after the scan, before the threat searches. The labels are usable all the time.

- **Checked:** every move that is not the engine's own and loses 3 points or more, or has a mate before
  or after it. A move is added when a neighbour's deeper search makes it lose at least 5 points more
  than its own grade says, and 3 or more in all.
- **Levels:** the quick scan, depth 16 (at most 1,000,000 nodes), depth 20 (at most 2,000,000). Each
  search starts from a cleared table.
- **Same level:** a position keeps its result at each level. A move is graded only from two results of
  one level, so a deeper search for one move never leaves its neighbour with one deep and one quick
  score.
- **Settled:** the label is the same at the last three depths of its own search, the loss varies by less
  than 2 points, and it is at least 1 point from the limits 5, 10 and 20. Otherwise the next level.
  Depth 20 ends it in any case; `uncertain` then says that the label still changed there.
- **The best move may change.** The level that decides supplies everything: best move, loss, reason. If
  the played move is now the engine's own, it is Best.
- **A label changes at most once:** when its move is decided, or at the end for a move that was not
  checked but stands between two deeper positions. The graph follows the finished rounds.
- **Rounds:** `deepReview()` plays all rounds again from the saved results and names what is missing. It
  has no other memory, so the order, the number of workers and interruptions cannot matter. Every
  round raises a position by a level, so the rounds end. The likely worst errors are searched first.
- **Saved:** searches only, no labels (`linea-deep-record-1`). Whether a check is complete is worked out,
  so a later change of the rules searches only what is missing. A change of a depth or a node limit
  needs a new `DEEP_SETTINGS.version`. Two tabs add to one record. The scan's record never changes.
- **Skipped or paused:** the panel says "Quick labels" and how many moves were checked. "Deep check" goes
  on where it stopped, also after a reload. A review from before Phase 4 gets the same button.
- Threat searches have the depth of the quick scan and are compared with its results only.

**Measured on 25 December 2026.** Tuned on the 32 development games against official Stockfish 19 with
the full network (2,000,000 nodes a position); 12 points lost or more is an error, 2 or less is sound.

| | Errors called Mistake or Blunder | Flagged | Sound moves not flagged | Nodes a game |
|---|---|---|---|---|
| Development, quick scan | 132 of 171 | 158 | 1,561 of 1,589 | 1.6M |
| Development, deep check | 163 | 167 | 1,579 | 21M more |
| Development, every move at depth 20 | 164 | 167 | 1,575 | 61M |
| Held-out, quick scan | 30 of 42 | 38 | 480 of 489 | |
| Held-out, deep check | **38** | **41** | **488** | 18M more |
| Held-out, removed review | 40 | 42 | 480 | |

The held-out games had been used for measuring before, so this is a comparison and not fresh proof.
With the removed review's limit of 7 points for a Mistake it would be 40 of 42, with no sound move
called serious. A label changes in 6 moves of a typical game (development games: 1 to 19).

Time on the built site after the labels (they take 4 to 8 seconds here), on this desktop computer, the
longer of 2 runs a cell:

| Game | 4 workers | 2 workers | 1 worker |
|---|---|---|---|
| 59 half-moves | 39 s | 57 s | 96 s |
| 99 half-moves | 15 s | 21 s | 34 s |
| 121 half-moves | 63 s | 97 s | 157 s |

It follows the number of difficult moves, not the length. **No phone has been measured**; with one or
two slower workers it may take several minutes. The page itself stays free: the longest task on the
main thread was 53 ms.

**Known gap:** the quick scan's own best move is never selected, so when that move is itself a serious
error it stays Best unless a neighbour's deeper search gives it away. Seen once in the held-out games
(144563354528, half-move 23, 24.5 points lost by the reference) and once in the development games
(184652161380, half-move 75), where depth 20 did not see it either.

What was tried and left out: a ladder of 16, 18 and 20 with fresh searches (159 of 171 for the same
nodes), depth 22 for uncertain labels (settles half of them for 11M nodes a game), and choosing moves by
offered material, threats, a change of the better side or a reply to an error (no further error found).
`searchmoves` for the played move was no closer to the reference than two separate searches (60 errors:
3.17 points away against 3.02).

### Threat searches (Phase 3)

`engine/threats.js` searches each position again with the other side to move: what that player would
do with two moves in a row. It starts by itself after the deep check, on the same workers. Limits: depth 12, 200,000 nodes, one line, no history.

- Only the side to move changes. En passant is cleared, the clocks restart and castling rights stay.
- `skipped` says why a position has no search: `finished`, `check`, `invalid` or `no-moves`. Every
  flipped position is validated, because Stockfish 19 stops for good on an illegal one.
- Results have their own record (`linea-threat-record-1`) in the `reviews` store. The main record and
  the labels never change.
- `threats` in the session state has its own status. Pausing, failing or cancelling leaves the review
  complete. A review loaded from storage starts nothing; "Check threats" continues it.
- Changing a limit or the flipping rules needs a new `THREAT_SETTINGS.version`.
- **Time on the built site** (median of 3 runs a cell, 25 December 2026, this desktop computer):

  | Game | 4 workers | 2 workers | 1 worker |
  |---|---|---|---|
  | 59 half-moves | labels 4.2 s, then 2.9 s | 4.8 s, then 3.8 s | 7.7 s, then 6.0 s |
  | 99 half-moves | 4.5 s, then 1.8 s | 4.6 s, then 2.4 s | 7.0 s, then 3.8 s |
  | 121 half-moves | 4.0 s, then 2.2 s | 3.8 s, then 3.1 s | 5.7 s, then 4.7 s |

  The labels are complete before the threat check starts. The longest single task on the main thread
  was 98 ms. This phase did not measurably slow the labels: in 18 alternating pairs with the build
  from before it, the median difference is +3% (middle half -9% to +7%), with the same searches and
  nodes. Both builds were slower on this occasion than in the Phase 2 table.

### Facts (Phase 3)

`facts/` turns the saved results into proven facts about each move and the reasons for errors. Its
README has every definition and all measurements. It never starts the engine and runs in a worker; one
move takes 28 ms at the median and up to 1.6 s. In this phase only the development panel uses it, and
the built site contains neither.

## Grading (Phase 2)

`grading/config.js` holds the winning-chance curve, the limits and the mate and draw values.
`grading/grade.js` turns saved positions into labels. Labels are worked out when shown and are
never stored, so a change of the config regrades every saved review without the engine. Each grade
keeps its reason: `rule`, the mover's chance `before` and `after`, `loss` and `limited`.

The first rule that fits decides:

1. A result is missing: no label.
2. The move gives checkmate: Best.
3. It is the engine's move: Best, no loss.
4. It reaches a claimable draw: worth exactly 50% to the mover, who may claim it, whatever the
   engine or a mate says next. The next player is graded from the engine's score.
5. A forced mate before or after the move, from the mover's side:

| Before | After | Label |
|---|---|---|
| mates | mates, in at most one move less | Excellent |
| mates | mates, but slower | Good |
| is mated | is mated, not sooner | Excellent |
| is mated | is mated, sooner | Good |
| anything else with a mate on one side | | from the loss, a mate being 100% or 0% |

6. Points of winning chance lost: under 2 Excellent, under 5 Good, under 10 Inaccuracy, under 20
   Mistake, otherwise Blunder. A loss of exactly 2, 5, 10 or 20 gets the worse label.

The graph shows the engine's evaluation. A claimable draw is named in its text and does not move it.

### Measured on 25 December 2026 (`linea-grading-1`, depth 12)

`scripts/review/collect.mjs` and `score.mjs` repeat this. Truth is the frozen reference in
`tests/fixtures/benchmark`: 12 points lost or more is an error, 2 or less is sound.

| | New | Removed review |
|---|---|---|
| Benchmark positions labelled rightly | 63 of 63 | 63 of 63 |
| Held-out games: errors called Mistake or Blunder | **30 of 42** | 40 of 42 (also counted Miss) |
| Held-out games: errors flagged at all | **38 of 42** | 42 of 42 |
| Held-out games: sound moves not flagged | 480 of 489 | 480 of 489 |
| Held-out games: sound moves not called serious | 488 of 489 | 486 of 489 |
| Chess.com's visible Best, Mistake and Blunder icons | 26 of 39 the same | not measured |

We find fewer serious errors. The removed review called more than 7 points a Mistake; with that
limit we would find 35, so about half of the gap is the wider limit and half the shallower search.
Phase 4 adds a deeper second pass. The held-out games are for measuring only: never tune to them.

A deeper search of the 22 moves labelled for allowing a mate changed 7 labels. In 4 the mate was
already there before the move, unseen at depth 12.
