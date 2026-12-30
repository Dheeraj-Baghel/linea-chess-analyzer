// Select evidence within one checked clause. A word may outline a named man
// or a line's endpoint. It can never create an arrow, extrapolate a ray, or
// advance the position. The labels below are the ones produced by picture().
const group = (marks=[], arrows=[]) => ({marks,arrows});
const mark = (square,tone,label) => ({square,tone,label});
const actor = (s,label='active piece') => s ? group([mark(s,'active',label)]) : group();
const any = p => p.marks.length || p.arrows.length;
const only = (p,condition) => group(p.marks.filter(condition),p.arrows.filter(condition));
const lines = (p,label) => p.arrows.filter(a=>a.label===label);
const destination = (p,s,tone,label) => p.marks.find(m=>m.square===s) ?? mark(s,tone,label);
const combine = (a,b) => group([...a.marks,...b.marks.filter(m=>!a.marks.some(t=>t.square===m.square))], [...a.arrows,...b.arrows]);

// Pick the linked noun next to the action, never a name in the exact note.
// An empty link is a captured man, not permission to use the next noun.
function noun(part,offset,back=false) {
  let start=0, previous;
  for (const w of part.words) {
    if (w.squares) {
      if (start>=offset) return back ? previous : w.squares[0];
      previous=w.squares[0];
    }
    start+=(w.text??w).length;
  }
  return back ? previous : undefined;
}

function alternative(part,pic,risk,text) {
  const about = part.kind==='better-attack' || part.kind==='better-cover';
  const compare = /better|avoided|would have won/i.test(text);
  const goal = only(pic,m=>m.tone==='good');
  if (!any(goal)) return pic;
  if (about) {
    const target = noun(part,0);
    if (target) {
      const guard=part.kind==='better-cover';
      const subject=mark(target,guard?'active':'key',guard?'piece to protect':'target of the better move');
      if (!goal.marks.some(m=>m.square===target)) goal.marks.push(subject);
    }
  }
  if (compare && risk) return combine(risk,goal);
  return goal;
}

function check(pic) {
  const rays=lines(pic,'check');
  if (!rays.length) return group();
  const kings=[...new Set(rays.map(a=>a.to))];
  return group(kings.map(s=>mark(s,'danger','in check')),rays);
}
function contact(pic,label) {
  const rays=lines(pic,label);
  const guard=label==='protects',hit=label==='attacks';
  return group(rays.map(a=>destination(pic,a.to,hit?'danger':'active',guard?'protected piece':hit?'in danger':'under pressure')),rays);
}
function block(part,pic,at) {
  const out=only(pic,m=>['blocks the line','part of the defence','held back'].includes(m.label));
  if (at && !out.marks.some(m=>m.square===at)) out.marks.unshift(mark(at,'active','blocks the line'));
  // Only a block clause identifies the opposing slider. A combined block
  // and pin also names other men; those belong to the pin instead.
  if (part.kind==='point-block'||part.kind==='block') {
    for(const s of part.words.flatMap(w=>w.squares??[])) if (!out.marks.some(m=>m.square===s)) out.marks.push(mark(s,'key','blocked piece'));
  }
  return out;
}

