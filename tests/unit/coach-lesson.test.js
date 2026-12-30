import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Chess } from 'chess.js';
import { pointKinds, teachingKinds } from '../fixtures/coach-points.js';
import { endingCases, extraEndingKinds } from '../fixtures/coach-endings.js';
import { finishKinds } from '../fixtures/coach-finishes.js';
import { causeCases } from '../fixtures/coach-causes.js';
import { quietCases } from '../fixtures/coach-ideas.js';
import { lesson } from '../../src/review/coach/lesson.js';
import { clarifySafety } from '../../src/review/coach/teaching.js';
import { checkDraft, checkLesson } from '../../src/review/coach/checkLesson.js';
import { coach } from '../../src/review/coach/comment.js';

const samples = JSON.parse(readFileSync(new URL('../fixtures/coach-samples.json', import.meta.url)));
const read = n => samples.find(row => row.sample === n).input;
const initial = new Chess().fen();
const mateGame = new Chess(); mateGame.loadPgn('1. f3 e5');
const after = (fen, lan) => new Chess(fen).move(lan).after;
const review = (fen, played, best = played, response = '', label = 'best', extra = {}) => {
  const state = (text, ply, line) => ({ fen: text, ply, result: { source: 'engine', winner: null, mate: null, cp: 0, depth: 12, bestMove: line.split(' ')[0] || null, line: line.split(' ').filter(Boolean) } });
  const board = new Chess(fen);
  const before = { ...state(fen, 0, best), played, legalMoves: board.moves().length };
  return { before, after: state(after(fen, played), 1, response), label, user: null, loss: best === played ? 0 : 25, special: null, ply: 1, legalMoves: before.legalMoves, history: [], ...extra };
};
const mateInOne = review(mateGame.fen(), 'g2g4', 'e2e4', 'd8h4', 'blunder');
Object.assign(mateInOne.after.result, { cp: null, mate: -1, winner: 'b' });
const cash = review('3r3k/pp2b3/4p2p/4n1p1/8/2P3P1/P2N1P1K/R4R2 w - - 0 25', 'a1d1', 'd2b3', 'd8d2 d1d2 e5f3 h2h3 f3d2 f1e1', 'mistake', {special: 'miss'});
const apparentFork = review('r2qkbnr/ppp1pppp/2n5/3p1b2/2PP4/2N2N2/PP2PPPP/R1BQKB1R b KQkq - 2 4', 'c6b4', 'e7e6', 'd1a4 f5d7 a4b4 e7e5 b4b3 e5d4 c3d5 c7c6 d5f4 d8c7 g2g3 g8f6 f1g2 f6e4 f4d3', 'blunder', {user: 'w'});
const cannotSave = review('6Q1/1bq3b1/p1n2rpk/1ppp2Np/3P2PP/PBP5/1P3P2/2R2RK1 b - - 4 23', 'g7f8', 'c7h2', 'g8h8 c7h7 h8h7', 'good', {user: 'b'});
Object.assign(cannotSave.before.result, { mate: 4, winner: 'w', cp: null });
Object.assign(cannotSave.after.result, { mate: 2, winner: 'w', cp: null });
const board = (s, move) => review(s, move);
const longDiagonal = board('r1bqkbnr/pp1ppp1p/2n3p1/8/3NP3/2N5/PPP2PPP/R1BQKB1R b KQkq - 1 5', 'f8g7');
const blocked = review('2rqr1k1/1p3pp1/p3pnp1/1b1pN3/3P4/P1B1P3/1P2QPPP/2R2R1K w - - 2 18', 'e5d3', 'e5d3', 'f6e4', 'best', {special:'great'});
const fox = review('rn1qkb1r/pp2pppp/5n2/8/2BP2b1/5N2/PP3PPP/RNBQK2R w KQkq - 3 7', 'c4f7', 'c4f7', 'e8f7 f3e5', 'best', {special: 'brilliant', offer: {square:'f7', piece:'b', take:'e8f7'}});
const rook = board('4k3/8/8/8/8/8/P7/R5K1 w - - 0 1', 'a1d1');
const wrongTurn = review('8/R6P/1p4K1/8/pkp5/8/6P1/7r w - - 0 57', 'g2g4', 'a7f7', 'c4c3', 'blunder');
const pin = board('4k3/4n3/8/8/8/8/8/R5K1 w - - 0 1', 'a1e1');
const cover = review('rnbq1bkr/ppp3pp/8/3p3Q/4p3/2N5/PPPP1PPP/R1B1K1NR b KQ - 1 8', 'g7g6', 'c7c6', 'h5d5 d8d5 c3d5', 'blunder', {user: 'w'});
const take = board('r2qkbnr/pp3ppp/8/1P2P3/3P4/2n2QPP/P7/R1B1K1NR b KQkq - 2 15', 'd8d4');
const replyAttack = review('r3k2r/1p1nnp1p/p5p1/3Pp3/1B6/4PP2/P4P1P/3RKBR1 w kq - 0 18', 'd5d6', 'e3e4', 'e7c6', 'inaccuracy');
const check = board('k3b3/3r3r/p1pBp3/P2pPp1p/6p1/2P1P3/P4PPP/1R4K1 w - - 0 29', 'b1b8');
const support = board('rnbqkbnr/pp2pppp/3p4/2p5/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 0 3','c2c3');

