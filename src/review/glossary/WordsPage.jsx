import { useEffect, useRef, useState } from 'react';
import { registerOfflineAssets } from '../../offline.js';
import Entry from './Entry.jsx';
import { byId, findWords, GROUPS } from './model.js';

// Learn has a separate entry point: a first visit directly to a word does
// not mount the review shell that normally prepares the offline manifest.
let prepared=false;
function prepareOnce() {
  if (prepared || !import.meta.env.PROD) return;
  prepared=true;
  if (window.requestIdleCallback) window.requestIdleCallback(registerOfflineAssets,{timeout:4000});
  else window.setTimeout(registerOfflineAssets,1200);
}

export default function WordsPage({id,go,Link}) {
  useEffect(prepareOnce,[]);
  const [query,setQuery]=useState(''),heading=useRef(null),word=byId.get(id);
  const title=word?.name || (id?'Word not found':'Chess words');
  useEffect(()=>{
    document.title=`${title} · Linea Learn`;
    heading.current?.focus({preventScroll:true});
  },[title]);
  const headingNode=<h1 ref={heading} tabIndex={-1}>{title}</h1>;
  const link=w=><Link key={w.id} to={`/learn/words/${w.id}`} go={go}>{w.name}</Link>;
  if (id) return <article className="word-page word-detail">
    <Link to="/learn/words" go={go}>All chess words</Link>
    {word&&<p className="eyebrow">{word.group}</p>}{headingNode}
    {word?<><Entry word={word} Heading="h2" /><nav aria-label="Related words" className="word-related"><h2>Related words</h2>
      {word.related.map(key=>link(byId.get(key)))}</nav></>:<p>Try looking up the name in the list of chess words.</p>}
  </article>;
  const matches=findWords(query);
  return <section className="word-page" aria-label="Chess words">
    {headingNode}
    <label htmlFor="word-search">Search by name or another way to say it</label>
    <input id="word-search" className="text-input" type="search" placeholder="Try pin, pinned or fork" value={query} onChange={e=>setQuery(e.target.value)} />
    <p role="status">{matches.length===1?'1 word':`${matches.length} words`}{!matches.length?' found. Try a shorter search.':''}</p>
    <div className="word-index">{GROUPS.map(group=>{
      const items=matches.filter(w=>w.group===group).sort((a,b)=>a.name.localeCompare(b.name,'en'));
      return items.length>0&&<section key={group} aria-labelledby={'words-'+group}>
        <h2 id={'words-'+group}>{group}</h2><ul>{items.map(w=><li key={w.id}>{link(w)}</li>)}</ul>
      </section>;
    })}</div>
  </section>;
}
