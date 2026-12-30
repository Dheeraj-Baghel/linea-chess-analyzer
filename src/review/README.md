# Game review

The review evaluates a game locally. See [the coach guide](coach/README.md) for how a saved result becomes a checked explanation, board illustration and word links. The glossary lives in `glossary/` and at `/learn/words`.

## Data flow

```
parsed game (src/chess.js)
  -> engine/    searches each position; saves raw results
  -> grading/   raw results -> winning chances, labels, accuracy
  -> special/   labels + board -> Forced, Book, Brilliant, Great, Miss
  -> facts/     raw results + board -> verified facts about each move
  -> coach/     grade + facts + saved lines -> plain lesson, exact note, pictures and word links
  -> glossary/  checked words + board context -> questions and teaching examples
  -> ui/        the overview, board feedback, coaching and line playback
  -> practice/  drills, attempts and the local schedule
  -> reports/   a user-selected group of games with per-player results
```

The explanation reads the grade and saved results. No text, drawing or glossary choice feeds back into analysis, scoring or storage.

## Rules

1. Only `engine/` talks to Stockfish. `grading/`, `facts/` and `coach/` are pure functions over
   saved results, so changing a rule never needs a new search.
2. Review searches are limited by depth and nodes, never by time, and start with `fresh: true`.
   Every device and worker count must give the same result.
3. Scores are stored from White's point of view. Mate is stored separately from centipawns.
4. Raw results, grading rules and settings each carry a version.
5. Every coach statement comes from a board fact or an engine line. If unsure, say less.
6. An imported game is reviewed at once (Dheeraj, 27 December 2026). Everything else waits for the
   user: a position without a game, the sample, a saved game that is opened, a tried line that comes
   back with it. A review, a tried move and live analysis never search at the same time.
7. Old records in the `reviews` store are never read as new ones, overwritten or deleted.
8. Lessons and diagrams are transient. They are recomputed from saved evidence rather than stored as game data.

## Practice and player reports

Practice is separate from a game's saved workspace. A settled Inaccuracy, Mistake,
Blunder or Miss with a legal, distinct engine move and more than three percentage
points of loss can become an exercise. A missed mate in one is also eligible. The
chosen player's exercises are added automatically. No moves or hints from the original
board are displayed on the exercise board before the player asks. The engine move or
another legal immediate mate succeeds without a new search. An alternative is checked
at the same depth and node limit as the stored comparison, using the original move
history. At most three points of chance loss is accepted, except when a forced mate
is missed or allowed. An interrupted search gives no verdict.

`linea-practice-v2` is local to this browser. A clean first try advances one box;
assisted solves keep the current box, and revealing the solution resets it. The
intervals are 1, 3, 7, 16 and 35 days. Reopening a review keeps attempts and due dates.
`linea-practice-v1` is never rewritten: recoverable positions are checked with today's
engine on request. Their old scores and suggested answers are not trusted. Original
JSON, including unknown fields, remains downloadable. The library's explicitly
confirmed clear-practice action clears both versions. A full store leaves unsaved
changes in memory and offers retry and export.

Player reports freeze a selection from one public account (1–10 games). They use
the same engine coordinator, one game at a time, and the same review, deep and special
records as single-game review. The threat stage is for the coach, not a requirement
for the report. Only complete games count towards the move breakdown; only games
with an accuracy count towards its arithmetic mean. A missing score is not zero.
The profile reports observed results, not causes. Winning and saving counts use the
player's pre-move chances (at least 80% or at most 20%); clock readings are after the
move. Trend halves each need at least three dated, scored games. Drills from the
report are optional. Exported summaries omit the drills and PGNs.

New `report-v2:` records contain references and progress, not cached grades. Opening
one validates the games and regrades current saved evidence without starting workers.
If more analysis is needed the report offers Resume. Cancel stops the queue, not the
game's saved checks. Older records are left alone and the original export remains
available. After the first online production load and successful cache installation,
saved data and the bundled analysis assets work without the provider APIs.

## Engine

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
  or less. Automatic selection is also capped at one per 16 half-moves (rounded up). A tried line
  counts only its new moves and uses at most two. `localStorage['linea-review-workers'] = 1..4`
  overrides automatic selection. This changes scheduling, not depth, node limits, or the scores.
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
  the screen. These figures are for this laptop, not a phone.
- **Drawing:** `ui/progress.js` shows new results at most five times a second. Drawing the app for
  every position kept the main thread busy, and the workers wait for it between searches.