// No generator here. Explicit words and positions exercise the verifier even
// when some other fact would be more important on the real card. Brackets
// denote one link. An empty location is a historic, no-longer-visible piece.
function sentence(kind, text, proof = '') {
  const words = text.split(/(\[[^\]]+\])/).filter(Boolean).map(item => {
    if (!item.startsWith('[')) return item;
    const [text, square] = item.slice(1,-1).split(':');
    return {text, squares: square ? square.split(',') : []};
  });
  return { kind, words, proof };
}
function assemble(input, parts) {
  const clauses = parts.map(({kind, words, proof}) => ({kind, words, from: proof.startsWith('>') ? 'after' : 'before', moves: proof === '>' ? [] : proof ? proof.replace(/^>/, '').split(' ') : [input.before.played]}));
  const level = clauses.some(part => part.words.some(w => typeof w === 'string' && /[Tt]his loses/.test(w))) ? 'A' : 'fact';
  return {version: 'linea-lesson-1', level, exact:{level}, parts:clauses, sentences:clauses.map(p => p.words.map(w => w.text ?? w).join(''))};
}
const boardWithLine = () => review('8/1p1n2p1/pb1k1n1p/2p5/2B5/2B5/PP1NKPPP/8 b - - 3 27','b6c7','b6c7','g2g3 b7b5');
const offer = sentence('offer', 'White offers a [bishop:f7] with check.');
const block = sentence('block', "White's [knight:d3] steps between White's [queen:e2] and the [bishop:b5] attacking it.");
const queens = review('3r1r1k/pp2b3/1qn1p2p/4Ppp1/8/2P1B1Q1/P2N1PPP/R4RK1 b - - 1 20','f5f4','b6a5','e3b6 f4g3 b6d8 f8d8 d2f3 g3f2 g1f2','blunder');
const exchange = review('2rq1rk1/pp2bpp1/2n1bn1p/3p4/3N3B/2N1P2P/PP2BPP1/2RQ1RK1 b - - 3 15','c6d4','c6d4','d1d4');
const beforeThreat = review('r7/4kp2/p3ppp1/1pbp4/8/1BP2r2/PP4RP/4R2K b - - 2 25','a8h8','f3d3','b3d5','excellent', { user:'b', threatBefore:{result:{line:['b3d5']}} });
const makesThreat = review('6k1/1r3ppp/2N2n2/B1bn1p2/8/p7/5PPP/R5K1 w - - 2 28','c6d8','a5e1','b7b2','good',{ user:'w', threatAfter:{result:{line:['d8b7']}} });
const swing = review('8/8/4kpp1/4p2p/8/PR2PP2/4KP2/r7 w - - 0 51','f3f4','b3b8','e5e4','mistake');
swing.before.result.cp = -88; swing.after.result.cp = -259;
const gain = review('R7/8/1P6/1k5K/2r4P/8/8/8 b - - 0 60','c4c5','b5b6 a8d8 c4c5','h5g6','inaccuracy',{user:'b'});
const longTrade = review('2k1r3/7p/p3r1b1/3p4/8/6P1/PPP2PKP/4R2R b - - 3 21','e6e1','e6e1','h1e1 e8e1');
const promote = review('r1b1k1nr/pp2P2p/8/8/6p1/3K4/PPP1pPPP/R4BNR w kq - 0 19','d3d2','d3e2','e2f1n a1f1','mistake',{user:'w'});
const mateThreat = review('2k5/R6p/8/1PK1r3/2P5/7P/8/8 w - - 1 41','c5c6','c5c6','e5e6','excellent',{user:'w',threatAfter:{result:{line:['a7a8']}}});
const offered = review('8/2k2Q1p/p7/8/4b1PP/6K1/PP6/3q3r b - - 2 34','d1d7','d1d7','f7d7 c7d7');
const nextGain = review('r1b1k1nr/pp2P2p/8/8/5Pp1/3K4/PPP3PP/q4BNR b kq f3 0 21','g4g3','a1f1','g1f3 e8e7','excellent',{user:'w'});
const missedFork = review('3r4/3b1ppp/p2k4/2N3P1/1P6/2P5/P4K1P/4R3 w - - 2 35','e1d1','c5b7','d6c7','mistake',{
  user:'w',special:'miss',previous:{fen:'3r4/2kb1ppp/p7/2N3P1/1P6/2P5/P4K1P/4R3 b - - 1 34',played:'c7d6'},
});
const race = review('2k5/7p/p7/8/3p1PPP/6K1/PPb5/7r b - - 0 29','d4d3','d4d3','g3g2 d3d2 g2h1 d2d1q h1h2 d1e2','excellent');
const caseKind = parts => parts.length === 2 && ['only-good','sacrifice'].includes(parts[0].kind) ? parts[0].kind : parts.at(-1).kind;
const forkAvoided = review('8/6pp/5p2/8/r3k1PP/6K1/4NP2/8 b - - 6 44','a4a3','a4a3','g3g2','best',{threatBefore:{result:{line:['e2c3']}}});
const greatKing = review('r3k1nr/ppN2ppp/8/2b1p3/6b1/2P1qP2/PP2B2P/R2QK1NR b KQkq - 0 12','e8f8','e8f8','c7a8','best',{user:'w',special:'great',others:['e8e7','c7d5']});
const recovery = review('2k5/7R/1PP5/8/2K5/5r1P/8/8 b - - 0 53','f3f4','f3f4','c4c5 f4f5 c5d4 f5h5 h7h5 c8d8 b6b7 d8c7 b7b8q c7b8');
const liveFork = review('1r2r3/pp6/5k2/3pnN2/7P/PP5B/2P5/R3R1K1 w - - 1 29','f5d6','e1f1','e5f3 g1f2 e8e1 a1e1 f3e1 f2e1','inaccuracy',{threatBefore:{result:{line:['e5f3']}}});
const forkEscape = review('8/2n1B3/2k3p1/1p3p2/pK3P2/P5P1/1P6/8 w - - 9 61','e7h4','b4a5','c7d5 b4a5','excellent',{user:'b',threatBefore:{result:{line:['c7d5']}}});
const stillWins = review('3rk1nr/pp2P2p/8/8/2P1KPb1/8/PP3qP1/q6R b k - 0 27','d8d4','f2e2','e4e5 f2f4','good',{user:'w'});
for (const pos of [stillWins.before,stillWins.after]) Object.assign(pos.result,{cp:null,mate:-1,winner:'b'});
const equalQueens = review('3r2k1/pp3pp1/2p2n1p/4q3/2P5/2Q1P2P/PB3PP1/6K1 b - - 0 23','e5c3','d8d1 c3e1 d1e1','b2c3 f6e4 c3b2 d8d1 g1h2 e4f2','mistake',{user:'b',special:'miss'});
Object.assign(equalQueens.before.result,{cp:null,mate:-2,winner:'b'});
const cases = [
  [stillWins,sentence('still-wins','This still wins, but it missed checkmate in one move.','f2e2')],
  [equalQueens,sentence('missed-mate','You missed a chance to force checkmate in two moves by moving the [rook:d8].','d8d1 c3e1 d1e1'),sentence('kept-in-line','In the better line, your [queen:c3] stays on the board.','d8d1 c3e1 d1e1')],
  [forkEscape,sentence('fork-escape','White moves the [bishop:h4] out of a [knight:c7] fork, though the check is still possible.','>c7d5')],
  [liveFork,sentence('fork-remains',"Black threatened a [knight:e5] fork of White's [king:g1] and [rook:e1], and can still give check that way.",'>e5f3')],
  [recovery,sentence('line-take',"White can take Black's [rook:f4] with White's [rook:h7].",'>c4c5 f4f5 c5d4 f5h5 h7h5')],
  [forkAvoided,sentence('stopped-fork',"Black stops a [knight:e2] fork against Black's [king:e4] and [rook:a3].")],
  [greatKing,sentence('only-good','The only good move.'),sentence('answer-check',"Black's [king:f8] steps out of check from the [knight:c7]."),sentence('great-fork',"Another [king:f8] move would allow a [knight:c7] fork of Black's [king:f8] and [queen:e3].",'e8e7 c7d5')],
  [recovery, sentence('balance','In the next few moves, White can take a [rook:f4].','f3f4 c4c5 f4f5 c5d4 f5h5 h7h5')],
  [review('7k/8/8/8/8/8/p6P/6K1 w - - 0 1','h2h3','g1f2','a2a1q','blunder'), sentence('promotion-line',"Black's [pawn:a2] can become a queen right away.",'>a2a1q')],
  [missedFork,sentence('fork-choice',"You missed a [knight:c5] fork that attacks Black's [king:d6] and [rook:d8] at once.",'c5b7')],
  [missedFork,sentence('punish',"You could have punished Black's mistake with a [knight:c5] check.",'c5b7')],
  [{...blocked,others:['e5f3','b5e2']},sentence('only-good','The only good move.'),block,sentence('great-example','Another [knight:d3] move would allow Black to take the [queen:e2].','e5f3 b5e2')],
  [fox, sentence('sacrifice','A brilliant sacrifice.'),offer],
  [board('4k2r/8/8/8/8/8/5PPP/6K1 w - - 0 1','h2h3'), sentence('king-room',"White's pawn move gives the [king:g1] an escape square.")],
  [offered,sentence('trade-offer','Black blocks the check and offers to trade [queens:d7,f7].')],
  [nextGain,sentence('possible-gain','Black can win your [pawn:e7] with the [king:e8] next.', '>g1f3 e8e7')],
  [longTrade,sentence('gain','Black wins a [rook].')],
  [exchange,sentence('optional-trade','Black offers to trade [knights:d4].')],
  [promote,sentence('promotion-risk',"Black's [pawn:e2] can take your [bishop:f1] and become a knight with check.",'>e2f1n')],
  [read(11),sentence('settled','This loses a [bishop:b7].','>f8f6 d6e4 f6f1 c1d2 a7b7')],
  [queens, sentence('net-loss','After both sides trade queens, this loses a [rook:d8] for a [bishop:e3].', 'f5f4 e3b6 f4g3 b6d8 f8d8')],
  [exchange, sentence('trade','Black trades [knights:d4].','c6d4 d1d4')],
  [check, sentence('fork',"White's [rook:b8] forks Black's [king:a8] and [bishop:e8], attacking both at once.")],
  [beforeThreat, sentence('threat-remains', "White's [bishop:b3] can still take your [pawn:d5], but your [rook:h8] now attacks one of White's [pawns:h2].", '>b3d5')],
  [{ ...beforeThreat, after:{...beforeThreat.after, result:{...beforeThreat.after.result, bestMove:'e1e2', line:['e1e2']}} }, sentence('threat-stopped',"You stop a threat: White's [bishop:b3] was threatening to win your [pawn:d5].")],
  [makesThreat, sentence('threat-made',"You threaten to win Black's [rook:b7].",'>')],
  [swing, sentence('advantage','This turns an even game into a difficult one for White.')],
  [gain, sentence('better-win','You could have won a [pawn:b6] with the [king:b5].','b5b6')],
  [board(mateInOne.after.fen, 'd8h4'), sentence('mate','Checkmate.')],
  [mateInOne, sentence('mate-next','Black can checkmate in one move with the [queen:d8].','>d8h4')],
  [cannotSave, sentence('mate-line','White can still force checkmate in two moves.', '>g8h8 c7h7 h8h7')],
  [read(8), sentence('missed-mate','Black missed a chance to force checkmate in two moves.', read(8).before.result.line.slice(0,9).join(' '))],
  [board('7k/5K2/8/6Q1/8/8/8/8 w - - 0 1','g5g6'), sentence('draw','Stalemate: the king is not in check, but Black has no legal move.')],
  [read(17), sentence('only','You had only one legal move to escape check.')],
  [blocked, sentence('only-good','The only good move.'), block],
  [cash, sentence('line-cost','Black can take a [knight:d2] and a [rook:d1] for a [rook:d8].','a1d1 d8d2 d1d2 e5f3 h2h3 f3d2 f1e1')],
  [apparentFork, sentence('check-then-take',"This loses Black's [knight:b4]: your [queen:d1] gives check and attacks it at the same time.",'>d1a4 f5d7 a4b4')],
  [review(cover.before.fen,'g7g6','c7c6','h5d5','blunder',{user:'w'}), sentence('reply-take',"Your [queen:h5] can now take Black's [pawn:d5] with check.",'>h5d5')],
  [wrongTurn, sentence('near-promotion','Black can push the [pawn:c4] to within two steps of promotion.', '>c4c3')],
  [apparentFork, sentence('reply-check','You can give check with a [queen:d1] move.', '>d1a4')],
  [replyAttack, sentence('reply-attack',"Black's [knight:e7] can now attack White's [bishop:b4], which nothing protects.",'>e7c6')],
  [read(7), sentence('missed-take',"You missed a chance to take Black's [knight:b4] with the [queen:d2].", read(7).before.result.line[0])],
  [cover, sentence('better-cover','For Black, protecting the [pawn:d5] with another [pawn:c7] was much better.', 'c7c6')],
  [read(9), sentence('better-attack','For Black, attacking your [knight:b5] with the [pawn:a7] was much better.','a7a6')],
  [apparentFork, sentence('better-open','For Black, a [pawn:e7] move that lets the [bishop:f8] out was much better.', 'e7e6')],
  [apparentFork, sentence('better','For Black, a [pawn:e7] move was much better.', 'e7e6')],
  [boardWithLine(),sentence('continuation',"In the best line, White's [pawn:g2] moves and Black's [pawn:b7] attacks the [bishop:c4].",'>g2g3 b7b5')],
  [fox, offer], [fox, offer, sentence('offer-follow', "If Black's [king:e8] takes it, White's [knight:f3] can give check and attack the [bishop:g4].", '>e8f7 f3e5')],
  [blocked, block],
  [board('7k/P7/8/8/8/8/8/K7 w - - 0 1','a7a8q'), sentence('promotion',"White's pawn becomes a [queen:a8] with check.")],
  [board('k7/8/8/8/8/8/8/4K2R w K - 0 1','e1g1'), sentence('castle','White castles, bringing the [rook:f1] towards the centre.')],
  [take, sentence('take',"Black's [queen:d4] takes a [pawn] for free and protects the [knight:c3].")],
  [read(1), sentence('recapture',"White's [knight:e5] takes back.")],
  [check, sentence('check',"White's [rook:b8] gives check and attacks the [bishop:e8].")],
  [pin, sentence('pin',"White's [rook:e1] pins the [knight:e7] to Black's [king:e8].")],
  [longDiagonal, sentence('attack',"Black's [bishop:g7] now attacks White's [knight:d4].")],
  [board('4r2k/8/8/8/8/8/8/4K3 w - - 0 1','e1d1'), sentence('answer-check',"White's [king:d1] steps out of check from the [rook:e8].")],
  [read(5), sentence('guard',"White's [pawn:e3] now protects another [pawn:d4].")],
  [longDiagonal, sentence('develop','Black brings the [bishop:g7] out onto the long diagonal and attacks the [knight:d4].')],
  [board(initial, 'e2e4'), sentence('centre','White puts a [pawn:e4] in the centre.')],
  [board(initial, 'e2e4'), sentence('open',"White's pawn move opens a path for the [bishop:f1].")],
  [support, sentence('support','The [pawn:c3] can support a second pawn in the centre.')],
  [board('7k/8/8/1P6/8/8/8/K7 w - - 0 1','b5b6'), sentence('passed','White advances a passed [pawn:b6].')],
  [rook, sentence('file','White places a [rook:d1] on an open file with no pawns in the way.')],
  [board('r6k/8/8/8/8/8/8/N6K w - - 0 1','a1b3'), sentence('escape','White moves the [knight:b3] out of immediate reach.')],
  [board('7k/8/8/8/8/8/3R4/6K1 w - - 0 1','d2d1'), sentence('back-rank','White brings the [rook:d1] back to the first row.')],
  [board(initial, 'g1f3'), sentence('centralise','White brings the [knight:f3] closer to the centre.')],
  [board(initial, 'g1f3'), sentence('move','White moves the [knight:f3].')],
];

