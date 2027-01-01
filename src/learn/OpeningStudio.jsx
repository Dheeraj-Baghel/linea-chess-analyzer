import { useMemo, useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, ArrowDownUp, ChevronLeft, ChevronRight, RotateCcw, Check } from 'lucide-react';
import { LessonBoard, Practice, Quiz } from './Learn.jsx';
import { chapterMoves, chapterNote, lessonProgress, replay } from './lessonModel.js';
import { openingLesson } from './openingLesson.js';
import { buildStrategy } from './openingStrategy.js';
import { moveKeyTarget } from '../moveKeys.js';
import data from './openingStudies.json?raw';
import OpeningScene from './OpeningScene.jsx';
import './italian.css';
import './studio.css';

const studies=JSON.parse(data);
const sections=[['idea','The big idea'],['line','Move by move'],['plan','Compare plans'],['trap','Play the trap'],['defend','Avoid the trap']];
const tabs=[['idea','Learn'],['line','Explore lines'],['practice','Practice'],['quiz','Quiz']];
const highlights={e4:'d5',d4:'e5','e4 e5':'d4','e4 c5':'d4','d4 d5':'e4','e4 e5 Nf3':'e5','e4 e5 Nf3 Nc6':'e5','e4 e5 Nf3 Nc6 Bb5':'c6','d4 d5 c4':'d5','e4 d5':'e4',c4:'d5',Nf3:'e5'};