- **Changing** the depth, the limit or anything else that affects a result needs a new
  `REVIEW_SETTINGS.version`. Reviews made with the old settings then stay saved beside new ones.

### Deep check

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
  on where it stopped, also after a reload. An older review missing deep results gets the same button.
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

### Threat searches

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

### Facts

`facts/` turns saved results and board positions into checked facts without launching an engine. The coach worker uses these in production. The optional development panel is a separate way to inspect the underlying facts. See [the facts guide](facts/README.md).

## Grading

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

6. Points of winning chance lost: under 3 Excellent, under 5 Good, under 10 Inaccuracy, under 20
   Mistake, otherwise Blunder. A loss of exactly 3, 5, 10 or 20 gets the worse label. A forced mate
   missed or allowed is at best Good.

The graph shows the engine's evaluation. A claimable draw is named in its text and does not move it.

Excellent reached to 2 points in `linea-grading-1`. On 1,344 verified Chess.com labels, 3 points
raised the agreement from 74.4% to 77.5%. Against the deep reference (32 development games) nothing
serious moved: 163 of 171 serious errors called Mistake or Blunder, 10 of 1,589 sound moves flagged,
as before. The deep check still picks moves that lose 3 points, but asks for 1,380 searches instead
of 1,369, because a label near the new limit counts as unsettled.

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
The deep check adds a second pass. The held-out games are for measuring only: never tune to them.

A deeper search of the 22 moves labelled for allowing a mate changed 7 labels. In 4 the mate was
already there before the move, unseen at depth 12.

## Accuracy and estimated rating

`grading/score.js` works out both numbers from the grades; the constants are in `scoreConfig.js`
(`linea-scores-1`). They are never saved. They are Linea's estimates, not Chess.com's numbers.

**Accuracy.** Each move gets a score from the points it lost, with the published Lichess move
formula. Accuracy is `100 - slope * (100 - average score)`, so a game without loss is 100. The quick
scan and the deep check have their own slope. The quick number stands, marked as still being
checked, until the whole deep check is done; it changes at most once.

**Estimated rating.** It starts from the player's own rating and moves with how far the accuracy is
above or below what is usual at that rating. It is always shown with a range and in steps of 50.
`method: 'accuracy'` in the config leaves the own rating out.

| No number | When |
|---|---|
| Accuracy | the quick scan is not finished, or the player made fewer than 10 moves |
| Rating | no accuracy, a custom start, an unfinished game, no rating of the player in the PGN, players more than 400 points apart, or fewer than 20 moves |

The rating range is 350 points each way, measured on 38 values from 19 games with one common player,
rated 807 to 1305 and at most 38 points from the opponent. Outside 800 to 1300, with more than 200
points between the players, or with an unknown opponent it is 550. That width, and the 200 and 400
points, are careful choices and were not measured. `measured` in the result says which case it is.

**Data.** 100 public games of 200 different players, 21 November 2026 or later, for the slope; the
screen values of the 19 recorded games were not used for it. Older public values are not usable:
Chess.com's screen shows newer numbers for those games. Mean absolute error, cross-validated by
player: 3.1 points (Lichess game formula 7.1). On the 19 recorded games: 3.4. For the rating, whole
games left out: 241 points, against 447 for the player's own rating.
Measured on the 38 game ratings of those 19 games: each game is predicted with constants fitted on the
other 18. The constants in the config were fitted on all 19; on those same ratings they miss by 218,
which is too kind and not the number to quote.

**Held-out result**, run once on 27 December 2026 after the method was locked: 60 further public games,
no player shared with any other set. Numbers for 113 of 120 players; 7 had fewer than 10 moves.

| | Mean absolute error | Bias | Within 5 points | Worst |
|---|---|---|---|---|
| After the deep check | **3.2** | -0.4 | 77% | 12 |
| Quick scan only | 4.0 | -0.8 | 71% | 13 |

Correlation 0.955. The deep check moved the number by 2.3 points on average, 9.3 at most. By rating:
under 700 3.3, 700 to 1000 4.8, 1000 to 1300 2.5, 1300 to 1600 2.9, 1600 to 1900 3.1, 1900 to 2200
2.7, 2200 to 2500 3.4, above 3.0. Bullet 3.2, blitz 3.2, rapid 3.3, daily 2.4 (6 players). Won 3.1, lost
3.6, drawn 1.7. Players with 10 to 19 moves 4.9 (7 players). The set is used up: never tune to it.

The estimated rating has no held-out test, because public data does not contain Chess.com's game
ratings.

### Parts of the game

`grading/phases.js` (`linea-phases-1`) gives each player an icon for the opening, the middlegame and the
endgame. **These icons are Linea's own summary. They were not compared with Chess.com.**

