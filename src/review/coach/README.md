# Coach

A comment for every move, written from saved data: label, facts, engine lines. No language model, no
engine, no guess about what a player was thinking. `check.js` tests every finished comment. It shares
nothing with the rest of this folder except this file, and it knows only the sentences listed here:
**a sentence that is not in this list is a failure**, so a vague phrase cannot slip through.

## The comment

```js
{ sentences: ['...', '...'], level: 'A' | 'B' | 'C' | 'fact' | 'book' | 'forced',
  facts: ['develops', ...],          // what it was made from
  squares: ['e5'], arrows: [['g1', 'f3']],
  punishment: ['d8d1', ...],         // UCI from the position after the move, may be empty
  better: ['f1b5', ...],             // UCI from the position before the move, may be empty
  dull: false }                      // only dull facts, or none, were left
```

One to three sentences, normally under 40 words. No numbers of an evaluation, no depth, engine,
centipawn or percent.

- **A, cause:** the reason is proven (`error.complete`), or the line or the board shows the loss or the missed gain itself. Only here: "loses", "because". It may also hold the
  level B sentences about what {Y} can play next.
- **B, what changed:** what the opponent can play next and what that move does, or a difference between
  the two lines. "After this", "now", "the other move". Never "because", "so", "that is why".
- **C, better move only:** names it, and says what it does if it does something.

## Input of the checker

```js
checkComment(comment, {
  user: 'w' | 'b' | null,            // the side of the reader
  previous: { fen, played } | null,  // the opponent's last move
  before: { fen, played, line, mate, winner, cp },  // cp from White's side, or null with a mate
   // line: best line from here, UCI, starts with the best move
  after: { fen, line, mate, winner, cp },        // line: best reply and what follows
  levels: { 16: { before: line, after: line }, 20: { ... } } | null,   // the same lines at both deep levels
  others: line | null,               // best line when the played move is forbidden, starts with that other move
  threatBefore: line | null,         // what the opponent could play in `before` if it were the opponent's turn
  threatAfter: line | null,          // what the mover could play in `after` if it were the mover's turn again
  offer: { square, piece, take } | null,         // Brilliant: the offered piece and the capture that takes it, UCI
  opening: { name, variation } | null, legalMoves: 38, label: 'blunder', special: 'miss' | null,
  loss: 12.3,                        // points of winning chance the move lost
  history: [fen] })                  // positions of the game before `before`
// -> { ok, claims: 5, problems: [{ sentence, reason }] }
```

All squares are names, all moves UCI, `mate` in moves from the side to move's search as saved (sign is
not used, `winner` is 'w' or 'b'). A test that cannot be finished within its limit is a problem, not a
pass.

## Words

**B** is the position before the move, **P** after it, **X** the player who moved, **Y** the other.

- A side is "you" when it is `user`, otherwise "White" or "Black". Never two names for one side in one
  comment. "You attack", "White attacks". Possessive: "your", "White's".
- Pieces: pawn, knight, bishop, rook, queen, king. A piece with a square ("the knight on e5") stands
  there in the position the clause speaks of. "your knight on e5" also has that colour.
- A move is written in standard notation with its + or #, legal in the position the clause speaks of.
- `[a|b]` is a choice, `(...)` may be left out, `{...}` is a slot.
- Any sentence may begin with a capital letter for that reason alone. Sentences end with a full stop.

## What a move does (`{does}`)

Used for the played move (from B to P), a reply (from P), the better move (from B) and the other
move. "The mover" is the side that plays that move, "the other side" its opponent. The first form
follows "it"/"which"/"White" (attacks), the second "you" (attack).

