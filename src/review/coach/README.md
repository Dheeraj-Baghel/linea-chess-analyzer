# The review coach

The coach explains a grade. It cannot award a label, change a score, search a position, or save a review. All computation is local. For a first trace, follow `better-attack` through `lesson.js`, `checkLesson.js`, `picture.js` and `wordLinks.js`.

## From saved result to card

1. `../ui/reviewView.js` combines quick, deeper and special results. `input.js` selects the board before and after the move, label, user side, history, saved lines and available alternatives. The first line move before play is the recommendation; after play it is the opponent’s reply.
2. `../ui/useCoach.js` requests the visible move first, then neighbours. The worker calls `lesson(input)`. Keep the same input with the visible answer: new lines are not evidence for an old card. The cache distinguishes different histories reaching the same board.
3. `../facts/` supplies legal moves, exchanges and threats. `comment.js` writes the technical note; `check.js` checks it. The result stays in `exact` for Explain. The default lesson is assembled from facts, not by stripping notation from this note.
4. `outcomeLesson` in `lesson.js` selects the material, mate, reply, alternative or quiet result. `causes.js` adds a proved cause except in Book. `ideas.js` tests quieter improvements, `finish.js` checks the finish and `endings.js` handles endings. `purpose.js` supports meaningful alternatives.
5. `points.js` preserves and orders important facts. `contrastExample` removes misleading Great examples. `wording.js` checks lasting attacks and simplifies prose. `teach` in `teaching.js` adds context or a principle when there is room; `clarifySafety` can replace a bare comparison.
6. `reading.js` makes the final card readable across clauses. It can introduce a verified capture, remove activity by a piece taken at once, drop a redundant owner and distinguish two pieces by their actual locations.
7. `checkDraft` is for selection; `checkProse` checks the underlying claims. `checkLesson` is the public reader. `checkReading.js` verifies the new wording on chess.js boards, then checks the capture and original clauses separately with the full reader. Do not display drafts or accept a sentence based on string matching alone.

## Evidence and display

- A `linea-lesson-1` card has `level`, `exact`, parallel `parts` and `sentences`. A part has `kind`, `from` (`before` or `after`), UCI `moves` and `words`. Concatenate literals and linked `{text, squares}` tokens exactly. No more than three sentences or 40 words.
- Optional proof fields are not new kinds. `captureLead` introduces the played capture; `afterCapture` joins the same actor. `shortOwner` needs the same side at the end of the preceding sentence. `articles` records a word index and the old article so the checker can reconstruct the exact prior grammar. A change never licenses a different piece or move.
- Links locate the **physical piece after the game move**. Track its origin across the two lines. Never substitute another piece of that type or point at a captured piece. Empty links can name historical pieces. Never infer a move from prose.
- `../ui/screenData.js` rejects stale input. `picture.js` maps each kind to one layer. Show the main idea and relevant correction, not every candidate arrow. Green recommends, red warns, blue shows activity, yellow singles something out, purple marks an offer. `../../Board.jsx` keeps these separate from player drawings.
- `wordLinks.js` measures exact text ranges. `ideaFocus.js` selects the marks that belong to each idea. `../ui/CoachFocus.jsx`, `Comment.jsx` and `wordFocus.js` handle pointer, tap and keyboard focus. Leaving or clearing focus restores the resting picture.
- `../glossary/prompts.js` matches the proved kind and wording to entries. Not every linked term needs a visible question. `WordPanel.jsx` shows the game evidence if available; `words.js` and `boards.js` supply the separate teaching example and Learn dictionary.
- Explain opens the technical note and saved lines. A preview or playback must be requested. Do not show a recommendation or its links in an unsolved Practice exercise.

## Boundaries

Treat the arrays returned by `reach()` and `rays()` as read-only: jump destinations and rays are shared across games. Sort a copy. `coach-order.test.js` freezes these tables and compares a card before and after an unrelated fork.

No notation in the plain lesson. Never infer intent from the engine’s choice. A legal attack alone does not prove a win, fork, trap or future plan. Recount recaptures and promotions; an even trade is not a loss. A line illustrates a possibility unless forcing play has been proved.
A good capture is stated before a secondary idea unless an outcome already accounts for it or takes priority. Do not describe a guard, line or control that disappears when the saved reply recaptures the mover. Keep verified checks, threats and consequences for other pieces. “The other” needs two friendly pieces of that type; a matching name alone never proves identity.
Compare the game move too. If both moves newly attack or guard the same target with the same type, distinguish the other square or the other piece. Compare both checks, home-bishop mobility and open files likewise. A Great capture warning requires a positive exchange gain strictly greater than the gain on the same victim now. For other replies compare legality, targets, gain and risk to the replying piece. Omit an uncertain example.

