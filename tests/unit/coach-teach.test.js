import { Chess } from 'chess.js';
import { describe, expect, it } from 'vitest';
import { linePatterns } from '../../src/coachPatterns.js';
import { createdThreat, moveType, principleFor, standingThreat, threatStatus, winningCaptures } from '../../src/coachTeach.js';
import { flipSquares, flipText, mirror, review } from './support/coach.js';

// Stage 5 P1: the teaching layer. Every statement is checked on the board
// with legal moves, for both colors, with the cases where it must stay silent.
const played = (fen, san) => { const before = new Chess(fen), move = new Chess(fen).move(san); return { before, move, after: new Chess(move.after) }; };
const typeOf = (fen, san, facts) => { const { before, move, after } = played(fen, san); return moveType(move, before, after, facts); };
// The same question for the mirrored position: the answer must be the mirror image.
function bothTypes(name, fen, san, check) {
  it(name, () => {
    const white = typeOf(fen, san), black = typeOf(mirror(fen), flipSquares(san));
    check(white);
    expect(black.id).toBe(white.id);
    expect(black.text).toBe(flipText(white.text));
  });
}

describe('captures that win material at once', () => {
  it('counts an undefended piece and a piece taken by a cheaper one', () => {
    // The knight on d4 has no defender; the rook on a8 is defended but a bishop takes it.
    const free = winningCaptures(new Chess('3r2k1/5ppp/8/8/3N4/6P1/5P1P/6K1 b - - 0 1'));
    expect(free.map(item => [item.move.san, item.defended, item.gain])).toEqual([['Rxd4', false, 3]]);
    const cheaper = winningCaptures(new Chess('r3k3/1p6/8/8/8/5B2/8/4K3 w - - 0 1'));
    expect(cheaper.map(item => item.move.san)).toEqual(['Bxb7']);
  });
  it('ignores an even trade and a defended piece taken by a dearer one', () => {
    // Knight takes a defended knight: nothing is won by the capture alone.
    expect(winningCaptures(new Chess('4k3/8/2p5/3n4/8/2N5/8/4K3 w - - 0 1'))).toEqual([]);
    // Rook takes a defended pawn.
    expect(winningCaptures(new Chess('4k3/8/2p5/3p4/8/8/8/3RK3 w - - 0 1'))).toEqual([]);
  });
});

describe('what the opponent was threatening', () => {
  const loose = '3r2k1/5ppp/8/8/3N4/6P1/5P1P/6K1 w - - 0 1';
  it('finds a capture that wins a piece if the player passes', () => {
    const threat = standingThreat(new Chess(loose));
    expect(threat).toMatchObject({ kind: 'capture', text: 'Rxd4, taking the knight on d4 for free' });
    expect(standingThreat(new Chess(mirror(loose)))).toMatchObject({ kind: 'capture', text: 'Rxd5, taking the knight on d5 for free' });
  });
  it('finds a mate in one before any capture', () => {
    const threat = standingThreat(new Chess('3r2k1/5ppp/8/8/8/1N6/5PPP/6K1 w - - 0 1'));
    expect(threat).toMatchObject({ kind: 'mate', text: 'Rd1#, checkmate' });
  });
  it('finds nothing in a quiet position or when the player is in check', () => {
    expect(standingThreat(new Chess())).toBeNull();
    expect(standingThreat(new Chess('3r2k1/5ppp/8/8/8/8/5PPP/3K4 w - - 0 1'))).toBeNull();
  });
  it('says whether the move dealt with the threat', () => {
    const status = san => { const { before, move, after } = played(loose, san); return threatStatus(standingThreat(before), move, after); };
    expect(status('Nf3')).toBe('stopped');   // the knight leaves
    expect(status('Nb3')).toBe('stopped');
    expect(status('h3')).toBe('remains');    // ignored
    expect(status('Kf1')).toBe('remains');
    expect(status('Nc6')).toBe('stopped');   // moved, and safe on c6
    // Any square the rook does not attack is safe.
    expect(status('Nb5')).toBe('stopped');
    const guarded = played('3r2k1/5ppp/8/8/3N4/8/2P2PPP/6K1 w - - 0 1', 'c3');
    expect(threatStatus(standingThreat(guarded.before), guarded.move, guarded.after)).toBe('stopped'); // now defended: rook for knight loses material
  });
  it('keeps a mate threat until a mate in one is really gone', () => {
    const fen = '3r2k1/5ppp/8/8/8/1N6/5PPP/6K1 w - - 0 1';
    const status = san => { const { before, move, after } = played(fen, san); return threatStatus(standingThreat(before), move, after); };
    expect(status('h3')).toBe('stopped');
    expect(status('Na5')).toBe('remains');
    expect(status('Nd2')).toBe('stopped');
  });
});