| Clause | True when |
|---|---|
| takes the {piece} on {sq} (for free) | it is a capture of that piece on that square. "for free": the other side has no legal capture on that square afterwards |
| takes back (on {sq}) | a capture on the square where the other side has just captured |
| takes a {piece} / takes the queen | a capture of that piece. Without a square, as "takes back", only when the move is named in the same sentence |
| trades {pieces} / trades the {piece} for the {piece} | a capture, and a legal capture back on the square; the first form when both pieces are of one kind (plural), the second names own piece first |
| wins {amount} | a capture or promotion; against every reply and with the captures that follow played out, the mover keeps at least this. For amounts see below |
| forces mate | it is not mate yet, and after every legal reply the mover has a mate in one |
| gives check | the position after it is check |
| attacks the {piece} on {sq} (, which nothing protects) | the moved piece could legally capture it if it were the mover's turn again, and did not attack it before from its old square. "which nothing protects": no piece of the other side reaches that square, not even a pinned one or a king that could not take there. The same for "which nothing protected". "attacks the unprotected {piece} on {sq}" says the same |
| attacks the {piece} on {sq} and the {piece} on {sq} (at the same time) | both, as above |
| forks the {piece} on {sq} and the {piece} on {sq} | the moved piece attacks both (a king by check), and whatever the other side plays, the mover wins at least 1 by taking one of them |
| pins the {piece} on {sq} to the {piece} on {sq} | the moved or an uncovered line piece attacks along a line; the first piece stands in front, the second behind; the second is a king, or worth more than the first |
| lets the {piece} on {sq} attack the {piece} on {sq} | the moved piece stood between them, and the first piece now attacks the second |
| traps the {piece} on {sq} | that piece is attacked or can be, and whatever the other side plays, the mover then wins at least 1 by taking that same piece |
| protects the {piece} on {sq} | an own piece that did not move and was attacked in the position before, or that nothing protected there; after the move an own piece could take back on that square, and could not before, or the count of protectors grew |
| moves the {piece} away from the attack by the {piece} on {sq} | the moved piece was attacked by that piece before the move and is not lost where it goes |
| brings the {piece} out | a knight or bishop leaves its first square on the first rank |
| castles | it is castling |
| lets {x} castle next | after it, only one more move of the other side stands before a legal castling, which was not legal before because of the piece that moved |
| puts a pawn in the centre | a pawn arrives on d4, e4, d5 or e5 |
| puts the {piece} in the centre | a knight, bishop or queen arrives on one of these squares from another square than these, and cannot be won there |
| keeps the pawn on {sq} from going to {sq} safely | a pawn of the other side; that push was legal before (it to move) and did not lose the pawn; now it is illegal or loses it |
| keeps the {piece} on {sq} out of {sq} | a piece of the other side; it could go there safely before, and would now be lost there |
| makes a passed pawn on {sq} / pushes the passed pawn to {sq} | no pawn of the other side ahead on this or a neighbouring file |
| puts the rook on the open {f}-file | a rook arrives (also by castling), no pawns on the file |
| puts the rook behind the passed pawn on {sq} | own passed pawn on that file, nothing between |
| blocks the passed pawn on {sq} | the moved piece stands directly in front of it |
| clears the way for the passed pawn on {sq} | the moved piece stood directly in front of an own passed pawn and has left |
| frees the {piece} on {sq} from the pin | an own piece that was pinned to its king before and is not now |
| gives the king a way out on {sq} | that square was no legal king move before and would be one if it were the mover's turn again |
| supports the passed pawn on {sq} | an own passed pawn that did not move; the moved piece now reaches its square or the square in front of it, and did not reach that same square before the move (pins aside) |
| blocks the attack on the {piece} on {sq} | an own piece that did not move; a bishop, rook or queen of the other side could take it before along a line, the moved piece now stands on that line between them, and that piece no longer reaches it |
| makes room for the bishop on {sq} | a pawn move; an own bishop on its first square can now legally go to {sq} if it were the mover's turn again, and could not before because the pawn stood there |
| connects the rooks | both own rooks stand on their first rank with nothing between them, and did not before |
| doubles the rooks on the {f}-file | two own rooks stand on that file with nothing between them, and did not before |
| puts the rook on the half-open {f}-file | a rook arrives (also by castling) from another file; no own pawn on the file, at least one of the other side |
| lines up with the {piece} on {sq} | the moved bishop, rook or queen stands on a line along which it moves with an enemy queen or king, exactly one piece between them, and did not before |
| opens a path for the {piece} on {sq} | an own bishop, rook or queen that did not move has at least 3 more squares it can go to than before (both counted with the mover to move) |
| brings the king closer to the passed pawn on {sq} | the king moves; a passed pawn of either side; the distance in king steps is smaller |
| brings the king closer to the centre | the king moves, distance to the nearest of d4, e4, d5, e5 (in king steps) is smaller |
| offers to trade {pieces} | the moved piece and one of the other side of the same kind (plural) can take each other, or the moved piece can be taken by one of the same value |
| blocks the check / takes the {piece} that gave check / steps out of check | it was check before; how it was answered (the last: the king moves and takes no piece that gave check) |
| turns the pawn into a {piece} | a promotion to that piece |
| goes to {sq} | the moved piece arrives there |

