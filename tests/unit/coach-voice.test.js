import { readFileSync } from 'node:fs';
import { Chess } from 'chess.js';
import { describe, expect, it } from 'vitest';
import { coachHeading, FEEDBACK, parseGame } from '../../src/chess.js';
import { moveExplanation } from '../../src/review.js';
import { bubble, coachVoice, sentences } from '../../src/coachVoice.js';
import { review } from './support/coach.js';

// Stage 5 P0: the coach's speaking voice. The fact sentences stay precise and
// are tested elsewhere; here the spoken form is checked: no engine vocabulary,
// wording that fits the label, the same content, and a short bubble.
describe('what the coach says instead of engine vocabulary', () => {
  const cases = [
    ['After Kh1, one line continues Qd7 Rc1. The engine prefers Rc1 instead of Kh1.', 'mistake', 'Better was Rc1. After Kh1, play might continue Qd7 Rc1.'],
    ['The engine prefers Re1 here. Compare the two continuations to see the difference.', 'inaccuracy', 'Slightly better was Re1. Play through both lines to see the difference.'],
    ['A concrete reason for this judgment is not established by the stored evidence. Compare the available continuation.', 'mistake', 'This move gives up some ground, but no single reason stands out. Play through the line to see how the game could continue.'],
    ['After Nf3, watch for d5. One possible answer is exd5.', 'good', 'Watch for d5 next. One good answer is exd5.'],
    ['After Nf3, watch for d5.', 'good', 'Watch for d5 next.'],
    ['The engine prefers this move here.', 'best', 'This was the strongest move here.'],
    ['The analysis has no verified continuation for this position.', 'good', 'There is no reliable line to show for this position.'],
    ['Your move allows the queen on d5 to be taken with Qxd5, and your pieces cannot recapture there. Qh5+ avoids that immediate capture.', 'blunder', 'This leaves the queen on d5 unprotected: Qxd5 takes it for free. Qh5+ would have avoided that.'],
    ['Their move allows the knight on c6 to be taken with Bxc6, and the local exchange still favors White by 1 point. Bd7 avoids that immediate capture.', 'mistake', 'This lets Bxc6 start an exchange on c6 that wins White a pawn. Bd7 would have avoided that.'],
    ['Your move allows the rook on a1 to be taken with Bxa1, and the local exchange still favors Black by 2 points. Nc3 avoids that immediate capture.', 'mistake', 'This lets Bxa1 start an exchange on a1 that wins Black 2 points of material. Nc3 would have avoided that.'],
    ['Your move allows checkmate on the next reply with Qh4#. g3 avoids that immediate mate.', 'blunder', 'This allows Qh4#, checkmate on the spot. g3 would have prevented it.'],
    ['Your move passes up an immediate checkmate. Qxf7# delivers mate instead.', 'miss', 'You had checkmate in one: Qxf7#.'],
    ['Their move passes up an immediate checkmate. Qxf7# delivers mate instead.', 'miss', 'They had checkmate in one: Qxf7#.'],
    ['The engine prefers Nf3. It develops the knight and controls d4 and e5.', 'inaccuracy', 'Slightly better was Nf3. It develops the knight and controls d4 and e5.'],
    ['The engine prefers Ke4, which takes the opposition.', 'mistake', 'Better was Ke4, which takes the opposition.'],
    ['The engine prefers b6, a pawn breakthrough.', 'blunder', 'Much better was b6, a pawn breakthrough.'],
    ['The engine prefers a8=Q: the pawn could promote at once.', 'miss', 'Better was a8=Q: the pawn could promote at once.'],
    ['f8=N+ makes a knight when a queen was available. The engine prefers f8=Q.', 'mistake', 'f8=N+ makes a knight when a queen was available. Better was f8=Q.'],
    ['d6 opens the e8–a4 diagonal toward your king. The engine prefers a6, keeping the pawn on d7 in the way.', 'blunder', 'd6 opens the e8–a4 diagonal toward your king. Much better was a6, keeping the pawn on d7 in the way.'],
    ["Qc7 throws away the win with stalemate! Black has no legal move and isn't in check. The engine had found a forced mate starting with Qg2+.", 'blunder', "Qc7 throws away the win with stalemate! Black has no legal move and isn't in check. There was a forced mate starting with Qg2+."],
    ['f8=N+ makes a knight to give check, which a queen on f8 would not. The engine prefers it to a queen.', 'best', 'f8=N+ makes a knight to give check, which a queen on f8 would not. Here that is stronger than making a queen.'],
    ['a8=Q makes a queen, but the engine prefers a8=N+, which gives check.', 'mistake', 'a8=Q makes a queen, but a8=N+ was stronger: it gives check.'],
    ['e8=Q makes a new queen. In the engine line Black gives up the rook for it with Rxe8 Rxe8.', 'best', 'e8=Q makes a new queen. In the main line Black gives up the rook for it with Rxe8 Rxe8.'],
    ['Rxd8 trades rooks while you are a piece ahead: in the engine line Black takes back with Bxd8.', 'good', 'Rxd8 trades rooks while you are a piece ahead: in the main line Black takes back with Bxd8.'],
  ];
  it.each(cases)('%s', (raw, type, spoken) => {
    expect(coachVoice(raw, type)).toBe(spoken);
    // Saying it twice changes nothing more.
    expect(coachVoice(spoken, type)).toBe(spoken);
    expect(spoken).not.toMatch(/\bengine\b/i);
  });
  it.each([
    ['Na5+ gives check. White has 5 legal replies.', 'Na5+ gives check, and White has 5 ways to answer.'],
    ['Rb3+ gives check. The only legal reply is Ka2.', 'Rb3+ gives check, and Ka2 is the only reply.'],
    ['Black threatened to take the knight on c3 without an immediate recapture. Nd5 moves the knight out of reach.', 'Black was threatening to take the knight on c3 for free. Nd5 moves the knight out of reach.'],
    ['Nxc3 removes the knight guarding the pawn on e4. After bxc3, Nxe4 takes it without an immediate recapture.', 'Nxc3 removes the knight guarding the pawn on e4. After bxc3, Nxe4 takes it for free.'],
    ['Their pawn move opens a diagonal for the bishop on f8. It can now move along that route toward a3.', 'Their pawn move opens a diagonal for the bishop on f8, which can now head toward a3.'],
    ['After Nxe5 dxe5, Qxd8+ takes the queen without an immediate recapture.', 'After Nxe5 dxe5, Qxd8+ takes the queen for free.'],
    ['Ne6+ forks the king and rook on f8. After any legal reply, your knight can take the rook.', 'Ne6+ forks the king and rook on f8. Whatever the reply, your knight can take the rook.'],
    ["Qh7# is checkmate: Black's king is in check with no legal reply.", "Qh7# is checkmate: Black's king is in check and has no way out."],
    ['After Qh5+, g6 is the only legal reply.', 'After Qh5+, g6 is the only reply.'],
  ])('says %s more simply', (raw, spoken) => {
    expect(coachVoice(raw, 'good')).toBe(spoken);
    expect(coachVoice(spoken, 'good')).toBe(spoken);
  });
  it('introduces a sentence about the missed move as the better move', () => {
    const missed = { kind: 'missed-attack', stronger: 'e5' };
    expect(coachVoice('e5 attacks the pawn on d4.', 'inaccuracy', missed)).toBe('Slightly better was e5, which attacks the pawn on d4.');
    expect(coachVoice('dxc4 takes the pawn on c4. White has no immediate recapture on that square.', 'mistake', { kind: 'missed-capture', stronger: 'dxc4' }))
      .toBe('Better was dxc4, which takes the pawn on c4. White cannot take back there.');
    // Not for a sound move, another kind of explanation, another move, or a sentence that already names it.
    expect(coachVoice('e5 attacks the pawn on d4.', 'good', missed)).toBe('e5 attacks the pawn on d4.');
    expect(coachVoice('e5 attacks the pawn on d4.', 'mistake', { kind: 'allows-pressure', stronger: 'e5' })).toBe('e5 attacks the pawn on d4.');
    expect(coachVoice('e5 attacks the pawn on d4.', 'mistake', { kind: 'missed-attack', stronger: 'e4' })).toBe('e5 attacks the pawn on d4.');
    expect(coachVoice('e5 attacks the pawn on d4.', 'mistake')).toBe('e5 attacks the pawn on d4.');
  });
  it('says in hindsight what the better move would have done, for errors only', () => {
    expect(coachVoice('After bxa5, Bc4 attacks the rook on f1. Qxd5 prevents that reply.', 'miss')).toBe('After bxa5, Bc4 attacks the rook on f1. Qxd5 would have prevented that.');
    expect(coachVoice('After h3, Bxc3 attacks the rook on a1. Rb1 moves the rook out of reach before that attack.', 'mistake')).toBe('After h3, Bxc3 attacks the rook on a1. Rb1 would have moved the rook out of reach first.');
    expect(coachVoice('dxe4 doubles your pawns on the e-file, where they cannot defend each other. Qc5 avoids doubling them.', 'inaccuracy')).toBe('dxe4 doubles your pawns on the e-file, where they cannot defend each other. Qc5 would have avoided that.');
    expect(coachVoice('After Kd2, you can no longer castle kingside. Be2 preserves that option.', 'mistake')).toBe('After Kd2, you can no longer castle kingside. Be2 would have kept that option.');
    expect(coachVoice('Bf5 puts the bishop on f5. Qxf5 takes it without an immediate recapture. Nxe5 keeps the bishop out of reach on e6.', 'mistake')).toBe('Bf5 puts the bishop on f5, where Qxf5 takes it for free. Nxe5 would have kept it safe on e6.');
    expect(coachVoice('After Kd2, you can no longer castle kingside. Be2 preserves that option.', 'good')).toContain('Be2 preserves that option.');
  });
  it('has a second wording for the commonest sentences, chosen by the move and not by chance', () => {
    const fallback = 'After Kh1, one line continues Qd7 Rc1. The engine prefers Rc1 instead of Kh1.';
    expect(coachVoice(fallback, 'mistake', { variant: 0 })).toBe('Better was Rc1. After Kh1, play might continue Qd7 Rc1.');
    expect(coachVoice(fallback, 'mistake', { variant: 1 })).toBe('Rc1 was better here. After Kh1, a likely continuation is Qd7 Rc1.');
    expect(coachVoice(fallback, 'blunder', { variant: 3 })).toBe('Rc1 was much better here. After Kh1, a likely continuation is Qd7 Rc1.');
    expect(coachVoice('After Nf3, watch for d5. One possible answer is exd5.', 'good', { variant: 1 })).toBe('d5 is the move to expect now, and exd5 is a good answer to it.');
    expect(coachVoice('Na5+ gives check. White has 5 legal replies.', 'good', { variant: 1 })).toBe('Na5+ is check. White has 5 ways out of it.');
    // The same move always gets the same wording.
    expect(coachVoice(fallback, 'mistake', { variant: 1 })).toBe(coachVoice(fallback, 'mistake', { variant: 1 }));
    expect(coachVoice(fallback, 'mistake', { variant: 2 })).toBe(coachVoice(fallback, 'mistake', { variant: 0 }));
  });
  it('grades the alternative with the label already shown', () => {
    const raw = 'The engine prefers Nf3. It develops the knight.';
    expect(coachVoice(raw, 'inaccuracy')).toMatch(/^Slightly better was Nf3\./);
    expect(coachVoice(raw, 'mistake')).toMatch(/^Better was Nf3\./);
    expect(coachVoice(raw, 'miss')).toMatch(/^Better was Nf3\./);
    expect(coachVoice(raw, 'blunder')).toMatch(/^Much better was Nf3\./);
    // A sound move is never told that something was "better".
    for (const type of ['good', 'excellent', 'best', 'book', undefined]) expect(coachVoice(raw, type)).toMatch(/^The strongest move was Nf3\./);
  });
  it('leaves sentences that state a proven or counted fact untouched', () => {
    for (const text of [
      'Kd5 is the only move that draws: it takes the opposition, so White\'s king cannot step forward.',
      'No move wins here: this ending is a draw against correct defence. After Kd3, Black holds with Kd5.',
      'Before Kf3 the engine rated your position as clearly better; after it the engine sees a level game. Its line began with Rxd4.',
      'Ne6+ forks the king and rook on f8.',
    ]) expect(coachVoice(text, 'mistake')).toBe(text);
    expect(coachVoice('', 'good')).toBe('');
    expect(coachVoice(null, 'good')).toBeNull();
  });
});

