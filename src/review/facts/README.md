# Facts

Pure functions over saved results. They never start the engine, read storage or write a sentence.
A missing fact is better than a wrong one: when a proof meets a limit, nothing is claimed.

## Shape

```js
{ type, side,                 // side: 'w' | 'b', the player the fact is about
  squares: ['e5'],            // to highlight, most important first
  pieces: [{ type: 'n', color: 'w', square: 'e5' }],
  evidence: { ... },          // see the table; moves are UCI
  importance: 0-3,            // 3 decides the game or a piece, 2 useful, 1 detail, 0 trivial
  source: 'board' | 'engine-line', depth: null | 12 }
```

`source: 'board'` means proven by legal moves alone. `'engine-line'` means it is true of the saved
line, replayed legally, at `depth`. **B** is the position before the move, **P** the one after it,
**X** the player who moved, **Y** the opponent. Values: pawn 1, knight and bishop 3, rook 5, queen 9;
a promotion adds the new piece less a pawn.

## What "wins N" means

The proof (`material.js`) considers: **every** legal reply of the other side, then **every** move of
the side that wins, then all captures, promotions and the answers to checks, and checks on the first
of those moves. Mates and stalemates found on the way count. It does not consider longer quiet
counterplay, and evidence says so with `proof: 'replies-2'`. A proof that needs more positions than
its limit claims nothing.

## Types