"makes a passed pawn" and "pushes the passed pawn" may stand without the square when the move is named already.

**Eight rules that hold for every sentence.** They exist because a sentence can be true and still mislead.
1. *No loss is understated.* When a sentence says that {Rp} (or a threat that is the same move as {Rp}) "wins {amount}", and
   `after.line` within its first 6 half-moves puts Y ahead by at least 2 more than that compared with B, lasting to the end
   of the line or for 6 more half-moves, the sentence is refused.
2. *Safe means safe.* "keeps it safe", "moves it to safety" and "protects it": the piece is not taken at all in the first 6
   half-moves of `before.line`, not even in a trade, and right after {Bt} taking it wins nothing on its square.
3. *A loss is net.* A piece is "lost", "can be taken" or "can be won" only when the captures on its square, played out from
   the moment it is taken with the cheapest pieces, bring Y at least its value less 1 (a pawn: 1).
4. *No side is named twice* in one sentence as the one who acts and the one who is helped: not "White lets White castle next",
   nor "White protects the pawn, letting White castle next". With the move or the piece as subject it is right.
5. *A number of moves to mate* is told for 1 to 3 only.
6. *A better move is better for a reason of its own.* After an error, a clause about {Bt} is refused when it is true of the
   played move as well ("it steps out of check" when both kings do). "Supports the {piece}" is no clause at all: a piece that is
   attacked or that nothing protected is "protected", and for the others there is nothing to say. Only a passed pawn is supported.
7. *A price is really paid.* "A piece for a pawn" and "the exchange": the pawn, or the knight or bishop, is what the other side
   gets on that square: the piece that takes and can be taken back, or what the taken piece had just taken there. With "This
   loses" it is counted in the moves that are shown.
8. *A loss is told net.* With "This loses" and "This gives ... away": a piece of at least 3 points that is won back in the moves
   that are shown (or at once on the last square) has to be named, unless it was exchanged for its equal. What is said to be
   lost may be at most 2 points more than what is really lost during the next 6 half-moves, and, when it is worth 3 or more,
   at the end of the saved line.

**Joining two clauses A and B**, always with the meaning of "A, and it B": `A, and it B` · `A, {B-ing}` ("attacking the knight on e5",
"protecting ...", "giving check", "letting White castle next", the first verb of B with -ing) · `A, which also B` · `A with check` (B is "gives check").
The same after `: it A` and `which A`, where also `A, and B` and `A and B` are allowed. `{X} [brings|bring] the {piece} out and can castle next.` joins "brings the {piece} out" and "lets {x} castle next" without
naming the side twice. `It also {does}.` is a sentence of its own
directly after a sentence about the played move.

