import { ideaFocus } from './ideaFocus.js';

// The picture proves the idea; this vocabulary only finds its words in the
// finished sentence. Never infer a move, square, piece or fact from prose.
// Earlier expressions win overlapping spans. A preferred colour may only
// be used when it actually occurs in this part's diagram.
const phrase = (tone, pattern) => ({tone, re:new RegExp(`\\b(?:${pattern})\\b`, 'gi')});
const active = p => phrase('active',p), danger = p => phrase('danger',p), key = p => phrase('key',p);
const gift = p => phrase('gift',p), good = p => phrase('good',p);
const better = good('could have castled|would have avoided (?:this|the pin)|was (?:much )?better|better|would have won|in the better line|another option');
const trade = key('offers? (?:to trade|a trade)|offering to trade|even trade|trades?|trading');
const pressure = active('puts? pressure on');
const attack = danger('(?:can (?:now )?)?attacks?|attacking|under attack|unprotected|nothing protects|undefended');
const defend = active('protects?|protecting|protected by|supports?|supporting|support from');
const check = danger('(?:can |could have )?giv(?:es?|en) check(?: first)?|checks?|double check');
const capture = danger('(?:can )?take back|takes?(?: back)?|taking back|taking|could have taken|loses?');
const pin = key('pins?|pinned|pinning|no safe square');
const fork = key('forks?|both attacked');
const escape = active('out of check|escapes? check|out of (?:immediate )?reach|moves? away');
const block = active('blocks?(?: the (?:check|attack))?|steps? between|stands? in the path');
const moves = active('moves? closer|moves?|brings?|bringing|more active');
const path = active('open(?:s|ing)? a path|makes? room|opened the line|opens? the line');
const centre = active('in the centre|centre|central square');
const file = active('open file|half-open file|file');
const passed = key('passed|path to promotion|promotion|cannot be caught|help each other');
const mate = danger('(?:force )?checkmate|missed checkmate|mating net');
const stop = active('answers the threat|stops?|threat is gone|from winning');
const room = active('(?:much )?more room(?: to move)?|more active(?: square)?|safe squares|strong piece');
const offer = gift('offers?|sacrifice|gives? up');
const threat = danger('threatens?|threatening|threatened|can win|wins?');
const none = [];