- **Split:** a position with 26 points or less of knights, bishops, rooks and queens on the board is
  endgame. Otherwise it is opening up to move 12, then middlegame.
- **Number:** the accuracy of the moves in that part, worked out exactly like the accuracy of the game.
  It is shown on hover and with the keyboard. Fewer than 3 moves give a dash.
- **Icon:** Best from 95, Excellent 85, Good 72, Inaccuracy 55, Mistake 35, else Blunder. A part with a
  Blunder that decides the game (from 40 points of winning chance or more to 25 or less, at the depth
  that judged the move) is Inaccuracy at best.

On the 100 tuning games (200 players): with the limits of the live app (90, 80, 68, 55, 40) and no such
rule, 27 of 106 parts with a deciding Blunder got Good or better. Now 2 do; there the deeper search
does not call that move decisive. Half of all parts lie between 65 and 90.

## Special labels

`special/rules.js` decides Forced, Book, Brilliant, Great and Miss from saved results and the board;
the numbers are in `special/config.js` (`linea-special-1`). A special label stands above the ordinary
one, which stays in `label` with its loss. Accuracy, rating and the reason of an error read only the
ordinary one: on 124 reviewed games all of them are identical with and without special labels. Every
move keeps `reasons`, why each label was given or refused. Nothing of this is saved.

The first rule that fits wins. Checkmate comes before all of them and stays Best.

| Order | Label | Given when |
|---|---|---|
| 1 | Forced | there is one legal move |
| 2 | Book | the position after the move is in the CC0 opening data, within 40 half-moves, also after a break, whatever the move loses. Only a Blunder and a move that allows a forced mate are not Book |
| 3 | Brilliant | the engine's own move gives a piece (below), leaves 50 or more, and every other move is at least 5 points worse and leaves at most 85 |
| 4 | Great | the engine's own move, with 40 or more before it; every other move is at least 10 points worse and leaves at most 80. No recapture, and nothing that simply wins a pawn or more or takes a piece |
| 5 | Miss | a mate in one is not played and no mate in one follows; or a mate in two is gone and 5 points are lost; or the opponent's Mistake or Blunder lost 10 or more, and the reply is an error that loses 5 or more, from at least 60 to no less than 10 |

A mate in one that is overlooked is no Miss when a mate in one is there again on the next move. In the
verified labels this happened 11 times and Chess.com said Excellent each time; the 4 times it was gone
it said Miss. Ten of the 11 are from one game.

**A piece is given** (`special/offer.js`) when a knight, bishop, rook or queen can be taken at once and,
counted on its square alone, costs 2 or more after what the move itself took. It must not have been
to win before, or it is the piece that moved, or a queen or rook that stays attacked by a move that
takes nothing. Refused are recaptures, a piece that no move could save, and a queen that is traded:
what is taken back at once, by captures alone, is worth about as much and there is no mate in it.

**The extra searches** (`linea-special-settings-1`) have their own stage after the deep check, their own
record (`linea-special-record-1`) and their own button to skip them. Great needs the position again
without the played move at depth 14; a possible Brilliant needs that and the position after the move
at depth 20. They are about 17 a game and 4% of the review's nodes. Without them Great and Brilliant
are left out and the review line says so. Forced, Book and Miss need no search, so older reviews show
them at once.

**No label flickers.** While the deep check that follows a scan is running only Forced is shown. A
move that waits for one of its two searches shows its ordinary label.

### Measured on 27 December 2026

1,603 verified Chess.com labels in 19 recorded games. One player is in all of them and the ratings are
about 800 to 1300, so these numbers say little about other levels. The rules were made on the same
games; the limits of Great and of the reply rule of Miss were the same with every single game left out.

| Label | Chess.com's found | Wrong | In the 100 tuning games |
|---|---|---|---|
| Forced | 34 of 34 | 0 | 76 |
| Book | 89 of 101 | 8 | 523 |
| Brilliant | 2 of 3 | 0 | 9 |
| Great | 38 of 64 | 7 | 175 |
| Miss | 35 of 57 | 6 | 234 |

Exactly the same label: 60.7% of the moves, 49.2% without special labels. The third Brilliant, 29.Nc3,
misses the limit of 85 by 0.2. Leaving out moves that simply win something took 8 wrong Greats away
and 5 right ones; with every game left out in turn it was 7 wrong and 37 right.

