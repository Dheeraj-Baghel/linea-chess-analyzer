import { Chess } from 'chess.js';
import { describe, expect, it } from 'vitest';
import { quietCases } from '../fixtures/coach-ideas.js';
import { checkLesson } from '../../src/review/coach/checkLesson.js';
import { lesson } from '../../src/review/coach/lesson.js';
import { addIdeas } from '../../src/review/coach/ideas.js';

const risks=new Set(['gap','doubled','isolated','queen','rights','retreat','repeat','recapture']);
function board(setup) {
  if (setup==='start') return new Chess();
  if (setup.includes('/')) return new Chess(setup);
  const chess=new Chess();chess.clear();
  for (const man of setup.split(' ')) {
    const type=man[0].toLowerCase(), color=type===man[0]?'b':'w';
    if (!chess.put({type,color},man.slice(1))) throw Error('bad piece '+man);
  }
  return chess;
}
const ply=code=>({from:code.slice(0,2),to:code.slice(2,4),promotion:code[4]});
const role={p:'pawn',n:'knight',b:'bishop',r:'rook',q:'queen',k:'king'};
const words=s=>s.split(/(\[[^\]]+\])/).filter(Boolean).map(w=>{
  if (!w.startsWith('[')) return w;
  const [text,links]=w.slice(1,-1).split(':');return {text,squares:links?links.split(','):[]};
});
const part=(kind,s,from,...moves)=>({kind,words:words(s),from,moves});
const make=parts=>({version:'linea-lesson-1',level:'fact',exact:{level:'fact',sentences:[],squares:[]},parts,
  sentences:parts.map(p=>p.words.map(w=>w.text??w).join(''))});
function fixture(e) {
  const game=board(e.board), history=[];let previous=e.previous??null;
  if (e.history) {
    const start=board('Kd1 Nb3 Pb2 Ph2 Nb1 Bc1 kh7 ra8');
    history.push(start.fen());start.move('b3d4');history.push(start.fen());
    previous={fen:start.fen(),played:'h7h8'};start.move('h7h8');game.load(start.fen());
  }
  const weak=e.kind.startsWith('alt-') || e.kind==='home' || risks.has(e.kind);
  const best=(e.best??e.play).split(' '), reply=e.reply?.split(' ')??[], fen=game.fen(), better=board(fen);
  const alt=better.move(ply(best[0]));
  const legalMoves=game.moves().length, moved=game.move(ply(e.play));
  const state=(f,line,cp)=>({fen:f,result:{cp,source:'engine',mate:null,winner:null,depth:12,bestMove:line[0]??null,line}});
  const input={label:weak?'mistake':'excellent',special:e.book?'book':null,user:null,before:{...state(fen,best,e.cp??0),played:e.play},after:state(game.fen(),reply,e.afterCp??e.cp??0),
    legalMoves,loss:weak?15:0,ply:history.length+1,history,previous};
  const parts=[];
  if (e.kind.startsWith('offer')) {
    parts.push(part('idea-offer',e.kind==='offer'?e.words:'White offers a [pawn:e4].','before',e.play));
    parts.push(part('idea-offer-reply',e.kind==='offer-reply'?e.words:'Black can take it for free.','after',reply[0]));
  } else if (risks.has(e.kind)) {
    parts.push(part('idea-'+e.kind,e.words,'after',...reply));
    const where=alt.from===moved.from?moved.to:alt.from;
    const lead=alt.piece===moved.piece?'Another ':'A ';
    parts.push(part('better',alt.isKingsideCastle()?'Castling was better.':`${lead}[${role[alt.piece]}:${where}] move was better.`,'before',best[0]));
  } else {
    if (e.kind==='shield') parts.push(part('castle','White castles, bringing the [rook:f1] towards the centre.','before',e.play));
    if (e.kind==='home') parts.push(part('idea-alt-develop','Bringing the [knight:g1] into the game was better.','before',best[0]));
    parts.push(part('idea-'+e.kind,e.words,'before',...(e.kind==='ahead'?[e.play,reply[0]]:[e.kind.startsWith('alt-')?best[0]:e.play])));
  }
  return {card:make(parts),input};
}
const get=kind=>quietCases.find(e=>e.kind===kind);

