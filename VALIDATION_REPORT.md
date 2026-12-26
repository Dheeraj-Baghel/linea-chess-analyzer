> **Historical document.** This describes the earlier review system, which was removed on the
> `rebuild-game-review` branch in December 2026. It is not current behaviour. The old code is
> in Git at `fa968bc` and on `backup/game-review-hosted`. The new review is described in
> `src/review/README.md`.

# Validation report

Genuine results only. Each entry says what was run, on what, and what came out.
Positions in the unit files are the reproducible record; this file summarises
them and adds measurements that are too large to keep in the suite.

## Baseline (commit `af3368f`, before the master goal)

| Check | Result |
| --- | --- |
| `npm run lint` | pass |
| `npm test` | 510 unit tests pass |
| `npm run build` | pass (Vite size advisory for existing chunks) |
| `move-explanations.spec.js` + `branch-review.spec.js` | 13 of 17 fail on the untouched commit: they look for the removed "Show why" button and the old `.guided-review > .commentary-box` selector |

The 13 browser failures are a pre-existing condition, recorded here so they are
not mistaken for regressions. They are scheduled for repair in Stage 9 P2.

## Stage 3 P0 - essential endgame intelligence

### Exact results against Syzygy

Method: `scripts/endgame-reference.py` (python-chess 1.11.2 with the KPvK, KQvK
and KRvK WDL tables) writes every valid position with its Syzygy result.
`scripts/validate-endgames.mjs` compares Linea's `provenResult` and `kpkResult`.

| Ending | Positions | Mismatches |
| --- | --- | --- |
| King and pawn against king (both pawn colors, both sides to move) | 662,704 | 0 |
| King and queen, king and rook against king | 1,535,128 | 0 |
| Total | 2,197,832 | 0 |

Longest forced promotion in the pawn table: 38 plies. A fixed sample of 3,506
positions (`tests/fixtures/endgame-syzygy-sample.tsv`) is checked on every unit run.

### Key squares against the table

For 16 pawn squares the standard key squares were compared with "wins for every
defender placement and either side to move" from the table. They agree, with
the known exceptions that the coach therefore never states without the table:
rook pawns on the second to fourth rank (b7/b8 only win if the king gets there
in time), a knight pawn on the sixth with the king on c7/c8 against a king on
a8 (stalemate tricks), and g8 for an h-pawn on the fifth.

### Opposition relevance

Exhaustive scan of the pawn table (pawn on files a-d, mirrored for e-h):

| Kings in | Positions | Result changes if the other side must move |
| --- | --- | --- |
| Direct opposition | 8,640 | 146 |
| Distant opposition (3 or 5 squares) | 8,712 | 0 |

Consequence: in king and pawn against king the coach names the opposition only
in those positions where it decides the result, and never names the distant
opposition there. The distant opposition is named only in pawn endings with
more pawns, and only when the stored engine line converts it to the direct one.

### Scenario tests (`tests/unit/endgame-coach.test.js`)

103 tests. Every scenario written with `both(...)` runs for White and again
with colors swapped and the board flipped; kind, topic and the full text must
mirror exactly.

| Area | Positive cases | Negative cases |
| --- | --- | --- |
| Stalemate | mate in one named with its reason; winning promotion named; engine mate | no "thrown win" without proof; truncated or score-only engine evidence; provisional record |
| Promotion | stalemate-avoiding rook; drawn bishop or knight; safe queen; exchanged queen; knight check; queen lost at once | lost queen not praised; purposeless underpromotion not justified |
| Promotion timing | safe promotion missed, reply covers or blocks the square | promotion that could be captured; chance still available |
| Exact results | win to draw, draw to loss, only winning or drawing move, key square, sixth-rank rule, opposition, rook-pawn corner and shut-in | no blame in an already drawn or lost ending; fifty-move counter nearly full; forced move |
| Races and the square | first to promote, tempo lost, both promote, queen covers the other square, king steps in or out | a king can stop the pawn; another piece on the board; king in time either way |
| Opposition, more pawns | direct with the engine line's gain; distant converting to direct; engine-preferred | spare pawn move; line shows no gain; unreliable search |
| Passed pawns, blockade, king | created, advanced, protected, freed; king and knight blockade; support, rescue, attack, march, centralise | early push; pawn that can be taken; capturable blockader; defended pawn; queens on; edge step; error moves |
| Into the endgame | settled recapture with history; free capture | recapture still possible; material still above 26 |
| Tactics in endgames | answered threat | immediate comparison stays first; proven result stays first |
| Integration | lesson, topic and playable rows; variation context; provisional evidence keeps proven facts | middlegame and book moves untouched |

### Random legality and crash testing

About 4,000 to 5,000 random legal endgame positions per run (kings, 0-3 pawns
each, sometimes a piece), random legal engine lines, both good and "mistake"
records, three seeds: 0 exceptions, 0 texts containing `undefined`/`null`/`NaN`.

Explanation cost over 4,929 random endgame moves: mean 5.8 ms, worst 70 ms
(Node 26, Apple silicon). The pawn table costs about 85 ms once per page load.

### Real-engine checks in the browser

`tests/browser/endgame-coach.spec.js` (3 workflows, shipped Stockfish 19 lite):
stalemate example with board marks and the playable "Try Qb7#"; king and pawn
game with proven-line exploration; pawn race. All pass.

Manual review through the app of eight constructed and generated endgame games
(about 150 moves, real Stockfish) led to four corrections before commit:
"can catch it" removed where only a lone pawn run was calculated; edge steps no
longer called centralisation; a verdict that repeats now names the concrete
reply; a queen promotion that loses the queen is explained.