describe('lesson grammar', () => {
  it('trade: rejects a guard by the knight that is immediately recaptured', () => {
    const transient=assemble(exchange,[sentence('trade','Black trades [knights:d4] and protects the [bishop:e6].','c6d4 d1d4')]);
    expect(checkLesson(transient,exchange)).toEqual({ok:false,problems:['captor is taken immediately']});
  });
  it('covers the full list', () => {
    const spec = readFileSync('src/review/coach/README.md','utf8').split('### Closed sentence list')[1];
    expect([...spec.matchAll(/^\| `([\w-]+)` \|/gm)].map(m => m[1]).sort()).toEqual([...cases.map(c => caseKind(c.slice(1))), ...causeCases.map(e => `cause-${e.kind}`), ...quietCases.map(e => `idea-${e.kind}`), ...finishKinds.map(k=>`finish-${k}`), ...endingCases.map(([key])=>`end-${key}`), ...extraEndingKinds, ...pointKinds, ...teachingKinds].sort());
  });
  for (const [input, ...parts] of cases) {
    const kind = caseKind(parts);
    it(`${kind}: accepts the verified wording`, () => {
      const card = assemble(input, parts);
      expect(checkLesson(card,input)).toEqual({ok:true,problems:[]});
    });
    it(`${kind}: refuses the same explanation with a stale or wrong piece, side or move`, () => {
      const card = structuredClone(assemble(input, parts));
      const last = card.parts.at(-1), link = last.words.find(x => x.squares?.length);
      if (kind === 'only-good') { expect(checkLesson(card, {...input, special: null}).ok).toBe(false); return; }
      if (link) link.squares = [link.squares[0] === 'a1' ? 'a2' : 'a1'];
      else if (kind === 'mate-line') card.sentences[0] = last.words[0] = 'White can still force checkmate in three moves.';
      else if (kind === 'missed-mate') card.sentences[0] = last.words[0] = 'Black missed a chance to force checkmate in one move.';
      else last.moves = ['g1f3'];
      expect(checkLesson(card,input).ok).toBe(false);
    });
  }
});

describe('a trade is not a loss', () => {
  const positions = [
    ['188688301404/46',equalQueens,"White can take your [queen:c3] with the [bishop:b2]."],
    ['188688301404/31',review('r4rk1/ppp2ppp/4qn2/6N1/2P1b3/3QP3/PB3PPP/R4RK1 w - - 3 16','g5e4','g5e6','f6e4 f1d1 f8e8 a2a4 h7h6 d3d7','mistake',{user:'b',special:'miss'}),"You can take White's [knight:e4] with your [knight:f6]."],
    ['189567734946/18',review('r3k1nr/pp3ppp/2nqp3/1B1pNb2/3P4/2N5/PPP2PPP/R2QK2R b KQkq - 1 9','a7a6','g8e7','b5c6 b7c6 g2g4 f5g6 h2h4 h7h5','inaccuracy',{user:'w'}),"You can take Black's [knight:c6] with the [bishop:b5]."],
    ['188688301404/23',review('r4rk1/pppb1ppp/4qn2/3p4/1n6/1P1BPN2/PBPQ1PPP/R4RK1 w - - 5 12','c2c4','d2b4','b4d3 d2d3 d5c4 b3c4 a8d8 f1d1','mistake',{user:'b',special:'miss'}),"You can take White's [bishop:d3] with the [knight:b4]."],
  ];
  for (const [key,input,text] of positions) it(`${key}: refuses the bare capture and does not teach an even trade as the error`, () => {
    const first = input.after.result.line[0];
    for (const kind of ['line-take','recovery']) {
      const proof = sentence(kind,text,'>'+first);
      expect(checkLesson(assemble(input,[proof]),input).ok).toBe(false);
    }
    const card = lesson(input);
    expect(card.sentences.join(' ')).not.toMatch(/can (now )?take|take one back|get one back|can trade|loses/);
    if (input.special === 'miss') expect(card.parts[0].moves[0]).toBe(input.before.result.bestMove);
  });
  it('keeps the missed mate instead of calling the queen recapture a loss', () => {
    expect(lesson(equalQueens).sentences).toEqual(['You missed a chance to force checkmate in two moves: the rook gives check straight away.']);
  });
  it('records immediate mate even if the actual move still wins', () => {
    expect(lesson(stillWins).sentences).toEqual(['This still wins, but it missed checkmate in one move.',"Black's queen could have given check along the column, with the rook covering two escape squares."]);
    const weaker = structuredClone(stillWins); Object.assign(weaker.after.result,{cp:0,mate:null,winner:null});
    expect(checkLesson(lesson(stillWins),weaker).ok).toBe(false);
  });
  it('keeps the named knight in focus when a rook fork attacks different targets', () => {
    const pos = review('1r5r/1k3pp1/1pn1p2p/4P3/8/P5B1/1P3PPP/2RR2K1 b - - 1 26','g7g5','h8d8 g1f1 c6e7 f1e2 e7d5 c1c4',
      'd1d7 b7a8 c1c6 h8d8 c6d6 d8d7 d6d7 b8b7 d7d8 b7b8 d8d1 b8c8 h2h4 g5h4 g3h4 c8c4','blunder',{user:'b'});
    const card = lesson(pos);
    expect(card.exact.sentences[0]).toContain('This loses a piece');
    expect(card.sentences.at(-1)).toBe('In the better line, your knight stays on the board.');
    expect(card.parts.at(-1).words.find(w=>w.text==='knight').squares).toEqual(['c6']);
    expect(card.sentences.join(' ')).not.toMatch(/can take|loses|fork/);
    const decoy = sentence('balance','White can take a [knight:c6].','g7g5 d1d7 b7a8 c1c6');
    expect(checkLesson(assemble(pos,[decoy]),pos).ok).toBe(false);
  });
  it('does not price a rook for a knight as a whole rook', () => {
    const pos = review('4k3/8/8/8/8/1n6/3P4/R3K3 w - - 0 1','d2d3','a1a8','b3a1','mistake');
    const full = sentence('line-take',"Black can take White's [rook:a1] with the [knight:b3].",'>b3a1');
    expect(checkLesson(assemble(pos,[full]),pos).ok).toBe(true);
    const paid = review('4k3/8/8/8/8/1n6/3P4/R2QK3 w - - 0 1','d2d3','a1a8','b3a1 d1a1','mistake');
    expect(checkLesson(assemble(paid,[full]),paid).ok).toBe(false);
    const net = sentence('balance','Black can take a [rook:a1] for a [knight:b3].','d2d3 b3a1 d1a1');
    expect(checkLesson(assemble(paid,[net]),paid).ok).toBe(true);
  });
});

