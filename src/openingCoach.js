import { positionPlan } from './openingPlans.js';
import { Chess } from 'chess.js';
import { canDetectOpening, positionKey, openingAt } from './openings.js';

// Lessons are attached to the position before a specific legal move. This
// preserves transpositions without borrowing a plan from later in the game.
const plans = new Map();
function line(start, lessons) {
  const board = new Chess();
  if (start) board.loadPgn(start);
  for (const [san, text, squares] of lessons) {
    const move = board.move(san);
    plans.set(positionKey(move.before) + ' ' + move.lan, { kind: 'curated', text, squares: squares.split(' ') });
  }
}

line('', [
  ['d4', 'White takes space in the centre and opens the c1 bishop’s diagonal. The queen already backs up the pawn on d4.', 'd4 c1 d1'],
  ['Nf6', 'Black controls e4 with a knight, making it harder for White to build a big pawn centre with e4.', 'f6 e4'],
  ['c4', 'The c4 pawn controls d5. White can now develop the knight to c3 without blocking the c-pawn.', 'c4 d5 c3'],
  ['g6', 'Black prepares to put the bishop on g7. From there it can pressure d4 once the f6 knight moves.', 'g7 f6 d4'],
  ['Nc3', 'The knight supports a future e4 push and adds a second attacker to d5 alongside the c4 pawn.', 'c3 e4 d5'],
  ['Bg7', 'Black completes the fianchetto. When the knight leaves f6, the bishop will look straight down the diagonal at d4.', 'g7 f6 d4'],
  ['e4', 'White builds a three-pawn centre. Black can challenge d4 with a later …e5 or …c5 break.', 'c4 d4 e4'],
  ['d6', 'The d6 pawn supports …e5. That break would challenge White’s d4 pawn and give Black a foothold in the centre.', 'd6 e5 d4'],
  ['Nf3', 'White reinforces d4 before Black can challenge it with …e5 or …c5.', 'f3 d4'],
  ['O-O', 'Black tucks the king behind the g7 bishop before opening the centre. The rook on f8 can support a later …f5 break.', 'g8 g7 f8'],
  ['Be2', 'White clears the last square between king and rook, preparing to castle before the centre opens.', 'e2 f1 g1'],
  ['e5', 'Black finally challenges d4. If White closes the centre with d5, Black can move the f6 knight and prepare …f5.', 'e5 d4 f6'],
]);
line('1. d4 Nf6 2. c4 g6 3. Nc3 Bg7', [
  ['Bf4', 'White develops the bishop before playing e3, so it won’t be locked behind the pawns. The bishop also watches c7.', 'f4 e3 c7'],
  ['d6', 'Black blocks the bishop’s diagonal to c7 and supports the …e5 break against White’s centre.', 'd6 e5 c7'],
  ['e3', 'The e3 pawn reinforces d4 and frees the f1 bishop. White’s other bishop is already outside the pawn chain on f4.', 'e3 d4 f4'],
]);
line('1. d4', [
  ['d5', 'Black matches White in the centre and controls e4. White can challenge d5 from the side with c4.', 'd5 e4 c4'],
  ['c4', 'White offers the c-pawn to draw Black’s d-pawn away from the centre. That would make it easier to play e4.', 'c4 d5 e4'],
  ['e6', 'Black backs up d5 and opens the f8 bishop’s diagonal. The trade-off is less room for the bishop on c8.', 'e6 d5 c8'],
]);
line('1. d4 d5 2. c4', [
  ['c6', 'Black supports d5 with the c-pawn, leaving the c8 bishop free to develop before …e6.', 'c6 d5 c8'],
]);
line('1. d4 d5 2. c4', [
  ['dxc4', 'Black accepts the gambit and gives up control of e4. White can build a centre while preparing to recover the pawn.', 'c4 e4'],
]);
line('1. d4 d5', [
  ['Bf4', 'White gets the bishop outside the pawn chain before e3. A later c3 can reinforce d4 and complete the London setup.', 'f4 e3 c3'],
]);
line('1. d4 Nf6 2. c4 e6 3. Nc3', [
  ['Bb4', 'The bishop pins the knight that supports e4. Black can trade on c3 to damage White’s pawn structure if the b-pawn recaptures.', 'b4 c3 e1'],
]);
line('1. d4 Nf6 2. c4 g6 3. Nc3', [
  ['d5', 'Black challenges c4 immediately. After cxd5 and …Nxd5, White can build a centre that Black will try to undermine.', 'd5 c4 f6'],
]);

