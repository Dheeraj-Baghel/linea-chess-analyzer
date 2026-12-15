# Coaching architecture

How Linea turns a reviewed move into a coach explanation. Keep this file in
step with the code; `PROJECT_PROGRESS.md` records what changed and when.

## Data flow

1. **Review** (`src/reviewSession.js`, `src/engineCoordinator.js`, `src/engine.js`)
   runs Stockfish in a worker and stores one record per move: the evaluation
   before and after, optional rechecks, the classification and provenance
   (generation id, game signature, ply, move).
2. **Explanation** (`src/moveMeaning.js`, called through `moveExplanation` in
   `src/review.js`) is a pure function of the move, its record and the game
   context. It never starts a search and never changes a classification.
3. **Presentation**: `src/ReviewWorkspacePanel.jsx` shows `explanation.body` in
   the coach bubble, the topic line, and the Explain section
   (`src/MiddlegameDetails.jsx`, `src/OpeningDetails.jsx`,
   `src/ExplanationPlayback.jsx`). `src/explanationVisuals.js` turns the selected
   fact into board marks and arrows.

## Evidence gate (`moveMeaning.js`)

Before anything is explained the move and its record must pass:

- The move replays legally from the recorded position and reaches the recorded
  position after it; color and UCI match the record's provenance.
- Evaluations belong to this exact position (FEN, generation, history).
- Engine lines are replayed move by move (`replayEvidenceLine`). A line with one
  illegal move is rejected as a whole.
- `provisional` records, shallow searches (depth below 12 without an exact
  result) and book moves do not feed tactical or comparative explanations.

## Fact producers

Each producer returns a fact `{ kind, text, squares, level, source, evidence }`
or nothing.

| Module | Scope | Evidence it requires |
| --- | --- | --- |
| `moveMeaning.js` (observable facts) | checkmate, stalemate, draws by rule, only legal move, promotion, castling, capture, check | the rules, on the actual board and history |
| `moveEffects.js` | development, central control, opened or blocked lines | legal destinations before and after |
| `coachIdeas.js`, `coachPatterns.js` | new attacks and defences, pins, skewers, discovered attacks, structure costs | legal captures on the board |
| `coachContinuations.js`, `tacticalCombinations.js`, `threatDetection.js`, `mistakeAnalysis.js`, `moveComparison.js` | trades, deflection, overload, trapped pieces, ignored threats, allowed captures and mates | the replayed engine line plus a re-test of the same reply on the alternative board |
| `openingCoach.js`, `openingPlans.js` | opening identity and plans | position match against the local opening book |
| `positionalCoach.js`, `middlegamePlans.js` | outposts, files, pawn breaks, plans, exchanges (middlegame only) | board structure plus the replayed line |
| `endgameCoach.js`, `pawnEndings.js`, `kpk.js` | endgames (26 material points or fewer) | see below |

Tactical producers (`middlegameIdea`) run in the middlegame and the endgame.
Positional and plan producers run only in the middlegame.

## Endgame coaching

Three evidence tiers, carried on each fact as `tier`:

- **proven** (`source: endgame-proof`): a rule of chess, a mate in one on the
  board, the solved king-and-pawn table, or king and queen / king and rook
  against a lone king. Only this tier may say "throws away the win" or "turns a
  draw into a loss". The one exception is a stalemate that follows an engine
  mate score whose stored line replays to checkmate.
- **calculated** (`source: legal-calculation`): counted by replaying legal
  moves: pawn runs, races, promotion safety, table verdicts that do not change
  the result.
- **observed** (`source: board-rules`): a feature of the position after a move
  the engine did not mark as an error.

### Exact results (`kpk.js`, `provenResult`)

- King and pawn against king is solved by retrograde analysis the first time it
  is needed (about 85 ms) and kept in memory: 2 x 64 x 64 x 24 entries, pawn
  normalised to White on files a-d. Each entry stores the number of plies to a
  safe promotion, or 0 for a draw. Promotion to a queen or rook counts as a win
  only if the piece cannot be taken and the defender is not stalemated.
- King and queen or king and rook against a lone king: a win unless the lone
  king, to move, can take the piece (stalemate and mate are checked first).
- A win is not reported when the fifty-move counter leaves too little room, and
  nothing is reported when a threefold or fifty-move claim is available.
