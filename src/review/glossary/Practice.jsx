import { useState } from 'react';
import { Chess } from 'chess.js';
import { Play, RotateCcw, Lightbulb } from 'lucide-react';
import { Diagram } from './Entry.jsx';

export default function Practice({word}) {
  const {board}=word;
  const [mode,setMode]=useState('example');
  const [selected,select]=useState('');
  const [message,say]=useState('');
  const [promotion,promote]=useState(false);
  const game=new Chess(board.fen);
  const side=game.turn()==='w'?'White':'Black';
  const before=mode==='try'||mode==='start';
  function reset(next) {
    setMode(next);select('');say('');promote(false);
  }
  function attempt(uci) {
    if(uci===board.move) {reset('solved');return;}
    select('');promote(false);
    say('Try another move to match this example.');
  }
  function pick(square) {
    const p=game.get(square);
    if(p?.color===game.turn()) {
      select(square===selected?'':square);say('');return;
    }
    if(!selected) {say('Choose a '+side.toLowerCase()+' piece first.');return;}
    const legal=game.moves({square:selected,verbose:true}).find(m=>m.to===square);
    if(!legal) {say('That move is illegal. Choose another square.');return;}
    if(legal.promotion) {promote(square);return;}
    attempt(selected+square);
  }
  const demo=new Chess(board.fen).move(board.move);
  return <div className="gl-practice">
    <div className="gl-interactive">
      <Diagram key={mode} board={board} before={before} selected={selected} animate={mode==='solved'||mode==='play'} compact />
      {mode==='try'&&!promotion&&<div className="gl-squares">{game.board().flat().map((p,i)=>{
        const sq='abcdefgh'[i%8]+(8-Math.floor(i/8));
        return <button type="button" key={sq} aria-label={sq+(p?' '+(p.color==='w'?'white ':'black ')+({k:'king',q:'queen',n:'knight',r:'rook',b:'bishop',p:'pawn'})[p.type]:'')} onClick={()=>pick(sq)} />;
      })}</div>}
    </div>
    <p role="status">{before?(message||side+' to move. '+(mode==='try'?(selected?'Choose a destination.':'Select a piece, then its destination.'):'Play the example to see the idea.')):(mode==='solved'?'Correct! ':'')+demo.san+' · '+board.caption}</p>
    {promotion?<div className="gl-actions">{Object.entries({q:'Queen',r:'Rook',b:'Bishop',n:'Knight'}).map(([piece,name])=><button key={piece} onClick={()=>attempt(selected+promotion+piece)}>{name}</button>)}<button onClick={()=>reset('try')}>Cancel</button></div>:
    <div className="gl-actions">
      {before?<button onClick={()=>reset('play')}><Play size={15}/>{mode==='try'?'Solution':'Play move'}</button>:<button onClick={()=>reset('start')}><RotateCcw size={15}/>Before</button>}
      {mode==='try'?<><button onClick={()=>{select(board.move.slice(0,2));say('Move the highlighted piece.');}}><Lightbulb size={15}/>Hint</button><button onClick={()=>reset('try')}>Reset</button></>:<button onClick={()=>reset('try')}>Try it yourself</button>}
    </div>}
  </div>;
}
