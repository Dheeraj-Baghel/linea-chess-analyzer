// The label icons are drawn for Linea. Each has its own outline, so they differ without colour;
// errors also carry the usual signs of chess notation (?!, ? and ??).
export const LABELS = Object.freeze({ best: 'Best', excellent: 'Excellent', good: 'Good', inaccuracy: 'Inaccuracy', mistake: 'Mistake', blunder: 'Blunder' });
const SHAPES = {
  best: <path d="M10 1 19 10 10 19 1 10Z" />,
  excellent: <path d="M10 2.5 18 10h-3.6L10 5.9 5.6 10H2ZM10 9.5 18 17h-3.6L10 12.9 5.6 17H2Z" />,
  good: <circle cx="10" cy="10" r="5" />,
  inaccuracy: <path d="M4 2h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Z" />,
  mistake: <path d="M10 1 19.5 18.5H.5Z" />,
  blunder: <path d="M6.2 1h7.6L19 6.2v7.6L13.8 19H6.2L1 13.8V6.2Z" />,
};
const SIGNS = { inaccuracy: '?!', mistake: '?', blunder: '??' };

// The word is given beside or on the button the icon sits in, so the icon itself is hidden from
// screen readers.
export function LabelIcon({ label, size = 18 }) {
  if (!LABELS[label]) return null;
  return <svg className={`review-label review-label-${label}`} data-label={label} width={size} height={size} viewBox="0 0 20 20" aria-hidden="true" focusable="false">
    {SHAPES[label]}{SIGNS[label] && <text x="10" y={label === 'mistake' ? 16.5 : 14.2} textAnchor="middle">{SIGNS[label]}</text>}
  </svg>;
}
