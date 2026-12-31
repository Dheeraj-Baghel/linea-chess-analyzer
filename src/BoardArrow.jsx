// Draw in units of 100 per square so small diagrams and full boards match.
export const arrowTones = {
  active: '#e77c25', danger: '#e54e3d', good: '#149878',
  key: '#ffb519', gift: '#9964c6',
};

export default function BoardArrow({ distance, square=100, color, move=false }) {
  const length=distance*100/square;
  const tip=length-(move?10:31);
  const start=move?12:20;
  const head=Math.min(move?38:34,(tip-start)*.57);
  const neck=tip-head;
  const half=move?11:9;
  const wing=Math.min(28,head*.9);
  // A single translucent silhouette avoids a dark seam at the arrowhead.
  return <path className="board-arrow-fill" transform={`scale(${square/100})`}
    d={`M${start+half} ${-half} H${neck+4} L${neck} ${-wing} L${tip} 0 L${neck} ${wing} L${neck+4} ${half} H${start+half} a${half} ${half} 0 0 1 0 ${-2*half}Z`}
    fill={color} stroke={color} strokeWidth="2.5" strokeLinejoin="round" opacity={move ? .77 : .71}/>;
}