describe('closed quiet grammar, independent witnesses',()=>{
  for (const e of quietCases) {
    it(`${e.kind}: accepts the fact at the linked square`,()=>{
      const {input,card}=fixture(e);const proof=[];
      expect(checkLesson(card,input,{onIdea:p=>proof.push(p)})).toEqual({ok:true,problems:[]});
      expect(proof.some(p=>p.kind==='idea-'+e.kind && p.detail.length)).toBe(true);
    });
    it(`${e.kind}: refuses when ${e.why}`,()=>{
      const {input,card}=fixture({...e,...e.bad});
      expect(checkLesson(card,input).ok).toBe(false);
    });
  }
});

describe('no textbook blame',()=>{
  it('does not blame doubled pawns on a sound move even when the line attacks one',()=>{
    const {input,card}=fixture(get('doubled'));
    input.label='excellent';
    expect(checkLesson(make([card.parts[0]]),input).ok).toBe(false);
    const base=lesson(input),q=addIdeas(input,base);
    expect(q.sentences.join(' ')).not.toMatch(/same file|doubled|isolated|weakness/);
  });
  it('does not call a pawn lost when it was an immediate exchange',()=>{
    const {input,card}=fixture(get('recapture'));
    const wrong=part('idea-doubled',"Black's [bishop:g5] takes one of White's two [pawns:f2,f4] on the same file.",'after','g5f4');
    expect(checkLesson(make([wrong,card.parts[1]]),input).ok).toBe(false);
    expect(checkLesson(card,input).ok).toBe(true);
  });
  it('distinguishes a trade in the centre from keeping a pawn there',()=>{
    const {input}=fixture({kind:'alt-centre',words:'-',board:'Kh1 Pa2 Pc4 kh8 pd5 pe6',play:'a2a3',best:'c4d5 e6d5'});
    const trade=part('idea-alt-centre','Trading [pawns:c4,d5] in the centre was better.','before','c4d5','e6d5');
    const wrong=part('idea-alt-centre','Taking space in the centre with a [pawn:c4] was better.','before','c4d5');
    expect(checkLesson(make([trade]),input).ok).toBe(true);
    expect(checkLesson(make([wrong]),input).ok).toBe(false);
  });
  it('refuses a gap when the alternative loosens the same cover',()=>{
    const {input,card}=fixture({...get('gap'),best:'g2g4'});
    expect(checkLesson(card,input).ok).toBe(false);
  });
  it('rejects a later unrelated check rather than inferring the reason from shield size',()=>{
    const {input,card}=fixture({...get('gap'),board:'Kg1 Pf2 Pg2 Ph2 Pa2 kh8 qd8',reply:'d8d1'});
    expect(new Chess(input.after.fen).move('d8d1').san).toMatch(/\+$/);
    expect(checkLesson(card,input).ok).toBe(false);
  });
  it('will not use a saved move after the sixth half-move to prove a drawback',()=>{
    const {input,card}=fixture({...get('gap'),reply:'d8d7 a2a3 d7d8 a3a4 d8d7 a4a5 d7d4'});
    expect(checkLesson(card,input).ok).toBe(false);
  });
  it('does not sell an even evaluation as a winning trade',()=>{
    const {input,card}=fixture({...get('ahead'),afterCp:0});
    expect(checkLesson(card,input).ok).toBe(false);
  });
  it('a tactical result and a confirmed 10B cause remain first',()=>{
    const {input}=fixture({...get('room'),play:'a1c2',best:'a1b3',board:'Kh1 Na1 kh8 pb3',reply:'b3c2'});
    input.label='blunder'; input.after.result.cp=-400;
    const base=lesson(input);expect(base.parts.some(p=>p.kind.startsWith('cause-'))).toBe(true);
    expect(addIdeas(input,base)).toEqual(base);
  });
  it('checks the known Book pawn against the actual reply, not an inferred intention',()=>{
    const game=new Chess();game.move('d4');
    const {input}=fixture({kind:'offer',words:'Black offers a [pawn:e5].',board:game.fen(),play:'e7e5',best:'g8f6',reply:'d4e5',book:true});
    input.user='b'; input.label='inaccuracy';
    const base=lesson(input),copy=structuredClone(input),q=addIdeas(input,base);
    expect(q.sentences).toEqual(['You offer a pawn.','White can take it for free.']);
    expect(q.parts.some(p=>p.kind.startsWith('cause-'))).toBe(false);
    expect(q.exact).toEqual(base.exact);expect(input).toEqual(copy);
  });
});

