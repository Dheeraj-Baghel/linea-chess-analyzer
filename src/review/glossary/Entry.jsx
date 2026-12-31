import { Chess } from 'chess.js';
import './glossary.css';

const center=q=>[(q.charCodeAt(0)-97)*40+20,(8-Number(q[1]))*40+20];
const ink={danger:'var(--coach-danger)',good:'var(--coach-good)',active:'var(--coach-active)',key:'var(--coach-key)',gift:'var(--coach-gift)'};

// An illustration, not a second game: no controls, workers, annotations or
// board context. A white edge keeps the coloured strokes clear on dark tiles.
export function Diagram({board,before=false,animate=false,compact=false,selected}) {
  const game=new Chess(board.fen), move=!before&&board.move&&game.move(board.move);
  return <figure className="word-board">
    <svg viewBox="0 0 320 320" role="img" aria-label={`${before?'Starting position.':board.caption} ${game.turn()==='w'?'White':'Black'} to move.`} focusable="false">
      {Array.from({length:64},(_,i)=><rect key={i} x={i%8*40} y={Math.floor(i/8)*40} width="40" height="40"
        fill={(i%8+Math.floor(i/8))%2?'var(--board-dark)':'var(--board-light)'} />)}
      {move&&[move.from,move.to].map(s=>{const [x,y]=center(s);return <rect key={s} x={x-20} y={y-20} width="40" height="40" fill="var(--coach-key)" opacity=".27" />;})}
      {selected&&<circle cx={center(selected)[0]} cy={center(selected)[1]} r="18" fill="var(--coach-key)" />}
      {!before&&<g className={animate?'gl-ink':undefined}>
      {board.marks.map(({square,tone})=>{const [x,y]=center(square);return <g key={square}>
        {[4,2.5].map((width,i)=><rect key={i} x={x-17.5} y={y-17.5} width="35" height="35" rx={tone==='active'?17:5}
          fill="none" strokeWidth={width} stroke={i?ink[tone]:tone==='key'?'black':'white'} />)}
      </g>;})}
      {board.arrows.map(({from,to,tone,type})=>{
        const [x,y]=center(from),[a,b]=center(to),angle=Math.atan2(b-y,a-x)*180/Math.PI,end=Math.hypot(b-y,a-x)-12;
        const arrow=type==='move';
        return <g key={from+to} transform={`translate(${x} ${y}) rotate(${angle})`} fill="none" strokeLinecap="round" strokeLinejoin="round">
          {[4,2.4].map((width,i)=><path key={i} d={`M12 0H${end}`+(arrow?'m-6 -5 6 5 -6 5':'')}
            stroke={i?ink[tone]:'white'} strokeWidth={width} strokeDasharray={arrow?undefined:'4 3'} />)}
        </g>;
      })}
      </g>}
      {game.board().flat().filter(Boolean).map(p=>{const [x,y]=center(p.square);
        const from=animate&&move&&(move.to===p.square?move.from:move.isKingsideCastle()&&p.square[0]==='f'&&p.square[1]===move.to[1]?'h'+p.square[1]:move.isQueensideCastle()&&p.square[0]==='d'&&p.square[1]===move.to[1]?'a'+p.square[1]:null);
        return <image key={p.square} x={x-16} y={y-16}
        className={from?'gl-moving':undefined} style={from?{'--dx':center(from)[0]-x+'px','--dy':center(from)[1]-y+'px'}:undefined}
        href={`/pieces/cburnett/${p.color}${p.type}.svg`} width="32" height="32" />;})}
    </svg>
    {!compact&&!before&&<figcaption aria-hidden="true">{board.caption}</figcaption>}
  </figure>;
}

export default function Entry({word,children,Heading='h3',example}) {
  return <div className="word-entry">
    <p className="word-meaning">{word.meaning}</p>
    <div className="word-example">{example||<Diagram board={word.board} />}
      <div className="word-advice">
        <Heading>Why it matters</Heading><p>{word.why}</p>
        <Heading>How to spot it</Heading><p>{word.spot}</p>
        {word.avoid&&<><Heading>What to watch for</Heading><p>{word.avoid}</p></>}
      </div>
    </div>
    {children}
  </div>;
}
