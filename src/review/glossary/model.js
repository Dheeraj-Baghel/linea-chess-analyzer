import { Chess } from 'chess.js';
import { WORDS } from './words.js';

export const GROUPS=['Tactics','Checkmates','Position','Endings','Basics'];
export const byId=new Map(WORDS.map(word=>[word.id,word]));
const plain=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f'’\s-]/g,'');
const index=WORDS.map(w=>[w,[w.name,w.id,...w.also,...w.says].map(plain)]);
export function findWords(query) {
  const q=plain(query);
  return index.filter(([,forms])=>forms.some(f=>f.includes(q))).map(([word])=>word);
}

// Show only a witnessed layer. Some hypothetical ideas have no legal line
// on this board. Prefer their existing physical piece links. A checking
// cycle can be worded without any nouns: for that case only, verify that
// its first actor stayed in place. Do not draw the counterfactual move.
function cycleActor(part,played) {
  if (part?.kind!=='finish-draw' || part.from!=='before' || !played?.before || !played.uci) return null;
  try {
    const alternative=new Chess(played.before),actual=new Chess(played.before);
    const first=alternative.move(part.moves[0]);actual.move(played.uci);
    const now=actual.get(first.from);
    if (now?.type===first.piece && now.color===first.color && alternative.isCheck()) return first.from;
  } catch { /* Never substitute a square if the evidence is missing. */ }
  return null;
}
export function gamePicture(term,diagram,words,part,played) {
  const layer=diagram.pictures[term.part];
  if (!layer) return null;
  const marks=layer.marks.map(m=>({...m,focus:'idea'}));
  const arrows=layer.arrows.map(a=>({...a,focus:'idea'}));
  if (!marks.length && !arrows.length) {
    const links=words.filter(w=>w.part===term.part&&w.kind==='piece');
    for (const w of links) for (const square of w.squares) {
      if (marks.length<6 && !marks.some(m=>m.square===square)) marks.push({square,tone:w.tone,focus:'piece',label:w.text});
    }
  }
  if (marks.length||arrows.length) return {marks,arrows};
  const square=cycleActor(part,played);
  return square ? {marks:[{square,tone:'key',focus:'piece',label:'piece that starts the other line'}],arrows,
    note:'Only the piece that starts the other line is marked.'} : null;
}