describe('what counts as a threat', () => {
  it('does not call a loose pawn a threat', () => {
    // Queen's Gambit: dxc4 takes a pawn that nothing recaptures at once.
    const fen = 'rnbqkbnr/ppp2ppp/4p3/3p4/2PP4/8/PP2PPPP/RNBQKBNR w KQkq - 0 3';
    expect(winningCaptures(new Chess(fen.replace(' w ', ' b '))).map(item => item.move.san)).toContain('dxc4');
    expect(standingThreat(new Chess(fen))).toBeNull();
    expect(typeOf(fen, 'e3').id).not.toBe('defensive');
  });
  it('counts a pawn about to promote, and whether it was stopped', () => {
    const fen = '8/8/8/8/8/k7/1p6/4K3 w - - 0 1';
    const threat = standingThreat(new Chess(fen));
    expect(threat).toMatchObject({ kind: 'promotion', text: 'b1=Q+, making a queen' });
    const status = san => { const { move, after } = played(fen, san); return threatStatus(threat, move, after); };
    expect(status('Ke2')).toBe('remains');
    // From d1 the king can still guard the promotion square.
    const guard = '8/8/8/8/8/k7/1p6/3K4 w - - 0 1', guarded = standingThreat(new Chess(guard));
    expect(guarded).toMatchObject({ kind: 'promotion' });
    const stop = played(guard, 'Kc2');
    expect(threatStatus(guarded, stop.move, stop.after)).toBe('stopped');
    // A promotion square that is already guarded is no threat.
    expect(standingThreat(new Chess('8/8/8/8/8/k7/1p6/2K5 w - - 0 1'.replace('2K5', '1K6').replace('1p6', '2p5')))).toBeNull();
  });
  it('names the promotion a pawn on the seventh rank threatens', () => {
    const { before, move, after } = played('7k/8/1P6/8/8/8/8/K7 w - - 0 1', 'b7');
    expect(createdThreat(move, before, after)).toMatchObject({ kind: 'promotion', text: 'b8=Q+, making a queen' });
    expect(typeOf('7k/8/1P6/8/8/8/8/K7 w - - 0 1', 'b7').text).toBe('An attacking move: it threatens b8=Q+, making a queen.');
    const earlier = played('7k/8/8/1P6/8/8/8/K7 w - - 0 1', 'b6');
    expect(createdThreat(earlier.move, earlier.before, earlier.after)).toBeNull();
  });
  it('treats a capture by the attacked piece as an exchange, not as a threat left standing', () => {
    // The rook on d6 attacks the queen on e6; the queen takes the rook and the knight takes back.
    const board = new Chess('8/5k2/3Rq3/8/2N5/8/8/6K1 b - - 0 1');
    const threat = standingThreat(board);
    const move = board.move('Qxd6');
    expect(threat).toMatchObject({ kind: 'capture' });
    expect(threatStatus(threat, move, new Chess(move.after))).toBe('stopped');
  });
});

describe('a threat the move creates', () => {
  it('names a new capture that wins material', () => {
    const { before, move, after } = played('4k3/8/8/3n4/8/8/8/R3K3 w - - 0 1', 'Rd1');
    expect(createdThreat(move, before, after)).toMatchObject({ kind: 'capture', text: 'Rxd5, taking the knight on d5 for free' });
  });
  it('does not count a capture that was already possible', () => {
    const { before, move, after } = played('4k3/8/8/3n4/8/8/8/3RK3 w - - 0 1', 'Ke2');
    expect(createdThreat(move, before, after)).toBeNull();
  });
  it('names a new mate in one', () => {
    const { before, move, after } = played('6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1', 'Ra7');
    expect(createdThreat(move, before, after)).toBeNull();
    // The knight on d5 shuts the d-file; on the e-file the rook reaches the back rank.
    const mate = played('6k1/5ppp/8/3n4/8/8/5PPP/3R2K1 w - - 0 1', 'Re1');
    expect(createdThreat(mate.move, mate.before, mate.after)).toMatchObject({ kind: 'mate', text: 'Re8#, checkmate' });
  });
});

