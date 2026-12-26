// The same position with colors swapped and the board flipped.
export const flipSquares = text => text?.replace(/([a-h])([1-8])/g, (_, file, rank) => file + (9 - rank));
const ORDINALS = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth'];
// Ranks are named as numbered on the board, so a rank word flips with the board.
export const flipText = text => flipSquares(text).replace(/White|Black|white|black|light|dark/g,
  word => ({ White: 'Black', Black: 'White', white: 'black', black: 'white', light: 'dark', dark: 'light' })[word])
  .replace(/(\w+) rank\b/g, (_, word) => `${ORDINALS[7 - ORDINALS.indexOf(word)] || word} rank`);
export function mirror(fen) {
  const [rows, turn, , , clock, number] = fen.split(' ');
  const swapped = rows.split('/').reverse().join('/').replace(/[a-z]/gi, letter => letter === letter.toLowerCase() ? letter.toUpperCase() : letter.toLowerCase());
  return `${swapped} ${turn === 'w' ? 'b' : 'w'} - - ${clock} ${number}`;
}
