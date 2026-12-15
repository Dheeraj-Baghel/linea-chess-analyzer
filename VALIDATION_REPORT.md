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

### Remaining inaccuracies and limits (P0)

- Pawn endings with two or more pawns have no exact results.
- A long drawn or lost king-and-pawn ending repeats its verdict on each move.
- `outruns` considers only the pawn and the chasing king; it is used only in
  pawns-only positions and worded as "if the pawn runs on its own".
- "The game is now an endgame" uses Linea's material threshold (26 points).