describe('the kind of move', () => {
  bothTypes('a defensive move answers a threat that was on the board', '3r2k1/5ppp/8/8/3N4/6P1/5P1P/6K1 w - - 0 1', 'Nf3', type => {
    expect(type).toMatchObject({ id: 'defensive', label: 'Defensive move', text: 'A defensive move: it answers the threat of Rxd4, taking the knight on d4 for free.' });
  });
  bothTypes('an attacking move creates a threat', '4k3/8/8/3n4/8/8/8/R3K3 w - - 0 1', 'Rd1', type => {
    expect(type).toMatchObject({ id: 'attacking', text: 'An attacking move: it threatens Rxd5, taking the knight on d5 for free.' });
  });
  bothTypes('a preventive pawn move takes a square from an enemy piece', 'r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 0 1', 'a3', type => {
    expect(type).toMatchObject({ id: 'preventive', text: "A preventive move: it takes b4 away from Black's bishop before it can go there." });
  });
  bothTypes('an improving move brings a piece into play', 'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 1', 'Nc3', type => {
    expect(type).toMatchObject({ id: 'improving', text: 'An improving move: it brings the knight into play.' });
  });
  it('measures the extra moves of an improved piece', () => {
    // The rook leaves the corner behind its own pawn for the open e-file... counted, not assumed.
    const type = typeOf('6k1/5p1p/6p1/8/8/P7/R4PPP/6K1 w - - 0 1', 'Rd2');
    expect(type.id).toBe('improving');
    expect(type.text).toMatch(/^An improving move: from d2 the rook has \d+ moves, up from \d+\.$/);
    const [, to, from] = type.text.match(/has (\d+) moves, up from (\d+)/).map(Number);
    expect(to - from).toBeGreaterThanOrEqual(2);
  });
  it('castling is an improving move for either side', () => {
    const text = 'An improving move: the king goes behind its pawns and the rook comes toward the centre.';
    expect(typeOf('r3k2r/pppppppp/8/8/8/8/PPPPPPPP/R3K2R w KQkq - 0 1', 'O-O')).toMatchObject({ id: 'improving', text });
    expect(typeOf('r3k2r/pppppppp/8/8/8/8/PPPPPPPP/R3K2R b KQkq - 0 1', 'O-O-O')).toMatchObject({ id: 'improving', text });
  });
  bothTypes('a quiet move is called quiet', '6k1/5ppp/8/8/8/8/5PPP/6K1 w - - 0 1', 'h3', type => {
    expect(type).toMatchObject({ id: 'quiet', label: 'Quiet move', text: 'A quiet move: no capture, no check and no direct threat.' });
  });
  it('uses the facts of the explanation for defences and passed pawns', () => {
    const quiet = '6k1/5ppp/8/8/8/8/5PPP/3Q2K1 w - - 0 1';
    expect(typeOf(quiet, 'Qc2', [{ kind: 'escape-attack' }])).toMatchObject({ id: 'defensive', text: 'A defensive move: the queen leaves a square where it was attacked.' });
    expect(typeOf(quiet, 'Qc2', [{ kind: 'new-defense' }])).toMatchObject({ id: 'defensive', text: 'A defensive move: it adds a defender to a piece that was attacked.' });
    expect(typeOf('7k/8/8/8/1P6/8/8/K7 w - - 0 1', 'b5', [{ kind: 'passed-pawn-advance' }])).toMatchObject({ id: 'improving', text: 'An improving move: the passed pawn comes a step closer to promotion.' });
    expect(typeOf('7k/8/8/8/1P6/8/8/K7 w - - 0 1', 'b5').id).toBe('quiet');
  });
  it('uses the escape-square fact for a preventive king move', () => {
    const type = typeOf('6k1/5ppp/8/8/8/8/5PPP/6K1 w - - 0 1', 'h3', [{ kind: 'king-escape' }]);
    expect(type.id).toBe('preventive');
  });
  it('puts forcing moves first: only move, mate, check, promotion, capture', () => {
    expect(typeOf('6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1', 'Ra8#').id).toBe('mate');
    expect(typeOf('4k3/8/8/8/8/8/8/R3K3 w - - 0 1', 'Ra8+').id).toBe('check');
    expect(typeOf('4k3/P7/8/8/8/8/8/4K3 w - - 0 1', 'a8=Q+').id).toBe('check');
    expect(typeOf('7k/P7/8/8/8/8/8/4K3 w - - 0 1', 'a8=R+').id).toBe('check');
    expect(typeOf('6k1/P7/8/8/8/8/8/4K3 w - - 0 1', 'a8=N')).toMatchObject({ id: 'promotion', text: 'The pawn becomes a knight.' });
    expect(typeOf('3r2k1/5ppp/8/8/3N4/8/5PPP/3R2K1 b - - 0 1', 'Rxd4')).toMatchObject({ id: 'capture', text: 'A capture: it takes the knight on d4.' });
    expect(typeOf('4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 1', 'exd6')).toMatchObject({ id: 'capture', text: 'A capture: it takes the pawn on d5.' });
    expect(typeOf('k7/8/1K6/8/8/8/8/7R b - - 0 1', 'Kb8').id).toBe('forced');
  });
  it('does not call a move defensive when the threat stays, or preventive when no piece could go there', () => {
    expect(typeOf('3r2k1/5ppp/8/8/3N4/6P1/5P1P/6K1 w - - 0 1', 'h3').id).toBe('quiet');
    // a3 with no black bishop or knight able to reach b4.
    expect(typeOf('4k3/pppp4/8/8/8/8/PPPP4/4K3 w - - 0 1', 'a3').id).toBe('quiet');
    // The square is already guarded by another pawn: nothing new is prevented.
    expect(typeOf('r1bqkbnr/pppp1ppp/2n5/4p3/4P3/2P2N2/PP1P1PPP/RNBQKB1R w KQkq - 0 1', 'a3').id).not.toBe('preventive');
  });
});