describe('proof, not just a matching sentence', () => {
  it('names the captured bishop and links the other pawn when both pawns could take it', () => {
    const pos = review('r2q1rk1/p5p1/2pp3p/2p1p1b1/4Ppb1/2NP1P1P/PPP3P1/R3QRK1 w - - 0 17','h3g4','f3g4','g5h4 g2g3 h4g3 e1e2 h6h5 g1g2','blunder',{user:'w'});
    const card = lesson(pos);
    expect(card.sentences[0]).toBe("You could have taken Black's bishop with the other pawn.");
    expect(card.parts[0].words.filter(w=>w.squares).map(w=>w.squares)).toEqual([[],['f3']]);
  });
  it('keeps the bishop named by the exact proof instead of cancelling it and naming two pawns', () => {
    const pos = review('5rk1/2p2pp1/2R2b1p/3p4/3P1B2/r3P3/5PPP/5RK1 b - - 0 22','g7g5','a3a7 g2g3 f6e7 f4c7 f8c8 f1c1','f4c7 f8c8 c6f6 c8c7 f6h6 f7f5 h6h5 c7g7 f1c1 g7g6 g2g3 a3d3 c1c7 f5f4 e3f4 g5f4 h5d5 g6f6 d5d8 f6f8 d8f8 g8f8 c7c1 f8g7 g1g2 f4f3 g2h3 d3d2','mistake');
    Object.assign(pos.before.result,{cp:241,depth:20});
    Object.assign(pos.after.result,{cp:507,depth:20});
    Object.assign(pos,{ply:44,depth:20,loss:15.773979985895371,avoid:'The'});
    const card = lesson(pos);
    expect(card.exact.sentences[0]).toContain('bishop on f6');
    expect(card.sentences.at(-1)).toBe("In the better line, Black's bishop stays on the board.");
    expect(card.parts.at(-1).words.find(w=>w.text==='bishop').squares).toEqual(['f6']);
    expect(card.sentences.join(' ')).not.toMatch(/two pawns|can take|loses/);
  });
  it('names both early losses and their price, without substituting late pawns for the rook', () => {
    const pos = review('2r1r1k1/1b1q1pp1/3b3p/3p1B2/p4n1B/P2QPN1P/1P2KPP1/2R4R w - - 0 26','e2f1','e2d2','c8c1 f3e1 f4d3 f5d3 d7c6 f1e2','blunder',{user:'w'});
    expect(lesson(pos).sentences[0]).toMatch(/queen and a rook for a knight/);
  });
  it('does not build a shopping list from the tail of the continuation', () => {
    const pos = review('B5Q1/p1pnkn2/5p1r/2b3pp/3qN3/2N3Pb/PPPBPR1P/R5K1 b - - 4 18','f6f5','h6h8','c3d5 d4d5 a8d5 f5e4 g8f7 e7d6 d2g5 c5f2 g1f2 d7e5 f7e7 d6d5 g5h6 e5g4 f2g1 g4h6 a1d1 d5c6 e7e4 c6b6','inaccuracy',{user:'w'});
    const card = lesson(pos);
    expect(card.sentences[0]).toContain('queen');
    expect(card.sentences[0]).not.toMatch(/bishop|pawn|rook/);
    expect(card.parts[0].moves.slice(card.parts[0].from==='before'?1:0).length).toBeLessThanOrEqual(6);
  });
  it('rejects three different victim types even within six plies', () => {
    const pos = review('7k/8/8/q7/8/8/6P1/B2N1R1K w - - 0 1','g2g3','a1d4','a5a1 g3g4 a1d1 g4g5 d1f1','blunder');
    const list = sentence('balance','Black can take a [rook:f1], a [bishop:a1] and a [knight:d1].','g2g3 a5a1 g3g4 a1d1 g4g5 d1f1');
    expect(checkLesson(assemble(pos,[list]),pos).problems).toEqual(['too many types in an exchange']);
  });
  it('names the missed rook and the piece that could take it before the reply', () => {
    const pos = review('4k3/8/8/8/8/8/r7/R3K3 w - - 0 1','e1f1','a1a2','a2a1','mistake',{user:'w',special:'miss'});
    const card = lesson(pos);
    expect(card.sentences[0]).toBe("You missed a chance to take Black's rook with your rook.");
    expect(card.parts.map(p=>p.moves)).toEqual([['a1a2'],['e1f1','a2a1'],['a2a1']]);
    expect(card.parts.at(-1).kind).toBe('cause-existing');
  });
  it('leads a Miss with the free bishop and the queen that could take it, not a fork or a reply', () => {
    const pos = review('5rk1/2p3p1/1p1p1b1p/p2P4/7P/1QP1BqP1/PP2rP1K/4RR2 b - - 0 22','f6e5','f3e3 b3d1 e2e1 f2e3 e1d1 f1d1','e1e2 e5g3 f2g3 f3e2 f1f2 f8f2','mistake',{user:'b',special:'miss'});
    const card=lesson(pos);
    expect(card.sentences[0]).toBe("You missed a chance to take White's bishop with the queen.");
    expect(card.parts[0].moves).toEqual(['f3e3']);
    expect(card.parts[0].words.filter(w=>w.squares).map(w=>w.squares)).toEqual([['e3'],['f3']]);
  });
  it('rejects counting a whole rook when a knight is taken later in the reply', () => {
    const p = review('rnbqkb1r/ppp2ppp/5n2/4N3/4P3/8/PPP2PPP/RNBQKB1R b KQkq - 0 5','f6e4','d8d1','d1d8 e8d8 e5f7 d8e8 f7h8 b8c6 f2f3 e4f6 c1g5 f8d6 b1c3 c8e6 g2g3 e8f8 e1c1 f8g8 f1d3 g8h8','blunder');
    const wrong = sentence('settled','This loses a [rook:h8].','>d1d8 e8d8 e5f7 d8e8 f7h8');
    expect(checkLesson(assemble(p,[wrong]),p).ok).toBe(false);
    // The knight falls on ply 18. It vetoes a net win, but is not part of the visible trade.
    const card = lesson(p);
    expect(card.sentences[0]).toBe('In the next few moves, White can take a rook.');
    expect(card.sentences[0]).not.toMatch(/knight|wins|loses/);
    expect(card.parts[1].kind).toBe('cause-fork');
    expect(card.parts[1].moves).toEqual(p.after.result.line.slice(0,5));
    expect(card.sentences[1]).toContain("White's knight forks Black's king and rook");
    const late = sentence('balance','White can take a [rook:h8] for a [knight:e5].',[p.before.played,...p.after.result.line].join(' '));
    expect(checkLesson(assemble(p,[late]),p).ok).toBe(false);
    expect(checkLesson(assemble(recovery,[sentence('recovery',"White can take Black's [rook:f4], but Black can recover material later.",'>'+recovery.after.result.line.join(' '))]),recovery).ok).toBe(false);
  });
  it('does not treat the six-ply cutoff as proof that the knight was won for nothing', () => {
    const shortened = structuredClone(apparentFork);
    shortened.after.result.line = shortened.after.result.line.slice(0,6);
    const proof = sentence('check-then-take',"This loses Black's [knight:b4]: your [queen:d1] gives check and attacks it at the same time.",'>d1a4 f5d7 a4b4');
    expect(checkLesson(assemble(shortened,[proof]),shortened).ok).toBe(false);
  });
  it('distinguishes taking a knight from winning one when a rook falls later', () => {
    const pos = review('2k5/3nq3/8/2NR4/1pn5/7Q/1PP4P/1K5R w - - 1 33','c5d7','d5d7','c8b7 d7c5 b7c6 h3c8 c6d5 h1d1 d5e5 c5d3 e5d4','excellent');
    const win = sentence('gain','White wins a [knight].');
    expect(checkLesson(assemble(pos,[win]),pos).ok).toBe(false);
    expect(lesson(pos).sentences.join(' ')).not.toMatch(/wins a knight|for free/);
  });
  it('does not promote a possible capture to a net win after the reply changes the price', () => {
    const pos = review('r3k1nr/6pp/p3p1b1/3pq2Q/8/6P1/PPP2P1P/R4K1R w kq - 2 16','h5e5','h5e5','g8e7 e5g7 h8f8 a1e1 a8c8 c2c3 g6e4 e1e4 d5e4 f1g2','best',{user:'w'});
    const win = sentence('possible-gain',"You can win Black's [pawn:g7] with the [queen:e5] next.",'>g8e7 e5g7');
    expect(checkLesson(assemble(pos,[win]),pos).ok).toBe(false);
    expect(lesson(pos).sentences.join(' ')).not.toContain('can win');
  });
  it('refuses both the bare reply and “for free” when compensation erases the pawn gain', () => {
    const pos = review('r1b3k1/pp2qppp/2pb1n2/2n5/5P2/2NBPQ1P/PPP3P1/3RR1K1 b - - 2 17','b7b5','e7c7','f3c6 c8b7 d3h7 g8h7 c6d6 e7d6 d1d6 b5b4 c3b1 a8c8 b1d2 c5a4 e3e4 c8c2 e4e5 f6e8 d6d8 c2b2 e1b1 b2b1 d2b1 b7c6 f4f5 a7a5 b1d2 e8c7','blunder',{user:'b'});
    const capture = free => sentence('reply-take',`White's [queen:f3] can now take your [pawn:c6]${free ? ' for free' : ''}.`,'>f3c6');
    expect(checkLesson(assemble(pos,[capture(true)]),pos).ok).toBe(false);
    expect(checkLesson(assemble(pos,[capture(false)]),pos).ok).toBe(false);
  });
  it('does not call a temporary rook win a lasting gain when the opponent promotes', () => {
    const move = sentence('line-cost','White can take a [rook:h1].','d4d3 g3g2 d3d2 g2h1');
    expect(checkLesson(assemble(race,[move]),race).ok).toBe(false);
    expect(lesson(race).sentences.join(' ')).not.toContain('take a rook');
  });
  it('keeps the Great introduction for a winning mate and a trade with a threat', () => {
    const win = review('rn1q1bkr/pp2p1pp/8/8/3P2n1/8/PP3PPP/RNBQK2R w KQ - 0 10','d1b3','d1b3','d8d5 b3d5 e7e6 d5e6','best',{user:'b',special:'great'});
    Object.assign(win.after.result,{winner:'w',mate:2,cp:null});
    win.others=['d1c2','g4e3'];
    expect(lesson(win).sentences).toEqual(['The only good move.','White can force checkmate in two moves: the queen gives check now.']);
    const capture = review('rnbqkbnr/5p2/pp1pp3/2pPN2p/P1B1P1p1/2N5/1PP2PPP/R1BQK2R w KQkq - 0 9','d5e6','d5e6','f7e6 e5g6','best',{user:'w',special:'great',others:['e5f7','e8f7']});
    expect(lesson(capture).sentences[0]).toBe('The only good move.');
  });
  it('checks even a slightly better alternative for a proven fork', () => {
    const good = review('r2r2k1/3qppbp/6p1/p1Bp4/8/2P1NQ1P/PP3PP1/3R1K2 b - - 1 22','e7e6','d7b5 f1g1 b5c5','f1g1 d7c7','good',{user:'b'});
    expect(lesson(good).sentences[0]).toBe("You missed a queen fork that attacks White's king and bishop at once.");
  });
  it('does not call a traded rook plus a knight for a pawn a lasting gain', () => {
    const changed = structuredClone(cash);
    const claim = sentence('line-cost', 'Both sides can trade [rooks:d1,d8] and Black can also take a [knight:d2].','a1d1 d8d2 d1d2 e5f3 h2h3 f3d2 f1e1');
    expect(checkLesson(assemble(changed,[claim]),changed).ok).toBe(true);
    changed.after.result.line.push('h8h7','e1e6');
    expect(checkLesson(assemble(changed,[claim]),changed).ok).toBe(false);
  });
  it('names the missed fork rather than just calling it check', () => {
    expect(lesson(missedFork).sentences[0]).toMatch(/missed a knight fork/);
  });
  it('keeps the actual bishop capture and the new rook attack together on a real review', () => {
    const input = structuredClone(beforeThreat);
    input.before.result.cp = -649;
    input.after.result.cp = -637;
    input.after.result.line = 'b3d5 f3d3 d5b7 d3d6 b2b4 c5a7'.split(' ');
    input.threatBefore.result = {source:'engine', reason:null, cp:68, mate:null, winner:null, bestMove:'b3d5',
      line:'b3d5 f3e3 e1e3 a8d8 e3d3 e6d5'.split(' '),depth:12, nodes:5617, capped:false};
    expect(coach(input).sentences.join(' ')).not.toContain('this stops it');
    expect(lesson(input).sentences[0]).toBe("White's bishop can still take your pawn, but your rook now attacks one of White's pawns.");
  });
  it('rejects a played threat as the explanation of a winning-to-losing blunder',()=>{
    const input=review('6k1/5p1p/1p2r1p1/1Q6/1Ppp3P/5RPK/2q5/8 w - - 0 37','b5d5','b5d7 c2f5 f3f5 g6f5 d7d8 g8g7','c2e4 d5d8 e6e8 d8f6 e4e6 h3g2','blunder');
    input.before.result.cp=598; input.after.result.cp=-681;
    input.threatAfter={result:{cp:195,bestMove:'d5d8',line:['d5d8','g8g7','d8d4']}};
    const good=sentence('fork-choice',"White threatens a [queen:d5] fork that attacks Black's [king:g8] and [pawn:d4] at once.",'>');
    const better=sentence('better-attack',"Attacking Black's [pawn:f7] with the [queen:d5] was much better.",'b5d7');
    expect(checkLesson(assemble(input,[good]),input).ok).toBe(false);
    expect(checkLesson(assemble(input,[good,better]),input).ok).toBe(false);
    expect(checkLesson(assemble(input,[better,good]),input).ok).toBe(false);
    expect(lesson(input).sentences).toEqual(['This turns a winning game into a losing one for White.',"Attacking Black's pawn with the queen was much better."]);
  });
  it('groups both real fork targets, without accepting the same knight twice',()=>{
    const input=review('r1bqn1k1/pp2prbp/4p1p1/n3P3/8/2N1B3/PPP2PPP/R2QK2R w KQ - 0 12','d1d8','d1d8','a5c4 e1c1 f7f8','best',{user:'b'});
    const fork=sentence('fork',"White's [queen:d8] forks two of your [knights:e8,a5], attacking both at once.");
    const wrong=sentence('fork',"White's [queen:d8] forks two of your [knights:e8,e8], attacking both at once.");
    expect(checkLesson(assemble(input,[fork]),input).ok).toBe(true);
    expect(checkLesson(assemble(input,[wrong]),input).ok).toBe(false);
  });
  it('links two distinct pawns rather than saying pawn and pawn',()=>{
    const pos=review('8/p1k3pp/5p2/8/2P1PK2/7P/PP1r1P2/7R w - - 1 28','e4e5','b2b4 d2f2 f4e3 f2a2 h1g1 g7g5','d2b2 h1g1 f6e5 f4e5 g7g6 f2f4 b2a2 e5d5 a2a5 c4c5 a5a2 h3h4 a2d2 d5e6 c7c6 h4h5 c6c5','inaccuracy',{user:'w',ply:55,avoid:'Black',threatBefore:{result:{cp:9,mate:null,winner:null,bestMove:'d2f2',line:'d2f2 f4e3 f2b2 h1g1 g7g6 g1f1 b2b6 h3h4 b6e6'.split(' ')}}});
    pos.before.result.cp=83;pos.after.result.cp=-2;
    const card=lesson(pos);
    expect(card.sentences[0]).toContain('two of your pawns');
    const targets=card.parts[0].words.find(w=>w.text==='pawns');
    expect(new Set(targets.squares).size).toBe(2);
    const stale=structuredClone(card), link=stale.parts[0].words.find(w=>w.text==='pawns');
    link.squares[1]=link.squares[0];expect(checkLesson(stale,pos).ok).toBe(false);
  });
  it('keeps a missed bishop capture ahead of an incidental fork even without the Miss label',()=>{
    const input=review('r1b1k2N/pp1p2pp/8/2p1p3/2Bq4/K7/PPPP3P/RNBQ3n b q - 1 14','d4d6','d4c4 d1h5 e8f8 b2b3 c4e6 h5h7','d1h5 g7g6 h5h7 b7b5 h7g8 e8e7','mistake');
    const card=lesson(input);
    expect(card.sentences[0]).toBe("Black missed a chance to take White's bishop with the queen.");
    expect(card.sentences.at(-1)).toBe("White's queen forks two of Black's pawns.");
    expect(card.parts.at(-1).words.find(w=>w.text==='pawns').squares).toEqual(['h7','e5']);
  });
  it('does not announce a stopped threat when the quick line plays it but the deeper line differs',()=>{
    const pos=review('5rk1/p4ppp/8/5N2/4n3/8/1KP1b1PP/3R3R w - - 2 23','d1e1','f5e7 g8h8 d1d4 e4g5 h1e1 f8b8','e4f2 h1g1 e2d3 f5e7 g8h8 b2c3','good',{user:'w'});
    const result=(cp,moves)=>({cp,mate:null,winner:null,line:moves.split(' '),bestMove:moves.split(' ')[0]});
    pos.before.result.cp=391;pos.after.result.cp=326;
    pos.threatBefore={result:result(-61,'f8b8 b2c1 e2d1 h1d1 g7g6 f5d6')};
    pos.quick={before:result(448,'f5e7 g8h8 d1d4 f8b8 b2c1 e2f3'),after:result(305,'f8b8 b2c1 e4f2 h1g1 e2g4 f5d4')};
    expect(coach(pos).sentences.join(' ')).not.toContain('this stops it');
    expect(lesson(pos).parts.map(p=>p.kind)).not.toContain('threat-stopped');
  });
  it('does not say a threat was stopped if the same capture is the saved reply', () => {
    const stopped = sentence('threat-stopped',"You stop a threat: White's [bishop:b3] was threatening to win your [pawn:d5].");
    expect(checkLesson(assemble(beforeThreat,[stopped]),beforeThreat).ok).toBe(false);
  });
  it('rejects a better move assigned to the reader instead of the opponent', () => {
    const wrong = sentence('better-attack', 'Attacking your [knight:b5] with the [pawn:a7] was much better.', 'a7a6');
    expect(checkLesson(assemble(read(9),[wrong]),read(9)).ok).toBe(false);
  });
  it('checks a mate threat when the attacker is allowed another turn, without playing a pass on the real board', () => {
    const claim = sentence('threat-made','You threaten checkmate with the [rook:a7].','>');
    const card = assemble(mateThreat,[claim]);
    expect(checkLesson(card,mateThreat)).toEqual({ok:true,problems:[]});
    expect(checkLesson(card,{...mateThreat,threatAfter:null}).ok).toBe(false);
  });
  it('refuses the same price if the saved sequence stops before the pawn is recovered', () => {
    const short = structuredClone(queens); short.after.result.line.pop();
    const claim = sentence('net-loss','After both sides trade queens, this loses a [rook:d8] for a [bishop:e3].', 'f5f4 e3b6 f4g3 b6d8 f8d8');
    expect(checkLesson(assemble(short,[claim]),short).ok).toBe(false);
  });
  it('counts both queens before explaining the loss, not a queen for nothing', () => {
    const wrong = sentence('reply-take', "White's [bishop:e3] can now take Black's [queen:b6].", '>e3b6');
    expect(checkLesson(assemble(queens,[wrong]),queens).ok).toBe(false);
    expect(lesson(queens).sentences[0]).toBe('After both sides trade queens, this loses a rook for a bishop.');
  });
  it('rejects a fork claim when the attacked knight can answer the check', () => {
    const attack = board(apparentFork.after.fen,'d1a4');
    const falseFork = sentence('fork',"White's [queen:a4] forks Black's [king:e8] and [knight:b4], attacking both at once.");
    expect(checkLesson(assemble(attack,[falseFork]),attack).ok).toBe(false);
  });
  it('keeps the specific Brilliant capture from the technical note, not another capture on the same square', () => {
    const pos=review('r1b3k1/2pq3p/p1N1p1p1/1pP1P1b1/3P4/5Q2/PB4PP/R5K1 w - - 2 28','c6e7','c6e7','d7e7 f3a8','best',{user:'w',special:'brilliant',offer:{piece:'n',square:'e7',take:'g5e7'}});
    const result=lesson(pos);
    expect(result.exact.sentences.join(' ')).toContain('Bxe7');
    expect(result.parts.at(-1).moves[0]).toBe('g5e7');
    expect(result.sentences.at(-1)).toContain("Black's bishop");
    const bad=structuredClone(result);bad.parts.at(-1).moves[0]='d7e7';
    expect(checkLesson(bad,pos).ok).toBe(false);
  });
  it('a bishop offered with check is not a loss when the reply allows a verified fork', () => {
    const card = lesson(fox);
    expect(card.parts.map(p => p.kind)).toEqual(['sacrifice','offer','fork']);
    expect(card.sentences.join(' ')).not.toMatch(/lose/);
  });
  it('keeps the rook that falls after the pawn is captured with check', () => {
    const input = review('rnbqkb1r/ppp4p/6p1/5p2/4n1N1/8/PPP2PPP/RNBQKB1R w KQkq - 0 9', 'g4e5','d1d8 e8d8','d8d1 e1d1 e4f2 d1d2 f2h1 f1c4','blunder');
    const shortened = sentence('net-loss','After both sides trade queens, this loses a [pawn:f2].','g4e5 d8d1 e1d1 e4f2');
    expect(checkLesson(assemble(input,[shortened]),input).ok).toBe(false);
    expect(lesson(input).sentences[0]).toMatch(/pawn and a rook/);
  });
  it('points “that pawn” at the same pawn even if a second pawn also falls', () => {
    const input = review('r1bqkbnr/pppp2pp/2n5/4pp2/4PP2/5N2/PPPP2PP/RNBQKB1R w KQkq - 0 4', 'f4e5','e4f5','f5e4 f3g1 c6e5 d2d4 e5g6 c2c4','blunder');
    const card = lesson(input);
    expect(card.sentences[1]).toContain('Capturing with that pawn');
    expect(card.parts.map(item=>item.words.find(w=>w.text==='pawn').squares)).toEqual([['e4'],['e4']]);
    card.parts[0].words[1].squares = ['e5'];
    expect(checkLesson(card,input).ok).toBe(false);
  });
  it('explains which piece should have captured once, with no stale link to the captured bishop', () => {
    const input = review('r1bqk2r/ppp2pp1/2n1pB1p/8/2B5/2NP1Q2/PPP2PPP/R3K2R b KQkq - 0 10','g7f6','d8f6 f3f6 g7f6','e1c1 c6d4 f3e3','mistake');
    const card = lesson(input);
    expect(card.sentences.filter(t => t.includes('better'))).toEqual(['Taking the bishop with the queen instead of the pawn was better.']);
    expect(card.parts.map(p=>p.kind)).toEqual(['better','principle-pair-choice']);
    expect(card.parts[0].words.find(w => w.text === 'bishop').squares).toEqual([]);
    const repeated = assemble(input,[sentence('trade-offer', 'Offering to trade queens was better.', 'd8f6'),sentence('better', 'Capturing with the [queen:d8] was better.', 'd8f6')]);
    expect(checkLesson(repeated,input).problems).toEqual(['repeated alternative']);
  });
  it('keeps the proven queen loss and the bishop won back even if a pawn falls first', () => {
    const input = review('r1b1k2r/ppppqppp/8/4b3/4Q3/2P5/P1P2PPP/R1B1KB1R w KQkq - 2 11','c1b2','c1d2','e5c3 b2c3 e7e4 e1d1 e4c6 d1d2','blunder',{user:'b'});
    const statement = sentence('settled','This loses the [queen:e4] for a [bishop:e5].','>e5c3 b2c3 e7e4');
    expect(checkLesson(assemble(input,[statement]),input)).toEqual({ok:true,problems:[]});
    const incomplete = sentence('settled','This loses the [queen:e4].','>e5c3 b2c3 e7e4');
    expect(checkLesson(assemble(input,[incomplete]),input).ok).toBe(false);
  });
  it('does not drop a real capture when two or more reply plies are present', () => {
    // After the knight exchange the pawn is still gone. This is a free
    // capture, unlike the same position with the reply below.
    const input = review(take.before.fen, 'd8d4', 'd8d5', 'g1e2 d4c4 e2c3 c4c3', 'excellent');
    const proof = sentence('take', "Black's [queen:d4] takes a [pawn] for free and protects the [knight:c3].");
    expect(checkLesson(assemble(input,[proof]),input).ok).toBe(true);
    expect(lesson(input).sentences[0]).toMatch(/takes a pawn for free and protects the knight/);
  });
  it('keeps the same capture and protection but not a free pawn when White takes one back', () => {
    // 190810367976/30. Test the original four-ply prefix as well as the full reply.
    for (const line of ['f3b7 d4e4 b7e4 c3e4', 'f3b7 d4e4 b7e4 c3e4 g1f3 f8c5']) {
      const input = review(take.before.fen, 'd8d4', 'd8d5', line, 'excellent');
      const proof = free => sentence('take', `Black's [queen:d4] takes a [pawn]${free ? ' for free' : ''} and protects the [knight:c3].`);
      expect(checkLesson(assemble(input,[proof(true)]),input).ok).toBe(false);
      expect(checkLesson(assemble(input,[proof(false)]),input).ok).toBe(true);
      expect(lesson(input).sentences[0]).toBe("Black's queen takes a pawn and protects the knight.");
    }
  });
  it('does not call a defended pawn free, or a geometric attack a guaranteed win', () => {
    const a = sentence('reply-take', "Your [queen:h5] can now take Black's [pawn:d5] for free with check.", '>h5d5');
    expect(checkLesson(assemble(cover,[a]),cover).ok).toBe(false);
    const b = sentence('reply-check', 'You can win a knight with a [queen:d1] fork.', '>d1a4');
    expect(checkLesson(assemble(apparentFork,[b]),apparentFork).ok).toBe(false);
  });
  it('rejects alternate moves from the wrong side, coordinates, fake sentences, stale positions and long cards', () => {
    const card = assemble(fox,[offer]);
    for (const text of ['White offers a bishop on f7.', 'Bxf7+.', 'White wants an attack.', 'White offers a bishop. '.repeat(10)]) {
      const changed = assemble(fox,[sentence('offer', text)]);
      expect(checkLesson(changed,fox).ok).toBe(false);
    }
    expect(checkLesson(assemble(fox,[offer,offer,offer,offer]),fox).ok).toBe(false);
    expect(checkLesson(card,{...fox,user:'w'}).ok).toBe(false);
    expect(checkLesson(card,{...fox,after:blocked.after}).ok).toBe(false);
    const other = assemble(cover,[sentence('better','A [pawn:c7] move was much better.', 'c7c5')]);
    expect(checkLesson(other,cover).ok).toBe(false);
  });
  it('distinguishes a pawn with an enemy pawn on the next file from a passed pawn', () => {
    const input = board('7k/2p5/8/1P6/8/8/8/K7 w - - 0 1','b5b6');
    expect(checkLesson(assemble(input,[sentence('passed','White advances a passed [pawn:b6].')]),input).ok).toBe(false);
  });
  it('does not confuse two friendly knights or allow an empty link to replace a live piece', () => {
    const input = board(initial,'g1f3');
    for (const where of [':b1','',':g1',':g8']) {
      const card = assemble(input,[sentence('move',`White moves the [knight${where}].`)]);
      expect(checkLesson(card,input).ok).toBe(false);
    }
  });
});

