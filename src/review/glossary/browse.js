import { WORDS } from './words.js';
import { findWords } from './model.js';

const descriptions = {
  fork: 'attack two pieces at once one piece attacks multiple pieces',
  'royal-fork': 'attack king and queen',
  pin: "can't move my piece cannot move a piece stuck piece",
  stalemate: 'king cannot move no legal moves draw',
  'back-rank-mate': 'checkmate king cannot move behind pawns',
  promotion: 'pawn reaches the end last rank turns into queen',
  'en-passant': 'special pawn capture take sideways',
  deflection: 'sacrifice to distract move defender away',
  decoy: 'sacrifice to distract lure a piece',
  castling: 'swap king and rook castle',
  'in-between-move': 'intermediate move',
};
const normalize = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f’']/g,'').replace(/[^a-z0-9]+/g,' ').trim();
const indexed = WORDS.map(w=>[w,normalize([w.name,w.meaning,w.board.caption,descriptions[w.id]].join(' '))]);
export function searchConcepts(query) {
  const direct = findWords(query);
  const terms = normalize(query).split(' ').filter(s=>s.length>1);
  if (!terms.length) return direct;
  return direct.concat(indexed.filter(([w,text])=>!direct.includes(w)&&terms.every(t=>text.includes(t))).map(([w])=>w));
}

const basic = new Set('fork royal-fork pin skewer hanging-piece unprotected-piece sacrifice development open-file passed-pawn doubled-pawns isolated-pawn back-rank-mate fools-mate scholars-mate active-king'.split(' '));
const advanced = new Set('desperado greek-gift exchange-sacrifice minority-attack triangulation distant-opposition wrong-bishop lucena philidor building-a-bridge fortress stalemate-trick epaulette-mate dovetail-mate'.split(' '));
export const level = w => basic.has(w.id)||w.group==='Basics' ? 'Beginner' : advanced.has(w.id)?'Advanced':'Intermediate';
export const groupLabel = group=>group==='Endings'?'Endgames':group;
export function dailyWord(date) {
  const day = Date.UTC(date.getFullYear(),date.getMonth(),date.getDate()) / 86400000;
  const playable = WORDS.filter(w=>w.board.move);
  return playable[day % playable.length];
}
