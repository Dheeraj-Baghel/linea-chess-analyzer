import { BLACK, KING, KNIGHT, PAWN, rays, reach } from '../../src/review/facts/position.js';

// Test boundary only. Freeze the actual arrays returned to consumers, not
// copies of them. Sliding reach is a fresh list; rays include nested arrays.
export function freezeCoachTables() {
  const board=new Uint8Array(64);
  for (let from=0;from<64;from++) {
    for (const piece of [KNIGHT,KING,PAWN,BLACK+PAWN]) {
      board[from]=piece;
      Object.freeze(reach({board},from));
    }
    board[from]=0;
    const paths=rays(from);
    for (const path of paths) Object.freeze(path);
    Object.freeze(paths);
  }
}