export default function OpeningStudio({entry,book,progress,update,Link,base,go}){
  const lesson=useMemo(()=>{
    const l=openingLesson(entry,book);
    const strategy=buildStrategy(l,studies[entry.moves.join(' ')]);
    return {...l,strategy,chapters:[...l.chapters,...strategy.chapters],practice:[...l.practice,...strategy.practice]};
  },[entry,book]);
  const saved=progress.lessons[lesson.id];
  const percent=lessonProgress(lesson,progress).percent;
  const [section,setSection]=useState('idea');
  const [step,setStep]=useState(lesson.setup.length);
  const [flip,setFlip]=useState(false);
  const [notice,setNotice]=useState('');
  const idea=section==='idea',practice=section==='practice',quiz=section==='quiz';
  const reading=!practice&&!quiz;
  const chapter=lesson.chapters.find(c=>c.id===section)||lesson.chapters[0];
  const sans=useMemo(()=>idea?lesson.setup:chapterMoves(chapter),[chapter,lesson,idea]);
  const positions=useMemo(()=>replay(sans),[sans]);
  const last=sans.length, atEnd=step===last;
  const {move,fen}=positions[step];
  const named=idea&&atEnd;
  const focus=named&&highlights[lesson.setup.join(' ')];
  const sameLine=sans.slice(0,step).every((san,i)=>lesson.chapters[0].moves[i]?.[0]===san);
  const note=step?chapterNote(chapter,step-1)||(sameLine?chapterNote(lesson.chapters[0],step-1):''):'';
  const [name,variation]=lesson.name.split(/: (.*)/);
  const routes=lesson.branches;
  const tab=reading&&!idea?'line':section;
  const select=key=>{
    setNotice('');setSection(key);setFlip(false);
    setStep(key==='idea'?lesson.setup.length:lesson.chapters.find(c=>c.id===key)?.start||0);
  };
  const jump=i=>{setNotice('');setStep(i);};
  useEffect(()=>{
    if(reading&&!idea&&atEnd&&!saved?.chapters?.[section])update(lesson.id,current=>{current.chapters[section]=true;return current;});
  },[reading,idea,atEnd,saved,section,update,lesson.id]);
  useEffect(()=>{
    if(!reading)return;
    function key(e){const to=moveKeyTarget(e,step,last);if(to!==null){e.preventDefault();jump(to);}}
    window.addEventListener('keydown',key);return ()=>window.removeEventListener('keydown',key);
  },[step,last,reading]);
  const play=(from,to)=>{
    const next=positions[step+1]?.move;
    if(next?.from===from&&next.to===to){jump(step+1);return;}
    if(named){for(const route of routes){const reply=replay(route.moves)[step+1].move;
      if(reply.from===from&&reply.to===to){go(base+'/'+route.id);return;}}}
    setNotice(next?`That move is outside this line. Try ${next.san}.`:'That move is outside the examples in this lesson.');
  };
  const label=sections.find(([id])=>id===section)?.[1];
  const moveLabel=move?`${move.number}${move.color==='b'?'…':'. '}${move.san}`:'Starting position';
  const turns=<div className="it-score">{sans.map((san,i)=><button key={i} aria-current={step===i+1?'step':undefined} onClick={()=>jump(i+1)}>{i%2===0&&<small>{1+i/2}.</small>}{san}</button>)}</div>;
  const plans=lesson.strategy.plans;
  const sequence=sections.map(([key])=>key);
  const nextSection=sequence[sequence.indexOf(section)+1]||'practice';
  return <article className="italian studio"><div className="it-grid">
    <aside className="it-map">
      <div className="it-crumb"><Link to={base} go={go}><ArrowLeft size={16}/> All openings</Link><span>/</span> {entry.eco}</div>
      <h1 className={name.length>16?'long':''}>{name}<span>.</span></h1>
      {variation&&<div className="st-variation">{variation}</div>}
      <OpeningScene id={entry.id} name={lesson.name}/>
      <div className="it-label">Lesson map <span>{percent}%</span></div>
      <div className="it-list">{sections.map(([key,title],i)=><button key={key} aria-current={key===section?'step':undefined} onClick={()=>select(key)}><i>0{i+1}</i>{title}{saved?.chapters?.[key]&&<Check size={15}/>}</button>)}</div>
      {reading&&<div className="it-record"><div className="it-label">Moves</div>{turns}</div>}
    </aside>
    <nav aria-label="Lesson sections">{tabs.map(([key,title])=><button key={key} aria-pressed={tab===key} onClick={()=>select(key)}>{title}</button>)}</nav>
    {practice?<Practice lesson={lesson} solved={saved?.practice||{}} onSolved={(id,clean)=>update(lesson.id,c=>{c.practice[id]={solved:true,clean:clean||Boolean(c.practice[id]?.clean)};return c;})}/>:quiz?<Quiz lesson={lesson} best={saved?.quiz?.best??null} onScore={score=>update(lesson.id,c=>{c.quiz={best:Math.max(score,c.quiz?.best||0),total:lesson.quiz.length};return c;})}/>:<>
      <div className="it-left">
        <LessonBoard fen={fen} flipped={flip} onMove={play} resetKey={section} demonstration={focus?{from:move.to,to:focus,san:'Key square'}:move} marks={focus?[{square:focus,tone:'key',label:'Key square'}]:[]}/>
        <div className="it-tools"><span><i className={step%2?'black':''}/>{step%2?'Black':'White'} to move</span>
          <button title="Flip board" onClick={()=>setFlip(!flip)}><ArrowDownUp size={17}/></button><button title="First position" onClick={()=>jump(0)}><RotateCcw size={17}/></button>
          <button title="Previous move" disabled={!step} onClick={()=>jump(step-1)}><ChevronLeft/></button><button title="Next move" disabled={atEnd} onClick={()=>jump(step+1)}><ChevronRight/></button>
        </div>
      </div>
      <section className="it-copy" key={section}>
        <div className="st-picker"><select aria-label="Lesson map" value={section} onChange={e=>select(e.target.value)}>{sections.map(([key,title])=><option value={key} key={key}>{title}</option>)}</select></div>
        <div className="it-kicker">{section==='trap'?chapter.title:label}</div>
        {notice&&<div role="status" className="it-notice">{notice}</div>}
        {named?<>
          <h2>{focus?`Why ${move.san}?`:variation||'What’s the plan?'}</h2>
          <p>{lesson.focus===step?lesson.idea:note}</p>
          {plans[step%2].theme&&<p>{plans[step%2].theme}</p>}
          <h3>Where next?</h3>
          <div className="it-options">{[['line','Study the line','See how the position develops'],['plan','Compare plans','Look at both sides of the board']].map(([key,title,desc])=><button key={key} onClick={()=>select(key)}><span>{title}<small>{desc}</small></span><ArrowRight size={18}/></button>)}</div>
          {routes.length>0&&<details><summary>Explore continuations</summary>{routes.map(r=><Link key={r.id} to={base+'/'+r.id} go={go}><b>{r.moves[step]}</b> {r.name}</Link>)}</details>}
        </>:<>
          <h2>{moveLabel}</h2><p aria-live="polite">{note||(!step?'Play the first move to begin.':chapter.summary)}</p>
          {!idea&&step===(chapter.start||0)&&step>0&&note&&<p>{chapter.summary}</p>}
          {atEnd&&!idea&&<p>{chapter.verdict.text}</p>}
          <button className="it-next" onClick={()=>atEnd?select(nextSection):jump(step+1)}>{atEnd?(nextSection==='practice'?'Practice on the board':sections.find(([k])=>k===nextSection)[1]):`Continue with ${sans[step]}`}<ArrowRight size={18}/></button>
          {section==='plan'&&plans.map(plan=><details key={plan.title}><summary>{plan.title}’s plan</summary>{plan.theme&&<p>{plan.theme}</p>}{plan.ideas.map(t=><p key={t}>{t}</p>)}</details>)}
          {!idea&&section!=='line'&&<small>Stockfish 19 Lite · Depth 12 · One possible line</small>}
        </>}
        <div className="st-mobile-moves">{turns}</div>
      </section>
    </>}
  </div></article>;
}