// A row for each family of the closed lesson grammar. Even title-only and
// result clauses are explicit. No picture means no idea button, including
// a name attached to a separate, already illustrated checkmate.
export const IDEA_WORDS = [
  ['standing standing-material',none],
  ['principle-pair principle-pair-choice principle-give-pair',[key('doubled')]],
  ['principle-queen principle-queen-hit',[active('comes out early')]],
  ['principle-again',[active('again')]],
  ['principle-rights',[key('can no longer castle')]],
  ['principle-cover',[active('less cover')]],
  ['principle-ahead principle-behind',[trade]],
  ['advantage only only-good draw end-result great-example great-fork finish-door still-wins',none],
  ['finish-name sacrifice',none],
  ['offer idea-offer cause-bishop-offer',[offer]],
  ['idea-offer-reply offer-follow',[gift('can take(?: back)?|takes?(?: it)?|for free|can attack|can give check')]],
  ['better better-attack better-cover better-open better-purpose better-pin better-unpin better-gain better-win missed-take punish kept-in-line',
    [better,good('could have (?:won|taken|punished)|missed|stays on the board'),pin,attack,defend,escape,trade,check,path]],
  ['idea-alt-room idea-alt-path idea-alt-develop idea-alt-centre idea-alt-file idea-alt-castle',
    [better,path,file,centre,room,good('castling|into the game|bringing|taking space')]],
  ['finish-board mate',[mate,key('blocks? (?:an escape square|its way out)|surrounded'),active('covers (?:an|two|at least three) escape squares?|covers the next (?:row|column)'),defend,check]],
  ['finish-boxed',[key('blocks? its way out')]],
  ['finish-next mate-next finish-line mate-line',[mate,check]],
  ['finish-chance finish-how finish-miss missed-mate',[good('missed checkmate|force checkmate|could have given check'),mate,check]],
  ['finish-draw point-repeat',[key('repeating moves|same checks|keep checking|draw')]],
  ['point-attack',[path,attack,pressure]],
  ['point-after point-next',[capture,attack,check]],
  ['point-block block',[block]],
  ['point-pin pin point-trap',[pin,block,check,attack]],
  ['point-uncover',[key('can take')]],
  ['point-stop threat-stopped stopped-fork',[stop,fork]],
  ['point-answer',[trade]],
  ['point-threat threat-made',[threat,mate]],
  ['point-parry',[stop,capture]],
  ['end-king-attack end-rook-row end-rook-enemy',[pressure,attack,check,block,active('from behind|reaches the row|joins the attack')]],
  ['end-king-guard end-rook-own end-pawn-chain',[defend,active('stands behind')]],
  ['end-king-own-passer end-king-chase end-king-near idea-near-passer',[active('closer|chases?'),passed]],
  ['end-king-block end-pawn-contact',[block,passed]],
  ['end-king-keeps-out end-king-faces',[active('keeps|away from|faces|opposition')]],
  ['end-king-general end-king-room end-activity idea-room',[room,centre]],
  ['end-passer-guarded end-passer-pair end-passer-new end-runner passed idea-passer',[passed,defend,active('advances?|become')]],
  ['end-rook-cut',[active('cuts? off|cuts')]],
  ['end-pawn-exit king-room',[active('escape square|clears a square')]],
  ['end-pawn-pair',[active('side by side|cover the two squares')]],
  ['end-pawn-space',[active('can take|moves up')]],
  ['line-cost line-take net-loss settled reply-take balance check-then-take',[capture,check,trade]],
  ['near-promotion promotion-line promotion-risk promotion',[key('promot(?:es?|ion)|becomes?|push'),capture,check]],
  ['reply-check continuation',[check]],
  ['reply-attack threat-remains',[attack,capture]],
  ['allows-purpose',[trade,attack,check,capture,threat,defend,block]],
  ['castle idea-ready',[active('castles?|castling')]],
  ['take recapture gain',[capture,active('in return for|for free|wins?'),pressure,attack,defend,check]],
  ['check',[check,pressure,trade,attack,defend]],
  ['attack idea-develop idea-return idea-pair idea-central idea-safe develop centre',
    [trade,pressure,attack,defend,escape,block,active('long diagonal|castle'),centre,capture,moves]],
  ['idea-diagonal',[trade,pressure,attack,defend,active('long diagonal')]],
  ['answer-check escape',[escape]],
  ['guard',[defend]],
  ['open idea-path idea-centre-path',[path,centre]],
  ['support',[defend,centre]],
  ['file idea-file',[file,check]],
  ['back-rank',[active('first row|back rank')]],
  ['centralise',[centre]],
  ['move',[moves]],
  ['trade-offer trade optional-trade idea-ahead',[better,trade,active('can take back|ahead in material'),capture]],
  ['possible-gain',[threat,capture]],
  ['fork fork-choice fork-remains fork-escape cause-fork cause-two',[fork]],
  ['cause-existing cause-landing cause-ignored cause-pressure cause-trapped cause-check-attack cause-loose',
    [attack,threat,check,pin,capture]],
  ['cause-exchange cause-only cause-cutoff cause-king cause-removed',[key('only (?:piece protecting|protector)|protected by|protected|defended|cannot take back|removes?|blocks?|protecting')]],
  ['cause-opened',[path]],
  ['cause-pinned cause-pin cause-missed-pin',[pin]],
  ['cause-count',[danger('attacked twice|protected only once')]],
  ['cause-lured cause-between cause-double-check',[check,danger('forces|before taking back')]],
  ['cause-skewer',[key('skewers?')]],
  ['cause-discovered cause-discovered-check',[danger('moves aside|uncovers a check'),attack]],
  ['idea-shield',[active('stands behind|pawn shield')]],
  ['idea-rooks',[active('protect each other|connects?')]],
  ['idea-post',[defend,key('chase it away|strong square')]],
  ['idea-entry',[active('keeps|from safely attacking|out of a square')]],
  ['idea-unpin',[active('no longer pinned|escapes the pin')]],
  ['idea-bishops',[active('still (?:has|have) both|bishop pair')]],
  ['idea-aim',[active('lines? up with|between them')]],
  ['idea-control',[active('controls?'),path]],
  ['idea-home',[key('starting squares')]],
  ['idea-gap idea-recapture idea-doubled idea-isolated idea-queen idea-rights idea-retreat idea-repeat',
    [danger('gap|doubled|isolated|no friendly|cannot castle|same piece|again|starting squares|too early'),attack,capture,check]],
];
const byKind = new Map(IDEA_WORDS.flatMap(([names,rules]) => names.split(' ').map(k => [k,rules])));
const visible = p => p && (p.arrows.length || p.marks.length);
const tones = p => [...p.arrows,...p.marks].map(x => x.tone);
const unique = items => [...new Set(items)];

function pieceTone(squares,pic,normal) {
  const own = pic.marks.find(m => squares.includes(m.square));
  if (own) return own.tone;
  const mark = normal.flatMap(p => p.marks).find(m => squares.includes(m.square));
  if (mark) return mark.tone;
  const source = pic.arrows.find(a => squares.includes(a.from));
  // The source of a red threat is not itself a victim.
  return source && source.tone !== 'danger' ? source.tone : 'key';
}

// A comparison includes the red consequence it avoids. Other ideas select
// only their own layer, even when the resting diagram had a second layer.
function layers(diagram,part) {
  const pic = diagram.pictures[part];
  if (!tones(pic).includes('good')) return [pic];
  const main = diagram.shown.map(i => diagram.pictures[i]).find(p => tones(p).includes('danger'));
  return main && main !== pic ? [main,pic] : [pic];
}
const lit = parts => unique(parts.flatMap(p => [...p.marks.map(m => m.square),...p.arrows.flatMap(a => [a.from,a.to])]));