- Validation: all 2,197,832 valid positions of these three endings agree with
  Syzygy (see `VALIDATION_REPORT.md`).

### Detection rules

| Topic | Rule | Guard against a false claim |
| --- | --- | --- |
| Stalemate | the move leaves no legal reply and no check | "throws away the win" needs a mate in one, an exact winning move, or a replayed engine mate |
| Outcome change | compare the exact result of every legal move | only where every legal move has an exact result |
| Opposition (table) | kings one square apart on a file or rank, or three or five apart (distant) | the table result must be worse if the same side had to move instead |
| Opposition (more pawns) | as above, pawns only, opponent can move only the king | the engine line must show the gain (king advances, or distant becomes direct) |
| Key squares | standard key squares, rook pawns use b7/b8 or g7/g8 | the table confirms the result |
| Sixth-rank rule | king in front of its pawn on the sixth, pawn on the fifth, not a rook pawn | table win with either side to move |
| Rook pawn | defender reaches the corner, or shuts the attacking king in | table draw |
| Square of the pawn | the pawn runs and the king chases with legal moves (`outruns`) | pawns-only positions; compared with the king's previous square |
| Pawn race | each side pushes its fastest pawn that the enemy king cannot catch | reports who promotes first, with check or control of the other promotion square; never the game result |
| Promotion | safety of the new piece; underpromotion purpose | stalemate avoidance and insufficient material are rules; a knight check is credited only when it is the engine's first choice |
| Promotion timing | the engine preferred a safe promotion that was available | the played line's reply is re-tested to see whether the chance is gone |
| Passed pawns | no enemy pawn ahead on the same or adjacent files | early pushes are ignored; a pawn that can be taken for free is ignored |
| Blockade | a piece on the square in front of an enemy passed pawn | the blockader must not be capturable (kings excepted) |
| King activity | protects a passed pawn, attacks an undefended pawn, marches to a pawn, centralises | a march needs the engine line to arrive; centralising needs queens off |
| Into the endgame | a settled capture takes material from above 26 to 26 or below | states material balance and passed pawns only |

## Selecting the explanation

`moveMeaning` picks one primary fact:

1. A proven endgame fact (it explains a stalemate or drawn-material rule better
   than the bare rule).
2. A terminal rule: checkmate, stalemate, automatic draws.
3. For errors: a concrete sequence, a fork comparison, a tactical cause
   (ignored threat, allowed capture or mate), the same-root immediate
   comparison, then a positional or calculated endgame cause, then a candidate
   difference.
4. For sound moves: a fixed order of tactical facts, then calculated endgame
   facts, opening plans, positional facts, observed endgame facts, plain
   observations.
5. Fallback sentences that name the engine's preferred move without giving a
   reason.

`selection.causalComparison` is true only when the primary fact is a verified
cause of the error.

## Confidence and fallback

- Unreliable evidence removes facts; it never softens them into guesses.
- If no cause is established the bubble says so ("The engine prefers X here.
  Compare the two continuations...").
- The coach addresses the imported player. When the move belongs to the other
  side, "you/your" becomes "they/their".

## Known unsupported scenarios

- Pawn endings with more than one pawn: no exact results; races, the square and
  opposition are counted only under the guards above.
- Diagonal opposition, triangulation, corresponding squares, fortresses.
- Rook, minor-piece and queen endings beyond passed pawns, blockades, king
  activity and general tactics (Stage 3 P1).
- Results that depend on the fifty-move rule beyond the simple counter check.

## Tablebase decision (Stage 3 P0)

Measured on 16 December 2026 from the public Syzygy WDL listing: all 3-piece
tables total 0.01 MB, all 4-piece tables 1.25 MB, all 5-piece tables 395 MB.

- A remote tablebase service is ruled out: it would send positions off the
  device and break offline review.
- Shipping 5-piece tables is ruled out by size.
- 3-piece endings are covered locally and exactly without any table file.
- 4-piece endings (pawn against pawn, queen or rook against pawn, bishop or
  knight with pawn) would be valuable. Using the Syzygy files needs a prober
  port; generating Linea's own lazy-loaded result files needs a size experiment.
  This is evaluated in Stage 3 P1 and recorded in `PROJECT_PROGRESS.md`.