describe('selection respects the proof',()=>{
  for (const kind of risks) it(`${kind}: shows the concrete use but drops an unproved drawback`,()=>{
    const e=get(kind);
    for (const [candidate,expected] of [[e,true],[{...e,...e.bad},false]]) {
      const {card,input}=fixture(candidate);
      const original=make([card.parts.at(-1)]), q=addIdeas(input,original);
      expect(q.parts.some(p=>p.kind==='idea-'+kind)).toBe(expected);
      expect(checkLesson(q,input).ok).toBe(true);
    }
  });
  it('does not call an available castle a promise after the recorded reply attacks the crossing square',()=>{
    const e={...get('ready'),board:'4k3/8/2b5/8/8/8/P7/4K1NR w K - 0 1',reply:'c6b5'};
    const {input,card}=fixture(e);
    expect(checkLesson(card,input).ok).toBe(false);
    expect(checkLesson(card,fixture({...e,reply:''}).input).ok).toBe(true);
  });
  it('does not replace a generic alternative if both moves bring another piece out',()=>{
    const {input}=fixture({...get('alt-develop'),play:'b1c3'});
    const plain=make([part('better','Another [knight:g1] move was better.','before','g1f3')]);
    const card=addIdeas(input,plain);
    expect(card).toEqual(plain);
  });
  it('keeps an established 10B mate unchanged even when the pawn also opens a path',()=>{
    const game=new Chess();game.loadPgn('1. f3 e5');
    const {input}=fixture({...get('path'),board:game.fen(),play:'g2g4',best:'e2e4',reply:'d8h4'});
    Object.assign(input.after.result,{mate:-1,winner:'b',cp:null});
    const base=lesson(input);expect(base.sentences[0]).toMatch(/checkmate/);
    expect(addIdeas(input,base)).toEqual(base);
  });
});