| Type | True when | Evidence |
|---|---|---|
| `checkmate` | P is checkmate | |
| `mate-line` | the saved line from P (or B) ends in mate for `side`, replayed to the end | `moves`, `mateIn` |
| `forces-mate` | after a capture or a check, every legal reply lets X mate, by the same proof | `moves`, `proof` |
| `wins-material` | the move is a capture or promotion and X wins at least `gain`, counting it. When Y had just taken on the same square, what Y took there is subtracted and `recapture` is true | `gain`, `recapture`, `moves`, `proof` |
| `recaptures` | Y had just taken on this square and X takes back; `net` is what X has won or lost over both captures (0 is an even trade) | `net`, `moves`, `proof` |
| `even-trade` | the move captures, Y can take back on the same square, the exchange there ends level, and X wins nothing else by it | `moves` |
| `offers-material` | after the move Y can win at least `cost` net of what the move took, by the same proof | `cost`, `moves`, `proof` |
| `leaves-hanging` | in P, Y's move `capture` takes a piece of X that is lost on its square, and wins at least `gain`, which is more than the move itself took; `net` is the difference | `capture`, `gain`, `net`, `proof` |
| `fork` | in P, whatever Y plays, X wins at least `gain`, always with the moved piece taking one of two or more `targets` (a checked king counts as a target) | `targets`, `gain`, `proof` |
| `skewer` | as a fork, along one line: the piece in front must move and the one behind is taken | `front`, `behind`, `gain`, `proof` |
| `discovered-attack` | the move opened a line of another piece of X, and that piece wins at least `gain` whatever Y plays | `attacker`, `target`, `gain`, `proof` |
| `discovered-check` | Y is in check from a piece that did not move | `attacker` |
| `pin` | `kind: 'king'`: the pinned piece has a move off the line and all of those are illegal only because of the pinner. `kind: 'piece'`: it has a legal move off the line, and after each one X wins at least `gain` by taking the piece behind | `kind`, `pinner`, `pinned`, `behind`, `gain` |
| `trapped-piece` | whatever Y plays, X wins at least `gain` by taking this same piece, wherever it went | `piece`, `gain`, `proof` |
| `overloaded-defender` | one piece of Y is the only one that can take back on two squares; taking on one wins at least `gain` | `defender`, `guards`, `gain`, `moves` |
| `removes-defender` | the move took or drove off the only piece that could take back on a square, and X now wins at least `gain` there | `defender`, `target`, `gain` |
| `threat-before` | with Y to move in B, Y's line wins at least 2 or mates, and gains 5 or more points of winning chance | `kind`, `moves`, `gain`, `swing` |
| `threat-after` | the same for X in P, with X to move again; not already possible in B. After a check the search is not possible: then `afterCheck` is true, `swing` is null and `moves` is the saved line from P, starting with Y's reply, in which X wins at least 2 | `kind`, `moves`, `gain`, `swing`, `afterCheck` |
| `escapes-attack` | in B, Y to move could win the moved piece, also counting only the captures on its square; in P Y cannot win it | `from`, `attackers`, `gain` |
| `saves-piece` | the same for another piece of X | `piece`, `gain`, `how` |
| `attacks-piece` | the moved piece newly attacks a piece of Y that X could then win at least 1 by taking | `target`, `gain` |
| `offers-trade` | the moved piece can be taken by, or can take, a piece of the same value, level either way | `with` |
| `answers-check` | B is check. `how`: `moves-king`, `blocks`, `captures` | `how`, `checkers` |
| `stops-advance` | a legal pawn move of Y in B (Y to move) that was safe is now illegal or loses the pawn | `pawn`, `to` |
| `covers-entry` | a knight, bishop, rook or queen of Y could safely go to a square in X's half in B, and would now be lost there | `piece`, `to`, `gain` |
| `unpins` | a pin of kind `king` against X in B is gone in P | `pinner`, `pinned` |
| `enables-castling` | X could not castle in B because of the piece that moved, and in P only Y's move stands before a legal castling | `wing` |
| `castles` | the move castles | `wing`, `shield` (own pawns in front of the king) |
| `loses-castling` | X had a castling right in B, not in P, and did not castle | `wings` |
| `develops` | a knight or bishop goes from one of its starting squares off the first rank, and is not lost there | `from` |
| `centre-pawn` | a pawn moves to d4, e4, d5 or e5 and is not lost there | |
| `doubled-pawns`, `isolated-pawn` | the move made this pawn of `side` doubled or isolated | `pawns` |
| `passed-pawn` | no pawn of the other side stands ahead on the same or a neighbouring file; `how`: `created`, `advanced`; the pawn is not lost | `pawn`, `how`, `to-go` |
| `open-file` | a rook comes (also by castling) to a file with no pawns (`half`: only pawns of Y), is not lost, came from another file, and no own piece other than a rook or queen stands in front of it | `file`, `half` |
| `outpost` | a knight or bishop on the 4th to 6th rank from X's side, guarded by a pawn that can legally take back, that no pawn of Y can ever attack | `guard` |
| `king-escape` | X's king on its first rank can no longer castle and had no legal move off that rank, a pawn move gives it one, and Y has a rook or queen. Importance 2 when it also stops a mate in one | `square` |
| `opens-king` | the move removed a pawn in front of X's king, and a queen, rook or bishop of Y can legally give check through that line next | `line`, `checker` |
| `blocks-passed-pawn` | the moved piece stands directly in front of a passed pawn of Y and is not lost there | `pawn` |
| `frees-passed-pawn` | the moved piece left the square directly in front of X's own passed pawn, which is now empty | `pawn` |
| `rook-behind-passed-pawn` | a rook came to the file of X's own passed pawn, behind it, with nothing between, and is not lost | `pawn` |
| `king-to-centre` | in an endgame (26 points or less without pawns and kings) the king came nearer to the centre | |
| `endgame` | `name` and result from an exact table or a checked definition. `result` is that of `pawnSide`, the side with the pawn, whoever moved | `name`, `result`, `pawnSide` |

## What became of a threat

`threat.status` is tested on the board after the move: `still-there` (the same capture, or another
one of the same piece, still wins 2 or more, or the mate is still possible), `bigger-threat` (it can
still be carried out, but the player has won as much with the move or comes out ahead elsewhere),
`stopped`, or `unknown` with a `why`. A threat that only the engine's line showed is judged by the
search after the move (its line opens with the same move and still wins 2 or more), and `source`
says so. A search that was skipped, limited or missing gives
`unknown`; one that found nothing gives `none-found`, which does not mean that there is no threat.

## Why a move is an error

