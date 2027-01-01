import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight, Search, Shuffle, X, List } from 'lucide-react';
import { lessonProgress, moveText, replay } from './lessonModel.js';
import { LessonBoard } from './Learn.jsx';
import { loadLesson } from './gambits/registry.js';
import catalogue from './gambits/catalogue.json';
import OpeningScene from './OpeningScene.jsx';
import './italian.css';
import './gambitLibrary.css';

const plain = text => text.toLowerCase().replace(/['’]/g, '').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const gambits = new Map(catalogue.entries.map(entry => [entry.id, entry]));
const features = [
  ['kings-gambit', 'e5', [
    'White occupies the center and clears a diagonal for the bishop on f1.',
    'Black controls d4 with the e5 pawn. White can attack that pawn immediately.',
    'White offers the f-pawn to pull Black away from the center. After exf4, Nf3 stops a queen check on h4.',
  ]],
  ['budapest-gambit', 'd4', [
    'White takes space on d4 and controls e5.',
    'Black develops a knight and makes it harder for White to play e4.',
    'White controls d5 with a second pawn, but the c-pawn no longer has the option of supporting d4 from c3.',
    'Black offers the e-pawn to break up White’s center. After dxe5, Ng4 attacks the pawn immediately.',
  ]],
  ['danish-gambit', 'd4', [
    'White opens lines for the queen and the light-squared bishop.',
    'Black meets White in the center and puts d4 under attack.',
    'White pushes d4 anyway, inviting Black to open the center.',
    'Black takes on d4. Recapturing with the queen would let Black develop with Nc6 and attack her.',
    'White offers another pawn. After dxc3, White can regain a pawn with Nxc3 or offer one more with Bc4.',
  ]],
].map(([id, target, notes]) => ({ item: gambits.get(id), target, notes }));

const picks = [
  ['evans-gambit', 'Lure the bishop to b4, then play c3 to chase it and prepare d4.'],
  ['budapest-gambit', 'Give up the e-pawn to draw White’s d-pawn away from the center.'],
  ['danish-gambit', 'Trade pawns for open diagonals and fast development.'],
  ['kings-gambit', 'Challenge e5 with the f-pawn at the cost of king safety.'],
  ['benko-gambit', 'Open the a- and b-files for long-term pressure on the queenside.'],
  ['queens-gambit', 'Tempt Black to give up a central pawn for a flank pawn.'],
  ['smith-morra-gambit', 'After cxd4, offer c3 to open files for the rooks.'],
  ['stafford-gambit', 'Invite a knight trade on c6 to free both bishops and target f2.'],
  ['scotch-gambit', 'Develop the bishop toward f7 before taking back the pawn on d4.'],
].map(([id, idea]) => ({ item: gambits.get(id), idea }));

const featured = ['kings','queens','evans','budapest','danish','benko','smith-morra','stafford','scotch'].map(key=>gambits.get(key+'-gambit'));
const percent=(item,progress)=>lessonProgress(item.summary,progress,item.id).percent;
const sideName=item=>item.side==='w'?'White':'Black';
const url=item=>'/gambits/'+item.id;

function Preview({item,progress,Link,go,cycle}) {
  const last=item.moves.length;
  const [ply,setPly]=useState(last);
  const [copy,setCopy]=useState('');
  const positions=useMemo(()=>replay(item.moves),[item]);
  const {fen,move}=positions[ply];
  const feature=features.find(f=>f.item===item);
  const intro=picks.find(p=>p.item===item)?.idea;
  const done=percent(item,progress);
  useEffect(()=>{
    if(intro)return;
    let active=true;
    loadLesson(item.id).then(result=>{if(active)setCopy(result.lesson.tagline);}).catch(()=>{});
    return ()=>{active=false;};
  },[item,intro]);
  const diagram=ply===last&&feature?{from:move.to,to:feature.target,san:'Key square'}:move;
  const text=feature?.notes[ply-1]||(ply===last?intro||copy:`${move.color==='w'?'White':'Black'} plays ${move.san}. Next comes ${item.moves[ply]}.`);
  return <>
    <div className="it-left">
      <LessonBoard fen={fen} flipped={item.side==='b'} demonstration={diagram} marks={feature&&ply===last?[{square:feature.target,tone:'key',label:'Target'}]:[]} lastMove={move}
        onMove={(from,to)=>{const next=positions[ply+1]?.move;if(next?.from===from&&next.to===to)setPly(ply+1);else setPly(last);}}/>
      <div className="it-tools"><span><i className={ply%2?'black':''}/>{ply%2?'Black':'White'} to move</span>
        <button aria-label="Previous move" disabled={ply===1} onClick={()=>setPly(ply-1)}><ChevronLeft/></button>
        <small>{ply} / {last}</small>
        <button aria-label="Next move" disabled={ply===last} onClick={()=>setPly(ply+1)}><ChevronRight/></button>
      </div>
    </div>
    <section className="it-side gb-preview" aria-label="Gambit preview">
      <div className="gb-nav"><div className="it-kicker">{item.eco} · {sideName(item)} gambit</div>
        <button aria-label="Previous gambit" onClick={()=>cycle(-1)}><ChevronLeft size={20}/></button>
        <button aria-label="Next gambit" onClick={()=>cycle(1)}><ChevronRight size={20}/></button>
      </div>
      <div className="it-copy">
        <OpeningScene name={item.name+' '+item.parent} id={item.id}/>
        <h2>{item.name}</h2>
        <div className="it-score" role="group" aria-label="Preview each move">{item.moves.map((san,i)=><button key={i} onClick={()=>setPly(i+1)} aria-current={ply===i+1?'step':undefined}>{i%2===0&&<small>{1+i/2}.</small>}{san}</button>)}</div>
        <p aria-live="polite">{text||item.parent}</p>
        <Link to={url(item)} go={go} className="gb-study">{done===100?'Review lesson':done?'Continue lesson':'Study the gambit'} <ArrowRight size={19}/></Link>
        <div className="gb-info">{item.summary.chapters.length} lines · {item.summary.practice.length} exercises · {done?`${done}% done`:'Quiz'}</div>
      </div>
    </section>
  </>;
}
export default function GambitLibrary({Link,go,progress,filters,setFilters}) {
  const {query,side,limit,selected}=filters;
  const active=query.trim()&&side==='explore'?'all':side;
  const [browse,setBrowse]=useState(false);
  const list=useRef(null);
  const rows=useMemo(()=>{
    if(active==='explore')return featured;
    const words=plain(query).split(/\s+/).filter(Boolean);
    return catalogue.entries.filter(e=>{
      if(active!=='all'&&active!==e.side)return false;
      const search=plain(`${e.name} ${e.parent} ${e.eco} ${e.moves.join(' ')} ${moveText(e.moves)}`);
      return words.every(w=>search.includes(w));
    });
  },[active,query]);
  const index=Math.max(0,rows.findIndex(e=>e.id===selected));
  const current=rows[index]||featured[0];
  const change=patch=>setFilters({...filters,selected:null,limit:20,...patch});
  function choose(item){setFilters({...filters,selected:item.id,limit:Math.max(limit,rows.indexOf(item)+1)});setBrowse(false);}
  function cycle(delta){if(rows.length)choose(rows[(index+delta+rows.length)%rows.length]);}
  function random(){const pool=rows.length>1&&active!=='explore'?rows:catalogue.entries;
    const choices=pool.filter(e=>e!==current),item=choices[Math.floor(Math.random()*choices.length)];
    if(pool===rows)choose(item);else {change({side:'all',query:'',selected:item.id,limit:catalogue.entries.indexOf(item)+1});setBrowse(false);}}
  useEffect(()=>{
    const el=list.current,button=el.querySelector('[aria-current]');
    if(!button)return;
    const box=el.getBoundingClientRect(),row=button.getBoundingClientRect();
    if(row.top<box.top||row.bottom>box.bottom)el.scrollTop+=row.top-box.top;
  },[current,browse]);
  return <article className={'italian gb'+(browse?' gb-open':'')}><div className="it-grid">
    <aside className="it-map gb-index">
      <div className="gb-head"><h1>Gambits<span>.</span></h1><button aria-label="Random gambit" title="Random gambit" onClick={random}><Shuffle size={19}/></button>
        <button className="gb-toggle" aria-expanded={browse} onClick={()=>setBrowse(!browse)}>{browse?<X size={18}/>:<List size={18}/>}{browse?'Close':'Browse'}</button>
      </div>
      <div className="gb-search"><Search size={17}/><input type="search" value={query} aria-label="Search gambits by name, opening, code or moves" placeholder="Name, ECO or moves" onChange={e=>change({query:e.target.value})}/>{query&&<button aria-label="Clear search" onClick={()=>change({query:''})}><X size={16}/></button>}</div>
      <div className="gb-filters" role="group" aria-label="Side offering the gambit">{[['explore','Explore'],['all','All'],['w','White'],['b','Black']].map(([key,label])=><button key={key} aria-pressed={active===key} onClick={()=>change({side:key,query:key==='explore'?'':query})}>{label}</button>)}</div>
      <div className="gb-count" role="status">{active==='explore'?'9 picks · 200 gambits':`${rows.length} of 200 gambits`}</div>
      <div className="gb-list" ref={list}>
        {rows.slice(0,limit).map(item=>{const done=percent(item,progress);return <div className="gb-row" key={item.id}>
          <button aria-current={current===item?'true':undefined} onClick={()=>choose(item)}><i className={item.side}/><span>{item.name}<small>{item.eco} · {sideName(item)}{done?` · ${done}% done`:''}</small></span></button>
          <Link go={go} to={url(item)} aria-label={`Study ${item.name}`} title="Open lesson"><ArrowRight size={16}/></Link>
        </div>})}
        {!rows.length&&<p>No matches. Try another side, name or move order.</p>}
        {limit<rows.length&&<button className="it-text" onClick={()=>setFilters({...filters,limit:limit+20})}>Show more gambits</button>}
      </div>
    </aside>
    <Preview key={current.id} {...{item:current,progress,Link,go,cycle}}/>
  </div></article>;
}
