> **Historical document.** This describes the earlier review system, which was removed on the
> `rebuild-game-review` branch in December 2026. It is not current behaviour. The old code is
> in Git at `fa968bc` and on `backup/game-review-hosted`. The new review is described in
> `src/review/README.md`.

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
| `endgameCoach.js`, `endgameFacts.js`, `pawnEndings.js`, `kpk.js` | endgames (26 material points or fewer): exact results, pawns, kings | see below |
| `pawnTechnique.js` | triangulation, spare moves, breakthroughs, connected and outside passed pawns | the replayed engine line, or the board |
| `rookEndings.js`, `rookCoach.js` | Lucena, bridge, Philidor; rook behind the pawn, cut-off, seventh rank, checking distance | tablebase-checked definitions; board geometry |
| `minorEndings.js`, `minorCoach.js` | wrong-colored bishop; bishop colors, blockades, fixed pawns; stopping a passed pawn | tablebase-checked definition; square colors and legal moves |
| `heavyCoach.js` | perpetual check, check shelter, promotion threats, simplification, mating nets | replayed lines, legal-move counts |
| `fortress.js` | queen against a rook or bishop pawn on the seventh | tablebase-checked definition |
| `endgameOutlook.js` | the engine's view (winning, level, losing), changes of class, the engine's only good move | reliable evaluations; always worded as the engine's view |
| `endgameContrast.js` | played move against the engine's move, measured on both boards | exact results, race order, king distance, pawn progress, king room, checks |
| `endgameReport.js`, `EndgameReview.jsx` | per-game endgame summary, error themes, positions to try again | the accepted records and their explanations |

Tactical producers (`middlegameIdea`), exchanges and multi-move plans
(`middlegamePlans.js`) run in the middlegame and the endgame. The positional
producer runs in the middlegame; in endgames its piece-placement facts are
reused for knights, bishops and rooks at the lowest priority.

## Endgame coaching

Four evidence tiers, carried on each fact as `tier`:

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
- **engine** (`source: engine-evaluation`): what the engine's evaluation did.
  Used only as a last resort and always worded as the engine's view ("the
  engine rated your position as clearly better"), never as a result.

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

### Specialised endgames (Stage 3 P1)

**Tablebase-checked definitions.** A named position is a predicate over the
board. `scripts/endgame-claims.mjs` enumerates every position that satisfies
it and `scripts/syzygy-check.py` compares the claimed result with Syzygy. A
definition ships only at 0 refutations; each refinement below came from that
check.

| Definition | Conditions | Claim |
| --- | --- | --- |
| `lucena` | K+R+P v K+R; pawn one step from promotion, not a rook pawn; own king on the promotion square; own rook on a file between pawn and enemy king, no further up the board than its fifth rank; enemy king at least two files from the pawn and, if exactly two, on the long side; rook not next to the enemy king nor on a line with the enemy rook; no check | attacker wins (either side to move) |
| `bridgeMove` | Lucena with the attacker to move; the rook steps four ranks up its file to a square that is not attacked | still a win |
| `philidor` | K+R+P v K+R with the attacker to move; pawn on its fourth or fifth rank; attacking king no further forward than the pawn; defending king on the pawn's file, in front; defending rook on the attacker's sixth rank and not attacked; attacking rook not on the seventh or eighth | draw |
| `philidorChecks` | as above but pawn on the sixth, attacking king still behind it, defending king on the promotion square, defending rook on the attacker's first or second rank and not attacked | draw |
| `wrongBishop` | K+B+rook pawn v K; the bishop does not control the promotion square; the defending king is on that corner or next to it | draw |

For an error, a named position describes the engine's preferred move and is
tier `calculated`: it never proves what the played move cost.

**Pawn technique** (`pawnTechnique.js`) reads the played line for a sound move
and the engine's line for an error:

- Triangulation: five king moves, the mover's king returns to its square by a
  three-square route, the other king steps out and back, and the piece
  placement is identical with the other side to move.
- Spare move: before the pawn move the mover faced the opposition; after it the
  opponent has only king moves; the line shows the king advancing.
