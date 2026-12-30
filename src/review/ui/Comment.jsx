import { useMemo, useRef } from 'react';
import { useCoachFocus } from './CoachFocus.jsx';
import { touchMoved, touchStart } from './wordFocus.js';
import { glossaryLinks, questions, termAt } from '../glossary/prompts.js';
import './commentWords.css';

// Use natural button names and preserve all spaces and punctuation as text
// nodes. No separate accessible copy of the sentence or extra tab stops.
function sentence(text,focus,touch,mouse,terms) {
  const content = [];
  let cursor = 0;
  for (const word of focus.words) {
    const send = method => focus.send(method,word);
    content.push(text.slice(cursor,word.start));
    content.push(<button key={word.start} type="button" className="coach-word" data-word-kind={word.kind}
      data-word-tone={word.tone} aria-pressed={focus.active === word}
      onPointerLeave={e=>{ if (e.pointerType === 'mouse') send('leave'); }}
      onFocus={e=>{ if (!touch.current && e.currentTarget.matches(':focus-visible')) send('focus'); }}
      onBlur={()=>send('blur')}
      onPointerDown={e=>{
        mouse.current=e.pointerType==='mouse';
        touch.current = e.pointerType !== 'mouse' && e.isPrimary ? {...touchStart(e),word:word.start} : null;
      }}
      onPointerMove={e=>{
        // A replacement under a stationary pointer can receive pointerover
        // without a React enter. Only real motion should select the new word.
        if (e.pointerType === 'mouse') send('enter');
        else if (touch.current && touchMoved(touch.current,e)) touch.current.moved = true;
      }}
      onPointerCancel={()=>{ touch.current = null; }}
      onPointerUp={e=>{
        const start = touch.current;
        touch.current = null;
        if (start?.word === word.start && !touchMoved(start,e)) send('tap');
      }}
      onClick={e=>{
        // Keyboard and assistive technology. Pointer taps already ended
        // above; a compatibility click must not toggle a second time.
        if (!e.detail && !e.nativeEvent.pointerType) send('press');
        else if(e.detail && mouse.current){
          const term=termAt(terms,word);
          if(term) focus.open(term,e.currentTarget);
        }
      }}>{word.text}</button>);
    cursor = word.start+word.text.length;
  }
  content.push(text.slice(cursor));
  return content;
}

export default function Comment({comment,waiting,onBoard=false}) {
  const focus = useCoachFocus(), touch = useRef(null), mouse = useRef(false);
  const diagram = focus?.comment===comment && (!focus?.boardOnly || onBoard!==focus.hiddenBoard) ? focus?.diagram : null;
  const terms = useMemo(()=>glossaryLinks(comment,diagram),[comment,diagram]);
  const prompts = questions(terms);
  if (!comment) return waiting ? <p className="gr-text gr-waiting" aria-label="The comment is on its way"><i /><i /><i /></p> : null;
  const text = comment.sentences.join(' ');
  const live = diagram && !focus.hiddenBoard;
  return <>
    <p className="gr-text" data-coach-level={comment.level}>{live ? sentence(text,focus,touch,mouse,terms) : text}</p>
    {prompts.length>0 && <div className="word-questions">{prompts.map(term=><button type="button" key={term.id}
      aria-haspopup="dialog" onClick={e=>focus.open(term,e.currentTarget)}>{term.question}</button>)}</div>}
  </>;
}