`error` exists for an Inaccuracy, a Mistake and a Blunder. It has four parts, `wrong`, `punishment`,
`better` and `whyBetter`, each `proven` or `unproven`; `complete` is true when all four are proven.
Two lines are compared: the played move with the engine's reply, and the engine's move with its line.

**The reason is one event: the earliest one that lasts and explains the fall.**

- A *reading* is a quiet point of a line, where the count of material stands.
- `loses-material`: the first reading of the played line at which X has lost at least 1 and never gets
  it all back. `misses-material`: the same for a gain in the better line.
- When no reading gives a reason in time, the event may start between two readings: at the first
  half-move, from the second one on, from which the count with the captures played out already holds
  at every half-move up to the next reading. This needs 2 points or more. A piece can be gone while
  trades still go on.
- `points` is the least amount at the readings of the next six half-moves (`LASTS`). What the line
  wins or loses later is not part of the reason, and the moves named stop at the event. A missed gain
  is net of what the played move has won at that moment.
- The other line shows that it need not have happened. At the event, with the captures there played
  out, it is ahead by at least half of a loss, or by all of a missed gain, and by at least 1 to the end.
  When it later loses part of the same amount by other moves, the reason still names the first event.
- A proof on the board alone comes first (`source: 'board'`). It needs the same kind of event in the
  lines within `LATE` half-moves, and takes the smaller of the two amounts.
- An event that first shows after more than `LATE` half-moves is `unproven`, `why: 'late-in-line'`.
- The amount must explain at least 60% of the winning chance lost (`FIT`), otherwise it is
  `unproven`, `why: 'too-small'`.
- Except: a loss of 2 or more that the board alone proves, that lasts, and that the better move
  avoids, is a cause whatever else the score fell by. `explained` still says how much it explains.
- When no single event is enough, a loss and a missed gain may explain the fall together (`also`), if
  both last and show within `LATE`. `points` stays that of the larger one. In the development games
  this decides one error of 336: 6.Be7 lost a bishop and passed up the queen.
- When none of these gives a reason, two more are tried:
  - `allows-draw` and `misses-draw`: the engine gives exactly 0 after the played move while the mover
    was better before it, or exactly 0 before it while the mover is worse after it, and the line with
    the 0 comes back to a position of the game or of itself at half-move `length`. `open`: the line
    stops and one more legal move does it. Nothing is claimed when the played line also shows a
    lasting loss of material. It says that the line repeats, not that a perpetual check is proven.
  - `forced`: within `LATE` half-moves a move of the line, quiet or not, wins at least 2 against every
    reply (see 'What "wins N" means'), the other line has less by at least half, and the line shows
    the same kind of event later, from half-move `lasts` on. `points` is the smaller of the two.
- Mates count only when the saved line ends in mate. A stalemate or a dead draw is proven by the rules.
- A count that met its limit is unknown, and nothing is claimed there.
- After a deep check the lines are those of the level that decided the label, and no other. A reason
  that only the quick lines show is dropped: the reference agreed with 22 of 33 of those, and with 70
  of 76 from the deciding level.

`possible` lists what the two moves do differently on the board, for an unproven error only. Each
entry is true of its move, but nothing shows that it caused the fall. **It must never be shown as
the reason.**

Added since the old review: nothing here is claimed because a piece merely *attacks* or *defends*
another. An attack counts when something can be won, a defence when something was in danger.

## Measured on 25 December 2026 (`linea-facts-1`, depth 12)

`scripts/review/make-facts.mjs` writes the facts of saved games and `scripts/review/check-facts.mjs`
tests them. The checker shares no code with this folder and reads only this file and `format.js`.
**Useful** means at least one fact of importance 2 or 3 about the move itself, or a known answer to
what became of a threat. **Trivial** means only smaller facts.

| | 32 development games | 10 held-out games, once |
|---|---|---|
| Moves | 2,222 | 707 |
| Useful / trivial / none | 1,717 / 114 / 391 | 531 / 39 / 137 |
| Plain facts, false | 3,839, 0 | 1,164, 1 |
| Blunders with a full reason | 41 of 67 | 7 of 12 |
| Mistakes with a full reason | 32 of 93 | 11 of 28 |
| Inaccuracies with a full reason | 36 of 176 | 6 of 45 |
| Reasons and threat statuses, false | 0 | 0 |