**Amounts:** a pawn (1), two pawns (2), a knight or a bishop (3, exactly that piece), a piece (3, or 2 when a pawn was given for it: "a piece for a
pawn"), the exchange (2: a rook for a knight or bishop), a rook (5), the queen (8 or 9), and pairs such as "the queen for a knight" or "a rook for a pawn" (the difference of their values: the first is lost, the second is won, in the moves that are shown or by the capture that follows them at once on the same square). With "wins", "would have won" and "You can win" one capture does it: the first is taken, the second is the piece that takes it and can be taken back there, and the difference stays. Pawn 1, knight
and bishop 3, rook 5, queen 9.

## Sentences

`{Mv}` the played move, `{Bt}` the first move of `before.line`, `{Rp}` the first move of `after.line`,
`{Ot}` the first move of `others`. A line of moves is separated by spaces, without move numbers.

**The played move**
- `{X} {does}(, and it {does}).` · `The {piece} {does}(, and it {does}).` · `This {does}(, and it {does}).` · `From {sq} the {piece} {does}.` · `{Mv} {does}(, and it {does}).`
- `The {piece} on {sq} is protected by a pawn, and no pawn can attack it.` in P, the moved piece; no enemy pawn on a neighbouring file can ever reach a square that attacks it.
- `The king now stands behind the pawns on {sq}, {sq} and {sq}.` (two or three) after castling, own pawns on the two ranks in front of the king and on its own or a neighbouring file.
- `Checkmate.` P is checkmate.
- `The passed pawn is now [one step|two steps|three steps] from becoming a queen.` the moved piece is a pawn of X, passed in P, that many squares before its last rank.
- `{X} can force mate(, in {n} moves at most).` `after.winner` is X and `after.line` ends in mate; n is the number of X's moves in it, told only when it is 2 or 3.
- `Next, {X} can play {move}, which {does}( and {does}).` the second half-move of `after.line`, and legal in P already if it were X's turn, where it is tested. For Best, Excellent and Good.
- `{X} [move|moves] the {piece} to safety.` the piece that moved would have been lost in B if it were Y's turn, and is safe where it stands now.
- `If {Y} [play|plays] {Rp}, {X} can play {move}, which {does}( and {does}).` the first two half-moves of `after.line`. For Best, Excellent and Good.
- `The threat is {move}(, which {does}).` Without "which" only when {move} is mate.
  The rule: legal in P if it were X's turn, the first move of `threatAfter`, and it mates or wins at least 1.
- `{Y} [was|were] threatening {move}(, which {does}), and this stops it.` the first move of `threatBefore`, legal in B if it were Y's turn; in P it is illegal or no longer mates or wins 2.
- `This ending is [won for {x|y}|a draw] with best play.` by a five-man table or, without one, not testable and so a problem. (King and pawn against king may be tested exactly.)

**Sound, but not the best**
- `This still wins, but {Bt} was quicker(: the pawn becomes a queen in [two|three] moves).` both before and after are won for X: a mate line, or a lead of at least 5 in material and no mate against X. The pawn: {Bt} moves it, and in `before.line` it becomes a queen with X's second or third move.
- `{Bt} was [just as good|a little better](, and {does}).` only for Best, Excellent and Good.

- `This still wins, but {Bt} was checkmate.` both are won as above, and {Bt} mates at once.

**Errors, level A**
- `This loses {amount}(: {Y} can play {Rp}).` in the played line, at some moment within 6 half-moves (also counting captures played out) X is behind by at least this compared with B, and stays so to the end of the line or for 6 more half-moves; or the reply wins it by itself.
- `This loses the {piece} on {sq}.` X's piece, there in P, is taken within 6 half-moves, and the material of the line shows the loss.
- `{Y} can take the {piece} on {sq} with {move}(, or the {piece} on {sq} with {move}).` · `{Rp} attacks the {piece} on {sq}, and then {Y} can take the {piece} on {sq}.` legal, in P or along `after.line`.
- `{X} missed {Bt}, taking the {piece}(, which nothing protected).` · `{Bt} would have won {amount}.` · `The {piece} on {sq} was free: {X} could play {Bt}.` "free", "nothing protected": no legal capture back.
- `Now it can no longer be taken.` · `Now {Y} can go on with {Rp}.`
- `This allows {move}.` a mate in one in P. · `This allows mate in {n}: {line}.` `after.winner` is Y; the line is `after.line` from its start and ends in mate.
- `{X} had mate in {n}: {line}.` · `{X} missed {move}.` (a mate in one) the same for `before.line`.
- `Now {Rp} starts a forced mate.` `after.winner` is Y and `after.line` ends in mate. · `{X} missed a forced mate, starting with {Bt}.` the same for X and `before.line`.
- `This lets {Y} draw by repeating moves.` · `{X} could have drawn by repeating moves.` the line comes back to a position of `history` or of itself. · `This is stalemate, a draw.` · `This leaves too little material to win, a draw.`

**Errors, levels A and B** (labels Inaccuracy, Mistake, Blunder, and Miss)
- `This gives {xs} {piece} away: {Rp} takes it(, and nothing takes back).` the piece that moved, not a pawn or king; {Rp} captures it, and Y comes out ahead by at least its value less 1, counting what the played move took. "nothing takes back": no legal capture on that square after it.
- `This leaves {xs} {piece} on {sq} where the {piece} can take it.` a piece of X, not a pawn, that did not move. That piece of Y can legally take it in P and wins at least 2 by it, and could already take it in B if it were Y's turn. · `Now the {piece} can take {xs} {piece} on {sq}.` the same, but it could not take it in B.
- `{Bt} moves it to safety.` `{Bt} protects it.` "it" is the piece of X named last. {Bt} moves it, and it is not lost where it goes; or {Bt} is another move, and the piece that makes it could then take back there, and it is not lost.
- `This loses {items}( for {items}): {line}.` for losses without a name of their own: "the queen and a rook for a knight". Items are one or two kinds of pieces with their number ("a rook", "two pawns", "the queen"), at least one side has two kinds or a plural. They are exactly what each side loses in the moves that are shown, with the captures that follow at once on the last square; equal pieces that went on both sides, and a knight against a bishop, are not counted. · `This loses material: {line}.` when no name fits: at least 2 points are lost for good, and the last move shown is a capture. The moves shown may be six when the sixth wins something back.
- `This loses {amount}: {line}.` · `This loses the {piece} on {sq}: {line}.` two to five half-moves from the start of `after.line`. At the end of them X is behind by the amount compared with B, and stays so as above; or their last move takes that piece, which stood there in P, and the material shows the loss.
- `You can win the {piece} on {sq} now: {Rp}.` · `You can win {amount} now: {Rp}.` only when Y is "you". {Rp} takes that piece and wins at least its value less 1 (a pawn: 1), or the amount.
- `You can checkmate now: {Rp}.` · `You have mate in {n} now: {line}.` only when Y is "you": as "This allows ...".
- `{Y} [was|were] threatening {move}(, which {does}), and this does not stop it.` as "and this stops it", but in P the move is still legal and still mates or wins at least 2.
- `Nothing is lost at once, but {Bt} was the stronger move.` level C, also B, and only for an Inaccuracy: a Mistake or a Blunder must not argue against its own label. In P no move of Y mates and no capture of Y wins 1 or more.

**What the label itself proves** (levels A, B and C, only for a Mistake or a Blunder, when no concrete cause is told)
W is X's winning chance before the move and V after it, 0 to 100, worked out from `cp` with the curve of the labels
(100 / (1 + exp(-0.00368208 * cp)), cp cut at 1000; a mate is 100 or 0). No number is ever told.

| Sentence | Limits |
|---|---|
| This turns a winning game into a losing one for {x}. | W at least 75, V at most 35 |
| This turns a winning game into an even one for {x}. | W at least 75, V 40 to 60 |
| This throws away most of {xs} advantage. | W at least 60, V at least 40, at most a third of what W had above 50 is left |
| This gives back a large part of {xs} advantage. | W at least 65, more than a third and at most two thirds of it is left |
| This turns a good game into a difficult one for {x}. | W 60 to 75, V below 40 |
| This turns an even game into a difficult one for {x}. | W 40 to 60, V at most 35 |
| This makes a difficult game much harder for {x}. | W below 40, V at least 10 lower |
| Now you are clearly better. | only when Y is "you"; V at most 35 |
| This lets you back into the game. | only when Y is "you"; W at least 60, V 40 to 60 |
| {Xs} position gets much worse after this. | V at least 10 lower |

**Errors, level B**
- `[After this,|Now] {Y} can play {Rp}, which {does}( and {does}).` · `[After this,|Now] {Rp} {does}( and {does}).` · `Now {Y} can give {two|three} checks in a row: {move}, {move} and {move}.` along `after.line`.
- `[After this,|Now] {xs} king has fewer pawns in front of it than after {Bt}.` · `... there are more open files next to {xs} king than after {Bt}.` · `... {xs} pieces have fewer safe squares than after {Bt}.` true at the last three half-moves that both lines have. Pawns: files of the king and its neighbours with an own pawn one or two ranks ahead. Open files: those three files without an own pawn. Safe squares: legal-looking moves of X's knights, bishops, rooks and queen to squares that no cheaper piece and no pawn of Y attacks; at least 8 fewer.
- `A few moves later in the best line, a piece is lost.` X is behind by at least 3 compared with B at the end of both `levels[16].after` and `levels[20].after`, and not in the first 6 half-moves.

**The better move**
- `{Bt} [was a little better|was better|was much better](: it {does}(, and {does})).` in this order for Inaccuracy, Mistake, Blunder.
- `{Bt} was better: it prevents this( and {does}).` with the three strengths, also `Castling was better: it prevents this.` Only after a sentence about what {Y} can play or win next. After {Bt} that same reply is not legal, or it no longer does the first thing that was said of it.
- `After {Bt}, {X} could go on with {move}, which {does}( and {does}).` the third half-move of `before.line`. `Castling` stands for {Bt} when it is castling.
- `Castling [was a little better|was better|was much better].` the same when {Bt} is castling. Also `Castling was [just as good|a little better].` for the sound labels.
- `{Bt} keeps the {piece} on {sq} safe.` or `... keeps it safe.` X's piece (or the last piece named); in `before.line` it is not taken without being taken back in 6 half-moves.
- `With {Bt}, {X} would only trade {pieces}: {move} {move}.` the two moves follow {Bt} in `before.line`.

**Special labels**
- Great: `The only good move.` · `The only move that keeps {X} in the game.` label is Great. · `If {X} [play|plays] {Ot} instead, {Y} can play {move}, which {does}.` the second move of `others`. · `If {X} [play|plays] {Ot} instead, {Y} can take the {piece} on {sq}.`
- Brilliant: `A brilliant sacrifice.` label is Brilliant. · `{X} offer(s) the {piece} on {sq}.` that piece can legally be taken in P. · `{X} leave(s) the {piece} on {sq} to be taken.` the same, for a piece that is not the one that moved. · `If {Y} [take|takes] it with {move}, {X} can take back with {move}.` the second captures on the same square. · `If {Y} [take|takes] it with {move}, {X} can play {move}, which {does}.` the first is `offer.take`, the second legal after it. · `If not, {does}.` as "the {piece} attacks ...". · `After {Rp}, {X} can go on with {move}(, which {does}).` second move of `after.line`.
- Miss: any level A sentence, and `After {Mv} the chance is gone.` the gain or the mate of `before.line` is not there in P or `after.line`. · `{X} missed a chance: {Bt} {does}( and {does}).` · `{Y} had just made a mistake, and {X} could have played {Bt}(, which {does}( and {does})).` `special` is Miss.
- Book: `This is the {opening name}(, {variation}).` exactly as given, "the" left out before a possessive of a person. · `A known opening move.` the label is Book; no opening needs to be given. · `It is a risky one.` `loss` is 5 or more. · then what the move does, or a level B sentence about what {Y} can play next. The level is 'book'. No error words.
- Forced: `The only legal move.` · `{X} [has|have] no other legal move.` `legalMoves` is 1.
