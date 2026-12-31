import { useEffect, useRef, useState } from 'react';
import { ArrowRight, ArrowUpRight, Bookmark, Check, ChevronLeft, ChevronRight, LayoutGrid, List, Search, Sparkles, Play, X, Shuffle } from 'lucide-react';
import { registerOfflineAssets } from '../../offline.js';
import Entry, { Diagram } from './Entry.jsx';
import { byId, GROUPS } from './model.js';
import { WORDS } from './words.js';
import { dailyWord, groupLabel, level, searchConcepts } from './browse.js';
import Practice from './Practice.jsx';
import './browse.css';

let prepared=false;
function prepareOnce() {
  if (prepared || !import.meta.env.PROD) return;
  prepared=true;
  if (window.requestIdleCallback) window.requestIdleCallback(registerOfflineAssets,{timeout:4000});
  else window.setTimeout(registerOfflineAssets,1200);
}
const path=w=>'/glossary/'+w.id;
const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
const ordered=items=>[...items].sort((a,b)=>a.name.localeCompare(b.name,'en'));
function useList(key) {
  const [ids,set]=useState(()=>{
    try {return JSON.parse(localStorage.getItem(key)||'[]').filter(id=>byId.has(id));} catch{return [];}
  });
  function toggle(id) {
    const next=ids.includes(id)?ids.filter(x=>x!==id):[...ids,id];
    set(next);
    try {localStorage.setItem(key,JSON.stringify(next));} catch { /* Session only */ }
  }
  return [ids,toggle];
}
function Feature({Link,go}) {
  const [word]=useState(()=>dailyWord(new Date()));
  const [run,replay]=useState(0);
  return <section className="gl-feature">
    <div className="gl-art" aria-hidden="true"><img src="/pieces/cburnett/bn.svg" alt=""/></div>
    <div className="gl-hero-board"><Diagram board={word.board} animate compact key={run}/></div>
    <div className="gl-copy">
      <div className="gl-kicker"><Sparkles size={16}/>Concept of the day</div>
      <h2>{word.name}</h2><p>{word.meaning}</p>
      <div className="gl-cta"><Link to={path(word)} go={go}>Explore concept <ArrowRight size={16}/></Link>
      <button onClick={()=>replay(run+1)}><Play size={15}/>Replay move</button></div>
    </div>
  </section>;
}
function MiniBoard({word}) {
  const holder=useRef(null);
  const [ready,setReady]=useState(()=>typeof IntersectionObserver==='undefined');
  useEffect(()=>{
    if (ready) return;
    const observer=new IntersectionObserver(([entry])=>{
      if(entry.isIntersecting) setReady(true);
    },{rootMargin:'220px 300px'});
    observer.observe(holder.current);
    return ()=>observer.disconnect();
  },[ready]);
  return <div className="gl-mini" ref={holder}>{ready&&<Diagram board={word.board} compact/>}</div>;
}
function Shelf({group,items,Link,go,show}) {
  const rail=useRef(null);
  function slide(dir){
    const el=rail.current;
    const max=el.scrollWidth-el.clientWidth;
    el.scrollLeft=dir>0&&el.scrollLeft>=max-2?0:dir<0&&el.scrollLeft<=2?max:el.scrollLeft+dir*(el.clientWidth+16);
  }
  return <section className="gl-shelf">
    <div className="gl-row"><h2>{groupLabel(group)} <small aria-hidden="true">{items.length}</small></h2>
      <button className="gl-all" onClick={show}>View all <ArrowRight size={15}/></button>
      {[-1,1].map(dir=><button className="gl-arrow" key={dir} aria-label={(dir<0?'Previous ':'Next ')+groupLabel(group)} onClick={()=>slide(dir)}>{dir<0?<ChevronLeft size={17}/>:<ChevronRight size={17}/>}</button>)}
    </div>
    <div className="gl-rail" ref={rail}>{items.map(w=><Link key={w.id} to={path(w)} go={go} aria-label={w.name} className="gl-card">
      <MiniBoard word={w}/>
      <strong>{w.name}<ArrowUpRight size={17}/></strong>
      <span className="gl-level">{level(w)}</span>
    </Link>)}</div>
  </section>;
}
function Directory({items,az,go,Link,saved,done,toggle}) {
  const [preview,peek]=useState(null);
  useEffect(()=>{
    if(!preview) return;
    const hide=()=>peek(null);
    const escape=e=>{if(e.key==='Escape') hide();};
    window.addEventListener('scroll',hide);
    window.addEventListener('keydown',escape);
    return ()=>{window.removeEventListener('scroll',hide);window.removeEventListener('keydown',escape);};
  },[preview]);
  function hover(e,w) {
    if(!matchMedia('(hover:hover) and (min-width: 800px)').matches) return;
    const box=e.currentTarget.getBoundingClientRect();
    peek({w,left:box.right+265<innerWidth?box.right+6:box.left-256,top:Math.max(8,Math.min(innerHeight-375,box.top-120))});
  }
  const sections=(az?alphabet:GROUPS).map(key=>[key,ordered(items.filter(w=>az?w.name[0].toUpperCase()===key:w.group===key))]);
  return <div className="gl-directory" onScrollCapture={()=>peek(null)}>
    {az&&<nav aria-label="Jump to letter" className="gl-letters">{sections.map(([key,list])=><button key={key} disabled={!list.length} onClick={()=>{const el=document.getElementById('letter-'+key);el.focus({preventScroll:true});el.scrollIntoView();}}>{key}</button>)}</nav>}
    {sections.map(([key,list])=>list.length>0&&<section key={key}>
      <h2 id={'letter-'+key} tabIndex={-1}>{groupLabel(key)} <small>{list.length}</small></h2>
      <div className="gl-list">{list.map(w=><div key={w.id}>
        <Link to={path(w)} go={go} aria-label={w.name} onMouseEnter={e=>hover(e,w)} onMouseLeave={()=>peek(null)} onFocus={e=>hover(e,w)} onBlur={()=>peek(null)}>
          {w.name}{done.includes(w.id)&&<Check size={15} aria-label="Learned"/>}
        </Link>
        <button aria-label={'Bookmark '+w.name} aria-pressed={saved.includes(w.id)} onClick={()=>toggle(w.id)}><Bookmark size={15} fill={saved.includes(w.id)?'currentColor':'none'}/></button>
      </div>)}</div>
    </section>)}
    {preview&&<aside aria-hidden="true" className="gl-preview" style={{left:preview.left,top:preview.top}}><Diagram board={preview.w.board} compact/><strong>{preview.w.name}</strong>{preview.w.meaning}</aside>}
  </div>;
}
function Compare({word}) {
  const [other,choose]=useState('');
  const [run,replay]=useState(0);
  const partner=byId.get(other);
  return <section className="gl-compare">
    <label>Compare {word.name} with
      <select value={other} onChange={e=>choose(e.target.value)}>
        <option value="">Choose a concept</option>
        {ordered(WORDS).filter(w=>w!==word).map(w=><option key={w.id} value={w.id}>{w.name}</option>)}
      </select>
    </label>
    {partner&&<><div>{[word,partner].map(w=><div key={w.id}><h2>{w.name}</h2><Diagram key={run} board={w.board} animate={!!w.board.move} compact/><p>{w.meaning}</p></div>)}</div>
    {word.board.move&&partner.board.move&&<footer className="gl-actions"><button onClick={()=>replay(run+1)}><Play size={15}/>Replay both moves</button></footer>}</>}
  </section>;
}