- Breakthrough: a pawn offers itself to an enemy pawn; after one or two pawn
  captures another pawn of the mover is passed and cannot be taken at once.
- Zugzwang and corresponding squares are named only in the solved ending, where
  the table shows a reciprocal zugzwang that is not the direct opposition.

**Rook activity** (`rookCoach.js`): rook behind a passed pawn (same file,
nothing between); cut-off (the rook controls every square of a file between the
enemy king and the mover's passed pawn, which has left its starting square);
seventh rank (pawns attacked there, or the king held on the back rank);
checking distance (three or more squares, so the king cannot attack the rook as
it steps away); a check from too close (the engine line's king move attacks the
unprotected rook). A rook that can be taken for free is never praised.

**Bishops and knights** (`minorCoach.js`): one bishop each and nothing else
defines a bishop ending. Facts are square colors: opposite or same colors after
a capture, a blockade on a color the enemy bishop cannot reach, an attack on a
pawn that is blocked on the bishop's color, a pawn stepping off the enemy
bishop's color. `stopsPawn`: a knight, bishop or rook newly controls the square
in front of an advanced passed pawn, verified by pushing the pawn and capturing.

**Queens and conversion** (`heavyCoach.js`): perpetual check needs a drawn
evaluation, a check on every move of the checking side and a repeated position
in the stored line (or against the game history). Promotion threats count the
legal replies after which the pawn can no longer queen safely, with checks
listed apart as delays. Simplification needs an even trade and a material lead
of two points or more. Mating nets count the squares the lone king can reach
without stepping into an attack, before and after the move.

### Advanced endgame coaching (Stage 3 P2)

- **Engine outlook** (`endgameOutlook.js`): a position is winning, level or
  losing for a side at 75 / 25 percent in the accuracy model (about three
  pawns). An endgame error with no concrete cause falls back to the change of
  class: "Before X the engine rated your position as clearly better; after it
  the engine sees a level game." A sound move that the two-candidate search
  singled out (gap of 12 chance points or more, the same threshold as Great) is
  named as the engine's only move that holds or keeps the advantage.
- **Fortress** (`fortress.js`): `queenAgainstPawn` - queen's side to move; rook
  or bishop pawn one step from promotion; its king beside it on the last two
  ranks (not in the corner in front of a rook pawn); the queen's king at least
  six squares from the promotion square. Claim: draw. The wrong-colored bishop
  and the rook-pawn corner are the other verified fortresses.
- **Comparison table** (`endgameContrast.js`): for an endgame error with a
  reliable engine line, up to three rows where the engine's move is measurably
  better: exact result, who promotes first, king distance to a passed pawn,
  furthest passed pawn, squares for a lone king, checks available.
- **Routes** (`fact.paths`): king marches from the engine line, promotion paths
  of passed pawns and racing pawns, the triangulation route and the bridge
  square are drawn as route arrows. They are illustrations of future steps, not
  legal next moves, and are drawn only on the position after the move.
- **Report** (`endgameReport.js`): for one player and one game: how the ending
  started and ended in the engine's view, where the view changed class, errors
  grouped by theme, a weakness only when a theme occurs at least twice,
  well-played technical moves, and up to four positions to try again (the
  prompt never contains the answer; proven positions list every move that
  keeps the result).
- **Recurring mistakes in the review**: `practiceHistory.js` links an endgame
  error to an earlier error of the same kind in the same game.

## Selecting the explanation

`src/explanationSelection.js` holds the whole policy. Fact producers never rank
themselves; `moveMeaning` hands the candidate facts to `selectPrimary`, which
returns the chosen fact and the name of the rule that chose it
(`selection.rule`).

Rules, in order:

| Rule | Chosen when |
| --- | --- |
| `proven-endgame` | an endgame fact of tier `proven` exists (it also replaces the bare stalemate or drawn-material rule) |
| `terminal-rule` | checkmate, stalemate or an automatic draw |
| `costly-sequence` | an error whose replayed line shows a concrete losing exchange |
| `fork-comparison` | a knight fork allowed or missed, verified against every legal reply |
| `tactical-cause` | an error with an ignored threat, allowed capture or mate (in endgames only when there is no immediate same-root comparison) |
| `immediate-comparison` | the same-root one-reply comparison |
| `missed-tactic` | an error where the engine's line contained a tactic |
| `positional-or-endgame-cause` | a positional comparison, or a calculated or engine-tier endgame cause |
| `calculated-material` | an error whose calculated line, or whose better line, wins two points of material or more; skipped when the candidate fact already names a missed tactic, an allowed pin or skewer, or an opened king |
| `candidate-difference` | an observable difference between the two moves |
| `sound-*` | for sound moves, the first fact present in this order: forcing, calculated endgame, tactics, exchanges, checks, pins and opening plan (a curated opening plan first), threats, position (positional idea, observed endgame fact, engine-line plan, filler), observations |
| `fallback` | nothing established: one of six fixed sentences from `fallbackReason` |

A fact meant for sound moves is never chosen for an error.

**Phase awareness.** `explanation.phase` is the phase of the position before
the move. The phase decides which producers run (opening lesson; positional
coach in the middlegame; endgame coach at 26 points or fewer; tactics,
exchanges and plans outside the opening), and the ranking then treats their
facts by evidence, not by phase.

**Confidence.** `selection.confidence` is derived from the chosen fact:
`proven`, `calculated`, `engine-line`, `engine-estimate`, `opening-book`,
`observation` or `fallback`. Explain shows it as "How sure is this?".

**Repetition.** `markRestated` flags facts that only restate the chosen one
(for example the bare stalemate rule under a stalemate-trap explanation, or the
plain capture under a simplification). They stay in `facts` and are hidden from
the Explain list.

**Disagreement.** `contradictions` compares a proven fact with the engine's
label. If a move is labelled as sound but proven to give the result away (or
labelled as an error but proven to hold), `explanation.conflicts` carries a
note and the explanation follows the exact result.

`selection.causalComparison` is true only when the primary fact is a verified
cause of the error.

## Material and mate in the calculated line (Stage 10)

`src/coachLines.js` reads the legally replayed engine lines themselves. Its
sentences say what happens "in the main line"; they never say a line is forced,
except for a mate where the only legal reply is followed by checkmate on the
board.

| Kind | For | Says | Requires |
| --- | --- | --- | --- |
| `line-loses-material` | an error | what the opponent wins after the move, and whether the first reply is a check that also attacks the piece | a balance of two points or more against the mover, the played move's own capture included |
| `line-wins-material` | an error | what the better move wins | the same balance for the mover in the better line, and the played line must not win as much |
| `double-attack` | a sound move | a check that also attacks a piece worth at least a minor piece, taken by the same piece on its next move | the capture is in the line and the balance holds |
| `forces-mate` | a sound move | the line ends in checkmate | a mate score for the mover of three or fewer, and checkmate on the board at the end of the replayed line |

`lineBalance` counts captures and promotions over at most eight plies and takes
the balance at the last point where the line is quiet: the side to move is not
in check, cannot retake on the last square without losing material, and has no
winning capture. A line that never becomes quiet gives no fact.

Three guards were added with it, each for a false statement the benchmark
found:

- No pin or skewer is reported while the attacking piece can simply be taken
  (by something cheaper, or with no defender). A pinned pawn must have a move
  the pin stops, for a pin to a piece as well as to the king.
- A piece that can simply be taken creates no threat (`createdThreat`).
- "Takes it for free" is not said when the capture lets the mover take a piece
  or more somewhere else; the whole line is used instead.

## Confidence and fallback

- Unreliable evidence removes facts; it never softens them into guesses.
- If no cause is established the bubble says so ("The engine prefers X here.
  Compare the two continuations...").
- The coach addresses the imported player. When the move belongs to the other
  side, "you/your" becomes "they/their"; sentences are written so that this
  swap stays grammatical, and a test checks it.

## Across the game (Stage 4)

`moveMeaning` explains one move from its own record. Three modules add what
only the whole game can show. They read the main line and the accepted records,
never start a search, and give the same answer whichever way the review is
navigated. Inside a variation none of them runs.

**Links to earlier and later moves** (`gameStory.js`, attached by
`moveExplanation` as `explanation.story`, at most two notes):

| Note | Evidence required |
| --- | --- |
| `plan-played` | `linePlan` finds a plan in the moves actually played from this move on |
| `plan-completed` | a plan found from an earlier move of the same player ends exactly with this move |
| `threat-stood` | the capture that now wins a piece (same piece, same square, same capturer, no recapture) was already legal before the player's earlier moves, counted turn by turn |
| `missed-again` | this error and the player's previous error share the same engine move, played by the same piece from the same square |
| `pawn-isolated-since` | the pawn now lost without recapture has stood on its square since before the move that removed its last neighboring pawn; that move was a pawn leaving the file or the capture of the neighbor |

**Continuity** (`moveExplanation`): if the same player's previous move received
the same kind of explanation and the fact carries a `brief` form, the bubble
shows the brief form ("Still a draw with correct defence. After e3, Black holds
with Ke5."). The full sentence stays in `reason` for Explain.

**Narrative** (`gameNarrative.js`, shown as "The game in short" in the coach
dialog): the opening named in the game headers; the engine's view at the start
of each later phase; the largest own change of class as the turning point and
the largest gift from the opponent; a mistake theme only when it occurs at least
twice. Phase changes come from `phaseTransitions`.

## The coach's voice (Stage 5 P0)

Fact producers write precise sentences that name their source ("The engine
prefers Rc1 instead of Kh1."). Those stay in `explanation.reason` and in the
facts, and the tests of the producers read them there. What the coach says in
the bubble is `explanation.body`, produced by `coachVoice.js` from the chosen
sentence in `moveExplanation`:

| Step | Rule |
| --- | --- |
| Engine vocabulary | "The engine prefers X" becomes "Slightly better was X" (inaccuracy), "Better was X" (mistake, missed chance), "Much better was X" (blunder) or "The strongest move was X" (sound move); "in the engine line" becomes "in the main line" |
| Missed move | when the chosen kind is `missed-*` and the sentence starts with the engine's first move, it is introduced as the better move: "Better was Nf6, which attacks the pawn on e4." |
| Plain words | "without an immediate recapture" becomes "for free"; "has N legal replies" becomes "has N ways to answer"; fallbacks read "Better was X. After Y, play might continue ..." |
| Hindsight | for errors only, what the better move does is said in the past: "Qc5 would have avoided that." |
| Second wording | the three commonest sentences have an alternate form, chosen by the move number so that a move always reads the same |
| Length | `bubble()` keeps two sentences when the text is longer than 230 characters; the rest is `explanation.more`, shown first under Explain |

The voice never adds a claim. Sentences that attribute an estimate to the
engine on purpose ("the engine rated your position as clearly better") are left
as they are, because there the source is the content. Headings come from
`coachHeading` in `chess.js` ("d4 is a book move", "Qb6 is a missed chance").

## The teaching layer (Stage 5 P1)

`coachTeach.js` adds `explanation.teach`, shown under Explain as a short list.
It answers the questions a coach goes through for any move. Each answer comes
from legal moves on the two boards; none of it changes a label or the chosen
explanation, and nothing the bubble already says is repeated.

| Point | Source |
| --- | --- |
| What the move does | `moveType`: forced, checkmate, check, promotion, capture, answer to a check, defensive, attacking, preventive, improving, quiet (first match in that order) |
| What was threatened | `standingThreat`: what the opponent could do if the player passed (mate in one, a capture winning two points or more, a safe promotion), and `threatStatus` after the move: stopped, remains, delayed by a check |
| Why it works | a new threat the move creates beside its main effect (`createdThreat`) |
| What it cost | errors only: the engine's change of class (`outcomeShift`), worded as the engine's estimate |
| Why X was stronger | only when the better move meets the threat left standing or wins material at once |
| What X offered | any other difference: a comparative fact of the explanation without its hedge, or the kind of move it was |
| Remember | errors only: the lesson of the chosen fact, or a principle for its kind (`principleFor`) |

Definitions, all checked with legal moves:

- **Winning capture**: the piece taken has no defender, or it is worth more
  than the piece that takes it. One exchange deep.
- **Threat**: a winning capture worth two points or more, a mate in one, or a
  promotion whose new queen cannot be taken. A loose pawn is not called a
  threat: too often it is a gambit or a poisoned pawn.
- **Defensive**: the standing threat is gone after the move; or the explanation
  holds an `escape-attack`, `new-defense` or `rook-support` fact.
- **Attacking**: the move creates a threat that was not on the board before.
  When the player was in check, only threats by the moved piece count.
- **Preventive**: a quiet pawn move after which an enemy knight or bishop that
  could have moved to a square would now be taken there by the pawn (played
  out legally), or a `king-escape` fact.
- **Improving**: castling, a minor piece leaving its home square, a rook to an
  open or half-open file, a king toward the centre in an endgame, a passed pawn
  advancing, or at least two more legal moves for the piece than before.

Pins and skewers (`coachPatterns.js`) are reported only when they can win
something: the piece behind has no defender or is worth more than the
attacker; a pinned pawn must lose a capture or its advance.

## Coach level (Stage 5 P2)

`coachLevel.js` retells an explanation for a beginner, an intermediate player
or an advanced player. `moveExplanation` applies it when `context.level` is
given. The level changes wording and how much is shown. Facts, selection,
reason, labels and the kind of move are identical at every level (tested).

| Level | What changes |
| --- | --- |
| Beginner | a fallback loses its row of notation ("Better was Rc1. Play it on the board to see what changes."); one chess word from the text is explained under the bubble (`explanation.term`, 24 glossary entries); the principle is shown after sound moves too |
| Intermediate | the default wording of Stages 5 P0 and P1 |
| Advanced | no "What the move does" and no principle; a point "After <move>" gives the continuation of the stored line with move numbers |

The level comes from `resolveLevel`: an explicit choice (stored under
`linea-coach-level`), otherwise the rating of the coached player in the game
headers (below 1200 beginner, below 1800 intermediate, otherwise advanced),
otherwise intermediate. The choice is made under Explain ("Coach level"), where
the automatic option says which level and rating it uses.

## Exercises and practice (Stage 7)

A reviewed error can be tried again on the normal board. Attempts are ordinary
variation moves, reviewed live by the same pipeline as any explored move, so
the recorded game and its review are never touched.

**Exercise** (`exercises.js`). `exerciseFromRecord` makes one from a settled
error whose review holds a better move from the same position: the position
before the move, the game move, the engine move and its legally replayed line,
the loss, and a kind (defence, tactics, positional play, endgame) read from the
engine move with `moveType`. A missed mate in one is kept although it costs
nothing on the scale.

**Verdict** (`judgeAttempt`):

| Attempt | Verdict | Source |
| --- | --- | --- |
| the engine move, or any checkmate | solved | the stored review, the board |
| the game move | "that is the move from the game" | the stored review |
| another move, loss up to 1 point | solved | live review of the attempt |
| loss up to 3 points | a sound solution (accepted) | live review |
| at least 3 points better than the game move | better, try again | live review |
| otherwise | not better than the game move | live review |
| provisional or failed live review | no firm verdict | live review |

The live review's own explanation of the attempted move is shown beneath the
verdict. Three hints give away the kind of move, the piece and the square.
"Show the answer" plays the stored engine line.

**In the app** (`App.jsx`, `RetryCard.jsx`). "Try this position again" on an
error puts the board on the exact position, hides the coach's arrows and marks,
and replaces the commentary with the exercise. Leaving the position by any
route ends the exercise; "Back to the review" returns to the move.

**Saved practice** (`practiceStore.js`, `PracticePanel.jsx`). A finished review
adds the exercises of the coached player to a store in this browser
(`linea-practice-v1`, at most 300). Each has a box and a due date: a clean
solve (first try, no hint) moves it up a box (1, 3, 7, 16, 35 days), a solve
with help keeps its box, a failure or a shown answer sends it back to the
first. Saved progress is never overwritten by a new review. The coach dialog
lists what is due and what came from the open game, with the share of first
attempts and of latest attempts that were solved. An exercise from another game
opens as a position; its attempts are reviewed live in the same way. A practice
session runs up to five due exercises in a row, the kind with the highest
share of failed latest attempts first (`practiceSession`, `weakestKinds`).

The Practice toolbar button opens the saved list, including positions due later.
Before a retry, the coach builds a short preview from the move and its legal
reply. It withholds the full answer and board cues until the player chooses
Show solution or Explain. During an unsolved retry, the coach uses the same
preview for an attempted variation. A missed mate or a move classified as an
error cannot pass on small numerical loss alone. Practice does not save
temporary FEN positions or overwrite the recorded game's navigation draft.

## Player profile (Stage 8)

`playerProfile.js` builds a profile from the fully reviewed games of a saved
player report (a batch). `profileGames` takes only the games the report already
accepts as compatible, complete and settled. Nothing is fetched and nothing is
fitted; every figure is a count over the stored review records, with its sample
size, and is marked not reliable below a fixed minimum (`PROFILE_MINIMUM`).

| Part | What is counted | Minimum to be called reliable |
| --- | --- | --- |
| Phases | mean move accuracy and serious errors per 100 moves, by the report's phase rule | 30 moves |
| By color, time control, opening | games, results, score, mean game accuracy, serious errors per game | 5 games |
| Winning positions converted | games in which the player's winning chance reached 85%, and how many were won | 4 such games |
| Lost positions saved | games in which it fell to 15%, and how many were not lost | 4 such games |
| Mistake patterns | one pattern per error (below) | 3 occurrences in 2 games |
| Trend | earlier half of the dated games against the later half; a change under 3 points is "no clear change" | 6 dated games |
| Time | share of moves and of errors with less than 10% of the base time (or 30 s) left; mean thinking time before errors and other moves; games lost on time | 40 moves with a clock |

**Mistake patterns** (`errorPattern`), the first that applies: a mate in one or
a forced mate not played; a forced mate allowed; the opponent's stored reply
wins material at once, as a threat that was already standing or as a piece put
there; a Miss; free material the engine's move would have taken; otherwise the
phase (opening, endgame, quiet middlegame position).

**Recommendations.** Strengths and weaknesses are stated only from reliable
figures. Training priorities are the recurring patterns that cost the most
winning chances, each with its advice and up to three positions from the
player's own games, which open at that move. The same positions can be added to
saved practice as exercises.

Shown by `PlayerProfilePanel.jsx` on the saved report page.

## Known unsupported scenarios

- Pawn endings with more than one pawn: no exact results; races, the square and
  opposition are counted only under the guards above.
- Diagonal opposition; corresponding squares and zugzwang outside the solved
  ending; fortresses.
- Rook endings with more than one pawn are not named (no Lucena or Philidor
  there); the short-side and long-side defences are not explained.
- Queen against pawn, rook against pawn and other four-piece endings have no
  exact results.
- Bishop and knight mating technique beyond the shrinking net.
- Results that depend on the fifty-move rule beyond the simple counter check.
- A piece that is trapped and only lost after more than eight plies of the
  line (for example the Noah's Ark trap) is not explained by the line facts.
- Pawn endings with pawns on both sides: a single pawn decides there, but the
  line facts start at two points, so a losing king move is described only by
  the change in the evaluation.

## Tablebase decision (Stage 3 P0)

Measured on 16 December 2026 from the public Syzygy WDL listing: all 3-piece
tables total 0.01 MB, all 4-piece tables 1.25 MB, all 5-piece tables 395 MB.

- A remote tablebase service is ruled out: it would send positions off the
  device and break offline review.
- Shipping 5-piece tables is ruled out by size.
- 3-piece endings are covered locally and exactly without any table file.
- 4-piece endings (pawn against pawn, queen or rook against pawn, bishop or
  knight with pawn) would be valuable. Decision in Stage 3 P1: do not ship
  tablebase files. Instead each named position is a small predicate that is
  checked against Syzygy at development time over its whole domain. This keeps
  the app offline, adds no download, and makes every exact claim reproducible.
  A general 4-piece result file remains a possible later addition.
