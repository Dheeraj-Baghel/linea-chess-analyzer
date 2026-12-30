// Offsets are perpendicular to the arrow's own direction, in an 800-unit
// viewBox. Preserve the chess endpoints, including when the board is flipped.
// Only positive-length, collinear overlaps count. A crossing or a shared
// endpoint does not put the arrows in the same lane.
const x = s => s.charCodeAt(0), y = s => Number(s[1]);
function overlap({from:a,to:b},{from:c,to:d}) {
  const dx=x(b)-x(a), dy=y(b)-y(a);
  const onLine=s => (x(s)-x(a))*dy === (y(s)-y(a))*dx;
  if (!onLine(c) || !onLine(d)) return false;
  const axis=dx ? x : y;
  return Math.max(Math.min(axis(a),axis(b)),Math.min(axis(c),axis(d))) <
    Math.min(Math.max(axis(a),axis(b)),Math.max(axis(c),axis(d)));
}

export function arrowOffsets(arrows) {
  const offsets = arrows.map(() => 0), seen = new Set();
  for (const [i,arrow] of arrows.entries()) {
    if (seen.has(i)) continue;
    const group = [i]; seen.add(i);
    // A third arrow can overlap only one of a pair. Keep its lane distinct.
    for (const j of group) arrows.forEach((other,k) => {
      if (!seen.has(k) && overlap(arrows[j],other)) { group.push(k); seen.add(k); }
    });
    if (group.length === 1) continue;
    group.forEach((j,lane) => {
      const sameDirection = (arrows[j].from < arrows[j].to) === (arrow.from < arrow.to);
      offsets[j] = (sameDirection ? 1 : -1) * 18 * (lane - (group.length-1)/2);
    });
  }
  return offsets;
}