## Stage 3 P1 - specialised endgames

### Named positions against Syzygy

Method: `node scripts/endgame-claims.mjs <rule> claims.tsv` writes every
position that satisfies the shipped predicate with the claimed result (every
seventh also mirrored to Black's side); `python scripts/syzygy-check.py`
compares with the KRPvKR and KBPvK tables.

| Rule | Claims | Refuted | Notes |
| --- | --- | --- | --- |
| Lucena, first draft | 337,306 | 960 | all with the defender to move: king two files away on the short side, or the attacking rook on its sixth to eighth rank |
| Lucena, final | 195,323 | 0 | |
| Bridge (rook to the fourth rank), first draft | total not kept | at least 8 | the rook could be captured on the bridge square |
| Bridge, final | 49,788 | 0 | |
| Philidor, first draft | 1,541,371 | 12,890 | defender to move with a rook-winning check; pawn on the second or third rank with the king ahead of it; defending king beside the pawn file |
| Philidor, final | 132,570 | 0 | |
| Philidor with checks from behind, first draft | 155,836 | 3,761 | attacking king already on the sixth rank; defender to move with a rook-winning check |
| Philidor with checks from behind, final | 62,760 | 0 | |
| Wrong-colored bishop | 169,178 | 0 | exact at the first attempt |

A fixed sample of 604 confirmed positions and 120 refuted first-draft Lucena
positions is kept in `tests/fixtures/endgame-rule-claims.tsv`; the unit suite
checks that the definitions still accept the former and reject the latter.

### Reciprocal zugzwang in the solved ending

Exhaustive scan: besides the direct-opposition cases there are only 7
reciprocal zugzwangs (pawn on files a-d) in king and pawn against king, for
example White Kc6, Pb6 against Ka8. The coach names "zugzwang" or
"corresponding squares" only there.

### Scenario tests (`tests/unit/endgame-pieces.test.js`, additions to `endgame-coach.test.js`)

| Area | Positive cases | Negative cases |
| --- | --- | --- |
| Named rook positions | reach Lucena, bridge first step, bridge finale, set up Philidor, drop back to check, engine-preferred versions | short-side king, rook pawn, pawn not advanced, king not in front, extra pawn, unsafe bridge square, wrong side to move, king beside the file, a free rook outranks the set-up |
| Rook activity | behind own and enemy passed pawn, cut-off, seventh rank, safe checking distance, check from too close, engine-preferred active move | rook that can be taken, pawn on its starting square, king already on the pawn side, protected rook |
| Bishops | corner against the wrong bishop, capture into it, attacker's moves, opposite and same colors after a trade, color blockade, fixed pawn, pawn off the color | right bishop, king not at the corner, knight pawn, extra material, pawn free to advance |
| Knights and passed pawns | knight covers the square in front, king protects it, rook covers from the front | square already covered, pawn far back |
| Queens and conversion | perpetual check, allowed perpetual, check shelter, counted promotion threat, unstoppable pawn, trade while ahead, capture into a mating piece | no repetition, winning evaluation, level position, covered promotion square, level material |
| Mating nets | rook and bishop-pair nets, king joining, error that loosens the net | change of one or two squares, hanging piece |
| Pawn technique | zugzwang, corresponding square, triangulation, spare move, breakthrough, connected and outside passed pawns, engine-preferred versions | king race, broken triangle, opponent's spare move, kings not facing, no pawn through, king that catches the pawn |

All `both(...)` scenarios run for both colors with mirrored text.

### Random testing and performance

2,753 random legal endgame positions with rooks, minor pieces, queens and
pawns, random legal engine lines: 0 exceptions, 0 malformed texts. Mean
explanation time 8.1 ms, worst 133 ms.

### Real-engine checks in the browser

`tests/browser/endgame-coach.spec.js` now has 5 workflows (adds the Lucena game
with the bridge, and the wrong bishop). A manual run of three constructed games
through the app found two problems that were fixed before commit: a test
fixture where the Philidor rook move left a rook en prise (the engine rightly
called it a blunder and the tactical explanation won), and the final rook
interposition of the bridge, which was only described as "blocks the check".

### Remaining inaccuracies and limits (P1)

- Lucena and Philidor are recognised only with exactly one pawn on the board.
- "Corresponding squares" and "zugzwang" are limited to the solved ending.
- Perpetual check needs the repetition to appear in the stored engine line.
- Simplification states material facts; it does not prove the ending is won.
- The mating net counts squares; it does not give a mating plan or distance.
- King and knight coordination is limited to the king protecting a knight that
  guards the square in front of a passed pawn.

## Stage 4 - unified coaching intelligence

### P0: one ranking

`src/explanationSelection.js` replaced the inline ranking in `moveMeaning.js`.
All 720 earlier unit tests passed unchanged after the move, which is the
evidence that behaviour was preserved. `tests/unit/explanation-selection.test.js`
(15 tests) then fixes the policy itself: the order of the error rules, the
order of the sound-move groups, that a fact for sound moves is never chosen for
an error, the confidence level for every evidence source, the flagging of
restated facts, the disclosed disagreement between an exact result and the
engine label, and the six fallback sentences (identical in middlegame and
endgame).

### P1: links across moves (`tests/unit/game-story.test.js`, 14 tests)

| Link | Positive | Negative |
| --- | --- | --- |
| Plan played / completed | knight route b1-c3-d5 over the actual moves, at its first and last move | unrelated moves, the other side |
| Threat left standing | knight en prise for two moves in a row, counted | threat that only arose on the last move; first move of the pair |
| Missed again | same engine move on two consecutive errors | earlier move sound; earlier engine move different |
| Pawn isolated since | own pawn leaving the file; opponent taking the neighbor | pawn that still has a neighbor; pawn that only just arrived |
| Scope | same result forward and backward | variation, missing records, provisional evidence, another move |

### P2: continuity and narrative (`tests/unit/game-narrative.test.js`, 9 tests)

- Repeated verdicts: full sentence first, brief form afterwards; not shortened
  when the stated reason differs, in a variation, or without the other records;
  identical in both navigation directions; third person kept.
- Narrative: turning point and recurring theme from constructed records; the
  same game seen from the other side reports gifts instead; opening from the
  headers; too few reviewed moves or a foreign review give nothing.

### Browser (shipped engine)

`tests/browser/coach-continuity.spec.js`: a drawn pawn ending shows the full
verdict at move 1 and the brief one at move 2, the same when reached from a
later move, with "How sure is this? Counted with legal moves" in Explain; the
coach dialog shows "The game in short" and its turning-point link navigates to
the move. Coach dialog inspected at 1180 x 805.

### Remaining limits (Stage 4)

- Plans are recognised only in the forms `linePlan` knows (routes, pressure on
  a pawn, doubling, prepared exchanges).
- "Earlier decision, later weakness" covers isolated pawns and pieces left en
  prise; it does not trace weak squares or king shelter over many moves.
- The narrative uses the engine's change of class; a slow drift that never
  crosses a class boundary is not named a turning point.
- Opening names in the narrative come from the PGN headers only.

## Stage 5 P0 - natural language

### Audit

`.scratch/voice-audit.mjs` (development only) ran the coach over 22 games
(3 fixture games, 5 games of the comparison set, 14 semi-random legal games)
with seeded legal stand-ins for the engine lines: 1,808 spoken explanations,
411 distinct sentence shapes.

| Measure | Before the voice layer | After |
| --- | --- | --- |
| Bubbles containing "engine", "calculated" or "evaluation" | 574 (32%) | 0 |
| Bubbles longer than 260 characters | 0 | 0 |
| Malformed text (undefined, doubled spaces or words, stray punctuation) | 0 | 0 |
| Mean length | 67 characters, 1.70 sentences | 61 characters, 1.58 sentences |

The stand-in lines are random, so these counts measure wording, not how often
each explanation occurs in real reviews. One comparison-set game (88 plies) and
two short games were also reviewed in the running app with the shipped engine
and read move by move; the wording changes in this stage came from that reading.

### Tests

- `tests/unit/coach-voice.test.js` (43 tests): every rewrite with its input and
  output, idempotence, grading by label, sound moves never told "better was",
  hindsight only for errors, the second wording chosen by move number, sentences
  left untouched when the engine is the content, sentence splitting that does
  not break after "40.", the two-sentence bubble with nothing lost, headings for
  every label, and the language rules over a whole game (no engine vocabulary,
  at most 300 characters, the same text when asked again).
- 41 existing assertion lines that pinned bubble wording were updated to the spoken
  form; where a test is about the logic it now reads `reason`, which is unchanged.
- Browser, shipped engine (`tests/browser/coach-continuity.spec.js`): a nine-ply
  game is stepped through; every heading reads as a sentence, no bubble contains
  engine vocabulary, allowing mate in one reads "This allows Nf3#, checkmate on
  the spot. ... would have prevented it." The king-and-pawn workflow checks that
  the third sentence moved to Explain.

### Remaining limits (Stage 5 P0)

- The voice works on finished sentences with patterns. A new producer sentence
  that says "the engine prefers" in a new shape passes through unchanged; the
  whole-game test catches that only for shapes that occur in its game.
- Seen in the real-engine reading and left for Stage 5 P1 and Stage 6, because
  they are about what is selected, not how it is worded: a pin against a
  defended, less valuable piece can be chosen as the main point of a strong move
  (4...Qg5 in the test game is explained by a pin on d2 while the attack on g2
  is the point).
- "White captures Black's rook on d6." keeps colour names where "you" would be
  more natural.

## Stage 5 P1 - educational explanations

### Tests (`tests/unit/coach-teach.test.js`, 42 tests)

| Area | Positive | Negative |
| --- | --- | --- |
| Winning captures | undefended piece; defended piece taken by a cheaper one | even trade; defended pawn taken by a rook |
| Standing threat | piece en prise (both colors); mate in one; safe promotion | quiet position; player in check; loose pawn (Queen's Gambit); guarded promotion square |
| Threat status | piece moved away; defender added; king guards the promotion square | threat ignored; mate still there; capture by the attacked piece is an exchange |
| Created threat | new capture; new mate; pawn reaching the seventh rank | capture that was already possible; mate that was already possible; pawn two steps away |
| Kind of move | defensive, attacking, preventive, improving, quiet, each mirrored for Black; castling for both sides; forcing kinds in order | threat left standing is not defensive; no enemy piece could reach the square; square already guarded by a pawn |
| Answer to a check | block; king step; a block that also attacks | a capture available before the check is not a new threat |
| Teaching points | threat left standing and the move that met it; cost only on a change of class; mirror image for the other color | bubble never repeated; nothing after mate; no comparison on provisional evidence; same capture by another piece is not "stronger" |
| Pins and skewers | pin against a queen; against an undefended rook; pawn losing its advance or a capture | pin against a defended bishop behind a pawn; pawn pinned along its own file |
| Principles | one per common kind | none for a fallback |

The whole-game language test now also checks every teaching point (no engine
vocabulary, no repetition of the bubble or of another point).

### Real-engine reading

A 119-ply game from the comparison set and a 9-ply miniature were reviewed in
the running app and every teaching point was read. Corrections made from that
reading: loose pawns removed from threats; a capture by the attacked piece
treated as an exchange; threats "created" while answering a check limited to
the moved piece; promotion threats added; points that only restated the bubble
removed; "Why X was stronger" reserved for a met threat or won material;
principles shown for errors only; pins against defended lesser pieces dropped
(for example 4...Qg5 in the miniature, 8...dxc4 and 35.Qxf5 in the long game).

Browser (`tests/browser/coach-continuity.spec.js`, shipped engine): the
teaching points for 5.Nxf7 and 6.Rf1 of the miniature are read under Explain,
and none is shown after checkmate. Explain panel inspected at 1180 x 805.

### Remaining limits (Stage 5 P1)

- Threats are one exchange deep. "For free" means no recapture on that square;
  a deeper tactic can still make the capture bad, and the engine may judge a
  "threat left standing" as harmless.
- A positional threat (a plan, an invasion square, a pawn break) is not a
  threat here; only mate, material and promotion are.
- "Preventive" covers a pawn taking a square from a minor piece and an escape
  square for the king. Other prophylaxis is called quiet or improving.
- "Why it works" for a sound move is limited to an extra threat; a sound quiet
  move usually has no such point.

## Stage 5 P2 - adaptive coaching

### Tests (`tests/unit/coach-level.test.js`, 13 tests)

- Level from rating: the two boundaries on both sides; missing, non-numeric
  and impossible ratings give no level.
- Resolution: explicit choice over rating; the rating of the coached color;
  intermediate as the default; an unknown stored value is ignored; storage that
  throws does not break reading or saving.
- Glossary: nine terms found in real coach sentences; "doubles the rooks" is
  not doubled pawns; checkmate is not explained as a check; every meaning ends
  as a sentence within 170 characters.
- Same explanation at three levels: `selection`, `reason`, `facts`, the kind
  of move and the threat are equal; a beginner gets the principle and a term;
  the fallback loses its notation only for a beginner and only when it gives no
  reason; an advanced player gets the line, numbered correctly from either side
  and replayed legally, and loses nothing else; no line on provisional evidence.

### Browser (shipped engine)

`tests/browser/coach-continuity.spec.js`: the level is switched under Explain
through automatic, beginner, advanced and back; the bubble text is the same
for intermediate and advanced; the term box and the points change as designed;
the choice is stored and removed again. A game with ratings 950 and 2100 shows
"Auto: Beginner (rated 950)" for White, and the principle after a sound move
appears for the beginner and disappears at intermediate. Beginner view
inspected in the dark theme at 1180 x 805.

### Remaining limits (Stage 5 P2)

- The rating bands are one scale for all sites. A 1500 on one site is not a
  1500 on another; the explicit choice is the remedy.
- The level adapts the guided review. The coach dialog, the endgame review and
  practice drills use the intermediate wording.
- The glossary explains one word per move and knows 24 words.

## Stage 9 - performance and reliability

Every figure below was measured on this machine (Apple M1, 8 cores, Chromium
156 headless, Node 26). Scripts: `scripts/explanation-timing.mjs`,
`scripts/review-timing.mjs`, `scripts/perf-measure.mjs`,
`scripts/review-stability.mjs`.

### Explanations

More than half the time of an explanation went into copying a board by
replaying the whole game. `copyChess` in `src/chess.js` now copies the board
directly, checks the copy against the original, and falls back to the replay
if they differ. `positionChess` keeps a checkpoint every 16 plies.

| 480 moves of the five comparison games | Before | After |
| --- | --- | --- |
| Total | 24.2 s | 10.3 s |
| Mean per move | 50.4 ms | 21.4 ms |
| 95th percentile | 107.1 ms | 60.3 ms |
| Slowest move | 183.2 ms | 93.8 ms |

Both columns were measured in one session under the same conditions. The Stage
10 correction cycle then added the reading of calculated lines, which costs
about 2.5 ms per move: 11.5 s in total, 23.9 ms on average, 71.1 ms at the 95th
percentile, 146.1 ms for the slowest move. The 480
explanations are byte-identical before and after the Stage 9 change (reason, facts, lines,
alternatives, warnings; SHA-256 prefix `97c0fab0ac1a1ec1`).
`tests/unit/board-copy.test.js` (9 tests) checks the copy on real games,
castling rights, en passant, repetition and the fifty-move counter.

### Download size (production build)

| | Baseline `af3368f` | Stage 8 | Now |
| --- | --- | --- | --- |
| Main script | 598.4 kB (195.3 kB gzip) | 744.9 kB (243.6 kB) | 719.9 kB (235.6 kB) after Stage 9; 725.3 kB (237.2 kB) after Stage 10 |
| Style sheet | 126.0 kB (23.5 kB) | 134.0 kB (24.6 kB) | 134.0 kB (24.6 kB) |

- The coaching code of Stages 3 to 8 added 146.5 kB to the main script (48.3 kB
  gzip). The saved-report page and the player profile now load on demand
  (25.4 kB, 8.7 kB gzip), which takes 25.0 kB back.
- The 3D homepage module (1,096 kB, 311.8 kB gzip) was requested on every
  route, because `HomePage.jsx` warmed it when the module was imported. It is
  now warmed only when the homepage is the first screen. This defect predates
  the master goal; the product test that checks it failed on the baseline and
  passes now.

| Production build, local server, cold | Requests | Transferred | First contentful paint |
| --- | --- | --- | --- |
| `/` (homepage with 3D scene) | 22 | 890 kB | 468 ms |
| `/sample` (review screen) | 31 | 363 kB | 344 ms |

There is no network delay in these figures.

### Engine

| | Measured |
| --- | --- |
| Engine start (worker created to `readyok`) | 103 ms cold, 99 ms warm |
| Search speed in the browser | 783,000 nodes per second, one thread |
| Start position to depth 16 | 187 ms of a 1,100 ms limit |
| Review of a 99-ply game, default quality, production build | 54.3 s (549 ms per ply) |
| Workers used by that review | 1, for all 145 searches, never restarted |
| Five comparison games in the Node harness, 480 plies | 394.8 s (823 ms per ply; slowest game 1,258 ms per ply) |
| Share of review time spent verifying moves | 74% |
| Cost of review policy 5 against policy 4 | +1.8% (387.7 s to 394.8 s) |
| Quick / Deeper quality | 119 ms / 3,122 ms per ply |

The engine is created on the first search, not on page load. One worker is
shared by live analysis, variation review, game review and batch review; the
coordinator gives it to the highest of those and Web Locks keep a second tab
from starting another.

**Stopping and resuming** (Deeper quality, stopped after 4 moves): `stop()`
returns in 0.1 ms and marks the review paused; no search was started after it;
resuming continued the same generation, left earlier records unchanged, and
searched no position that had already been reviewed. Two more moves were
reviewed 1.07 s after the resume.

**Memory** (production build, JS heap after a forced collection): 5.1 MB on
the homepage, 9.4 MB after reviewing the 99-ply game, 11.3 MB after stepping
through every move. The engine's hash table is fixed at 24 MB.

### Stepping through a game

Arrow-right through all 99 plies of a reviewed game in guided review, timed
from the key press to the second animation frame after it (about 33 ms is the
floor of this method):

| | Production build |
| --- | --- |
| Median | 33.4 ms |
| Mean | 42.7 ms |
| 95th percentile | 82.7 ms |
| Slowest step | 117.3 ms |
| Tasks over 50 ms | 13 of 99 steps, longest 115 ms |

The slow steps are moves with an expensive explanation. They are not cached
ahead of time; see the limits below.

### Importing

Parsing the 37 real games of the validation set (2,449 plies) takes 190 ms in
total, 5.1 ms per game on average, 29.0 ms for the slowest. A 406-ply game
parses in 45 ms.

### The same review on a busy machine

Review searches are limited by time, so a slower or busier machine reaches
less depth. The 99-ply game was reviewed twice on an idle machine and twice
with a busy loop on every one of the 8 cores:

| | Idle | Every core busy |
| --- | --- | --- |
| Review time | 52 s, 52 s | 66 s, 73 s |
| Searches stopped by their time limit | 5 | 10 |
| Same label as the first idle run | 99 of 99 | 97 of 99 |
| Same serious-error verdict | 99 of 99 | 99 of 99 |
| Same first engine move | 99 of 99 | 98 of 99 |
| Accuracy, White / Black | 90.79 / 98.48 | 90.37 / 98.37 and 90.34 / 98.37 |

The two changed labels were Inaccuracy to Good and Best to Great. This
reproduces the earlier observation that a review under load can differ, and
puts a size on it: 2% of labels, none of them a serious error. Two runs under
the same conditions were identical in both cases.

### Accessibility and keyboard

- The teaching points, the coach-level selector, the exercise card and the
  practice list pass the automated WCAG A/AA checks (axe) in the light and the
  dark theme (`tests/browser/retry-practice.spec.js`).
- The exercise can be started, a hint requested, the answer requested and the
  review resumed from the keyboard alone (same spec).
- The checks found two defects in code from before this work, both the same
  rule (WCAG 2.5.3, the visible text must be part of the spoken name):
  - the "explore this line" buttons, fixed in `MiddlegameDetails.jsx`;
  - every piece move in the move list. The button showed a figurine and "f3"
    while its name said "Nf3". The text of the move is now its letters and CSS
    draws the figurine over the piece letter, so the two agree and a copied
    move reads "Nf3". The move list passes the automated check in both themes.
- **Phone.** On a 390-pixel screen the coach card, the exercise and the
  practice list fit without sideways scrolling. The test found a defect in the
  Stage 7 exercise: a phone shows the board and the review as two tabs, and
  starting an exercise switched to the board while its question, hints and
  buttons stayed on the review tab. The exercise card now appears under the
  board on a phone and in the expanded board view.

### Browser suites against the baseline commit

Each suite was run on the baseline commit `af3368f` in a separate checkout and
compared test by test.

| Suite | Baseline | Now | Passed at baseline, failing now |
| --- | --- | --- | --- |
| Default (`playwright.config.js`) | 8 of 94 | 42 of 113 | 0 |
| Product (`playwright.product.config.js`) | 13 of 27 | 17 of 27 | 0 |
| Coaching (`playwright.explanations.config.js`) | not run as a whole | 23 of 36 | 0 of the 4 that passed in the default run |
| Engine (`playwright.engine.config.js`) | 5 of 18 | 5 of 18 | 0 |
| Production (`playwright.production.config.js`) | 0 of 3 | 1 of 3 | 0 |
| Offline (`playwright.product-production.config.js`) | 0 of 1 | 1 of 2 (the new test passes, the old one does not) | 0 |

The "Now" column is the final run at the end of Stage 10, after both shared
helpers and the new tests.

- The default and product suites were already failing before the master goal.
  The redesign removed the header, and with it the "Import game" button, from
  the review screen; 60 of the 86 baseline failures of the default suite waited
  for that button.
- One regression came from this work: `phase4-review.spec.js` F03 listed the
  exact searches of a review, and review policy 5 adds a short probe. The
  expectation was updated; the test passes.
- A shared helper (`openImport` in `tests/browser/helpers.js`) opens the import
  dialog the way the redesigned interface does. In the first run with it, 14
  tests of the default suite and 2 of the product suite passed again; a third
  product test passes because of the 3D-module fix.
- The 19 coaching workflows added in Stages 3 to 9 pass (6 endgame, 5
  continuity and level, 7 exercise and practice, 1 restore after a reload),
  and so does the offline test on the production build.
- A second shared helper (`reviewed`) covers the 27 places where older tests
  wait for the "Reviewed" button. The button still exists, but only on the
  review overview, while the old import helper goes straight to guided review.
  With it the product suite is at 17 of 27 and the production suite at 1 of 3:
  the production test that reviews a game and runs the automated accessibility
  check on the compiled build passes.

### Restore, offline and the production build

The older tests for these behaviours assert controls the redesign removed, so
two tests were written against the interface as it is now.

- `tests/browser/reliability.spec.js`: a game is imported and reviewed, the
  second move is opened in guided review, and the page is reloaded. The same
  move is selected, the coach card has the same heading and text, the address
  is unchanged, no engine worker is created, and the saved review has the same
  identity, timestamps of creation and completion, and labels.
- `tests/product-production/offline-coach.spec.js`, on the production build
  with its service worker: a reviewed game is reloaded with the network off and
  shows the same coaching without starting the engine; an exercise is then
  started and solved offline, which starts the engine from the offline cache.
- On the production build: it loads, a game is imported through the interface,
  a full review runs on the shipped engine in one worker, and the whole game is
  stepped through (`scripts/perf-measure.mjs` against `vite preview`).
- Already passing in the product suite, on both commits: a ten-game batch
  pauses, restores after a reload and reuses its checkpoints; foreground
  analysis preempts batch work; cancelling a batch keeps processed results;
  saved evidence from an older policy is kept but never used; the IndexedDB
  upgrade keeps existing records; a second tab cannot start a second engine job.
- Still failing: 71 tests of the default suite, 10 of the product suite, 13
  of the coaching suite, 13 of the engine suite, 2 production tests and the old
  offline test. They assert flows or elements that the redesign
  removed (importing on top of an open review, a "Reviewed" button, the "Show
  why" button). They need rewriting against the new interface, not a selector
  change, and were left as they are.

### Remaining limits (Stage 9)

- 13 of 99 steps through a game take longer than 50 ms (longest 115 ms),
  because the explanation of the move is computed when the move is selected.
  Computing explanations ahead of time in idle periods would remove this; it
  was not done.
- Review results depend on how deep the searches get in their time limit. On
  a machine with every core busy, 2 of 99 labels changed. A fixed node budget
  would make a review identical on every machine, at the price of a review time
  that grows on slow devices; that is a policy change and was not made.
- Frame rate of the 3D homepage scene was not measured: the headless browser
  renders it in software, so a figure from here would not describe a real
  device. The existing product tests confirm that the scene stops when it is
  off screen, is replaced by a static board under reduced motion and survives
  a WebGL failure.
- The older browser tests are stale against the redesigned interface (see
  above): 97 across the default, product, engine, production and offline suites
  still fail, none of which passed at baseline. The features they covered are
  exercised by the unit tests, by the tests that do pass and by the two new
  tests above; a failed import from a provider, the local library dialog and
  the phone layout of the older panels have no passing browser test.
- Firefox and WebKit run only the coaching workflows (see below); the rest of
  the interface was not run there, because its older tests are stale.

### Firefox and WebKit

`playwright.coach-crossbrowser.config.js` runs the 19 coaching workflows of
`retry-practice`, `reliability`, `endgame-coach` and `coach-continuity` in
Firefox and in WebKit, with the shipped engine: 19 of 19 pass in each. In the
first run two WebKit tests failed on the keyboard steps: Safari moves to
buttons with Option+Tab unless full keyboard access is turned on. The test now
uses that key in WebKit; the product was not changed.
- The evaluation chart was not timed on its own.
- Timings are from one machine and a local server.

## Stage 10 - final benchmark and quality assurance

Method, figures, the ranked list of defects and the limits are in
`FINAL_BENCHMARK_REPORT.md`. In short:

| | Result |
| --- | --- |
| Curated set, 64 positions with independent ground truth: label | 63 of 63 scored |
| Curated set: recommended move | 27 of 27 |
| Curated set: expected words in the explanation | 22 of 33 before the correction cycle, 28 of 33 after |
| Held-out games, 707 moves: reference errors labelled as serious errors | 40 of 42 |
| Held-out games: reference-sound moves not flagged | 480 of 489 |
| Held-out games: recommended move for an error | 40 of 41 |
| Defects found by reading the explanations | 10 fixed with regression tests, 8 documented |

### Regression after the correction cycle

- 974 unit tests pass (`tests/unit/benchmark-corrections.test.js` adds 14, one
  or more for each fixed defect); lint and the production build are clean.
- The coach's main sentence changed on 50 of 1,187 recorded real-game moves and
  teaching points on another 36; the changed sentences were read.
- Labels: one curated label changed (a checkmating move, Excellent to Best). On
  the held-out games 706 of 707 labels are the same as in the Stage 6 run of
  the same games.
- Browser suites: the table under Stage 9 is this final run. No test that
  passed on the baseline commit fails.

### Remaining limits (Stage 10)

The eight open items of `FINAL_BENCHMARK_REPORT.md`, section 5, and the limits
of the benchmark itself in its section 7.

## Stage 8 - player intelligence

### Tests (`tests/unit/player-profile.test.js`, 19 tests)

Games built by hand, so each count can be checked against the fixture.

| Area | Checked |
| --- | --- |
| Pattern of one error | threat left standing against a piece put en prise; missed and allowed mates; free material not taken; the three phase fallbacks; a Miss; every pattern has a name and advice |
| Clocks | hours, minutes, seconds, tenths; unreadable values give nothing |
| Counts | decisions, moves and serious errors per phase |
| Patterns | three occurrences in three games recur and carry their positions; two occurrences, or four in one game, do not |
| Small samples | two games: the note, every figure marked not reliable, no strengths, no priorities, no trend; five games: enough; no games: an empty profile |
| Groups | by color, time control and opening with sample sizes; a game without an identified opening is left out of the opening table |
| Conversion and defence | counted only in games where the position was clearly won or lost; unknown results excluded; a reliable 75% conversion becomes a strength |
| Trend | improving, steady and declining from dated games; undated games give none |
| Time | time trouble and errors in it from clock comments; nothing claimed without clocks |
| Exclusions | provisional errors and the opponent's moves |
| Rendering | the panel with a recurring pattern, its three positions and the practice button; the small-sample wording; nothing without a reviewed game |

The panel was also rendered with the app's styles and inspected at 1180 px.

### Remaining limits (Stage 8)

- The profile is part of a saved player report, which is made from a batch of
  imported games. It has unit tests and a rendered-markup test; there is no
  end-to-end browser test with a real reviewed batch.
- Patterns are one exchange deep and one per error. A deeper tactic is counted
  under its phase.
- Opening figures use the opening name found at import; games without one are
  not grouped.
- With five to ten games most figures stay marked as small samples. That is
  intended.
- The trend compares two halves; it does not test for significance.

## Stage 7 - interactive learning

### Unit tests (`tests/unit/exercises.test.js`, 21 tests)

| Area | Positive | Negative |
| --- | --- | --- |
| Exercise from a record | position, game move, engine move and legal line; mirrored for Black; a missed mate in one | sound move; loss of 3 points or less; provisional evidence; engine move equal to the game move; another review's record; missing game |
| Kinds | defence, tactics, positional play, endgame | |
| Hints | three steps ending with the square; a mate is named as a mate | the first two hints never name the square or the move |
| Verdict | engine move; any checkmate; loss up to 1 (solved); loss up to 3 (sound) | game move; move still being checked; failed or provisional live review; an improvement that is not enough; a move that is no better |
| Saved practice | new exercises due at once; clean solve up a box; top box; due list in order; attempts and improvement | progress never overwritten by a new review; solve with a hint or second try stays; failure or shown answer back to the first box; nothing due before its day; damaged or foreign store entries dropped; blocked storage; bounded at 300 |
| Session | weakest kind first, then longest waiting | solved exercises not yet due are left out |

`withoutAnswer` (in `tests/unit/coach-voice.test.js`): sentences naming the
better move are removed from an attempt's review; what the attempt does wrong
stays.

### Browser, shipped engine (`tests/browser/retry-practice.spec.js`, 4 workflows)

1. A reviewed blunder is tried again: the exact position is restored and no
   coaching mark is on the board; a hint appears; the game move is recognised
   without leaving the position; a second bad move is judged from its live
   review, which neither names nor draws the better move; the knight stepping
   away is accepted; the attempt is saved with three tries and one hint; back
   in the review the label of the move is what it was.
2. "Show the answer" plays the engine line and sends the exercise back to the
   first box; the practice list in the coach dialog starts it again.
3. A saved exercise from a game that is not loaded opens as a position and
   accepts its stored solution.
4. A practice session runs two due exercises in a row and moves each up a box.

Retry card, verdict and practice list inspected at 1180 x 805.

### Remaining limits (Stage 7)

- An attempt other than the engine move needs a live engine review, which takes
  a second or two; a provisional live review gives no verdict.
- An exercise opened from another game replaces the open game with the
  position; the earlier game has to be reopened from the library.
- Exercises are saved for the coached side of each finished review. They live
  in this browser only and are not part of the review export.
- Kinds come from the engine move alone; there is no separate "conversion"
  kind beyond endgame.

## Stage 6 - accuracy and classification

The methodology, the baseline tables and each change with its evidence are in
`CLASSIFICATION.md`. Summary of what was measured:

### P0: audit and baseline

- Baseline: five comparison games (480 moves), shipped engine, real review
  session, two runs at commit `f921ed3` (`stage6-baseline`). Labels: 480 of 480
  equal between the runs; accuracy equal to two decimals; no search below depth
  12; no provisional verdict.
- `tests/unit/classification-baseline.test.js` (50 tests) pins the classifier
  as a table: the winning-chance scale, every threshold on both sides and for
  both colors, Forced, Book, Great, both kinds of Miss, provisional evidence,
  decided positions, and classifier 3 beside classifier 4 for a move that
  allows a forced mate.
- `scripts/classification-audit.mjs` reports run agreement, depth, agreement
  with the transcribed reference labels, allowed mates, decided positions,
  special labels, and what the working-tree classifier makes of stored
  evidence.

### P1: changes, each against the baseline

| Change | Baseline evidence | Independent check |
| --- | --- | --- |
| Allowed forced mate is at least a Mistake (Blunder from -700 cp) | 72...Qe6 at -827 was Good; 40.Nf3 at -638 in the Stage 5 finding was an Inaccuracy | bands of lila's mate-created rule |
| Mate in one not played is a Miss | 5 moves were Excellent | reference marks the 2 it shows as Miss |
| Obvious capture is not Great | 6 of 9 Great moves | reference marks the 2 it shows as Best |
| Gap accepted within the measured search noise | 13 of 50 gap searches discarded | 14...Qb4+: official Stockfish 19 gap 24.1, reference Great |
| Only-move probe | no Best move could be Great without an opponent error | 31.Nh2 gap 21.2 and 20...Qd7 gap 15.4 with the official Stockfish 19; third candidate correctly stays Best |

Fresh review with the new versions (`stage6-classifier4`): the 13 predicted
label changes and the 2 probe results, 15 of 480; accuracy unchanged; review
time +1.8%. Agreement with the 51 reference labels: 29 to 35 equal; serious in
the reference only 10 to 8; serious in Linea only 0 in both.

Disputed moves were searched with the official Stockfish 19 binary (full
network, 8 million nodes, depth 23 to 45): of the 10 moves the reference alone
calls serious, 7 are not serious by the deeper search, 1 is a depth limit of
the review (12...Nge7) and 2 were mates in one, now labelled.

The coach explains the new labels: a mate in one already had its sentence; a
longer forced mate now has one (`allows-forced-mate`, tested for both colors
with its negatives in `tests/unit/explanation-selection.test.js`).

### P2: calibration

Held-out evaluation split of the frozen validation set, 10 games and 707 moves
from players rated about 200 to 3100, reviewed once with the new versions
(`stage6-eval`): no search below depth 12; 3 provisional verdicts; accuracy
against the published Chess.com accuracy on 20 sides: signed -0.29, mean
absolute 5.32, median 2.70, correlation 0.73; the game estimate predicts the
result better than the PGN rating alone (Brier 0.153 against 0.292, 14 sides).
Nothing was fitted to these numbers. Tables in `CLASSIFICATION.md`, section 7.

Across search depths (five comparison games, against the default quality):
the exact label is the same for 67% of moves at Quick (depth 12) and 80% at
Deeper (median depth 20); whether a move is a serious error is the same for
98% at both; accuracy per side differs by 1.22 and 0.64 points on average.

False positives and false negatives can only be counted where a reference
exists: on the 51 labelled moves of the comparison set, serious errors found
by both 20, by the reference only 8 (7 of the original 10 refuted by the deeper
search, 1 a depth limit), by Linea only 0.

### Remaining limits (Stage 6)

- Five games by players rated near 1200 and 51 reference labels are a small
  sample. The figures describe agreement there.
- A mate-in-one Miss has a loss of zero, so the "mistakes only" stepping of the
  guided review, which follows the loss, does not stop at it.
- Depth-limited under-calls remain (12...Nge7).

## Stage 3 P2 - advanced endgame coaching

### Fortress against Syzygy

Exploration (python-chess, KQvKP): with a rook or bishop pawn on the seventh,
its king beside it on the last two ranks and the queen to move, every position
is a draw once the queen's king is six or more squares from the promotion
square; at five squares 4 to 76 positions per king square are wins, and with
the king in front of a rook pawn about a quarter are wins. The shipped
definition uses the exact domain.

| Rule | Claims | Refuted |
| --- | --- | --- |
| Queen against a rook or bishop pawn on the seventh (both colors, files a, c, f, h) | 13,554 | 0 |

151 of these positions are in the regression fixture.

### Scenario tests (`tests/unit/endgame-review.test.js`)

| Area | Positive cases | Negative cases |
| --- | --- | --- |
| Engine outlook | winning/level/losing by side; win to level, win to loss, level to loss; fallback text; only holding move; only move that keeps the advantage | same class, shallow or provisional evaluation, small gap |
| Fortress | pawn side keeps the set-up; queen side has no win | knight pawn, king in front of a rook pawn, king too close, defender king too far forward, wrong side to move, pawn not on the seventh |
| Comparison table | proven results, race order and pawn progress, lone-king room, third-person wording | sound move, unreliable engine line, rows where the engine move is not better |
| Routes | king march, both race paths, passed-pawn path, triangulation, bridge | no arrows on another position |
| Categories and report | theme mapping; thrown win with a proven exercise; recurring theme; highlights | single error is not a weakness; other player; short endgame; foreign generation |
| Practice links | second error of the same kind links to the first | other player, single occurrence |
| Third person | eight endgame scenarios read without a broken pronoun when the coach addresses the other player | |

### Random testing

2,410 random endgame positions (seed 13): 0 exceptions. One wording defect was
found this way and fixed: "the engine had you clearly ahead" became "had they"
when the coach addressed the other player.

### Browser

`tests/browser/endgame-coach.spec.js`: 6 workflows with the shipped engine,
including the comparison table, the two race arrows and the endgame review in
the Analysis tools dialog with its "try again" navigation. Explain panel and
coach dialog inspected at 1180 x 805.

### Remaining inaccuracies and limits (P2)

- The outlook thresholds are a presentation choice (75 / 25 percent), not a
  chess result; the text always attributes them to the engine.
- Only three fortress types are recognised; blocked-pawn fortresses and
  opposite-bishop fortresses are not.
- "Try again" opens the position before the mistake; checking the user's
  attempt is Stage 7.
- Recurring weaknesses are per game; across games is Stage 8.

### Remaining inaccuracies and limits (P0)

- Pawn endings with two or more pawns have no exact results.
- A long drawn or lost king-and-pawn ending repeats its verdict on each move.
- `outruns` considers only the pawn and the chasing king; it is used only in
  pawns-only positions and worded as "if the pawn runs on its own".
- "The game is now an endgame" uses Linea's material threshold (26 points).