line('', [
  ['e4', 'White claims space in the centre and opens diagonals for the queen and f1 bishop. The pawn also controls d5.', 'e4 d5 f1'],
  ['e5', 'Black takes a share of the centre and controls d4. The e5 pawn is a natural target for White’s knight.', 'e5 d4'],
  ['Nf3', 'White develops with a threat against e5 and clears g1 for castling.', 'f3 e5'],
  ['Nc6', 'The knight protects e5 while developing. It also makes an immediate d4 push easier for Black to challenge.', 'c6 e5 d4'],
  ['Bb5', 'White puts pressure on the knight defending e5. Trading on c6 can weaken that pawn, but taking it right away can let Black hit back.', 'b5 c6 e5'],
  ['a6', 'Black asks the bishop to decide between trading on c6 and retreating. A retreat to a4 gives Black the option of …b5 later.', 'a6 b5 a4'],
  ['Ba4', 'The bishop keeps pressure on c6 and avoids giving up the bishop pair.', 'a4 c6'],
  ['Nf6', 'Black develops with an attack on e4. White can castle and use the rook to support the e-pawn.', 'f6 e4'],
  ['O-O', 'Castling brings the rook to f1. It can move to e1 to support the e4 pawn.', 'g1 f1 e1'],
  ['Be7', 'Black clears f8 to castle and keeps the bishop out of reach of a d4 pawn push.', 'e7 f8 g8'],
  ['Re1', 'White reinforces e4, so the knight on f6 can no longer take that pawn without an immediate rook recapture.', 'e1 e4'],
  ['b5', 'Black drives the bishop away from the c6 knight and gains space on the queenside.', 'b5 a4 c6'],
  ['Bb3', 'The bishop switches diagonals. It now looks toward f7, a pawn next to Black’s king.', 'b3 f7'],
  ['d6', 'Black adds another defender to e5 and makes room for the bishop on c8.', 'd6 e5 c8'],
  ['c3', 'White prepares d4 with a pawn behind it. The move also gives the bishop a retreat square on c2.', 'c3 d4 c2'],
]);
line('1. e4 e5 2. Nf3 Nc6', [
  ['Bc4', 'The Italian bishop targets f7, defended only by the king. White is also ready to castle.', 'c4 f7'],
  ['Bc5', 'Black puts the bishop on an active diagonal toward f2. White can gain time by preparing d4 to attack it.', 'c5 f2 d4'],
  ['c3', 'White prepares d4. If Black exchanges on d4, the c-pawn can recapture and rebuild the pawn centre.', 'c3 d4'],
  ['Nf6', 'Black attacks e4 before White can establish both central pawns side by side.', 'f6 e4'],
  ['d4', 'This pawn break attacks the bishop on c5 and the pawn on e5 at the same time.', 'd4 c5 e5'],
]);
line('1. e4 e5 2. Nf3 Nc6', [
  ['d4', 'White opens the centre early. If Black takes on d4, the f3 knight can recapture on a central square.', 'd4 e5 f3'],
]);
line('1. e4', [
  ['c5', 'Black contests d4 from the flank. If White plays d4, Black can trade a wing pawn for a central pawn.', 'c5 d4'],
  ['Nf3', 'The knight prepares d4 by standing ready to recapture there after …cxd4.', 'f3 d4'],
  ['d6', 'The d6 pawn controls e5. If White advances there after …Nf6, Black has the option of taking the pawn.', 'd6 e5 f6'],
  ['d4', 'White opens the centre before Black has castled. The knight on f3 is ready to recapture on d4.', 'd4 f3'],
  ['cxd4', 'Black exchanges the c-pawn for a central pawn. The half-open c-file can later give a rook a target on c2.', 'c5 d4 c2'],
  ['Nxd4', 'White centralizes the knight on d4, where it controls b5, f5 and e6.', 'd4 b5 f5 e6'],
  ['Nf6', 'Black develops and attacks e4, encouraging White to defend the pawn with Nc3.', 'f6 e4 c3'],
  ['Nc3', 'The knight protects e4 and makes it harder for Black to break in the centre with …d5.', 'c3 e4 d5'],
  ['a6', 'The Najdorf move discourages White’s pieces from landing on b5 and prepares queenside expansion with …b5.', 'a6 b5'],
]);
line('1. e4', [
  ['e6', 'Black prepares …d5 to challenge e4. The bishop on c8 will need a route around the light-square pawn chain.', 'e6 d5 c8'],
  ['d4', 'White takes the centre while Black prepares …d5. The two pawns control c5, d5, e5 and f5.', 'd4 e4'],
  ['d5', 'Black strikes at e4. If White advances to e5, the base of White’s pawn chain on d4 becomes a target.', 'd5 e4 d4'],
  ['e5', 'White closes the centre and takes space on the kingside. The d4 pawn now supports e5.', 'e5 d4'],
  ['c5', 'Black attacks the base of the pawn chain on d4. Undermining it can also weaken e5.', 'c5 d4 e5'],
]);
line('1. e4', [
  ['c6', 'Black prepares …d5. In the Caro-Kann, the bishop on c8 can then develop before …e6 closes its diagonal.', 'c6 d5 c8'],
  ['d4', 'White occupies the centre before Black challenges e4 with …d5.', 'd4 e4 d5'],
  ['d5', 'Black attacks e4. If White exchanges on d5, the c6 pawn can recapture and maintain a central pawn.', 'd5 e4 c6'],
  ['e5', 'White gains space and takes f6 away from Black’s knight. Black can develop the c8 bishop before …e6.', 'e5 f6 c8'],
]);
line('1. e4', [
  ['d5', 'Black immediately challenges e4. Recapturing with the queen can give White a chance to develop with tempo.', 'd5 e4'],
  ['exd5', 'White exchanges central pawns. If the queen takes back on d5, Nc3 develops a piece with an attack.', 'd5 c3'],
  ['Qxd5', 'Black restores material equality, but the exposed queen gives White a target on d5.', 'd5 c3'],
  ['Nc3', 'White develops the knight with tempo by attacking the queen on d5.', 'c3 d5'],
]);
line('', [['c4', 'White controls d5 from the flank and keeps both central pawns flexible.', 'c4 d5']]);
line('', [['Nf3', 'The knight controls e5 and d4 while White keeps the choice of central pawn structure open.', 'f3 e5 d4']]);

