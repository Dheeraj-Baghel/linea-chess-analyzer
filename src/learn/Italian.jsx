import { useState, useRef, useEffect } from 'react';
import { Chess } from 'chess.js';
import { ArrowLeft, ArrowRight, ArrowDownUp, ChevronLeft, ChevronRight, Lightbulb, RotateCcw, Check, BookOpen, Waypoints, Target } from 'lucide-react';
import { LessonBoard } from './Learn.jsx';
import { positions as nodes, drills } from './italian.js';
import './italian.css';
import Florence from './Florence.jsx';
const chapters = [
  ['start','First moves'],['idea','The big idea'],['piano','Fight for the center'],
  ['quiet','The quiet Italian'],['knights','Two Knights Defense'],['attack','Knight Attack'],['risk','Fried Liver Attack']
];

const tabs = [['Learn',BookOpen],['Explore lines',Waypoints],['Practice',Target]];
const routes = [ ['piano','Giuoco Piano','4.c3 · Fight for the center'], ['quiet','Giuoco Pianissimo','4.d3 · Improve your pieces'], ['knights','Two Knights Defense','3…Nf6 · Meet the threat'], ['take','Knight Attack','5.exd5 · Find Black’s defense'], ['risk','Fried Liver Attack','5…Nxd5 · Draw the king out'] ];
const moveName = n => `${Math.ceil((n.path.length-1)/2)}${n.path.length%2?'…':'. '}${n.san}`;
const family = n => n.path.includes('risk')?'Fried Liver Attack':n.path.includes('attack')?'Knight Attack':n.path.includes('knights')?'Two Knights Defense':n.path.includes('quiet')?'Giuoco Pianissimo':n.path.includes('piano')?'Giuoco Piano':'The opening moves';
function Options({items, choose}) {
  return <div className="it-options">{items.map(([id,title,sub])=><button key={id} onClick={()=>choose(id)}><b>{moveName(nodes[id])}</b><span>{title}<small>{sub}</small></span><ArrowRight size={19}/></button>)}</div>;
}
export default function Italian({Link,base,go}) {
  const [mode,setMode]=useState(0), [id,setId]=useState('idea'), [flip,setFlip]=useState(false);
  const [index,setIndex]=useState(0),[hint,setHint]=useState(0),[message,setMessage]=useState('');
  const [solved,setSolved]=useState(false), [done,setDone]=useState(false);
  const stage=useRef(null);
  const [before,question,answer,clue]=drills[index];
  const practice=mode===2, explore=mode===1;
  const n=nodes[practice?(solved?answer:before):explore?'idea':id];
  const black=n.fen.split(' ')[1]==='b';
  const children=n.children.map(k=>nodes[k]);
  const single=children.length===1?children[0]:null;
  const target = new Chess(nodes[before].fen).move(nodes[answer].san);
  const answerArrow = target.from + target.to;
  const arrow=explore||(practice&&done)?'':practice&&!solved?(hint===2?answerArrow:''):n.arrow;
  const focusBoard=()=>{if(stage.current.getBoundingClientRect().top<0) stage.current.scrollIntoView({block:'start'});};
  function visit(key){setId(key);setMode(0);setMessage('');focusBoard();}
  function tab(i){setMode(i);setMessage('');setFlip(false);if(i===0)setId('idea');}
  function drill(i){setIndex(i);setHint(0);setSolved(false);setDone(false);setMessage('');setFlip(false);setMode(2);focusBoard();}
  function play(from,to){
    if(practice&&(done||solved))return;
    const move=new Chess(n.fen).move({from,to});
    const next=children.find(c=>c.san===move.san);
    if(practice){
      if(move.san===nodes[answer].san){setSolved(true);setMessage('');}
      else setMessage(`${move.san} is legal. ${next?.choice?`That’s another plan: ${next.choice.toLowerCase()}. `:''}For this challenge, ${clue[0].toLowerCase()+clue.slice(1)}`);
    }else if(next)visit(next.id);
    else setMessage(`${move.san} is legal, but outside this lesson. ${children.length?'Try '+children.map(c=>c.san).join(' or ')+'.':'Choose another line to continue.'}`);
  }
  useEffect(()=>{
    function key(e){if(mode!==0||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return;
      if(e.key==='ArrowLeft'&&n.parent){e.preventDefault();visit(n.parent);}
      if(e.key==='ArrowRight'&&single){e.preventDefault();visit(single.id);}}
    window.addEventListener('keydown',key);return ()=>window.removeEventListener('keydown',key);
  });
  const choices=children.map(c=>[c.id,c.choice,c.subtitle]);
  const reverse=practice&&before==='attack'?!flip:flip;
  const current=chapters.filter(([key])=>n.path.includes(key)).at(-1)[0];
  const score=<div className="it-score">{n.path.slice(1).map((key,i)=><button key={key} aria-current={key===n.id?'step':undefined} onClick={()=>visit(key)}>{i%2===0&&<small>{1+i/2}.</small>}{nodes[key].san}</button>)}</div>;
  return <article className="italian">
    <div className="it-grid" ref={stage}>
      <aside className="it-map">
        <div className="it-crumb"><Link to={base} go={go}><ArrowLeft size={16}/> All openings</Link><span>/</span> C50</div>
        <h1>Italian Game<span>.</span></h1>
        <Florence/>
        <div className="it-label">Lesson map</div>
        <div className="it-list">{chapters.map(([key,title],i)=><button key={key} aria-current={!mode&&key===current?'step':undefined} onClick={()=>visit(key)}><i>0{i+1}</i>{title}{!mode&&current===key&&<ChevronRight size={16}/>}</button>)}</div>
        {!practice&&n.path.length>1&&<div className="it-record"><div className="it-label">Moves</div>{score}</div>}
      </aside>
      <div className="it-left">
        <LessonBoard fen={n.fen} flipped={reverse} onMove={play} resetKey={mode+':'+index} marks={arrow?[{square:arrow.slice(2),tone:'key',label:'Key square'}]:[]} demonstration={arrow?{from:arrow.slice(0,2),to:arrow.slice(2),san:'Lesson focus'}:null}/>
        <div className="it-tools"><span><i className={black?'black':''}/>{black?'Black':'White'} to move</span>
          <button title="Flip board" aria-label="Flip board" onClick={()=>setFlip(!flip)}><ArrowDownUp size={16}/></button>
          {!mode&&<><button aria-label="Replay from start" title="Replay from start" onClick={()=>visit('start')}><RotateCcw size={17}/></button><button aria-label="Previous move" disabled={!n.parent} onClick={()=>visit(n.parent)}><ChevronLeft/></button><button aria-label="Next move" disabled={!single} onClick={()=>visit(single.id)}><ChevronRight/></button></>}
        </div>

      </div>
      <div className="it-side">
      <nav aria-label="Italian Game">{tabs.map(([label,Icon],i)=><button key={label} aria-pressed={mode===i} onClick={()=>tab(i)}><Icon size={17}/>{label}</button>)}</nav>
      <section className="it-copy" key={n.id+':'+mode+':'+done} aria-live="polite">
        {message&&<div className="it-notice">{message}</div>}
        {explore?<><div className="it-kicker">Variation guide</div><h2>Choose a line</h2><p>Pick a turning point to play through it.</p><Options items={routes} choose={visit}/></>:practice?<>
          <div className="it-kicker">{done?'Practice complete':`Challenge 0${index+1} / 0${drills.length}`}</div>
          <div className="it-bars">{drills.map((d,i)=><i key={d[0]} className={i<index||i===index&&solved?'filled':''}/>)}</div>
          {done?<><h2>Five ideas to take into your next game.</h2><p>Point the bishop at f7. Prepare a pawn break with c3. Protect e4 with d3 when you want a quiet game.</p><p>From Black’s side, look for …d5 to interrupt the attack. If the king comes out, search for a check that creates a second threat.</p><button className="it-next" onClick={()=>drill(0)}>Practice again <RotateCcw size={18}/></button></>:solved?<><h2><Check/> {moveName(n)} · Well played</h2><p>{n.text}</p><button className="it-next" onClick={()=>index===drills.length-1?setDone(true):drill(index+1)}>{index===drills.length-1?'Finish practice':'Next challenge'} <ArrowRight size={18}/></button></>:<><h2>{black?'Black':'White'} to play</h2><p>{question}</p><p className="it-muted">Play your move on the board.</p>{hint>0&&<div className="it-notice">{hint===1?clue:`Try ${nodes[answer].san}. Follow the arrow on the board.`}</div>}<button className="it-text" onClick={()=>setHint((hint+1)%3)}><Lightbulb size={18}/>{['Give me a hint','Show the move','Hide hint'][hint]}</button></>}
        </>:<>
          <div className="it-kicker">{id==='idea'?'The big idea':family(n)}</div>
          <h2>{n.title}</h2>{n.text.split('\n').map(t=><p key={t}>{t.split(/\b([a-h][1-8])\b/g).map((s,i)=>i%2?<strong key={i}>{s}</strong>:s)}</p>)}
          {children.length>1?<><h3>{black?'How will Black respond?':'Choose your plan'}</h3><Options items={choices} choose={visit}/></>:single?<button className="it-next" onClick={()=>visit(single.id)}>Continue with {moveName(single)} <ArrowRight size={19}/></button>:<button className="it-next" onClick={()=>drill(0)}>Practice five ideas <Target size={18}/></button>}
          <button className="it-text it-back" onClick={()=>visit(id==='idea'?'start':'idea')}>{id==='idea'?<><RotateCcw size={16}/> Learn from move one</>:<><ArrowLeft size={16}/> Back to the Italian position</>}</button>
        </>}
      </section>
      </div>
    </div>
  </article>;
}