describe('10C short extras',()=>{
  it('takes back and names the newly protected pawn on the real position',()=>{
    const {input}=fixture(get('return'));
    const card=lesson(input);
    expect(card.sentences).toEqual(["Black's queen takes back and protects the pawn."]);
    expect(card.parts[0].words.filter(w=>w.squares).flatMap(w=>w.squares)).toEqual(['e7','c5']);
  });
  it('also applies the three-square threshold to the original bishop fallback',()=>{
    const {input}=fixture({...get('path'),board:'Kh1 Bf1 Pe2 Pd3 kh8'});
    const old=make([part('open',"White's pawn move opens a path for the [bishop:f1].",'before','e2e3')]);
    const accurate=make([part('open',"White's pawn move makes room for the [bishop:f1].",'before','e2e3')]);
    expect(checkLesson(old,input).ok).toBe(false);
    expect(checkLesson(accurate,input).ok).toBe(true);
    expect(lesson(input).sentences[0]).toBe(accurate.sentences[0]);
  });
  it('rejects a two-square improvement as an opened path',()=>{
    const {input}=fixture({kind:'path',words:'-',board:'r1b1kb1r/pp3ppp/1qn1p3/3pPn2/3p4/2PB1N2/PP3PPP/RNBQ1RK1 w kq - 0 9',play:'d3f5',reply:'e6f5 c3d4 f8b4'});
    const proposed=part('idea-path',"White's [bishop:f5] opens a path for the [queen:d1].",'before','d3f5');
    expect(checkLesson(make([proposed]),input).ok).toBe(false);
    expect(lesson(input).sentences.join(' ')).not.toContain('path');
  });
  it('does not attach a mobility lesson to queens or capturing moves',()=>{
    for (const setup of ['Kh1 Qa1 kh8','Kh1 Na1 kh8 pc2']) {
      const queen=setup.includes('Qa1');
      const {input,card}=fixture({...get('room'),board:queen?'Kh1 Qa1 kh7':setup,play:queen?'a1d4':'a1c2',
        words:queen?"From here White's [queen:d4] has much more room.":get('room').words});
      expect(checkLesson(card,input).ok).toBe(false);
    }
  });
  it('a new attack after the alternative vetoes extra room even without a capture',()=>{
    const {input,card}=fixture({...get('alt-room'),board:'Kh1 Na1 Pa2 kh8 pb4',best:'a1c2 b4b3'});
    expect(checkLesson(card,input).ok).toBe(false);
  });
  it('requires a named blocker that is not a friendly pawn',()=>{
    const e=get('aim');
    const own=fixture({...e,board:'Kh1 Ra1 Pd6 kh8 qd8',words:e.words.replace("Black's [pawn:d6]","White's [pawn:d6]")});
    expect(checkLesson(own.card,own.input).ok).toBe(false);
    const plain=fixture({...e,words:e.words.replace("only Black's [pawn:d6]",'just one piece')});
    expect(checkLesson(plain.card,plain.input).ok).toBe(false);
  });
});