function planFor(move, previous) {
  const exact = plans.get(positionKey(move.before) + ' ' + (move.uci || move.lan));
  return exact || positionPlan(move, previous);
}

// Explain the first reply and response in an already verified engine line.
// Avoid borrowing a plan from a different position or silently accepting
// stale analysis. Never promote the example to a recommendation.
export function openingExample(explanation) {
  if (!explanation?.opening || explanation.provisional || explanation.lineStatus !== 'legal') return [];
  const steps = [];
  let previous = explanation.move;
  for (const next of explanation.response.slice(0, 2)) {
    if (next.before !== previous.after) return [];
    steps.push({ move: next, plan: planFor(next, previous) });
    previous = next;
  }
  return steps;
}

function bookOption(move, book) {
  const key = positionKey(move.before);
  const moves = new Chess(move.before).moves({ verbose: true })
    .filter(m => book.keys.has(positionKey(m.after)));
  // Favor a move with a lesson. These are examples, never engine rankings.
  const selected = moves.find(m => plans.has(key + ' ' + m.lan)) || moves[0];
  return selected ? { uci: selected.lan, san: selected.san, plan: planFor(selected).text } : null;
}

export function openingGuide(game, index, book) {
  const lessons = [];
  if (!canDetectOpening(game) || !index?.positions || !book?.keys || index.revision !== book.revision) return lessons;
  let family = null, exit = null;
  const prefix = [];
  for (let ply = 1; ply <= game.moves.length; ply++) {
    const move = game.moves[ply - 1];
    if (exit && ply > exit + 4) break;
    const key = positionKey(move.after);
    prefix.push(move.uci);
    if (!exit && !book.keys.has(key)) exit = ply;
    if (!exit) family = openingAt(index, key, prefix) || family;
    if (exit === 1) break;
    const plan = planFor(move, game.moves[ply - 2]);
    const status = exit === ply ? 'departure' : exit ? 'plan' : 'book';
    if (status === 'departure') lessons[ply - 1].status = 'last';
    lessons[ply] = {
      ply, before: move.before, fen: move.after, uci: move.uci, status, family, plan,
      option: status === 'departure' ? bookOption(move, book) : null,
    };
  }
  return lessons;
}