export default function WordsPage({id,go,Link}) {
  useEffect(prepareOnce,[]);
  const [view,setView]=useState('Explore'),[group,filter]=useState('All'),[query,search]=useState('');
  const [saved,toggle]=useList('linea.words.saved'),[done,learn]=useList('linea.words.learned');
  const heading=useRef(null),word=byId.get(id);
  const title=word?.name||(id?'Word not found':'Chess glossary');
  useEffect(()=>{
    document.title=title+' · Linea';
    heading.current?.focus({preventScroll:true});
  },[title]);
  const headingNode=<h1 ref={heading} tabIndex={-1}>{title}</h1>;
  if (id) return <article className="word-page word-detail" key={id}>
    <Link to="/glossary" go={go}><ChevronLeft size={16}/>Back to glossary</Link>
    {word&&<p className="eyebrow">{groupLabel(word.group)} · {level(word)}</p>}{headingNode}
    {word?<><Entry word={word} Heading="h2" example={word.board.move?<Practice word={word}/>:null}/>
      <div className="gl-actions"><button aria-pressed={saved.includes(id)} onClick={()=>toggle(id)}><Bookmark size={15}/>{saved.includes(id)?'Saved':'Bookmark'}</button>
      <button aria-pressed={done.includes(id)} onClick={()=>learn(id)}><Check size={16}/>{done.includes(id)?'Learned':'Mark as learned'}</button></div>
      <Compare word={word}/>
      <nav aria-label="Related words" className="word-related"><h2>Related words</h2>
      {word.related.map(key=><Link key={key} to={path(byId.get(key))} go={go}>{byId.get(key).name}</Link>)}</nav></>:<p>Try looking up the name in the list of chess words.</p>}
  </article>;
  const browsing=view==='Explore'&&!query.trim();
  const matches=searchConcepts(query).filter(w=>view!=='All concepts'||group==='All'||group===w.group||(group==='Saved'&&saved.includes(w.id))||(group==='Learned'&&done.includes(w.id)));
  function change(next,category='All') {
    setView(next);filter(category);window.scrollTo(0,0);
  }
  return <section className="word-page gl-home" aria-label="Chess glossary">
    <header className="gl-title">
      <div>
        <div className="gl-edition">Glossary <span>{WORDS.length} concepts</span></div>
        <h1 ref={heading} tabIndex={-1}>The language of <em>chess<svg viewBox="0 0 150 15" aria-hidden="true" preserveAspectRatio="none">
          <path fill="currentColor" d="M2 11Q58 -4 145 4Q152 6 146 7Q81 4 21 13Q-3 17 2 11Z"/>
        </svg></em>.</h1>
      </div>
      <button aria-label="Random concept" onClick={()=>go(path(WORDS[Math.floor(Math.random()*WORDS.length)]))}><Shuffle size={16}/>Random concept</button>
    </header>
    <div className="gl-tools">
      <div className="gl-tabs" role="group" aria-label="Glossary view">
        {['Explore','All concepts','A–Z'].map((name,i)=><button key={name} aria-pressed={view===name} onClick={()=>change(name)}>{[<LayoutGrid key="grid" size={16}/>,<List key="list" size={17}/>][i]}{name}</button>)}
      </div>
      <div className="gl-search"><Search size={18}/><input aria-label="Search concepts" type="search" value={query} placeholder="Search by name or idea" onChange={e=>{search(e.target.value);filter('All');window.scrollTo(0,0);}}/>
      {query&&<button aria-label="Clear search" onClick={()=>search('')}><X size={16}/></button>}</div>
    </div>
    {browsing?<><Feature Link={Link} go={go}/>
      {GROUPS.map(g=><Shelf key={g} group={g} items={WORDS.filter(w=>w.group===g)} go={go} Link={Link} show={()=>change('All concepts',g)}/>)}</>:<>
      {view==='All concepts'&&<div className="gl-filters">{['All',...GROUPS,'Saved','Learned'].map(g=><button key={g} aria-pressed={group===g} onClick={()=>filter(g)}>{groupLabel(g)}{g==='Saved'?' · '+saved.length:g==='Learned'?' · '+done.length:''}</button>)}</div>}
      <p role="status">{matches.length} {matches.length===1?'concept':'concepts'}{matches.length?'':query?' found. Try a shorter search.':group==='Saved'?' saved. Use the bookmark beside a concept to save it.':' learned. Open a concept and mark it as learned.'}</p>
      <Directory key={view+query+group} items={matches} az={view==='A–Z'} go={go} Link={Link} saved={saved} done={done} toggle={toggle}/>
    </>}
  </section>;
}
