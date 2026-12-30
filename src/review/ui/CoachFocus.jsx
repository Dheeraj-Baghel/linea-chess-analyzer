import { lazy, Suspense, createContext, useContext, useEffect, useMemo, useState } from 'react';
import { wordLinks, wordPicture } from '../coach/wordLinks.js';
import { focusChange, selectedWord, wordAnnouncement } from './wordFocus.js';

// Only the comment and board subscribe. Hovering cannot rerender App,
// request analysis, update the route, or re-run the review or picture writer.
const WordPanel=lazy(()=>import('../glossary/WordPanel.jsx'));
const Focus = createContext(null);
export const useCoachFocus = () => useContext(Focus);

export default function CoachFocus({comment,diagram,played,enabled,position,boardOnly=false,hiddenBoard=false,onShowBoard,children}) {
  const visible = Boolean(enabled && diagram?.pictures && comment?.parts?.length);
  // A deeper result may publish a new object with the same words. Keep
  // the selected offset but resolve it against the newly checked layer.
  const text = comment?.sentences.join(' ');
  const card = useMemo(() => ({text,position,visible}),[text,position,visible]);
  const words = useMemo(() => visible ? wordLinks(comment,diagram) : [],[comment,diagram,visible]);
  const [selection,setSelection] = useState(null), [help,setHelp] = useState(null);
  const panel = help?.card===card ? help : null;
  useEffect(()=>{ if(hiddenBoard) setSelection(null); },[hiddenBoard]);
  // Derive this during render, not after an effect. A change of position,
  // concealment or playback invalidates even a persistent tap immediately.
  const active = !hiddenBoard && selectedWord(selection,card,words);
  const overlay = active ? wordPicture(diagram,active) : !hiddenBoard && selection?.card===card && selection.picture;
  function open(term,opener) {
    setSelection(null);setHelp({card,term,opener});
  }
  function close(picture) {
    setHelp(null);
    if(picture){
      if(hiddenBoard) {
        onShowBoard();
        requestAnimationFrame(()=>document.getElementById('analysis-board')?.focus({preventScroll:true}));
      }
      setSelection({card,method:'term',picture,sentence:panel.term.sentence});
    }
  }
  function send(method,word) {
    setSelection(old => {
      const prior = old?.card === card ? old : null;
      const next = focusChange(prior,method,word?.start);
      return next === prior ? prior : next && {...next,card};
    });
  }
  useEffect(() => {
    if (!overlay || panel) return;
    const escape = e => {
      if (e.key !== 'Escape' || e.defaultPrevented) return;
      e.preventDefault(); setSelection(old => focusChange(old,'escape'));
    };
    window.addEventListener('keydown',escape,true);
    return () => window.removeEventListener('keydown',escape,true);
  },[overlay,panel]);
  const value = visible ? {comment,words,boardOnly,hiddenBoard,diagram,active,overlay,send,open} : null;
  return <Focus.Provider value={value}>
    {children}
    {panel && <Suspense fallback={null}><WordPanel term={panel.term} part={comment.parts[panel.term.part]} played={played} opener={panel.opener} diagram={diagram} words={words} onClose={close} /></Suspense>}
    {value && !hiddenBoard && <span role="status" className="sr-only coach-announcement" aria-atomic="true">{overlay && selection?.method==='term' ? selection.sentence : wordAnnouncement(active,overlay)}</span>}
  </Focus.Provider>;
}
