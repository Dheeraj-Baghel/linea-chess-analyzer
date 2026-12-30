import { Chess, SQUARES } from 'chess.js';
import { PIECE_NAMES } from '../chess.js';
import { moveText } from './lessonModel.js';

// These plans describe the opening family. Concrete moves below are always
// calculated from the actual position, including late deviations.
const themes = [
  ['Sicilian Defense', 'In an Open Sicilian, White often trades the d-pawn for Black’s c-pawn. Use the extra central space to develop quickly. Before launching a kingside attack, check whether Black can break with …d5.', 'The half-open c-file can give a rook a target on c2. Time …d5 carefully. If White can simply take twice, prepare the break with development first.'],
  ['French Defense', 'With pawns on d4 and e5, the base on d4 matters as much as the advanced pawn. Meet pressure on d4 before using the extra kingside space.', 'Challenge the pawn chain with …c5 against d4 or …f6 against e5. When the centre opens, look for a route out for the light-squared bishop.'],
  ['Caro-Kann Defense', 'If Black trades on e4, use the open lines to bring the pieces out quickly. In the Advance structure, protect d4 before starting a flank attack.', 'A common goal is to develop the c8 bishop before playing …e6. Look for …c5 to challenge d4 when the pieces can support the break.'],
  ['Ruy Lopez', 'The pressure on the c6 knight is a means to challenge e5. In closed lines, c3 and d4 build a centre while the b1 knight can reroute through d2 and f1.', 'Resist the urge to chase the bishop at any cost. Prepare …d5 or counterplay on the queenside, and keep an eye on the defence of e5.'],
  ['Italian Game', 'The bishop on c4 targets f7, but an attack needs support. Prepare d4 with c3 or play d3 first to secure e4 and finish development.', 'Control d4 and keep f7 covered. A well-timed …d5 can hit the bishop on c4 and open the centre before White builds an attack.'],
  ['Scotch Game', 'The early d4 break opens the position. Use the open files and develop the queenside before spending more moves on the central knight.', 'Gain time against the knight on d4 and challenge e4. In open positions, castling and active pieces often matter more than holding an extra pawn.'],
  ['Queen’s Gambit', 'The c-pawn challenges the support of Black’s centre. After an exchange on d5, decide whether the structure favours e4 or a queenside minority attack.', 'If taking on c4, compare keeping the pawn with returning it for development. In closed lines, prepare …c5 or …e5 to challenge White’s centre.'],
  ['King’s Indian Defense', 'In a closed centre, c5 can open queenside files. Count how many moves Black needs to attack your king before committing to a pawn race.', 'The g7 bishop wants an open diagonal. Choose between …e5 and …c5 to challenge d4. In locked positions a later …f5 can open kingside lines.'],
  ['Nimzo-Indian Defense', 'If the c-pawns double, use the bishop pair and central space before Black can fix those pawns as targets.', 'The pin on c3 makes e4 harder to arrange. If you exchange on c3, use pressure on the c-file and central breaks to keep the bishops contained.'],
  ['English Opening', 'The c-pawn contests d5 from the flank. Decide whether to support a d4 break or keep the long diagonal open for a bishop on g2.', 'Challenge White’s grip on d5 with central pawns. When the centre opens, check whether a bishop on g2 will gain a target on the queenside.'],
  ['London System', 'With the bishop outside the pawn chain, support the e5 outpost and prepare e4. Watch b2 if the queen comes to b6.', 'Pressure d4 with …c5. A queen on b6 can ask White to defend both b2 and the centre, but calculate the cost of grabbing a pawn.'],
  ['Slav Defense', 'Pressure on d5 can force Black to choose between holding the centre and taking on c4. Prepare e4 if Black releases the tension.', 'Use the c6 pawn to support d5. Find a safe moment to develop the c8 bishop, then prepare a central break to free the pieces.'],
  ['Scandinavian Defense', 'When the queen recaptures on d5, develop with tempo. Avoid chasing the queen with pawns if the chase leaves permanent weaknesses.', 'Choose a safe retreat for the queen, develop the light-squared bishop and challenge White’s centre before the lead in development grows.'],
  ['Pirc Defense', 'Use the e4 and d4 pawns to gain space, but support the centre before advancing the f-pawn. Watch for pressure down the long diagonal.', 'Invite a broad centre, then attack its base with …c5 or strike at d4 with …e5. Open the g7 bishop’s diagonal when the timing is right.'],
];


const value = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 };
const team = color => color === 'w' ? 'White' : 'Black';
const opposite = color => color === 'w' ? 'b' : 'w';
const core = ['d4', 'e4', 'd5', 'e5'];
const list = squares => squares.join(', ');
const score = result => 'mate in ' + Math.abs(result.mate);
const pieceAt = (board, square) => PIECE_NAMES[board.get(square).type] + ' on ' + square;
const number = ply => (Math.floor(ply / 2) + 1) + (ply % 2 ? '…' : '.');
const covers = (board, from, color) => SQUARES.filter(s => board.attackers(s, color).includes(from));