- The held-out run reported two false facts. One was real: `open-file` did not see an own knight
  behind the own queen, and is fixed. The other was the checker's: it took the `result` of an ending as
  that of the player who moved instead of `pawnSide`. The rules did not change after that run; a
  later run on those games is no longer independent.
- Of 400 true claims tested one round deeper, 8 no longer held. Such a fact is true for the proof
  named in `proof`, not against every longer defence.
- The checker cannot follow a longer threat: 91 statuses of the development games are undecided. In 152
  of 336 errors it sees no difference in material or mate, so there the better move rests on the
  engine's choice.

**Cut-off.** Every material reason was looked up again in depth 18 lines of the development games.
"Confirmed" means that depth 18 also shows a material event or a mate; errors that depth 18 no
longer calls an error are left out.

| The event first shows | Confirmed |
|---|---|
| On the board, or within 6 half-moves (kept) | 78 of 88 (89%) |
| Later (`late-in-line`) | 18 of 34 (53%) |

**Fit.** `FIT.valueOf` is the typical score of quiet positions of the development games by the lead in
points. It is a typical value, not an exact one.

**Threats.** All 111 threats tested again at depth 16 still showed a real gain, and 40 of 137 threats
found at depth 16 were missed at depth 12.

## Reasons after the deep check (Phase 4)

| Full reasons | Development | Held-out, once |
|---|---|---|
| Blunders | 43 of 83 | 11 of 18 |
| Mistakes | 41 of 105 | 7 of 26 |
| Inaccuracies | 29 of 138 | 5 of 33 |
| False | 0 | 0 |

There are more Blunders and Mistakes than in the quick scan, and a deeper line often shows a better
defence, so without the two kinds added in this phase (draws and wins by force) fewer would have a
reason than before: 36 Blunders and 29 Mistakes.

The 123 Blunders and Mistakes without a reason before those two kinds were read one by one. What
happens in them, by judgement: material that is real but too small for the fall 23, lost late 23, won
late by the better line 13, a king attack without mate 12, a passed pawn 7, a trapped piece 4, a trade
into an ending 4, a draw 15, positional or unclear 22. Tried and left out: a late event that two depths
agree on (the deeper search contains the shallower one, so that is not a second witness, and the
reference shows the same kind with a fitting amount in 12 of 19), and a passed pawn that gets far (also
in 21 of 319 sound moves). They are work for the coach.

## Old expectations that changed

106 of the 125 rule cases come from the tests of the removed review. These old expectations changed:

| Move | Case and position | Old | Now | Proof |
|---|---|---|---|---|
| Rd1 | `pin-pos-rook-bishop-queen-d-file`: `3q2k1/5ppp/3b4/8/8/8/5PPP/R5K1 w` | a pin of the bishop to the queen | no pin | Bxh2+ leaves with check, and after Kxh2 Qxd1 the rook is lost |
| Bd3 | `disc-pos-bd3-queen`: `4q2k/8/8/8/4B3/8/8/4R1K1 w` | a discovered attack on the queen | none | the queen takes the rook: Qxe1+ |
| Ra3 | `threat-pos-old-ra3`: `6k1/ppp2ppp/8/8/R2r4/8/PPP2PPP/4R1K1 w` | the rook leaves an attack | no escape | it was not in danger: Rxa4 allows Re8# |
| e5 | `exch-pos-e5-pawn`: `r2qr1k1/p1pnppbp/1p1p1np1/5b2/2PP1B2/1QN1PN2/PP2BPPP/3R1RK1 b` | White wins a pawn | not said | the old claim is true (dxe5 wins one), but the pawn is not lost on its own square, which `leaves-hanging` asks for |

Four old positions are left out, because they cannot occur: the side that is not to move stands in
check. They are `pin-pos-pawn-g2-capture`, `threat-pos-qb4-escape`, `end-neg-centralise-queens` and
`end-neg-short-check-protected`.
