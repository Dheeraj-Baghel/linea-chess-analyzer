// Browser component fixture, served only by the test dev server. Render the
// actual Board, Comment and review adapter with saved (not searched) evidence.
import { createRoot } from 'react-dom/client';
import { Chess } from 'chess.js';
import Board from '../../src/Board.jsx';
import CoachFocus from '../../src/review/ui/CoachFocus.jsx';
import Comment from '../../src/review/ui/Comment.jsx';
import { boardMarks, movesFrom } from '../../src/review/ui/screenData.js';
import rows from './coach-pictures.json';

let root;
export function present(index,{waiting=false,refresh=false,animation=true,flipped=false,theme='neutral'}={}) {
  if (!root) {
    const host = document.createElement('dialog');
    host.id='diagram-test'; host.style.width='min(92vw, 540px)';
    document.body.appendChild(host); host.showModal(); root=createRoot(host);
  }
  const {fen,played,reply,best,label,parts}=rows[index];
  const lines={played:movesFrom(fen,[played,...(reply?[reply]:[])]),better:movesFrom(fen,[best])};
  const record={type:label}, comment={parts,sentences:parts.map(p=>p.words.map(w=>w.text??w).join(''))};
  const input={before:{fen,played,result:{line:[best]}},after:{fen:lines.played[0].after,result:{line:[reply]}},label};
  // Pending evidence has no matching arrow. The previous comment still
  // owns the previous line, until the worker sends the replacement pair.
  const pending={played:lines.played.slice(0,1),better:[]};
  const diagram=boardMarks({record,comment,lines:refresh?pending:lines,input:waiting?null:input,waiting:waiting||refresh});
  const move=lines.played[0];
  root.render(<CoachFocus comment={comment} diagram={diagram} enabled={!waiting} position={index}><Board chess={new Chess(move.after)} lastMove={move} feedback={record} flipped={flipped}
    settings={{theme,animation,coordinates:true,moveBadges:true}} mode="move" annotations={[{type:'arrow',from:'a2',to:'a3',color:'#246'}]}
    engineArrows={[]} explanationMarks={diagram.marks} explanationArrows={diagram.arrows}
    onInteraction={()=>{}} onMove={()=>{}} announce={()=>{}} />
    <div className="board-coach" aria-busy={waiting||refresh}><Comment onBoard comment={waiting?null:comment} waiting={waiting||refresh} /></div></CoachFocus>);
}