In 65 well-known games 294 moves give a piece on the board. Of the 31 that are famous as sacrifices 16
are Brilliant here; 8 of the others are not the engine's first move, 2 win anyway, 2 have another move as
good, 2 give nothing that can be taken at once and 1 leaves a piece that was attacked already.

**Book and Blunders.** All 8,192 moves of the opening data were graded, every doubtful one at depth 20.
42 stay a Blunder or allow a forced mate and so are not Book, nearly all of them opening traps and
unsound gambits, such as 1.f3 e5 2.g4 and 1.e4 e5 2.Nf3 Nc6 3.Bc4 Bc5 4.Bxf7+.
Dheeraj decided on 27 December 2026 that they stay Blunders, so the Book rule is final as built.

**Time** on the built site with 4 workers on this desktop computer, the middle of 3 runs, in seconds:

| Game | Quick scan | Deep check | Special labels | Threats |
|---|---|---|---|---|
| 20 half-moves | 1.8 | 9.0 | 0.6 | 0.8 |
| 54 half-moves | 3.8 | 28.8 | 1.6 | 1.7 |
| 82 half-moves | 4.8 | 43.3 | 1.9 | 3.0 |

## Screen

The same lesson is shared by guided review, the phone board and the card for a tried move.

| File in `ui/` | Does |
|---|---|
| `useReviewScreen.js` | Everything the page needs: review, tried line, comment, played line, marks. `App.jsx` uses only this |
| `useReview.js`, `reviewView.js` | The session of the game; labels worked out from its results |
| `useBranchReview.js` | A second session for moves the reader tries. It gets what is known already and is never saved |
| `useCoach.js`, `coachWorker.js` | Comments, in a worker: the move on the board first, then its neighbours |
| `CoachFocus.jsx`, `Comment.jsx`, `wordFocus.js` | Pointer, keyboard and tap focus; glossary links and restoration of the default picture |
| `arrowLayout.js`, `coachPicture.css`, `commentWords.css` | Separate coach drawing layer, label-independent colours and reduced motion |
| `screenData.js` | The adapter: turns records into labels, counts, lines, marks on the board |
| `ReviewPanel.jsx` | Overview, guided review, the card of a tried move, the key moment button |
| `BoardReview.jsx` | What stays with the board on a phone and in the focus view: label and comment, a tried move, the played line |
| `useReviewLayout.js` | The way between the Board and Review tabs, and between a move and its line; where the keyboard goes on |
| `MoveTable.jsx`, `ReviewChart.jsx`, `LinePlayer.jsx` | Move list, evaluation chart, playing through a line |
| `labels.jsx`, `mascot.js` | Names, pictures and colours of the labels; which coach a game gets |

- **Label and comment never disagree.** A comment belongs to one label. When a deeper result changes the
  label, the old comment goes at once. When only the lines change, it stays until the new one is there.
- **A tried move** goes before the review of the game, which waits and then goes on by itself. In a
  finished review the tried move is judged in the whole game; before that its line stands alone. A move
  without a finished search has no label, and a comment only appears when the coach's checker accepts it.
- **Explain** puts the original checked technical note above the saved lines and evaluations.
  The game, a tried move and the Board tab share the same short, plain lesson. Before a Practice
  reveal, a prompt about the played reply replaces the lesson and no explanation marks are shown.
- **Dots on the chart** have the colour of the label picture (`--icon-*` in `styles.css`), the same in both
  themes. Words keep the `--feedback-*` colours, which are darker or lighter so that they can be read.
- **Board and words.** The displayed card’s own input supplies all marks. Red means danger, green an improvement, blue activity, yellow a key piece or square, purple an offer. The reader can focus a word, clear focus, or open a linked definition. Player ink remains separate. Playback replaces the resting illustration; no future board is shown automatically.
- **Next key moment** (button, or K) goes to the next Brilliant, Great, Mistake, Miss or Blunder of either
  side. An Inaccuracy is not one. It also works from the overview.
- **Book comes last.** While the deeper check runs, only ordinary labels and Forced are shown, so a tried
  move into a known position first reads Best and then Book (see Special labels).
- **Small screens.** Below 768 px wide the board and the review are two tabs. A line is always played on the
  Board tab, and leaving it goes back to the tab it came from; opening the Review tab ends the line. A
  phone held sideways (up to 600 px high) shows both side by side, with one transport, the one of the board.
  Buttons are at least 40 px high on small or touch screens; the laptop keeps its rows.
- **Decided early:** 10 or more moves in a row with 97% or more for the same side add the note
  that the accuracy may be too high.
- **Development:** `localStorage['linea.facts'] = '1'` shows the facts behind a move, with the export of the record.
