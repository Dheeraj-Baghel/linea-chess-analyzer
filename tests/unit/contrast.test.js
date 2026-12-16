import { describe, expect, it } from 'vitest';
import { contrast, mixColor, readableInk } from '../../src/contrast.js';

// Phase 1E, audit 11: piece-map labels at every intensity, both tile shades, both themes.
describe('piece map ink', () => {
  it('matches known WCAG contrast values and the CSS sRGB mix', () => {
    expect(contrast('#000000', '#ffffff')).toBeCloseTo(21, 5);
    expect(contrast('#777777', '#ffffff')).toBeCloseTo(4.48, 2);
    expect(mixColor('#ff0000', '#0000ff', 0.5)).toBe('#800080');
    expect(mixColor('#983717', '#fcf7f1', 0)).toBe('#fcf7f1'); expect(mixColor('#983717', '#fcf7f1', 1)).toBe('#983717');
  });
  it('keeps at least 4.5:1 for every intensity on light and dark tiles', () => {
    const themes = [['#983717', ['#f1e9df', '#fcf7f1'], ['#332c28', '#ffffff']], ['#ff9d59', ['#28221d', '#362e27'], ['#1b100b', '#fff7ee']]];
    let worst = Infinity;
    for (const [heat, tiles, inks] of themes) for (const tile of tiles) for (let step = 0; step <= 1000; step++) {
      const colour = mixColor(heat, tile, step / 1000), ratio = contrast(readableInk(colour, inks), colour);
      worst = Math.min(worst, ratio);
      expect(ratio, `${colour} at ${step / 10}%`).toBeGreaterThanOrEqual(4.5);
    }
    expect(worst).toBeGreaterThanOrEqual(4.5);
  });
  it('prefers the brand ink whenever it is readable', () => {
    expect(readableInk('#fcf7f1', ['#332c28', '#ffffff'])).toBe('#332c28');
    expect(readableInk('#983717', ['#332c28', '#ffffff'])).toBe('#ffffff');
    expect(readableInk('#28221d', ['#1b100b', '#fff7ee'])).toBe('#fff7ee');
  });
});
