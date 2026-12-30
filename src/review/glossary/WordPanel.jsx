import { useId, useLayoutEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import Entry from './Entry.jsx';
import { byId, gamePicture } from './model.js';

// Keep the panel out of workspace history. popstate belongs to the library
// and can reload the saved game. Native modal focus containment also works
// inside an already open board fixture, without a second Escape listener.
export function mountPanel(node,opener,viewport=window,page=document) {
  node.showModal();
  const align=()=>{
    const board=page.querySelector?.('.board-column:not([hidden]) .chessboard');
    const space=viewport.innerHeight-(board?.getBoundingClientRect().bottom??0)-8;
    node.style.setProperty('--word-room',space>=264 ? `${space}px` : '75dvh');
    const rect=opener.getBoundingClientRect(),width=node.offsetWidth,height=node.offsetHeight;
    const left=rect.left>width+28 ? rect.left-width-16 : rect.right+16;
    node.style.setProperty('--word-left',`${Math.max(12,Math.min(left,viewport.innerWidth-width-12))}px`);
    node.style.setProperty('--word-top',`${Math.max(12,Math.min(rect.top-height/3,viewport.innerHeight-height-12))}px`);
  };
  align(); viewport.addEventListener('resize',align);
  const prior=page.body.style.overflow;page.body.style.overflow='hidden';
  return ()=>{
    viewport.removeEventListener('resize',align);page.body.style.overflow=prior;
    node.close();
    if(opener.isConnected && opener.getClientRects().length) opener.focus({preventScroll:true});
  };
}

export default function WordPanel({term,part,played,opener,diagram,words,onClose}) {
  const ref=useRef(null),title=useId(),word=byId.get(term.id),picture=gamePicture(term,diagram,words,part,played);
  useLayoutEffect(()=>mountPanel(ref.current,opener),[opener]);
  return createPortal(<dialog aria-modal="true" className="word-sheet" ref={ref} aria-labelledby={title}
    onCancel={e=>{e.preventDefault();onClose();}}
    onKeyDown={e=>{e.stopPropagation();if(e.key==='Escape'){e.preventDefault();onClose();}}}
    onPointerDown={e=>{if(e.target===e.currentTarget)onClose();}}>
    <div className="word-sheet-inner">
      <header><h2 id={title}>{word.name}</h2><button className="icon-button" type="button" aria-label="Close chess word" onClick={()=>onClose()}>×</button></header>
      <Entry word={word}>
        <div className="word-game"><h3>In this game</h3><p>{term.sentence}</p>
          {picture?.note&&<p>{picture.note}</p>}
          {picture&&<button className="text-button" type="button" onClick={()=>onClose(picture)}>Show it on the board</button>}
        </div>
      </Entry>
      <a className="word-all" href="/learn/words">All chess words</a>
    </div>
  </dialog>,document.body);
}