function explain(board, uci) {
  const from = uci.slice(0, 2), to = uci.slice(2, 4);
  const color = board.turn(), other = opposite(color);
  const before = covers(board, from, color);
  const loose = board.isAttacked(from, other);
  const move = board.move({ from, to, promotion: uci[4] });
  const { piece, captured, san } = move;
  const targets = covers(board, to, color);
  const attacks = targets.filter(s => board.get(s)?.color === other)
    .sort((a, b) => value[board.get(b).type] - value[board.get(a).type]);
  const fresh = targets.filter(s => !before.includes(s));
  const centre = core.filter(s => fresh.includes(s));
  const guards = fresh.filter(s => board.get(s)?.color === color && board.isAttacked(s, other));
  const unit = PIECE_NAMES[piece];
  const notes = [];
  if (san.endsWith('#')) return { move, note: 'Checkmate. The king cannot escape, block the check or remove the attacker.' };
  if (captured) notes.push('The ' + unit + ' takes the ' + PIECE_NAMES[captured] + ' on ' + to + '.');
  else if (san.startsWith('O-O')) notes.push('Castling moves the king off the e-file and brings the rook to ' + (to[0] === 'g' ? 'f' : 'd') + to[1] + '.');
  else if (loose) notes.push('The ' + unit + ' leaves ' + from + ', where it was under attack.');
  else if ('bn'.includes(piece) && '18'.includes(from[1])) notes.push('Bring the ' + unit + ' off the back rank so it can influence play from ' + to + '.');
  if (attacks.length >= 2 && value[board.get(attacks[1]).type] >= 3) {
    notes.push('The ' + unit + ' attacks two targets at once, the ' + pieceAt(board, attacks[0]) + ' and the ' + pieceAt(board, attacks[1]) + '.');
  } else if (san.endsWith('+')) notes.push('Check forces an immediate response before the opponent can carry out another plan.');
  else if (attacks.length) {
    const target = attacks[0];
    notes.push('The ' + unit + ' attacks the ' + pieceAt(board, target) + (board.isAttacked(target, other) ? '. Check the recapture before exchanging.' : ', which has no direct defender.'));
  }
  if (guards.length) notes.push('It adds protection to the contested ' + pieceAt(board, guards[0]) + '.');
  else if (centre.length) notes.push('The ' + unit + ' gains control of ' + list(centre) + '.');
  else if (piece === 'p' && core.includes(to) && !captured) notes.push('Occupying ' + to + ' claims central space. Look for a pawn exchange that could open the ' + to[0] + '-file.');
  if (!notes.length && !targets.length) notes.push('The ' + unit + ' on ' + to + ' has no squares under its control. Look for a way to free it.');
  if (!notes.length) notes.push('From ' + to + ' the ' + unit + ' covers ' + list(targets.slice(0, 3)) + '. Compare those squares with the opponent’s reply.');
  return { move, note: notes.join(' ') };
}

function line(prefix, continuation) {
  const board = new Chess();
  for (const move of prefix) board.move(move);
  return continuation.map(uci => explain(board, uci));
}

function positionPlan(board, color, steps) {
  const pieces = board.board().flat().filter(p => p?.color === color);
  const enemy = opposite(color);
  const king = pieces.find(p => p.type === 'k').square;
  const vulnerable = pieces.filter(p => p.type !== 'k' && board.isAttacked(p.square, enemy) && !board.isAttacked(p.square, color))
    .sort((a,b) => value[b.type] - value[a.type]);
  const contested = core.filter(s => board.isAttacked(s, color) && board.isAttacked(s, enemy));
  const minors = pieces.filter(p => 'bn'.includes(p.type) && p.square[1] === (color === 'w' ? '1' : '8'));
  const levers = pieces.filter(p => p.type === 'p').flatMap(p =>
    covers(board, p.square, color).filter(s => board.get(s)?.type === 'p' && board.get(s).color === enemy)
      .map(s => [p.square, s]));
  const ideas = [];
  if (board.turn() === color && board.inCheck()) ideas.push('Deal with the check on ' + king + ' before considering any other plan.');
  if (vulnerable.length) ideas.push('Watch the ' + pieceAt(board, vulnerable[0].square) + '. It is attacked and has no direct defender. Check for a forcing reply before moving it.');
  if (levers.length) {
    const [a, b] = levers[0];
    ideas.push('The pawns on ' + a + ' and ' + b + ' are in contact. Before exchanging, check which piece can recapture on ' + b + ' and who benefits from the open lines.');
  } else if (contested.length) ideas.push('Both sides cover ' + list(contested) + '. Count attackers and defenders again after each exchange there.');
  if (minors.length) ideas.push('The ' + pieceAt(board, minors[0].square) + ' is still on the back rank. Look for a developing move that also meets a threat.');
  const own = steps.filter(step => step.move.color === color);
  if (own.length) {
    ideas.unshift('Try ' + own[0].move.san + '. ' + own[0].note);
    if (own.length > 1) ideas.push('In this line, follow with ' + own[1].move.san + '. ' + own[1].note);
  }
  if (!ideas.length) ideas.push('Check the flight squares around the king on ' + king + ' before opening more files.');
  return ideas.length > 3 ? [ideas[0], ideas[1], ideas.at(-1)] : ideas;
}