export function wordLinks(lesson,diagram) {
  if (!lesson?.parts?.length || !diagram?.pictures) return [];
  const normal = diagram.shown.map(i => diagram.pictures[i]);
  const result = [];
  let base = 0;
  for (const [part,p] of lesson.parts.entries()) {
    const rules = byKind.get(p.kind), pic = diagram.pictures[part];
    if (!rules) throw new Error('No word mapping for '+p.kind);
    const reserved = [];
    let sentence = '';
    for (const w of p.words) {
      const start = sentence.length;
      sentence += w.text ?? w;
      if (typeof w === 'string') continue;
      // Also reserve names of men no longer present. An idea must never
      // turn a captured piece or a future promotion into a button.
      reserved.push([start,sentence.length]);
      if (w.squares.length) result.push({text:w.text,start:base+start,part,kind:'piece',tone:pieceTone(w.squares,pic,normal),squares:w.squares});
    }
    if (sentence !== lesson.sentences[part]) return [];
    if (visible(pic)) {
      const choices = tones(pic), candidates = [];
      const wording = p.standing ? sentence.slice(0,-p.words.at(-1).length) : sentence;
      const risk = normal.find(layer=>layer!==pic && tones(layer).includes('danger'));
      // Avoid underlining several interchangeable verbs for the same
      // action. Keep separate concepts in compound clauses (attack + guard).
      let matched = false;
      for (const {tone,re} of rules) {
        if (matched && (re === moves.re || re === capture.re && choices.includes('good'))) continue;
        for (const match of wording.matchAll(re)) {
          const text=match[0], start=match.index, end=start+text.length;
          if (reserved.some(([a,b]) => start < b && end > a)) continue;
          reserved.push([start,end]);
          if (p.kind==='net-loss' && re===trade.re && sentence.startsWith('After both sides trade ')) continue;
          const plan = ideaFocus(p,pic,risk,text,start);
          if (!plan) continue;
          const {effect,signature} = plan;
          const color = choices.includes('good') ? 'good' : choices.includes(tone) ? tone : choices[0];
          const word = {text,start:base+start,part,kind:'idea',tone:color,squares:lit([effect]),effect};
          candidates.push({word,signature});
          matched = true;
          // In “attacks an unprotected pawn” both the action and the
          // lack of a guard are useful; likewise a pin with no safe square.
          if (re !== attack.re && re !== pin.re) break;
        }
      }
      // Deduplicate by actual emphasis, not by spelling. In reading order
      // “takes” precedes “for free”, “Attacking” precedes “was better”.
      const seen = new Set();
      for (const {word,signature} of candidates.sort((a,b)=>a.word.start-b.word.start)) {
        if (seen.has(signature)) continue;
        seen.add(signature);
        result.push(word);
      }
    }
    base += sentence.length + 1;
  }
  return result.sort((a,b) => a.start-b.start);
}

// A focus view is transient. It never edits the resting diagram, recalculates
// geometry or changes the meaning of a move. Dim only the board ink, never men.
export function wordPicture(diagram,word) {
  if (!word) return diagram;
  const selected = layers(diagram,word.part);
  const piece = word.kind === 'piece';
  const context = diagram.shown.includes(word.part) || !visible(diagram.pictures[word.part])
    ? diagram.shown.map(i => diagram.pictures[i]) : selected;
  // A hidden alternative and the visible danger may refer to the same
  // man. Keep a single frame, with the danger first in the resting context.
  const marks = context.flatMap(p => p.marks).filter((m,i,list)=>list.findIndex(q=>q.square===m.square)===i);
  const arrows = context.flatMap(p => p.arrows).map(a => ({...a,focus:'faint'}));
  if (!piece) {
    const strong = word.effect;
    const faint = marks.filter(m=>!strong.marks.some(t=>t.square===m.square)).map(m=>({...m,focus:'faint'}));
    // Preserve original arrow order: opposed arrows must keep their lanes.
    const lines = arrows.map(a=>{
      const emphasised=strong.arrows.find(b=>a.from===b.from && a.to===b.to && a.tone===b.tone);
      return emphasised ? {...emphasised,focus:'idea'} : a;
    });
    return {marks:[...strong.marks.map(m=>({...m,focus:'idea'})),...faint].slice(0,6),arrows:lines};
  }
  const own = selected.flatMap(p=>p.marks);
  const linked = word.squares.map(square => {
    const mark = own.find(m=>m.square===square) ?? marks.find(m=>m.square===square);
    return {square,tone:word.tone,label:mark?.label ?? 'selected piece',focus:'piece'};
  });
  const rest = marks.filter(m => !word.squares.includes(m.square)).map(m => ({...m,focus:'faint'}));
  return {marks:[...linked,...rest].slice(0,6),arrows};
}