describe('teaching points in an explanation', () => {
  const loose = '3r2k1/5ppp/8/8/3N4/6P1/5P1P/6K1 w - - 0 40';
  const point = (x, id) => x.teach.points.find(item => item.id === id)?.text;
  it('says what was threatened and that a sound move dealt with it', () => {
    const x = review(loose, 'Nf3', 'Rd1+ Ne1');
    expect(x.teach.type.id).toBe('defensive');
    expect(x.teach.threat).toEqual({ kind: 'capture', san: 'Rxd4', status: 'stopped' });
    // The bubble already tells the threat, so it is not repeated as a point.
    expect(x.selection.kind).toBe('answers-threat');
    expect(point(x, 'threat')).toBeUndefined();
    expect(point(x, 'does')).toBe('A defensive move: it answers the threat of Rxd4, taking the knight on d4 for free.');
    // The principle is known, but it is only spelled out for errors.
    expect(x.teach.principle).toBe('Start every move by asking what the opponent’s last move threatens.');
    expect(point(x, 'principle')).toBeUndefined();
  });
  it('says that an error left the threat standing and why the better move was stronger', () => {
    const x = review(loose, 'h3', 'Rxd4', 'Nf3 Rd1+ Ne1', { type: 'blunder', loss: 30 });
    expect(x.teach.type.id).toBe('quiet');
    expect(x.teach.threat).toEqual({ kind: 'capture', san: 'Rxd4', status: 'remains' });
    expect(point(x, 'threat')).toBe('Black was threatening Rxd4, taking the knight on d4 for free. After h3 that is still possible.');
    expect(x.teach.points.find(item => item.id === 'better')).toEqual({ id: 'better', label: 'Why Nf3 was stronger', text: 'Nf3 would have dealt with the threat of Rxd4.' });
    expect(x.teach.principle).toBeTruthy();
  });
  it('is the mirror image for the other color', () => {
    const x = review(loose, 'h3', 'Rxd4', 'Nf3 Rd1+ Ne1', { type: 'blunder', loss: 30 });
    const y = review(mirror(loose), 'h6', 'Rxd5', 'Nf6 Rd8+ Ne8', { type: 'blunder', loss: 30 });
    expect(y.teach.type.id).toBe(x.teach.type.id);
    expect(y.teach.points.map(item => [item.id, item.text])).toEqual(x.teach.points.map(item => [item.id, flipText(item.text)]));
  });
  it('states the cost of an error from the engine estimate only when the class changes', () => {
    const level = review(loose, 'h3', 'Rxd4', 'Nf3 Rd1+ Ne1', { type: 'blunder', loss: 30 });
    expect(level.teach.points.some(item => item.id === 'cost')).toBe(false);
    const x = review(loose, 'h3', 'Rxd4', 'Nf3 Rd1+ Ne1', { type: 'blunder', loss: 30, before: { depth: 16, cp: 0, fen: loose, pv: ['d4f3', 'd8d1', 'f3e1'] }, after: { depth: 16, cp: -500, fen: new Chess(loose).move('h3').after, pv: ['d8d4'] } });
    expect(point(x, 'cost')).toBe('By the engine’s estimate a level position became clearly worse.');
  });
  it('never repeats the bubble and never invents a point', () => {
    const quiet = review('6k1/5ppp/8/8/8/8/5PPP/6K1 w - - 0 40', 'h3', 'h6');
    expect(quiet.teach.points.every(item => item.text !== quiet.body)).toBe(true);
    expect(quiet.teach.threat).toBeNull();
    expect(quiet.teach.points.some(item => ['threat', 'cost', 'better'].includes(item.id))).toBe(false);
    for (const item of quiet.teach.points) expect(item.text).not.toMatch(/undefined|null|NaN/);
  });
  it('does not compare with a better move on provisional evidence', () => {
    const x = review(loose, 'h3', 'Rxd4', 'Nf3 Rd1+ Ne1', { type: 'blunder', loss: 30, provisional: true });
    expect(x.teach.points.some(item => item.id === 'better')).toBe(false);
  });
});

