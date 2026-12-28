// The one list of labels, from best to worst, with the pictures and colours of Linea's review. The
// word always stands beside the picture or in the name of its button, so colour is never the only sign.
// `color` is for words; `mark` is the colour of the picture, for a dot that stands for it.
const label = (name, heading, description, image = 'png') => (key => Object.freeze({ label: name, heading, description, image: `/icons/moves/${key}.${image}`, color: `var(--feedback-${key})`, mark: `var(--icon-${key})` }))(name.toLowerCase());
export const FEEDBACK = Object.freeze({
  brilliant: label('Brilliant', 'is brilliant', 'A strong move that offers a piece.'),
  great: label('Great', 'is a great move', 'The only good move in the position.'),
  best: label('Best', 'is the best move', 'The engine’s first choice.'),
  excellent: label('Excellent', 'is an excellent move', 'Almost as good as the best move.'),
  good: label('Good', 'is a good move', 'A small loss in winning chances.'),
  book: label('Book', 'is a book move', 'A known opening position.'),
  forced: label('Forced', 'is the only legal move', 'There was no other legal move.', 'svg'),
  inaccuracy: label('Inaccuracy', 'is an inaccuracy', 'A noticeable loss in winning chances.'),
  mistake: label('Mistake', 'is a mistake', 'A clear loss in winning chances.'),
  miss: label('Miss', 'is a missed chance', 'A chance after the opponent’s error was not taken.'),
  blunder: label('Blunder', 'is a blunder', 'A large loss in winning chances.'),
});
export const ERRORS = Object.freeze(['inaccuracy', 'mistake', 'miss', 'blunder']);
export const moveHeading = (san, type) => `${san} ${FEEDBACK[type].heading}`;

export default function MoveIcon({ type, size = 18, className = '' }) {
  return FEEDBACK[type] ? <img className={`move-icon ${className}`} data-label={type} src={FEEDBACK[type].image} alt="" aria-hidden="true" draggable="false" width={size} height={size} /> : null;
}
