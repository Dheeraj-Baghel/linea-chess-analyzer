// WCAG relative luminance and contrast, for inks placed on computed tile colours.
const channel = (v) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
const rgb = (hex) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16));
const luminance = (hex) => { const [r, g, b] = rgb(hex).map(channel); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export const contrast = (a, b) => { const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x); return (hi + 0.05) / (lo + 0.05); };
// The sRGB mix that CSS color-mix(in srgb, a t%, b) produces.
export const mixColor = (a, b, t) => '#' + rgb(a).map((v, i) => Math.round(v * t + rgb(b)[i] * (1 - t)).toString(16).padStart(2, '0')).join('');
// The brand ink when it is readable; otherwise pure black or white, one of which always reaches 4.5:1.
export const readableInk = (tile, inks) => [...inks, '#000000', '#ffffff'].find((ink) => contrast(ink, tile) >= 4.5) || (luminance(tile) > 0.18 ? '#000000' : '#ffffff');