describe('useful detail, not filler',()=>{
  it('does not call one new square room for a bishop which already had six',()=>{
    const {input}=fixture({kind:'room',words:'-',board:'2k1r3/7p/p5b1/3p4/8/6P1/PPP2PKP/4R3 b - - 0 22',play:'e8e1'});
    const detail=part('idea-path',"Black's [rook:e1] makes room for the [bishop:g6].",'before','e8e1');
    expect(checkLesson(make([detail]),input).ok).toBe(false);
    expect(lesson(input).sentences.join(' ')).not.toMatch(/makes room for/);
  });
  it('still allows a bishop restricted to at most two squares to gain room',()=>{
    const {input}=fixture({...get('path'),board:'Kh1 Bf1 Pe2 Pd3 kh8'});
    const detail=part('idea-path',"White's [pawn:e3] makes room for the [bishop:f1].",'before','e2e3');
    expect(checkLesson(make([detail]),input).ok).toBe(true);
  });
  it('names the threatened queen and rejects a different target or a vague entry',()=>{
    const {input}=fixture({kind:'entry',words:'-',board:'rnbq1rk1/p1p2ppp/1p2pn2/8/3P4/4BN2/PPPQ1PPP/R3KB1R w KQ - 0 10',play:'f1d3'});
    const detail=text=>make([part('idea-entry',"This keeps Black's [knight:f6] "+text,'before','f1d3')]);
    expect(checkLesson(detail("from safely attacking White's [queen:d2]."),input).ok).toBe(true);
    expect(checkLesson(detail("from safely attacking White's [rook:a1]."),input).ok).toBe(false);
    expect(checkLesson(detail('out of a useful attacking square.'),input).ok).toBe(false);
  });
  it('uses It also only after the same piece, not just the same type',()=>{
    const {input}=fixture({kind:'file',words:'-',board:'2k5/7p/p7/3p4/4b1PP/6K1/PPP2P2/7r b - - 0 25',play:'h1f1'});input.user='w';
    const card=lesson(input);
    expect(card.sentences).toEqual(["Black's rook puts pressure on your passed pawn from behind.",'It also has no friendly pawn on its file.']);
    expect(checkLesson(make([card.parts[1]]),input).ok).toBe(false);
  });
  it('also withholds the inherited room fallback when a home bishop already has five squares',()=>{
    const {input}=fixture({kind:'path',words:'-',board:'r7/pp3k1p/n1p3p1/8/8/8/PP3KPP/R1B2N1q w - - 2 24',play:'b2b4',reply:'a6b4 c1e3 a8f8'});
    const bad=part('open',"White's pawn move makes room for the [bishop:c1].",'before','b2b4');
    expect(checkLesson(make([bad]),input).ok).toBe(false);
    expect(lesson(input).sentences.join(' ')).not.toMatch(/makes room|opens a path/);
  });
  it('resolves a self-unpin through the previous subject and refuses it for a different pawn',()=>{
    const {input}=fixture({kind:'unpin',words:'-',board:'4r2r/p1k2ppp/1p5n/1P6/3RB3/P1b5/3P3P/R1B1K3 w Q - 0 29',play:'d2c3',
      previous:{fen:'4r2r/p1k2ppp/1p5n/bP6/3RB3/P1N5/3P3P/R1B1K3 b Q - 9 28',played:'a5c3'}});
    const self=lesson(input);
    expect(self.sentences).toEqual(["White's pawn takes back.",'It also escapes the pin to the king.']);
    const other=fixture({kind:'unpin',words:'-',board:'2rrk3/1p3ppB/1p2P3/7Q/8/B7/P4PPP/5bK1 b - - 0 24',play:'g7g6'}).input;
    const lead=part('attack',"Black's [pawn:g6] now attacks White's [queen:h5], which nothing protects.",'before','g7g6');
    const right=part('idea-unpin','A different [pawn:f7] is no longer pinned to the [king:e8].','before','g7g6');
    const wrong=part('idea-unpin','It also escapes the pin to the [king:e8].','before','g7g6');
    expect(checkLesson(make([lead,right]),other).ok).toBe(true);
    expect(checkLesson(make([lead,wrong]),other).ok).toBe(false);
  });
  it('does not claim a knight was kept away when the same target still has a safe attack route',()=>{
    const {input}=fixture({kind:'entry',words:'-',board:'r7/1pr2k2/1pn1Rb1p/8/5N1P/6R1/Pp4PK/1B6 b - - 10 35',play:'c6e7'});
    const target=text=>make([part('idea-entry',"This keeps White's [knight:f4] from safely attacking Black's "+text+'.','before','c6e7')]);
    expect(checkLesson(target('[rook:c7]'),input).ok).toBe(true);
    expect(checkLesson(target('[bishop:f6]'),input).ok).toBe(false);
  });
  it('keeps the unguarded victim in a combined escape and attack, not a stale adjective',()=>{
    const {input,card}=fixture(get('safe'));
    expect(checkLesson(card,input).ok).toBe(true);
    const missing=structuredClone(card.parts[0]);missing.words=words("White's [knight:b3] moves out of reach and attacks Black's [pawn:d4].");
    expect(checkLesson(make([missing]),input).ok).toBe(false);
    const guarded=fixture({...get('safe'),board:'Kh1 Na1 kh8 ra8 pd4 pe5'}).input;
    expect(checkLesson(card,guarded).ok).toBe(false);
    expect(checkLesson(make([missing]),guarded).ok).toBe(false);
    const pressure=structuredClone(missing);pressure.words=words("White's [knight:b3] moves out of reach and puts pressure on Black's [pawn:d4].");
    expect(checkLesson(make([pressure]),guarded).ok).toBe(true);
    expect(checkLesson(make([pressure]),input).ok).toBe(false);
  });
});

it.each(quietCases)('publishes a strictly verified lesson for the $kind idea fixture',e=>{
  const {input}=fixture(e);
  expect(checkLesson(lesson(input),input)).toEqual({ok:true,problems:[]});
});
