import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowDownUp, ArrowLeft, ArrowRight, Check, ChevronFirst, ChevronLast, ChevronLeft, ChevronRight } from 'lucide-react';
import { moveKeyTarget } from '../moveKeys.js';
import { LessonBoard, Practice, Quiz } from './Learn.jsx';
import { CHAPTER_KINDS, chapterMoves, chapterNote, evaluationText, replay } from './lessonModel.js';
import OpeningScene from './OpeningScene.jsx';
import './italian.css';
import './studio.css';
import './gambitStudio.css';

const tabs = ['Overview', 'Lines', 'Practice', 'Quiz'];
const notation = m => `${m.number}${m.color==='w'?'.':'...'} ${m.san}`;
function Evaluation({evaluations,id}) {
  const result = evaluations?.positions[id];
  if (!result) return null;
  return <p className="lesson-eval" title={`${evaluations.engine} · checked when the lesson was written`}>
    <b>Stockfish</b> {evaluationText(result)} · White’s view{result.depth ? ` · Depth ${result.depth}` : ''}
  </p>;
}
function Moves({moves,step,jump}) {
  const list=useRef(null);
  useEffect(()=>{
    const el=list.current, active=el.querySelector('[aria-current]');
    if(!active){el.scrollTop=0;return;}
    const box=el.getBoundingClientRect(), pos=active.getBoundingClientRect();
    if(pos.bottom>box.bottom) el.scrollTop+=pos.bottom-box.bottom;
    if(pos.top<box.top) el.scrollTop-=box.top-pos.top;
  },[step,moves]);
  return <ol ref={list} className="lesson-moves" aria-label="Moves of this line">
    {moves.map((san,i)=><li key={i}>{i%2===0&&<small>{i/2+1}.</small>}
      <button aria-current={step===i+1?'step':undefined} onClick={()=>jump(i+1)}>{san}</button></li>)}
  </ol>;
}
function Tradeoffs({lesson,evaluations}) {
  return <div className="gs-details">
    {[[ 'What you get',lesson.compensation],['What can go wrong',lesson.risks],['Sources',lesson.sources]].map(([title,items])=>
      <details key={title}><summary><h3>{title}</h3></summary><ul>{items.map(item=><li key={item.label||item}>
        {item.url?<a href={item.url} target="_blank" rel="noreferrer">{item.label}</a>:item.label||item}
      </li>)}</ul></details>)}
    <Evaluation evaluations={evaluations} id="setup"/>
  </div>;
}
export default function GambitStudio({lesson,evaluations,Link,parent,go,saved,percent,update}) {
  const [tab,setTab]=useState(0),[line,setLine]=useState(0),[step,setStep]=useState(lesson.setup.length);
  const [flip,setFlip]=useState(lesson.side==='b'),[feedback,setFeedback]=useState('');
  const nav=useRef(null), chapter=lesson.chapters[line], setup=lesson.setup.length;
  const lines=useMemo(()=>lesson.chapters.map(item=>replay(chapterMoves(item))),[lesson]);
  const moves=useMemo(()=>tab===1?chapterMoves(chapter):lesson.setup,[chapter,lesson,tab]);
  const position=lines[line][step], last=moves.length, reading=tab<2, reached=step===last;
  const selected=tabs[tab].toLowerCase();
  const jump=i=>{setStep(i);setFeedback('');};
  function select(next,index=line,ply=setup){setTab(next);setLine(index);jump(ply);}
  function key(e){
    if(!reading)return;
    const target=moveKeyTarget(e,step,last);
    if(target!==null){e.preventDefault();jump(target);}
  }
  function tabKey(e){
    const next={Home:0,End:3,ArrowLeft:(tab+3)%4,ArrowRight:(tab+1)%4}[e.key];
    if(typeof next!=='number')return;
    e.preventDefault();select(next);nav.current.children[next].focus();
  }
  function play(from,to){
    const matches=branch=>branch[step]?.fen===position.fen&&branch[step+1]?.move.from===from&&branch[step+1].move.to===to;
    if(matches(lines[line])&&step<last){jump(step+1);return;}
    const index=lines.findIndex(matches);
    if(index>=0){select(1,index,step+1);return;}
    setFeedback('That move is legal but outside the lesson. Try a listed line.');
  }
  useEffect(()=>{
    if(tab===1&&reached&&!saved?.chapters?.[chapter.id])update(lesson.id,c=>{c.chapters[chapter.id]=true;return c;});
  },[tab,reached,saved,chapter,lesson,update]);
  const map=lesson.chapters.map((c,i)=><button key={c.id} aria-current={tab===1&&i===line?'step':undefined} onClick={()=>select(1,i)}>
    <i>0{i+2}</i><span>{c.title}</span>{saved?.chapters?.[c.id]&&<Check aria-label="Studied" size={15}/>}
  </button>);
  const replies=lines.map((branch,i)=>({i,move:branch[setup+1].move})).filter(({move},i,all)=>all.findIndex(item=>item.move.san===move.san)===i);
  const next=lines[line][step+1]?.move;
  const note=step?chapterNote(chapter,step-1):'';
  const score=<Moves moves={moves} step={step} jump={jump}/>;
  return <article className="italian studio gs" onKeyDown={key}><div className="it-grid">
    <aside className="it-map">
      <div className="it-crumb"><Link to="/gambits" go={go}><ArrowLeft size={16}/> All gambits</Link><span>/</span>{lesson.eco}</div>
      <h1 className={lesson.name.length>16?'long':''} title={lesson.name}>{lesson.name}</h1>
      <OpeningScene name={lesson.name+' '+parent} id={lesson.id}/>
      <div className="it-label">Lesson map <span className="lesson-progress" aria-label={`${percent}% complete`}>{percent}%<span className="sr-only"> complete</span></span></div>
      <div className="it-list"><button aria-current={tab===0?'step':undefined} onClick={()=>select(0)}><i>01</i>The offer</button>
        <div className={reading?'lesson-chapters':'gs-chapters'}>{map}</div>
      </div>
      {reading&&<div className="it-record"><div className="it-label">Moves</div>{score}</div>}
    </aside>
    <nav role="tablist" aria-label="Lesson sections" ref={nav} onKeyDown={tabKey}>
      {tabs.map((title,i)=><button role="tab" id={`tab-${title.toLowerCase()}`} aria-controls="gambit-panel" key={title} aria-selected={tab===i} tabIndex={tab===i?0:-1} onClick={()=>select(i)}>{title}</button>)}
    </nav>
    <div className="gs-content" role="tabpanel" id="gambit-panel" aria-labelledby={`tab-${selected}`}>
      {tab===2?<Practice lesson={lesson} solved={saved?.practice||{}} onSolved={(id,clean)=>update(lesson.id,c=>{c.practice[id]={solved:true,clean:clean||Boolean(c.practice[id]?.clean)};return c;})}/>:tab===3?<Quiz lesson={lesson} best={saved?.quiz?.best??null} onScore={value=>update(lesson.id,c=>{c.quiz={best:Math.max(value,c.quiz?.best||0),total:lesson.quiz.length};return c;})}/>:<>
        <div className="it-left">
          <LessonBoard fen={position.fen} flipped={flip} lastMove={position.move} demonstration={position.move} onMove={play} resetKey={line+':'+tab}/>
          <div className="it-tools lesson-transport">
            <div><i className={step%2?'black':''}/>{step%2?'Black':'White'} to move</div>
            <button aria-label="Flip board" onClick={()=>setFlip(!flip)}><ArrowDownUp size={16}/></button>
            <button aria-label="First position" aria-disabled={!step} onClick={()=>jump(0)}><ChevronFirst size={18}/></button>
            <button aria-label="Previous move" aria-disabled={!step} onClick={()=>jump(Math.max(0,step-1))}><ChevronLeft size={20}/></button>
            <span>{step} / {last}</span>
            <button aria-label="Next move" aria-disabled={reached} onClick={()=>jump(Math.min(last,step+1))}><ChevronRight size={20}/></button>
            <button aria-label="Last position" aria-disabled={reached} onClick={()=>jump(last)}><ChevronLast size={18}/></button>
          </div>
        </div>
        <section className="it-copy" key={selected+line}>
          <div className="st-picker"><select aria-label="Lesson map" value={tab===0?'':line} onChange={e=>e.target.value===''?select(0):select(1,Number(e.target.value))}>
            <option value="">The offer</option>{lesson.chapters.map((c,i)=><option key={c.id} value={i}>{c.title}</option>)}
          </select></div>
          {feedback&&<p className="it-notice" role="status">{feedback}</p>}
          {tab===0&&reached?<>
            <div className="it-kicker">{lesson.side==='w'?'White':'Black'} gambit · {notation(position.move)}</div>
            <h2>What’s the offer?</h2>
            <p>{lesson.idea[0]}</p>
            <h3>{step%2?'Black':'White'} to respond</h3>
            <div className="it-options">{replies.slice(0,2).map(({move,i})=>
              <button key={i} onClick={()=>select(1,i,setup+1)}><b>{notation(move)}</b><span>{lesson.chapters[i].title}</span><ArrowRight size={18}/></button>)}
            </div>
            {lesson.idea.length>1&&<details><summary>How the position develops</summary>{lesson.idea.slice(1).map(t=><p key={t}>{t}</p>)}</details>}
            <Tradeoffs lesson={lesson} evaluations={evaluations}/>
          </>:<>
            <div className="it-kicker">{tab===1?CHAPTER_KINDS[chapter.kind]:'Move order'}</div>
            <h2 className="lesson-line-title">{tab===1?chapter.title:'Build the position'}</h2>
            <p>{tab===1?chapter.summary:lesson.tagline}</p>
            <div className="lesson-note" aria-live="polite">{step?<><b>{notation(position.move)}</b>{note&&` · ${note}`}</>:'Starting position.'}</div>
            {reached?<><div className="lesson-verdict"><p>{chapter.verdict.text}</p><Evaluation evaluations={evaluations} id={chapter.id}/></div>
            <button className="it-next" onClick={()=>select(2)}>Practice on the board <ArrowRight size={18}/></button></>:<button className="it-next" onClick={()=>jump(step+1)}>Continue with {notation(next)} <ArrowRight size={18}/></button>}
            <button className="it-text" onClick={()=>select(0)}><ArrowLeft size={15}/> Back to the offer</button>
          </>}
          <div className="st-mobile-moves">{score}</div>
        </section>
      </>}
    </div>
  </div></article>;
}
