import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { lesson } from '../../src/review/coach/lesson.js';
import { checkLesson, checkProse } from '../../src/review/coach/checkLesson.js';
import { freezeCoachTables } from '../fixtures/coach-lookup.js';

const games=JSON.parse(readFileSync(new URL('../fixtures/coach-reading.json',import.meta.url)));
freezeCoachTables();
function example(key) {
  const input=games[key],card=lesson(input);
  expect(checkLesson(card,input).problems).toEqual([]);
  return {input,card};
}
function wrong({input,card},index,edit) {
  const changed=structuredClone(card);
  edit(changed.parts.at(index));
  changed.sentences=changed.parts.map(p=>p.words.map(w=>w.text??w).join(''));
  expect(checkLesson(changed,input).ok).toBe(false);
}
const reword=(before,after)=>p=>{
  const old=p.words.join('');p.words=p.words.map(w=>typeof w==='string'?w.replace(before,after):w);
  expect(p.words.join('')).not.toBe(old);
};

describe('keep the capture and distinguish what follows',()=>{
  it('keeps the recapture of the queen before the escape square, but never infers a recapture from an empty history',()=>{
    const {input,card}=example('190207601264/54');
    expect(card.sentences).toEqual(["Black's pawn takes back.",'That also gives the king an escape square.']);
    expect(checkLesson(card,{...input,previous:null}).ok).toBe(false);
    expect(lesson({...input,previous:null}).sentences[0]).not.toContain('takes back');
  });
  it('joins a fork only to the same physical queen and does not turn the capture into a free win',()=>{
    const e=example('189233217478/23');
    expect(e.card.sentences).toEqual(["White's queen takes a queen.",'It also forks two of your knights, attacking both at once.']);
    wrong(e,0,p=>{p.words[1].squares=['d1'];});
    wrong(e,1,p=>{p.words.find(w=>w.text==='knights').squares=['e8','e8'];});
  });
  it('states the actual promotion capture and still names the forced move after a king recapture',()=>{
    const e=example('190226840264/46');
    expect(e.card.sentences).toEqual(["Black's pawn takes a knight and becomes a queen."]);
    wrong(e,0,p=>{p.words.find(w=>w.text==='knight').text='rook';});
    expect(example('190226840264/13').card.sentences).toEqual(['Your king takes back.','You had only one legal move to escape check.']);
  });
  it('does not attribute lasting protection or control to a traded man',()=>{
    const e=example('189567734946/69');
    expect(e.card.sentences).toEqual(['You trade queens.']);
    const guard=structuredClone(e.card);
    guard.parts[0].words.splice(-1,0,' and protect the ',{text:'pawn',squares:['g4']});
    guard.sentences[0]='You trade queens and protect the pawn.';
    expect(checkProse(guard,e.input).ok).toBe(true); // geometrically true for one ply
    expect(checkLesson(guard,e.input).ok).toBe(false);
    expect(example('189567734946/78').card.sentences[0]).toContain('protects another pawn');
    expect(example('190423086438/12').card.sentences).toEqual(['You trade knights.',"If White's pawn takes back, White has doubled pawns."]);
    expect(example('190411673740/9').card.sentences).toEqual(["White's bishop takes a queen with check."]);
  });
  it('elides an owner only immediately after the same owner',()=>{
    const e=example('190812647190/68');
    expect(e.card.sentences).toEqual(['This makes a difficult game much harder for Black.','Giving check with a rook move was better.']);
    const alone={...e.card,parts:e.card.parts.slice(1),sentences:e.card.sentences.slice(1)};
    expect(checkLesson(alone,e.input).ok).toBe(false);
    wrong(e,0,reword('for Black.','for White.'));
  });
  it('puts a rook on the correctly classified file, with and without a pronoun',()=>{
    const e=example('189567734946/39');
    expect(e.card.sentences.at(-1)).toBe('Your rook now stands on a file with no pawns.');
    wrong(e,-1,reword('no pawns','no friendly pawns'));
    const f=example('189567734946/74');
    expect(f.card.sentences.at(-1)).toBe('It also stands on a file with no friendly pawns.');
    wrong(f,-1,reword('no friendly pawns','no pawns'));
  });
  it('distinguishes a surviving pawn from a captured pawn and a new target from a previous one',()=>{
    const e=example('189567734946/78');
    expect(e.card.sentences[0]).toBe("Black's rook takes a pawn for free and protects another pawn.");
    wrong(e,0,reword('another','the other'));
    expect(example('189567734946/76').card.sentences).toEqual(["Black's rook takes a pawn.",'Black can win another pawn with the rook next.']);
  });
  it('requires two different men of the same side and counts the remaining pair',()=>{
    const e=example('189567734946/12');
    expect(e.card.sentences[1]).toBe('That also opens a path for the other bishop.');
    wrong(e,1,p=>{p.words.find(w=>w.text==='bishop').squares=['f5'];});
    wrong(e,1,reword('the other','another'));
    expect(example('190812647190/38').card.sentences[0]).toContain('steps between another pawn');
    expect(example('188516404372/66').card.sentences[1]).toBe('A different pawn is no longer pinned to the king.');
  });
  it('identifies opposite owners, even when the first man is gone',()=>{
    const e=example('189567734946/29');
    expect(e.card.sentences[0]).toContain("pins Black's bishop to Black's queen");
    wrong(e,0,reword("to Black's ",'to your '));
    const f=example('189567734946/42');
    expect(f.card.sentences.at(-1)).toBe("That also opens a path for Black's rook.");
    wrong(f,-1,reword("Black's ","White's "));
  });
});
