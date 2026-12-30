// Only this small index is needed on a review. A kind is a checked fact;
// its phrase confirms that the fact survived editing into the final sentence.
// No board inference. Most kinds deliberately have no glossary question.
const rules=[];
function add(id,title,kinds,phrases) {
  rules.push({id,title,kinds:kinds.split(' '),phrases:phrases.split('|')});
}
add('doubled-pawns','*doubled pawns','principle-pair principle-pair-choice principle-give-pair','doubled pawns');
add('pawn-shield','a pawn shield','principle-cover','less cover');
add('development','development','principle-queen principle-queen-hit principle-again','comes out early|again');
add('material','material','standing-material principle-ahead principle-behind idea-ahead cause-two draw','material');
add('trapped-piece','a trapped piece','cause-trapped point-trap','no safe square');
add('outpost','an outpost','idea-post','no enemy pawn can chase it away');
add('bishop-pair','the bishop pair','idea-bishops','both bishops');
add('discovered-attack','a discovered attack','cause-discovered point-attack','moves aside|opens the line');
add('discovered-check','a discovered check','cause-discovered-check','uncovers a check');
add('double-check','double check','cause-double-check finish-board finish-chance finish-line','double check|both give check');
add('in-between-move','an in-between move','cause-between','before taking back');
add('deflection','deflection','cause-lured','the check forces');
add('removing-the-defender','removing the defender','cause-removed','removes the only protector|'+['pawn','knight','bishop','rook','queen'].map(p=>'takes the '+p+' protecting').join('|'));
add('skewer','a skewer','cause-skewer','skewers');
add('hanging-piece','a hanging piece','cause-loose','was unprotected');
add('perpetual-check','perpetual check','finish-draw','the same checks|keep checking for a draw');
add('repetition','repetition','point-repeat','repeating moves');
add('pin','a pin','pin point-pin point-trap cause-pin cause-pinned cause-missed-pin better-pin better-unpin better-purpose idea-unpin','pin|pins|pinned|pinning');
add('fork','a fork','fork fork-choice fork-escape fork-remains cause-fork stopped-fork great-fork cause-ignored','fork|forks');
add('sacrifice','a sacrifice','sacrifice','sacrifice');
add('pawn-shield','a pawn shield','idea-shield','stands behind two pawns|stands behind three pawns');
add('connected-rooks','*connected rooks','idea-rooks','protect each other');
add('x-ray','an X-ray','idea-aim','lines up with');
add('protected-passed-pawn','a protected passed pawn','end-passer-guarded','passed pawn');
add('connected-passed-pawns','*connected passed pawns','end-passer-pair','help each other forward');
add('passed-pawn','a passed pawn','passed idea-passer idea-near-passer end-passer-new end-king-own-passer end-rook-own end-rook-enemy end-king-guard point-block end-king-near end-king-block better-purpose','passed pawn|passed pawns');
add('isolated-pawn','an isolated pawn','idea-isolated','on either neighbouring file');
add('doubled-pawns','*doubled pawns','idea-doubled','on the same file');
add('half-open-file','a half-open file','idea-file idea-alt-file','file with no friendly pawns|no friendly pawn on its file');
add('open-file','an open file','file idea-file idea-alt-file better','open file|file with no pawns|no pawn on its file');
add('piece-activity','piece activity','end-activity idea-alt-room idea-room end-king-room','more active|more room');
add('active-king','an active king','end-king-general','becomes a strong piece');
add('active-rook','an active rook','end-rook-row','the row of');
add('escape-square','an escape square','king-room finish-next finish-board finish-how finish-miss better-purpose finish-door','escape square|escape squares');
add('space','space','idea-alt-centre','space in the centre');
add('pressure','pressure','attack centre idea-develop idea-return idea-safe idea-pair idea-central idea-diagonal check end-rook-row end-rook-enemy end-king-attack','pressure on');
add('unprotected-piece','an unprotected piece','attack idea-develop idea-pair centre trade-offer end-rook-enemy point-attack idea-safe idea-offer idea-central point-parry point-trap point-pin idea-diagonal reply-attack end-rook-row take','unprotected|nothing protects');
add('opposition','opposition','end-king-faces','face each other');
add('wrong-bishop','the wrong bishop','end-result','from the corner');
add('stalemate','stalemate','draw','stalemate');
add('greek-gift','the Greek gift','cause-bishop-offer','loses its only protector');
add('prevention','prevention','threat-stopped point-stop','stops a threat|stop a threat|stops a checkmate threat|stop a checkmate threat|answers the threat|threat is gone');
add('development','development','develop idea-develop idea-alt-develop idea-home idea-control point-block point-pin idea-rooks',
  ['into the game','starting squares',...['brings the','bring the','bring your','bringing the'].flatMap(v=>[v+' bishop out',v+' knight out'])].join('|'));