// `at` is the actual mover only for an on-board clause. In a reply or
// alternative, use the actor identified by the linked words or the arrow.
function strong(part,pic,risk,text,offset) {
  const kind=part.kind,word=text.toLowerCase();
  const at=part.from==='before' ? part.moves[0]?.slice(2,4) : undefined;
  const linked=part.words.flatMap(w=>w.squares??[]);
  if (/^unprotected$|nothing protects|undefended/.test(word)) {
    const s=noun(part,offset,/nothing protects/.test(word)||/was $/i.test(part.words.map(w=>w.text??w).join('').slice(0,offset)));
    if (!s) return group();
    const target=pic.marks.find(m=>m.square===s);
    // The lack of a guard is distinct from a pin or an alternative capture.
    const after = kind==='reply-attack' || target?.label==='in danger after the reply';
    const tone = target?.tone==='danger'||target?.label==='pinned piece' ? 'danger' : 'key';
    return group([mark(s,tone,after?'without a guard after the reply':'without a guard')]);
  }
  if ([...pic.marks,...pic.arrows].some(x=>x.tone==='good')) return alternative(part,pic,risk,word);
  if (pic.marks.some(m=>m.label==='piece for the alternative')) return pic;
  if (kind==='point-after' && /attack|check/.test(word)) {
    // The only move arrow is the opponent's acceptance. The later attack
    // belongs to the responding piece, still on its original square.
    const answer=part.moves[1]?.slice(0,2);
    return linked.includes(answer) ? actor(answer,word.includes('check')?'can give check':'can attack') : group();
  }
  if (['take','gain','recapture','idea-return'].includes(kind) && /^(?:takes?(?: back)?|wins?|for free|in return for)$/.test(word)) return actor(at);
  if (/checkmate|mating net/.test(word)) return pic;
  if (/block.*way out|surrounded/.test(word)) {
    const frame=only(pic,m=>['blocks an escape','checkmate'].includes(m.label));
    frame.marks=frame.marks.map(m=>m.label==='checkmate'?{...m,label:'blocked king'}:m);
    return frame;
  }
  if (/^covers /.test(word)) return only(pic,m=>['helps give mate','covers escape square'].includes(m.label));
  if (/^blocks?|^steps? between|^stands? in the path/.test(word) && at) return block(part,pic,at);
  if (/out of check|escapes? check|out of .*reach|closer/.test(word) && at) return actor(at);
  if (/^checks?$|giv(?:e|es|en) check|double check/.test(word)) {
    const actual=check(pic);
    if (any(actual)) return actual;
    // There is no second ray from a future square. Keep just the saved
    // first move, or the already identified checker when no move is drawn.
    if (kind==='cause-check-attack'||kind==='check-then-take'||lines(pic,'can take').length) {
      return actor(pic.arrows.find(a=>a.type==='move')?.from,'can give check');
    }
    if (pic.arrows.some(a=>a.type==='move')) return group([],pic.arrows.filter(a=>a.type==='move'));
    if (kind==='finish-line'||kind==='finish-how'||kind==='finish-chance') return pic;
    return actor(at ?? linked[0]);
  }
  if (/pressure/.test(word)) return lines(pic,'pressure').length ? contact(pic,'pressure') : actor(at ?? linked[0]);
  if (/opens? a path|makes? room|opened the line|opens? the line/.test(word)) {
    const open=lines(pic,'opened path');
    if (open.length) return group(open.map(a=>destination(pic,a.from,'active','active piece')),open);
    if (pic.marks.some(m=>m.label==='opened line')) {
      const opened=lines(pic,'attacks');
      return group([...pic.marks.filter(m=>m.label==='opened line'),...opened.map(a=>mark(a.from,'active','active piece'))],
        opened.map(a=>({...a,label:'opened line'})));
    }
    const helper=linked.find(s=>s!==at);
    return actor(helper);
  }
  if (/centre|controls?/.test(word)) {
    const central=only(pic,m=>m.label==='in the centre'||m.label==='controls square');
    return any(central)?central:actor(at);
  }
  if (/\bfile\b/.test(word)) {
    const file=lines(pic,'open file');return file.length?group([],file):actor(at);
  }
  if (/long diagonal/.test(word)) {
    const diagonal=lines(pic,'long diagonal');return diagonal.length?group([],diagonal):actor(at);
  }
  if (/^passed$|promotion|help each other/.test(word) && /pass|runner|king|rook/.test(kind)) {
    const road=only(pic,m=>/passed pawn|supported pawn|path to promotion|clear path/.test(m.label));
    if (any(road)) return road;
    const s=noun(part,offset);return s?group([destination(pic,s,'key','passed pawn')]):group();
  }
  if (kind==='idea-rooks') return pic;
  if (/protect|support/.test(word)) {
    const guards=contact(pic,'protects');
    if (any(guards)) return guards;
    if (kind==='support') return actor(at);
    if (kind==='finish-next'||kind==='finish-how'||kind==='finish-miss') return group();
    if (kind==='idea-passer'||kind==='end-passer-guarded') return actor(linked[0] ?? at);
    if (kind==='cause-exchange'||kind==='cause-only') return actor(linked[0]);
  }
  if (/attacks?$|^attacking$|^under attack$/.test(word)) {
    const hit=contact(pic,'attacks');
    if (any(hit)) return hit;
    if (lines(pic,'pressure').length) return contact(pic,'pressure');
    const response=pic.arrows.filter(a=>a.type==='move');
    if (response.length) {
      const target=kind==='cause-landing' ? linked[0] : noun(part,offset,word==='under attack');
      const victims=pic.marks.filter(m=>m.square===target||m.label==='in danger after the reply');
      if (target && !victims.length && target!==response[0].from) victims.push(mark(target,'key','target of the attack'));
      return group(victims,response);
    }
    if (kind==='point-next') return pic;
    return actor(linked[0] ?? at);
  }
  // Forks, pins, offers, trades, and single-purpose diagrams are one idea.
  return pic;
}

export function ideaFocus(part,pic,risk,text,offset) {
  const effect=strong(part,pic,risk,text,offset);
  if (!any(effect)) return null;
  const signature=[...effect.arrows.map(a=>a.from+a.to+':'+a.tone),...effect.marks.map(m=>m.square+':'+m.tone)].sort().join('|');
  return {effect,signature};
}