## Adding a kind

1. Add a candidate in the relevant writer and an independent proof in the reader. Specify the mover, evidence start, legal line, current links, comparison and failure conditions. Do not replace a more important correction with optional context.
2. Add exactly one row below, a `PICTURE_TYPES` entry, an `IDEA_WORDS` entry (explicitly empty if appropriate), and any focus or glossary rule. Do not rely on a generic UI fallback.
3. Test a real positive and a close negative. Mutate the destination, owner, piece and reply separately. Check both orientations, loss of focus and Practice concealment. A kind missing in a game sample can still be legal.
4. From the checkout with Node 24 and installed dependencies: `node_modules/.bin/vitest run --maxWorkers=1 tests/unit/coach-*.test.js tests/unit/glossary*.test.js tests/unit/review-*.test.js` and `node_modules/.bin/eslint src/review`. The lesson, picture and word tests read this list. Replay recorded games and compare the score and evidence exports before release.

### Closed sentence list

These are evidence contracts, not literal templates. X and Y are the mover and opponent; A and D the attacker and defender; P, Q and R stand for linked pieces. The reader defines the permitted wording and exact thresholds.

| Kind | What must be true |
|---|---|
| `point-attack` | P attacks Q, or a line opens for P to attack Q. |
| `point-after` | If Y takes P, another piece can attack the same target, possibly by taking back or giving check. |
| `point-block` | P blocks the check, the attack on Q or the next push of a passed pawn. |
| `point-pin` | P pins Q to the king or a more valuable piece. |
| `point-uncover` | If the knight moves, P can take the queen. |
| `point-trap` | The named target has no safe legal flight; check replies, not just attacked squares. |
| `point-stop` | A named threat was prevented. For a stopped check, name the checker directly and verify the same move no longer checks. |
| `point-answer` | A formerly unanswered capture of the named man is now an even trade. |
| `point-threat` | X threatens to win Q with P, or for a pawn. |
| `point-parry` | Taking P stops the threat to Q. |
| `point-repeat` | This lets Y draw by repeating moves, or X could have drawn by repeating moves. |
| `point-next` | Next, P can attack Q or check. |
| `better-pin` | The alternative pins a named piece to the king or a more valuable piece, or gives check while retaining a pin by a different attacker. |
| `better-unpin` | Moving the king would have avoided the pin. |
| `better-gain` | Trading queens, checking or attacking Q would have won a rook or a piece. |
| `finish-boxed` | The king’s own pawns or pieces block its way out. |
| `better-purpose` | Prove the particular purpose of the alternative, such as guarding a target, interposing, connecting rooks, freeing a king or avoiding danger. |
| `allows-purpose` | Name the capture or recapture first, an even trade or a trade offer if immediately exchanged, or a real attack or a saved sequence of checks. “Now” excludes an identical earlier attack. |
| `end-king-attack` | The king attacks a new target it could take, or joins an existing attack. |
| `end-king-guard` | The king protects a newly adjacent, attacked or previously unprotected piece. |
| `end-king-own-passer` | The king moves closer to its own surviving passed pawn. |
| `end-king-block` | The king blocks the next push or stands on the clear promotion path of an enemy passed pawn. |
| `end-king-chase` | The king comes closer and could legally capture the enemy passer after each straight advance. |
| `end-king-keeps-out` | The king denies the enemy king a previously legal entry beside a pawn; the moving king is the sole new guard. |
| `end-king-faces` | The kings face each other and Y has to give way. |
| `end-king-general` | With no queens left the king moves nearer the centre. |
| `end-king-near` | The king gets closer to a nearest enemy pawn. |
| `end-king-room` | The king has more room to move now. |
| `end-passer-guarded` | A pawn protects the passed pawn, so the king cannot take it. |
| `end-passer-pair` | Two passed pawns can help each other forward. |
| `end-passer-new` | The pawn has become passed: no enemy pawn ahead on its own or a neighbouring column. |
| `end-runner` | The pawn cannot be caught and can become a queen in N moves. |
| `end-rook-own` | The rook now supports its own passed pawn from behind with no obstruction. |
| `end-rook-enemy` | The rook attacks an enemy passed pawn from behind or stands in its way. |
| `end-rook-row` | The rook reaches the enemy pawn row and attacks a pawn there, or confines the enemy king to the last row. |
| `end-rook-cut` | The rook cuts the king off from all pawns. |
| `end-result` | Best-play win, draw or a thrown result from the king-and-pawn table; also the exact wrong-colour bishop and edge pawn with the defending king in the promotion corner. |
| `end-pawn-chain` | An ordinary pawn advances under the protection of a different pawn. |
| `end-pawn-contact` | The moving pawn physically blocks an enemy pawn’s next straight advance. |
| `end-pawn-exit` | The pawn clears its square for a legal friendly king step. |
| `end-pawn-pair` | Two ordinary pawns come abreast and cover each other’s forward squares. |
| `end-pawn-space` | If the enemy pawn moves up one or two squares, the pawn can legally take it. |
| `end-activity` | A minor piece or rook gains at least two legal non-capturing destinations that are not attacked. |
| `finish-board` | Checkmate: the actual checking piece gives check, plus one necessary protection, covered escape or own blocker. |
| `finish-next` | Y can checkmate in one move: the same explanation on the saved first reply, including promotion or discovered check. |
| `finish-miss` | X missed checkmate in one move: how the saved alternative would have mated. |
| `finish-how` | P could have given check right next to the king, protected by Q. |
| `finish-door` | Only after `finish-next`, absent another cause: the same mate already worked, a prior capture or block is gone, an approach or ray opened, the king moved or an escape was filled. |
| `finish-name` | A matched mating pattern or exact opening sequence names the mate after explaining its geometry. |
| `finish-line` | X/Y can [still] force checkmate, or this lets Y force checkmate: the played check, first checking piece or first action in the saved line. |
| `finish-chance` | X missed a chance to force checkmate: the first check or start of the saved line. |
| `finish-draw` | A legal checking cycle returns to the same position in a saved drawing variation. An alternative draw is not a missed win or an actual repetition claim. |
| `mate` | Checkmate. |
| `mate-next` | Y can checkmate [in one move] with the P. |
| `mate-line` | X/Y can [still] force checkmate [in N moves]. |
| `missed-mate` | X missed a chance to force checkmate [in N moves]. |
| `draw` | Stalemate: the king is not in check, but Y has no legal move. |
| `only-good` | Great introduces the proved explanation, not a general claim about all other moves. |
| `only` | X had only one legal move [to escape check]. |
| `line-cost` | State what the saved continuation costs after accounting for material recovered. |
| `check-then-take` | The checked side has to answer before the actual capture in the saved line. |
| `reply-take` | Y's P can [now] take X's Q [for free] [with check]. |
| `near-promotion` | Y can push the pawn to within one/two steps of promotion. |
| `reply-check` | Y can give check with a P move. |
| `reply-attack` | Y's P can now attack X's Q [which nothing protects]. |
| `missed-take` | X missed a chance to take Y's Q with the P. |
| `better-cover` | New legal support for the threatened piece or a pawn. Distinguish an equivalent guard in the game. |
| `better-attack` | New legal attack by the saved alternative; if the game mover also attacks that target, distinguish the actor or square. |
| `better-open` | The pawn vacates a legal diagonal for a home bishop. If both moves free it, specify a different pawn move. |
| `better` | A distinct legal recommendation with the original degree of improvement. A safety retreat saves at least two points on its original square and loses nothing on arrival. Name only a surviving attacker; otherwise prove loss on the played square or of that same piece with a net loss of at least two in eight reply plies. |
| `offer` | A Brilliant move leaves the named piece legally capturable. |
| `continuation` | In the best line, Y’s P moves (or takes the Q) and X’s R gives check, takes back, takes a piece or attacks one. |
| `offer-follow` | If Y's P takes it, X's Q can [give check (and attack the R)/attack the queen/take the R]. |
| `block` | X's P steps between the Q and the R attacking it. |
| `promotion` | The pawn promotes to the linked piece. State a promotion capture and any check; never link the captured man as still present. |
| `castle` | X castles, bringing the rook towards the centre. |
| `take` | X's P takes a Q [for free/with check/and protects or attacks R]. |
| `recapture` | The actual previous move captured on this same square. State the current recapture and any check. |
| `check` | X gives check with a P move. |
| `pin` | X's P pins the Q to Y's king. |
| `attack` | X's P now attacks Y's Q [which nothing protects]. |
| `answer-check` | X's king steps out of check [from the P]. |
| `guard` | X's P now protects the Q (another P when the same kind). |
| `develop` | X brings the P out [onto the long diagonal] [and attacks the Q]. |
| `open` | X's pawn move opens a path for the bishop only with at least three additional legal squares and no check artefact. |
| `centre` | X puts a pawn in the centre [and attacks the Q]. |
| `support` | The pawn can support a second pawn in the centre. |
| `passed` | X advances a passed pawn. |
| `file` | X places a rook on an open file with no pawns in the way. |
| `escape` | X moves the P out of immediate reach. |
| `back-rank` | X brings the rook back to the first row. |
| `centralise` | X brings the P closer to the centre. |
| `move` | X moves the P (you move your P). |
| `trade-offer` | X [takes back or blocks the check and] offers to trade Ps; or: offering to trade Ps was better. |
| `possible-gain` | Y can win X’s P with the Q. |
| `gain` | X wins a P [with check]. |
| `optional-trade` | X offers to trade Ps. |
| `promotion-risk` | Y’s pawn can take X’s P and become a Q. |
| `settled` | This loses a P [for a Q and a R], or two pieces, or two or three pawns. |
| `net-loss` | Count the remaining loss after an exchange of major pieces. Cancel equal trades first. |
| `trade` | A proved equal exchange, by the played move, a reply or an alternative. The captured mover cannot also be credited with a lasting guard. |
| `fork` | X's P forks the Q and R, attacking both at once. |
| `threat-made` | X threatens to win Y's P [for a Q] with the R. |
| `threat-remains` | Y's P can still take X's Q, but X's R now attacks one of Y's pawns (or a piece). |
| `threat-stopped` | X stops a threat: Y's P was threatening to win X's Q. |
| `advantage` | Describe the change in chances from the mover’s perspective, not its presumed cause. |
| `better-win` | The stronger P move could win a Q [next]. |
| `balance` | This loses X [for Y] with a level A proof, otherwise the opponent can take X [for Y]. “In the next few moves” limits a statement to the visible sequence. |
| `promotion-line` | Y's pawn can become a queen, rook, bishop or knight, immediately or after a few moves. |
| `fork-escape` | X moves a target out of a P fork, though the check is still possible. |
| `fork-remains` | Y threatened a P fork of two named pieces and can still give check that way. |
| `fork-choice` | X missed a P fork, Y can play one, or X threatens one. |
| `punish` | X could have punished Y's mistake with a P check. |
| `great-example` | A different legal choice permits a new reply; a capture must yield at least one point after recaptures. “Another” only for the same type of mover. |
| `sacrifice` | A brilliant sacrifice. |
| `king-room` | A pawn move gives the king an escape square. |
| `line-take` | Y can take X's P with the Q. |
| `kept-in-line` | In the better line, X’s P stays on the board. |
| `still-wins` | This still wins, but it missed checkmate in one move. |
| `great-fork` | The alternative permits a profitable fork not equally available in the game; replay both targets and the risk to the forking piece. |
| `stopped-fork` | X stops a P fork against two named targets. |
| `cause-existing` | X's P was already under attack [and this move leaves it there]. |
| `cause-ignored` | An existing threat in the saved evidence is still effective after the game move. |
| `cause-landing` | X moved the P to a square that Y's Q attacks. |
| `cause-exchange` | The P was protected by Y's Q. |
| `cause-only` | The P was the only piece protecting X's Q. |
| `cause-cutoff` | The P blocks the friendly Q’s line to R. |
| `cause-opened` | Moving the P opened the line from Y's Q to X's R. |
| `cause-pinned` | X's P cannot take back because it is pinned to the king. |
| `cause-king` | X's king cannot take back because the square is attacked. |
| `cause-count` | X's P is now attacked twice and protected only once. |
| `cause-lured` | The check or capture forces D's P away from Q. |
| `cause-between` | A gives check before taking back; or A attacks a queen before taking back. |
| `cause-fork` | A's P forks D's Q and R. |
| `cause-pin` | A's P pins D's Q to the king. |
| `cause-skewer` | A's P skewers the king and Q, forcing the king to move. |
| `cause-discovered` | A's P moves aside to let Q attack D's R. |
| `cause-discovered-check` | A's P attacks Q and uncovers a check from A's R. |
| `cause-trapped` | A's P attacks Q, which has no safe square. |
| `cause-removed` | A takes the P guarding Q. |
| `cause-loose` | D's P was unprotected, so A's Q could have taken it. |
| `cause-missed-pin` | D's P was pinned to the king and could not take back. |
| `cause-double-check` | Both pieces give check, so only the king can move. |
| `cause-check-attack` | A's P can give check and attack D's Q at the same time. |
| `cause-pressure` | A's P can attack D's Q next. |
| `cause-two` | After A's move D's P and Q are both attacked. |
| `cause-bishop-offer` | If the castled king takes the bishop, the rook or other victim loses its only protector. |
| `idea-offer` | X offers a pawn, or leaves one on offer if a different piece moved. |
| `idea-offer-reply` | Y can take it [for free]. |
| `idea-develop` | An uncapturing knight or bishop leaves its own original home square for another rank. |
| `idea-ready` | The mover cleared its own king–rook lane. |
| `idea-shield` | Only after a verified castle. |
| `idea-rooks` | Exactly two rooks become connected on a clear rank or file. |
| `idea-file` | Rook changes files; no friendly pawns anywhere on the new file and no immediate friendly obstruction ahead other than a rook or queen. “No pawns” requires no enemy pawn either. |
| `idea-diagonal` | Bishop newly on a corner-to-corner diagonal. |
| `idea-post` | A friendly pawn legally guards the moved knight or bishop on its fourth to sixth rank. |
| `idea-passer` | The moved piece newly and legally supports an existing friendly passed pawn on its fourth rank or beyond, or the empty square of its next legal advance. |
| `idea-near-passer` | A non-capturing king move, not castling, reduces the maximum of rank and file distances to an actual passed pawn, to at most three. |
| `idea-entry` | The opponent previously had a safe non-capture into X's half giving check or threatening a loose or more valuable target. |
| `idea-unpin` | Removing a specific piece before exposed its king to a new slider attack; removing the same man now does not. |
| `idea-room` | A bishop, knight or rook has at least three additional distinct legal destinations. |
| `idea-bishops` | X captured a bishop. |
| `idea-ahead` | Queen-for-queen or rook-for-rook capture and actual immediate recapture. |
| `idea-centre-path` | A pawn advances without capture to one of the four central squares. |
| `idea-path` | A friendly bishop, rook or queen gains at least three legal destinations through the newly vacated square, including that square and one beyond it. |
| `idea-return` | The actual previous capture and this capture are on the same square. |
| `idea-aim` | The moved slider now lines up with the opposing king or queen with exactly one intervening piece. |
| `idea-control` | A non-king, not pinned, increases its count of controlled central squares. |
| `idea-pair` | The moved piece gains two distinct attacks, two distinct protections, or one of each. |
| `idea-safe` | The piece could legally be captured before, not now. |
| `idea-central` | A bishop or knight moves into the four central squares and makes a new legal attack or defence from there. |
| `idea-alt-room` | Only the better move gives a bishop, knight or rook at least three extra legal destinations. |
| `idea-alt-path` | Only the alternative adds six or more legal options overall and opens that actual route (at least three extra legal destinations for the slider) beyond the vacated square for the named slider. |
| `idea-alt-develop` | The better move develops a home bishop or knight and the game move does not. |
| `idea-home` | Immediately after the development alternative only. |
| `idea-alt-centre` | Only the alternative puts a pawn on one of the four central squares. |
| `idea-alt-file` | A rook changes files to one without friendly pawns and with a usable forward line; the actual move did not reach the same kind of file. |
| `idea-alt-castle` | Actual best move is legal castling. |
| `idea-gap` | The played pawn move weakens the king’s shelter and the alternative preserves it. |
| `idea-recapture` | A pawn capture creates a doubled or isolated pawn that the alternative avoids. |
| `idea-doubled` | Only the played move increases the excess of pawns over occupied files. |
| `idea-isolated` | Only the played move increases the count of pawns without a friendly pawn on either neighbouring file. |
| `idea-queen` | The queen leaves its home square early, with three or more home minor pieces and no attack on it beforehand. |
| `idea-rights` | Castling rights go from some to none without castling. |
| `idea-retreat` | A non-king piece steps back although not attacked; the alternative does not retreat and leaves the source occupied. |
| `idea-repeat` | The history proves that the same piece just moved on X's previous turn. |
| `standing` | Context for a good move, based on verified chance bands or a forced reply. “Stays even” requires the same even band on both sides of the move. |
| `standing-material` | After a lone recapture with a quiet saved answer: equal counts for every type, or exactly one type differs. |
| `principle-give-pair` | An even piece trade. |
| `principle-pair` | A safe, lasting new pair on a good pawn capture, not a piece just won. |
| `principle-pair-choice` | The same pair on a weak capture; the alternative takes on the same square without creating the pair. |
| `principle-again` | Actual history of the moved piece, not a square visit. |
| `principle-queen` | First queen move from home, no capture, at least three minor pieces at home and a developing alternative. |
| `principle-queen-hit` | A developing enemy knight or bishop can legally attack that queen. |
| `principle-rights` | An unforced king move forfeits castling rights with both queens still present. |
| `principle-ahead` | First even exchange while sufficiently ahead. If the trade is already named, explain the benefit without repeating the pieces. |
| `principle-behind` | An even piece exchange on a weak move while behind by at least three points. |
| `principle-cover` | An unforced pawn move reduces the two-row shelter in front of a flank king. |