export function buildStrategy(lesson, study) {
  const { main, trap } = study;
  const { best = main, back, lead = [], bad, reply } = trap;
  const base = lesson.setup.slice(0, lesson.setup.length - back);
  const prefix = [...base, ...line(base, lead).map(s => s.move.san)];
  const planStart = main ? lesson.setup : prefix;
  const plan = line(planStart, (main || best).pv);
  const danger = line(prefix, [bad, ...reply.pv]);
  const [mistake, answer] = danger;
  const safer = line(prefix, best.pv.slice(0, 1))[0];
  const board = new Chess();
  for (const san of planStart) board.move(san);
  const family = themes.find(([name]) => lesson.name?.replaceAll("'", '’').startsWith(name));
  const plans = ['w', 'b'].map((color, i) => ({
    title: team(color), ideas: positionPlan(board, color, plan), theme: family?.[i + 1],
  }));
  const who = team(mistake.move.color);
  const defender = team(answer.move.color);
  const turn = number(prefix.length);
  const context = back ? 'Go back ' + back + (back === 1 ? ' half-move' : ' half-moves') + ' from the named position. ' :
    lead.length ? 'Continue with ' + moveText(prefix, base.length) + '. ' : '';
  const balance = danger.reduce((net, { move }) => net + (move.captured ? value[move.captured] * (move.color === answer.move.color ? 1 : -1) : 0), 0);
  const material = balance > 0 ? ' In the moves shown, ' + defender + ' gains about ' + balance + (balance === 1 ? ' pawn' : ' pawns') + ' in material.' : '';
  const consequence = reply.mate ? defender + ' has ' + score(reply) + ' in this search.' :
    'The evaluation shifts by ' + ((best.cp + reply.cp) / 100).toFixed(2) + ' pawns against ' + who + '.' + material;
  const warning = context + who + ' plays ' + turn + mistake.move.san + '. ' + defender + ' can answer with ' + answer.move.san + '. ' + (trap.detail || answer.note);
  const avoid = 'Instead of ' + mistake.move.san + ', consider ' + safer.move.san + '. ' + safer.note;
  const annotated = (start, steps) => [...start, ...steps.map(s => [s.move.san, s.note])];
  const planMoves = annotated(planStart, plan);
  const safetyMoves = annotated(prefix, line(prefix, best.pv));
  const trapMoves = annotated(prefix, danger);
  trapMoves[prefix.length][1] += ' ' + avoid;
  trapMoves[prefix.length + 1][1] += ' ' + consequence;
  const title = trap.motif || (reply.mate ? 'Mating attack' : answer.move.san.endsWith('+') ? 'Forcing check' :
    answer.move.captured ? 'Tactical capture' : 'Counterplay');
  const hint = step => 'Look for a ' + PIECE_NAMES[step.move.piece] + ' move' + (step.move.captured ? ' that captures a ' + PIECE_NAMES[step.move.captured] : ' on the ' + step.move.to[0] + '-file') + '.';
  return {
    plans, warning, avoid, consequence, title,
    chapters: [
      { id: 'plan', kind: 'strategy', title: 'Plans for both sides', start: planStart.length, moves: planMoves,
        summary: (main ? '' : 'The final position is checkmate. Step back to the last strategic choice. ') + 'Compare how each side uses its next turn. This is one possible continuation.',
        verdict: { text: plans[0].ideas[0] + ' ' + plans[1].ideas[0] } },
      { id: 'trap', kind: 'trap', title, start: prefix.length, moves: trapMoves,
        summary: warning, verdict: { text: consequence + ' ' + avoid } },
      { id: 'defend', kind: 'defense', title: 'Avoid the trap', start: prefix.length, moves: safetyMoves,
        summary: avoid, verdict: { text: 'Compare this continuation with ' + mistake.move.san + ' ' + answer.move.san + '. ' + consequence.replace('The evaluation', 'In the trap, the evaluation') } },
    ],
    practice: [
      { id: 'punish', title: 'Spot the reply', side: answer.move.color, start: prefix.length + 1,
        moves: [...prefix, mistake.move.san, answer.move.san], hints: { [prefix.length + 1]: hint(answer) },
        goal: who + ' just played ' + mistake.move.san + '. Find the tactical reply from the trap line.', explanation: answer.note + ' ' + consequence },
      { id: 'avoid', title: 'Avoid the trap', side: safer.move.color, start: prefix.length,
        moves: [...prefix, safer.move.san], hints: { [prefix.length]: hint(safer) },
        goal: 'Avoid ' + mistake.move.san + '. Find the alternative from the lesson.', explanation: avoid },
    ],
  };
}