add('underpromotion','underpromotion','promotion promotion-line promotion-risk','become a knight|become a rook|become a bishop|becomes a knight|becomes a rook|becomes a bishop');
add('promotion','promotion','promotion promotion-line promotion-risk end-runner near-promotion passed point-stop finish-next finish-miss','promotion|newly promoted|becomes a queen|become a queen');

export const phrasesFor=id=>rules.filter(x=>x.id===id).flatMap(x=>x.phrases);
const mateId=title=>title.toLowerCase().replace(/’/g,'').replace(/ /g,'-').replace(/^(an?-)/,'').replace('anastasias-','anastasia-').replace('bodens-','boden-');
const has=(t,s)=>(' '+t.replace(/[.,:;!?]/g,' ')+' ').includes(' '+s+' ');

// Keep verb lookup independent of the two quiet questions. These concepts
// are already explained by the sentence, but their entries still open on click.
const clickOnly=new Set(['development','pressure','unprotected-piece','prevention','piece-activity','promotion']);
// Do not replace a quieted question with a previously hidden third one.
export const questions=links=>links.filter(link=>!link.clickOnly).slice(0,2).filter(link=>link.teaches || !clickOnly.has(link.id));
export const termsFor=(comment,diagram)=>questions(glossaryLinks(comment,diagram));

export function glossaryLinks(comment,diagram) {
  if (!comment?.parts?.length || !diagram?.pictures) return [];
  const out=[];
  for (const [part,p] of comment.parts.entries()) {
    const sentence=comment.sentences[part], t=(p.standing?sentence.slice(0,-p.words.at(-1).length):sentence).toLowerCase();
    const offer=(id,title,phrase,target=part)=>{
      if (target<0 || out.some(x=>x.id===id)) return;
      out.push({id,part:target,source:part,sentence,phrase,clickOnly:id==='material' && !['standing-material','principle-ahead','principle-behind'].includes(p.kind),teaches:p.kind.startsWith('principle-'),question:title[0]==='*'?`What are ${title.slice(1)}?`:`What is ${title}?`});
    };
    if (p.kind==='finish-name' && /^This is called .+ mate\.$/.test(sentence)) {
      const title=sentence.slice(15,-1);
      const mate=comment.parts.findIndex(x=>['finish-board','finish-miss','finish-how','finish-next'].includes(x.kind));
      const id=mateId(title);
      if(mate>=0 && /^(back-rank|smothered|arabian|anastasia|boden|opera|hook|epaulette|dovetail|swallows-tail|scholars|fools|legals|corridor)-mate$/.test(id)) {
        offer(id,title,title.toLowerCase(),mate);
      }
    }
    for (const rule of rules) {
      if (!rule.kinds.includes(p.kind)) continue;
      const phrase=rule.phrases.find(s=>has(t,s));
      if (phrase) offer(rule.id,rule.title,phrase,rule.id==='sacrifice'?comment.parts.findIndex(q=>q.kind==='offer'):part);
    }
  }
  const rank=h=>Number(diagram.shown.includes(h.part))*2+Number(h.id.endsWith('-mate') || h.teaches);
  return out.sort((a,b)=>rank(b)-rank(a));
}

// A click may open only the concept attached to this specific verb. Never
// guess from a noun elsewhere on the card or intercept a piece button.
export function termAt(terms,word) {
  if (word.kind!=='idea') return;
  const t=word.text.toLowerCase();
  return terms.find(h=>h.part===word.part && (
    has(h.phrase,t) || has(t,h.phrase) ||
    (h.id.endsWith('-mate') && t.includes('checkmate')) ||
    (h.id==='sacrifice' && /^offers?$/.test(t)) ||
    (h.id==='bishop-pair' && t.endsWith('both')) ||
    (h.id==='development' && t.startsWith('bring')) ||
    (h.id==='connected-rooks' && t.startsWith('connect')) ||
    (h.id==='perpetual-check' && t.includes('check')) ||
    (h.id==='piece-activity' && t.includes('room'))));
}