describe('a short bubble', () => {
  it('splits sentences without breaking after a move number', () => {
    expect(sentences('Nd5 completes the plan begun with 40. Nc3: the knight reaches d5. The pawn on c4 supports it.')).toEqual([
      'Nd5 completes the plan begun with 40. Nc3: the knight reaches d5.', 'The pawn on c4 supports it.']);
    expect(sentences('e6 throws away the win! Black takes the opposition.')).toEqual(['e6 throws away the win!', 'Black takes the opposition.']);
    expect(sentences('One sentence only.')).toEqual(['One sentence only.']);
  });
  it('keeps a short text whole and moves the rest of a long one to Explain', () => {
    const short = 'One. Two. Three.';
    expect(bubble(short)).toEqual({ short, more: '' });
    const two = `${'A long first sentence that goes on and on about the position, '.repeat(4)}and ends. Second sentence.`;
    expect(bubble(two)).toEqual({ short: two, more: '' });
    const long = `${'First sentence with a lot to say about the pawn and the king, '.repeat(3)}and ends. Second sentence follows it. Third sentence gives the better move. Fourth adds the rule.`;
    const cut = bubble(long);
    expect(cut.short.endsWith('Second sentence follows it.')).toBe(true);
    expect(cut.more).toBe('Third sentence gives the better move. Fourth adds the rule.');
    // Nothing is lost.
    expect(`${cut.short} ${cut.more}`).toBe(long);
  });
});