describe('plain card on top of the original checked note', () => {
  for (const { sample, input } of samples) it(`keeps the exact note and input intact, original example ${sample}`, () => {
    const original = structuredClone(input), {sentences,squares,level} = coach(input);
    const card = lesson(input);
    expect(card.exact).toEqual({sentences,squares,level});
    expect(card.level).toBe(level);
    expect(card.sentences.join(' ')).not.toMatch(/[0-9+#=]|\bO-O|\b[a-h]-file/);
    expect(checkLesson(card,input)).toEqual({ok:true,problems:[]});
    expect(input).toEqual(original);
  });
  it('does not hide mate behind an incidental defence or a good label', () => {
    expect(lesson(cannotSave).sentences[0]).toBe('White can still force checkmate in two moves: no move avoids it.');
  });
  it('keeps the line conditional and shows the rook and knight that fall, not just a defence', () => {
    const card = lesson(cash);
    expect(card.parts.map(part=>part.kind)).toEqual(['better','net-loss','cause-fork']);
    expect(card.sentences[0]).toBe('White could have moved the knight out of reach.');
    // This simplified fixture has a level A proof. A weaker note can
    // describe the same net result but cannot assert a forced loss.
    expect(card.level).toBe('A');
    expect(card.sentences[1]).toBe('After both sides trade rooks, this loses a knight.');
    const weaker = structuredClone(card);
    weaker.level = weaker.exact.level = 'B';
    expect(checkLesson(weaker,cash).ok).toBe(false);
    const conditional = sentence('net-loss','After both sides trade rooks, Black can take a [knight:d2].','a1d1 d8d2 d1d2 e5f3 h2h3 f3d2');
    expect(checkLesson(assemble(cash,[conditional]),cash).ok).toBe(true);
  });
  it('shows an attack, not a forced fork when a knight could move to block', () => {
    const card = lesson(apparentFork);
    expect(card.sentences[0]).toMatch(/loses Black's knight.*check and attacks it at the same time/);
    expect(card.sentences.join(' ')).not.toContain('fork');
  });
});

it('a second possible trade does not fall through to answering a check', () => {
  const fen = '4r1k1/pNp1nppp/8/8/8/5BP1/bP1K3P/4R3 b - - 0 24';
  const input = review(fen,'g8f8','g8f8','e1a1 a2d5');
  expect(coach(input).sentences.length).toBeGreaterThan(0);
  const card = lesson(input);
  expect(checkLesson(card,input).ok).toBe(true);
});

// Independent of the positive/negative grammar examples above: check the
// actual published card, not just the fixture's hand-built candidate.
describe('every recorded coach fixture publishes a strictly verified lesson',()=>{
  const corpus=JSON.parse(readFileSync(new URL('../fixtures/coach-cases.json',import.meta.url)));
  const inputs=[...samples.map(({sample,input})=>['sample '+sample,input]),
    ...corpus.map(({about,input})=>[about,input]),
    ...cases.map(([input,...parts])=>['grammar '+caseKind(parts),input])];
  it.each(inputs)('%s',(_,input)=>{
    expect(checkLesson(lesson(input),input)).toEqual({ok:true,problems:[]});
  });
});

describe('a proved retreat in place of a bare recommendation',()=>{
  const scene=(fen,degree='mistake')=>review(fen,'h2h3','d4f3','',degree);
  const claim=(i,t)=>assemble(i,[sentence('better',t,'d4f3')]);
  const bare=(i,degree='better')=>claim(i,`A [knight:d4] move was ${degree}.`);
  const one="Moving the [knight:d4] out of reach of Black's [pawn:e5] was better.";
  const many='Moving the [knight:d4] to safety was better.';
  it('counts a two-point gain through the recapture and checks the name and square of the only attacker',()=>{
    const i=scene('7k/8/8/4p3/3N4/2P5/7P/K7 w - - 0 1');
    const result=clarifySafety(i,bare(i));expect(result.sentences).toEqual(claim(i,one).sentences);
    expect(checkLesson(result,i).ok).toBe(true);
    for(const t of [many,one.replace('e5','e4'),one.replace('pawn','bishop'),one.replace('was better','was much better')]) {
      expect(checkLesson(claim(i,t),i).ok).toBe(false);
    }
  });
  it('several attackers get the short sentence and the grade keeps its degree',()=>{
    for(const [label,degree]of [['blunder','much better'],['mistake','better'],['inaccuracy','a little better']]) {
      const i=scene('7k/8/1b6/4p3/3N4/2P5/7P/K7 w - - 0 1',label);
      const c=clarifySafety(i,bare(i,degree));expect(c.sentences).toEqual([`Moving the knight to safety was ${degree}.`]);
      expect(checkLesson(c,i).ok).toBe(true);expect(checkLesson(claim(i,one.replace('was better','was '+degree)),i).ok).toBe(false);
    }
  });
  it('looks through a recapture to the hidden second capture, not just the first two plies',()=>{
    const hit=scene('7k/q7/1b6/8/3N4/8/7P/3Q3K w - - 0 1');
    const equal=scene('7k/8/1b6/8/3N4/8/7P/3Q3K w - - 0 1');
    const bishop=one.replace('pawn:e5','bishop:b6');
    expect(clarifySafety(hit,bare(hit)).sentences).toEqual(claim(hit,bishop).sentences);
    expect(checkLesson(claim(hit,bishop),hit).ok).toBe(true);
    expect(checkLesson(claim(equal,bishop),equal).ok).toBe(false);
    expect(clarifySafety(equal,bare(equal))).toEqual(bare(equal));
  });
  it('stays silent when the destination loses material, gives check, captures, or the piece was not in danger',()=>{
    for (const fen of ['7k/8/8/4p3/3Np3/2P5/7P/K7 w - - 0 1','8/8/8/4p3/3N3k/2P5/7P/K7 w - - 0 1',
      '7k/8/8/4p3/3N4/2P2b2/7P/K7 w - - 0 1','7k/8/8/8/3N4/2P5/7P/K7 w - - 0 1']) {
      const i=scene(fen);expect(clarifySafety(i,bare(i))).toEqual(bare(i));expect(checkLesson(claim(i,one),i).ok).toBe(false);
    }
  });
  it('links a displaced knight at its real destination and does not resurrect an en passant victim',()=>{
    const same=review('r1bqkbnr/pppppppp/8/1P6/1n6/2P5/P2PPPPP/RNBQKBNR b KQkq - 0 3','b4d3','b4d5','e2d3','blunder',{user:'b'});
    const card=clarifySafety(same,assemble(same,[sentence('better','Another [knight:d3] move was much better.','b4d5')]));
    expect(card.sentences).toEqual(['Moving the knight to safety was much better.']);
    expect(card.parts[0].words.filter(w=>w.squares).map(w=>w.squares)).toEqual([['d3']]);
    expect(checkLesson(assemble(same,[sentence('better',"Moving the [knight:d3] out of reach of White's [pawn:c3] was much better.",'b4d5')]),same).ok).toBe(false);
    const gone=review('2rq1rk1/pb2bpp1/1pn1p2p/3pP3/3PB3/P2Q4/1P1N1PPP/R1B1R1K1 w - d6 0 16','e5d6','e4f3','d8d6','inaccuracy',{user:'w'});
    const other=clarifySafety(gone,assemble(gone,[sentence('better','A [bishop:e4] move was a little better.','e4f3')]));
    expect(other.sentences).toEqual(['A bishop move was a little better.']);
    expect(other.parts[0].words.filter(w=>w.squares).map(w=>w.squares)).toEqual([['e4']]);
    expect(checkLesson(assemble(gone,[sentence('better',"Moving the [bishop:e4] out of reach of Black's [pawn:] was a little better.",'e4f3')]),gone).ok).toBe(false);
  });
  it('names a single attacker only when its attack survives the played retreat',()=>{
    const fen='6k1/8/1b6/8/3B4/8/8/K7 w - - 0 1';
    for (const [move,kept] of [['d4e3',true],['d4e5',false]]) {
      const i=review(fen,move,'d4c3','','mistake'),square=move.slice(2);
      const old=assemble(i,[sentence('better',`Another [bishop:${square}] move was better.`,'d4c3')]);
      const named=assemble(i,[sentence('better',`Moving the [bishop:${square}] out of reach of Black's [bishop:b6] was better.`,'d4c3')]);
      expect(clarifySafety(i,old).sentences).toEqual((kept?named:old).sentences);
      expect(checkLesson(named,i).ok).toBe(kept);
    }
  });
  it('follows the moving knight, not an identical one lost on another square',()=>{
    const fen='r6k/8/8/4p3/3N4/2P5/N6P/6K1 w - - 0 1';
    for(const [line,lost] of [['h8g7 b5a7 a8a7',true],['h8g7 b5c7 a8a2',false],['h8g7 b5a7 g7h7',false]]) {
      const i=review(fen,'d4b5','d4f3',line,'mistake');
      const old=claim(i,'Another [knight:b5] move was better.'),safer=claim(i,'Moving the [knight:b5] to safety was better.');
      expect(clarifySafety(i,old).sentences).toEqual((lost?safer:old).sentences);
      expect(checkLesson(safer,i).ok).toBe(lost);
    }
  });
  it('does not infer a loss just from multiple attackers or a knight being traded away',()=>{
    const fen='r6k/b7/8/4p3/3N4/2P5/7P/7K w - - 0 1';
    const i=review(fen,'d4b5','d4f3','h8g7 b5a7 a8a7','mistake');
    const old=claim(i,'Another [knight:b5] move was better.');
    expect(clarifySafety(i,old)).toEqual(old);
    expect(checkLesson(claim(i,'Moving the [knight:b5] to safety was better.'),i).ok).toBe(false);
  });
  it('names the side of a missed pawn push and rejects a wrong side or distance',()=>{
    const i=review(initial,'b1c3','g2g4','','mistake',{special:'miss',user:'w'});
    const t="You could have pushed a [pawn:g2] two squares on the king's side.";
    const check=text=>checkLesson(assemble(i,[sentence('better',text,'g2g4')]),i).ok;
    expect(check(t)).toBe(true);expect(check(t.replace('king','queen'))).toBe(false);expect(check(t.replace('two squares','one square'))).toBe(false);
  });
});

describe('a recommendation must distinguish what the game move did',()=>{
  const prove=(input,kind,words)=>checkLesson(assemble(input,[sentence(kind,words,input.before.result.bestMove)]),input).ok;
  function published(i,text) {
    const c=lesson(i);
    expect(checkLesson(c,i).ok).toBe(true);
    expect(c.sentences).toContain(text);
  }
  it('compares a king attacking the same rook, not a king going elsewhere',()=>{
    const make=move=>review('1R6/8/1k3K2/2r5/7P/8/8/8 b - - 1 64',move,'b6c7','b8b4','blunder',{user:'b'});
    const claim=s=>`Attacking White's [rook:b8] with the [king:${s}] from another square was much better.`;
    published(make('b6a7'),"Attacking White's rook with the king from another square was much better.");
    expect(prove(make('b6a7'),'better-attack',claim('a7').replace(' from another square',''))).toBe(false);
    expect(prove(make('b6a6'),'better-attack',claim('a6'))).toBe(false);
    expect(prove(make('b6a6'),'better-attack',claim('a6').replace(' from another square',''))).toBe(true);
  });
  it('distinguishes two rooks reaching one square, and two pawns attacking the same pawn',()=>{
    const rooks=review('r4rk1/pQ3ppp/4p3/3pNb2/3P4/2P2P2/PP1q2PP/4RRK1 b - - 3 18','f8b8','a8b8','b7f7','blunder',{user:'w'});
    published(rooks,'For Black, attacking your queen with the other rook was much better.');
    expect(prove(rooks,'better-attack','For Black, attacking your [queen:b7] with the [rook:a8] from another square was much better.')).toBe(false);
    const pawns=review('r2q1rk1/p1p1ppbp/3p2p1/8/2PPP3/1R5P/P3BPP1/3Q1RK1 b - - 0 17','e7e5','c7c5','d4d5','inaccuracy');
    published(pawns,"Attacking White's pawn with a different pawn was a little better.");
    expect(prove(pawns,'better-attack',"Attacking White's [pawn:d4] with a different [pawn:e5] was a little better.")).toBe(false);
  });
  it('requires a new guard of that pawn by the same type of piece',()=>{
    const make=move=>review('r1b1k2r/ppppqppp/8/4b3/4Q3/2P5/P1P2PPP/R1B1KB1R w KQkq - 2 11',move,'c1d2','e5c3','blunder',{user:'b'});
    published(make('c1b2'),'For White, protecting the pawn with the bishop from another square was much better.');
    const text='For White, protecting the [pawn:c3] with the [bishop:a3] from another square was much better.';
    expect(prove(make('c1a3'),'better-cover',text)).toBe(false);
    expect(prove(make('c1a3'),'better-cover',text.replace(' from another square',''))).toBe(true);
  });
  it('distinguishes giving check from another square and with another rook',()=>{
    const queen=review('2krr3/4Q2p/p3p1b1/3p4/8/6P1/PPP2P1P/R4K1R w - - 1 19','e7e6','e7c5','e8e6','blunder',{user:'w'});
    published(queen,'Giving check with the queen from another square was much better.');
    expect(prove(queen,'better','Giving check with a [queen:e6] move was much better.')).toBe(false);
    const make=move=>review('4k3/8/8/8/8/8/5K2/R6R w - - 0 1',move,'a1a8','','mistake');
    published(make('h1h8'),'Giving check with the other rook was better.');
    expect(prove(make('h1h2'),'better','Giving check with the other [rook:a1] was better.')).toBe(false);
    expect(prove(make('h1h2'),'better','Giving check with a [rook:a1] move was better.')).toBe(true);
  });
  it('compares mobility of the very same home bishop, not the other bishop',()=>{
    const i=review('r2qk2r/pp2bppp/2n1pnb1/3p4/6PN/7P/PPPP1PB1/RNBQR1K1 w kq - 3 11','b2b3',
      'd2d3 d8c7 c2c3 d5d4 h4g6 h7g6 c3c4 f6d7 b1d2 a7a5 d2e4 a5a4',
      'g6e4 d2d4 c6b4 c2c4 b4d3 e1e2 d3c1 d1c1 a8c8 h4f3 d5c4 b3c4 e4f3 g2f3 d8d4 f3b7','mistake',{ply:21,loss:14.56});
    i.before.result.cp=-11;i.after.result.cp=-175;
    i.quick={before:{...i.before.result,cp:-2,bestMove:'h4g6',line:['h4g6','h7g6','d2d3','d8c7']}};
    published(i,'A different pawn move that lets the bishop out was better.');
    const claim='A different [pawn:d2] move that lets the [bishop:c1] out was better.';
    expect(prove(i,'better-open',claim.replace('different ',''))).toBe(false);
    const other=review(initial,'e2e4','d2d3','','mistake');
    expect(prove(other,'better-open',claim)).toBe(false);
    expect(prove(other,'better-open',claim.replace('different ',''))).toBe(true);
  });
  it('compares open files, not a closed file or a move along the same file',()=>{
    const make=move=>review('6k1/8/8/8/8/1P6/5K2/R6R w - - 0 1',move,'a1d1','','mistake');
    published(make('a1c1'),'Moving the rook to a different open file was better.');
    published(make('h1c1'),'Moving the other rook to an open file was better.');
    for(const played of ['a1a2','a1b1']){
      const claim=`Moving the [rook:${played.slice(2)}] to a different open file was better.`;
      expect(prove(make(played),'better',claim)).toBe(false);
      expect(prove(make(played),'better',claim.replace('a different','an'))).toBe(true);
    }
  });
});

describe('the only good move: compare the actual and hypothetical reply',()=>{
  function example(fen,played,line,other,user) {
    const i=review(fen,played,played,line,'best',{special:'great',others:other.split(' '),user});
    const c=lesson(i);
    expect(checkLesson(c,i).ok).toBe(true);
    expect(c.sentences[0]).toBe('The only good move.');
    return {i,c,other};
  }
  function omitted({i,c,other},text,kind='great-example') {
    expect(c.sentences).toHaveLength(2);
    const extra=assemble(i,[sentence(kind,text,other)]);
    const full={...c,parts:[...c.parts,...extra.parts],sentences:[...c.sentences,...extra.sentences]};
    // The line itself is valid, but it fails as a published comparison.
    expect(checkDraft(full,i).ok).toBe(true);
    expect(checkLesson(full,i).ok).toBe(false);
  }
  function retained({i,c},sentence,wrong) {
    expect(c.sentences.at(-1)).toBe(sentence);
    const altered=structuredClone(c),part=altered.parts.at(-1);
    part.words=part.words.map(t=>typeof t!=='string'?t:wrong(t));
    altered.sentences[altered.sentences.length-1]=part.words.map(w=>w.text??w).join('');
    expect(checkLesson(altered,i).ok).toBe(false);
  }
  const another=t=>t.replace('Another ','A ').replace(' move would',' move instead would');
  const instead=t=>t.replace(/^A $/,'Another ').replace(' move instead would',' move would');
  it('counts captures on the current square, including the alternative mover itself',()=>{
    omitted(example('8/1p5k/p5bq/3Q4/8/P3PP2/6PK/8 w - - 3 39','h2g3','h6g7','h2g1 h6e3','w'),
      'Another [king:g3] move would allow Black to take the [pawn:e3] with check.');
    omitted(example('rnbqkbnr/5p2/pp1pp3/2pPN2p/P1B1P1p1/2N5/1PP2PPP/R1BQK2R w KQkq - 0 9','d5e6','f7e6 e5g6','e5f7 e8f7','w'),
      'A [knight:e5] move instead would allow Black to take the [knight:e5].');
    retained(example('8/p1k3pp/8/8/2PK4/7P/PP1r1P2/7R w - - 3 31','d4c3','d2f2','d4c5 d2b2','w'),
      'Another king move would allow Black to take the pawn.',another);
  });
  it('omits an even queen trade, but keeps a genuine win without the recapturing rook',()=>{
    const play=rank=>example(`${rank}/4ppbp/2p3p1/p1Bp4/4P3/2PQ3P/PP3PP1/1R1N1RK1 b - - 2 17`,
      'c8a6','d3f3','d5e4 d3d8','b');
    const trade=play('r1bq1rk1');
    omitted(trade,'A [pawn:d5] move instead would allow White to take the [queen:d8].');
    expect(trade.c.sentences[1]).toContain('attack the queen');
    retained(play('r1bq2k1'),'A pawn move instead would allow White to take the queen with check.',instead);
  });
  it('omits the same attack but keeps one that now threatens less',()=>{
    omitted(example('rnbq1b1r/ppp2kpp/8/3pp3/4N3/5Q2/PPPP1PPP/R1B1K1NR b KQ - 1 6','f7g8','d2d4','f7e6 f3b3','w'),
      'Another [king:g8] move would allow you to attack the [pawn:b7].');
    retained(example('8/4p3/p3p2p/P3P1p1/1Pk3P1/2B1b2P/1K6/8 w - - 2 45','b2c2','e3f4','c3e1 e3d4','b'),
      'A bishop move instead would allow you to attack the pawn.',instead);
  });
  it('tests the same check on the king at its actual destination',()=>{
    omitted(example('R7/8/1P6/1k5p/1r3K1P/8/8/8 w - - 5 59','f4g5','b5c6','f4g3 b4g4','b'),
      'Another [king:g5] move would allow you to give check.');
    retained(example('r1bqkbnr/pp3ppp/8/1B2P3/3Pn3/6PP/P1P5/R1BQK1NR b KQkq - 2 12','c8d7','b5d7','e8e7 c1a3',null),
      'A king move instead would allow White to give check.',instead);
  });
  it('compares both targets and the risk to the forking piece',()=>{
    omitted(example('8/pp3kp1/6b1/3N2P1/4r1p1/P7/1PP5/R3K3 w - - 0 29','e1f2','g6f5','e1f1 e4e5','b'),
      "Another [king:f2] move would allow a [rook:e4] fork of White's [knight:d5] and [pawn:g5].",'great-fork');
    retained(example('4r3/5pkp/1p4p1/8/1PpQ3P/3p1RPK/2q5/8 b - - 13 44','g7g8','d4f4','g7f8 d4h8',null),
      "Another king move would allow a queen fork of Black's king and pawn.",another);
  });
});