describe('answering a check and ending the game', () => {
  it('calls a reply to a check what it is and counts only threats made by the piece that moved', () => {
    // White is in check from e4; Be2 blocks. The knight on f7 could already take on h8.
    const fen = 'r1b1kbnr/pppp1Npp/8/8/2Bnq3/8/PPPP1P1P/RNBQKR2 w Qkq - 0 7';
    const block = typeOf(fen, 'Be2');
    expect(block).toMatchObject({ id: 'evasion', label: 'Answer to a check', text: 'It blocks the check.' });
    expect(block.created).toBeNull();
    // Qe2 also blocks and attacks the queen on e4, but the knight on d4 simply takes it: no threat.
    expect(typeOf(fen, 'Qe2').created).toBeNull();
    // Without that knight the queen is safe on e2, and it does threaten the queen on e4.
    expect(typeOf('r1b1kbnr/pppp1Npp/8/8/2B1q3/8/PPPP1P1P/RNBQKR2 w Qkq - 0 7', 'Qe2').created).toMatchObject({ kind: 'capture' });
    expect(typeOf('4k3/8/8/8/8/8/8/4K2r w - - 0 1', 'Ke2')).toMatchObject({ id: 'evasion', text: 'The king steps out of check.' });
    // Taking the checking piece is first of all a capture.
    expect(typeOf('4k3/8/8/8/8/8/4r3/4K3 w - - 0 1', 'Kxe2').id).toBe('capture');
  });
  it('says nothing more once the game is over', () => {
    const x = review('r1b1kbnr/pppp1Npp/8/8/3nq3/8/PPPPBP1P/RNBQKR2 b Qkq - 1 7', 'Nf3#', '');
    expect(x.teach.type.id).toBe('mate');
    expect(x.teach.points).toEqual([]);
  });
});

describe('saying nothing twice', () => {
  it('leaves out the kind of move when the bubble already says it', () => {
    const check = review('4k3/8/8/8/8/8/8/R3K3 w - - 0 40', 'Ra8+', 'Ke7');
    expect(check.selection.kind).toBe('check');
    expect(check.teach.type.id).toBe('check');
    expect(check.teach.points.some(item => item.id === 'does')).toBe(false);
    const evasion = review('4k3/8/8/8/8/8/8/4K2r w - - 0 40', 'Ke2', 'Rh2+');
    expect(evasion.teach.type.id).toBe('evasion');
    expect(evasion.teach.points.some(item => item.id === 'does')).toBe(false);
  });
  it('leaves out the better move when it is the same kind of move with the same effect', () => {
    // Both bishop and pawn can take on d5; the engine prefers the pawn.
    const x = review('6k1/5ppp/8/3p4/4P3/1B6/5PPP/6K1 w - - 0 40', 'Bxd5', 'Kf8', 'exd5 Kf8', { type: 'inaccuracy', loss: 5 });
    expect(x.teach.points.some(item => item.id === 'better')).toBe(false);
  });
});