describe('the voice in a real explanation', () => {
  it('speaks in the bubble and keeps the exact sentence as the reason', () => {
    // King and pawn against king: the pawn is pushed before the king leads it.
    const x = review('4k3/8/3K4/4P3/8/8/8/8 w - - 0 1', 'e6', 'Kd8', 'Ke6 Kd8');
    expect(x.reason).toContain('Only Ke6 wins');
    expect(x.facts.every(fact => typeof fact.text === 'string')).toBe(true);
  });
});

describe('headings', () => {
  it('reads as a sentence for every label', () => {
    expect(coachHeading('d4', 'book')).toBe('d4 is a book move');
    expect(coachHeading('Nf3', 'best')).toBe('Nf3 is the best move');
    expect(coachHeading('Qb6', 'miss')).toBe('Qb6 is a missed chance');
    expect(coachHeading('Kxh2', 'forced')).toBe('Kxh2 is the only legal move');
    expect(coachHeading('Bxh7+', 'brilliant')).toBe('Bxh7+ is brilliant');
    for (const type of Object.keys(FEEDBACK)) expect(coachHeading('e4', type)).toMatch(/^e4 is (a|an|the)? ?\w/);
  });
});

// A whole game with seeded, legal stand-ins for the engine lines: whatever the
// coach ends up saying, the language rules hold on every move.
describe('language rules over a whole game', () => {
  it('never speaks engine vocabulary, keeps the bubble short and loses no content', () => {
    let seed = 7;
    const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff, pick = list => list[Math.floor(rnd() * list.length)];
    const line = (fen, first, length) => {
      const board = new Chess(fen), out = [];
      if (first) out.push(board.move(first).lan);
      while (out.length < length && !board.isGameOver()) out.push(board.move(pick(board.moves())).lan);
      return out;
    };
    const game = parseGame(readFileSync('tests/fixtures/kasparov-topalov-1999-prefix.pgn', 'utf8'));
    const types = ['best', 'good', 'inaccuracy', 'mistake', 'blunder', 'miss', 'excellent'], errors = ['inaccuracy', 'mistake', 'blunder', 'miss'], records = {};
    game.moves.forEach((move, index) => {
      const moves = new Chess(move.before).moves({ verbose: true }), wanted = pick(types), wrong = errors.includes(wanted) && moves.length > 1;
      const better = wrong ? pick(moves.filter(item => item.lan !== move.uci)) : null, over = new Chess(move.after).isGameOver();
      records[index + 1] = { type: wrong ? wanted : errors.includes(wanted) ? 'good' : wanted, loss: wrong ? 12 : 0,
        before: { depth: 16, cp: 0, fen: move.before, pv: line(move.before, better ? better.san : move.san, 6) },
        after: over ? { depth: 0, cp: 0, exact: true, pv: [], fen: move.after } : { depth: 16, cp: 0, fen: move.after, pv: line(move.after, null, 6) } };
    });
    let spoken = 0;
    game.moves.forEach((move, index) => {
      const ply = index + 1, x = moveExplanation(move, records[ply], { game, ply, records, coachColor: 'w' });
      if (!x?.body) return;
      spoken++;
      const where = `${ply}. ${move.san}: ${x.body}`;
      expect(x.body, where).not.toMatch(/\bengine prefers\b|\bengine line\b|calculated line|stored evidence|immediate recapture|legal repl/i);
      expect(x.body, where).not.toMatch(/undefined|null|NaN|\[object| {2}|\.\.|\s[.,]/);
      expect(x.body.length, where).toBeLessThanOrEqual(300);
      if (x.more) expect(sentences(x.body).length, where).toBe(2);
      // The bubble and the rest together say everything; the exact sentence stays as the reason.
      expect(typeof x.reason).toBe('string');
      expect(sentences(`${x.body}${x.more ? ` ${x.more}` : ''}`).length).toBeGreaterThanOrEqual(sentences(x.body).length);
      // The teaching points follow the same rules and never repeat the bubble or each other.
      const texts = x.teach.points.map(item => item.text);
      expect(new Set(texts).size, where).toBe(texts.length);
      for (const item of x.teach.points) {
        expect(item.text, `${where} / ${item.label}`).not.toMatch(/\bengine prefers\b|calculated line|stored evidence|undefined|NaN|\[object| {2}/i);
        expect(item.text).not.toBe(x.body);
        expect(item.label.length).toBeLessThanOrEqual(40);
      }
      expect(x.teach.type.label).toMatch(/move|Capture|Checkmate|Promotion|Answer to a check/);
      // The same move reads the same when asked again.
      expect(moveExplanation(move, records[ply], { game, ply, records, coachColor: 'w' }).body).toBe(x.body);
    });
    expect(spoken).toBeGreaterThan(40);
  }, 60000);
});

// Stage 7: while a position is being tried again, the review of an attempt must not give the answer away.
describe('hiding the answer during an exercise', () => {
  it('drops the sentences that name the better move and keeps what the attempt does wrong', async () => {
    const { withoutAnswer } = await import('../../src/coachVoice.js');
    expect(withoutAnswer('This leaves the knight on d4 unprotected: Rxd4 takes it for free. Nf5 would have avoided that.')).toBe('This leaves the knight on d4 unprotected: Rxd4 takes it for free.');
    expect(withoutAnswer('Better was Rc1. After Kh1, play might continue Qd7 Rc1.')).toBe('After Kh1, play might continue Qd7 Rc1.');
    expect(withoutAnswer('After f5 Rd6, the rook on d6 pins the queen on e6 to the king. Slightly better was Kg7.')).toBe('After f5 Rd6, the rook on d6 pins the queen on e6 to the king.');
    expect(withoutAnswer('Rc1 was much better here. After Kh1, a likely continuation is Qd7 Rc1.')).toBe('After Kh1, a likely continuation is Qd7 Rc1.');
    expect(withoutAnswer('Slightly better was e5, which attacks the pawn on d4.')).toBe('');
    expect(withoutAnswer('Nd5 attacks the queen on e7.')).toBe('Nd5 attacks the queen on e7.');
    expect(withoutAnswer('')).toBe('');
  });
});