describe('what the better move offered', () => {
  const better = x => x.teach.points.find(item => item.id === 'better');
  it('does not repeat a free capture that the bubble already names', () => {
    const x = review('6k1/5ppp/8/8/8/8/3n1PPP/3R2K1 w - - 0 40', 'h3', 'Nb3', 'Rxd2 h6', { type: 'miss', loss: 30 });
    expect(x.body).toBe('Better was Rxd2, which takes the knight on d2. Black cannot take back there.');
    expect(better(x)).toBeUndefined();
    expect(x.teach.points.map(item => item.id)).toEqual(['does', 'principle']);
  });
  it('calls a board observation an offer, without the hedge', () => {
    const x = review('rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2', 'a3', 'Nf6', 'Nf3 Nc6', { type: 'inaccuracy', loss: 4 });
    expect(x.teach.type.id).toBe('preventive');
    expect(better(x)).toEqual({ id: 'better', label: 'What Nf3 offered', text: 'Unlike a3, Nf3 brings the knight from g1 to f3, controlling d4 and e5.' });
    expect(x.facts.find(fact => fact.kind === 'development-difference').text).toContain("does not explain the engine's judgment");
  });
  it('says why when the better move met the threat that was left standing', () => {
    const x = review('3r2k1/5ppp/8/8/3N4/6P1/5P1P/6K1 w - - 0 40', 'h3', 'Rxd4', 'Nf3 Rd1+ Ne1', { type: 'blunder', loss: 30 });
    expect(better(x).label).toBe('Why Nf3 was stronger');
  });
});

describe('pins and skewers that matter', () => {
  const patterns = (fen, san) => { const { before, move, after } = played(fen, san); return linePatterns(move, before, after).map(item => item.kind); };
  it('keeps a pin against a more valuable or undefended piece', () => {
    // Rook pins the bishop to the queen behind it.
    const fen = '3q2k1/5ppp/3b4/8/8/8/5PPP/R5K1 w - - 0 1';
    expect(patterns(fen, 'Rd1')).toContain('relative-pin');
    expect(patterns(mirror(fen), 'Rd8')).toContain('relative-pin');
    // Queen pins a knight to a rook that nothing defends.
    expect(patterns('r5k1/8/n7/8/8/8/8/3QK3 w - - 0 1', 'Qa4')).toContain('relative-pin');
  });
  it('drops a pin against a defended piece worth no more than the attacker', () => {
    // The queen on g5 looks through d2 at the bishop on c1, which the queen on d1 defends.
    expect(patterns('r1bqkbnr/pppp1ppp/8/4N3/2BnP3/8/PPPP1PPP/RNBQK2R b KQkq - 0 4', 'Qg5')).not.toContain('relative-pin');
    // The same rook behind the knight, now defended by its king.
    expect(patterns('rk6/8/n7/8/8/8/8/3QK3 w - - 0 1', 'Qa4')).not.toContain('relative-pin');
  });
  it('drops a pawn pinned along its own file and keeps one that loses its advance or a capture', () => {
    expect(patterns('7k/8/5r2/8/8/8/6P1/6K1 b - - 0 1', 'Rg6')).not.toContain('absolute-pin');
    // A bishop pins the pawn on f2 against the king: the pawn can no longer advance.
    expect(patterns('3b3k/8/8/8/8/8/5P2/6K1 b - - 0 1', 'Bb6')).toContain('absolute-pin');
    // Pinned along the file, but it had a capture.
    expect(patterns('7k/8/5r2/8/8/5n2/6P1/6K1 b - - 0 1', 'Rg6')).toContain('absolute-pin');
  });
});

describe('principles', () => {
  it('has one for the common kinds of explanation and none for the rest', () => {
    expect(principleFor('immediate-capture-comparison')).toMatch(/every capture/);
    expect(principleFor('missed-immediate-mate')).toMatch(/checks, then captures, then threats/);
    expect(principleFor('allows-relative-pin')).toMatch(/pinned piece/);
    expect(principleFor('missed-skewer')).toMatch(/one line/);
    expect(principleFor('allows-discovered-attack')).toMatch(/moves off a line/);
    expect(principleFor('doubled-pawns')).toMatch(/Doubled pawns/);
    expect(principleFor('lost-castling-rights')).toMatch(/castle/);
    expect(principleFor('checking-fork')).toMatch(/fork/);
    expect(principleFor('comparison-fallback')).toBeNull();
    expect(principleFor(undefined)).toBeNull();
  });
});
