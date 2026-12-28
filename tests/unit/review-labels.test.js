import fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import { SPECIAL } from '../../src/review/special/config.js';
import { GRADING } from '../../src/review/grading/config.js';
import { chartRuns } from '../../src/review/ui/ReviewChart.jsx';
import { evaluationText } from '../../src/review/ui/evaluation.js';
import { FEEDBACK, moveHeading } from '../../src/review/ui/labels.jsx';

const engine = (cp, mate = null) => ({ source: 'engine', reason: null, cp, mate, winner: mate === null ? null : mate > 0 ? 'w' : 'b' });
describe('label icons', () => {
  const types = Object.keys(FEEDBACK);
  it('covers every ordinary and special label, once', () => { expect([...types].sort()).toEqual(['best', ...GRADING.limits.map(([label]) => label), ...SPECIAL.order].sort()); expect(new Set(Object.values(FEEDBACK).map(item => item.label)).size).toBe(11); });
  it('has a picture of its own for each, a word and a heading', () => {
    const files = types.map(type => fs.readFileSync(`public${FEEDBACK[type].image}`).toString('base64')); expect(new Set(files).size).toBe(11);
    for (const type of types) { expect(FEEDBACK[type].color).toBe(`var(--feedback-${type})`); expect(FEEDBACK[type].mark).toBe(`var(--icon-${type})`); expect(moveHeading('Nf3', type)).toMatch(/^Nf3 is \w/); }
  });
  it.each([['light', ['styles.css']], ['dark', ['styles.css', 'appearance.css']]])('gives readable words on every surface in the %s theme', (_, files) => {
    const tokens = {}; for (const file of files) for (const [, name, value] of fs.readFileSync(`src/${file}`, 'utf8').matchAll(/--([\w-]+): ([^;]+);/g)) if (file !== 'styles.css' || !(name in tokens)) tokens[name] = value;
    const token = name => tokens[name].startsWith('var(') ? token(tokens[name].slice(6, -1)) : tokens[name];
    const light = hex => { const [r, g, b] = [1, 3, 5].map(at => parseInt(hex.slice(at, at + 2), 16) / 255).map(value => value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; };
    const contrast = (a, b) => { const [high, low] = [light(a), light(b)].sort((x, y) => y - x); return (high + .05) / (low + .05); };
    for (const type of types) for (const row of ['surface', 'surface-raised', 'surface-hover']) expect(contrast(token(`feedback-${type}`), token(row)), `${type} on ${row}`).toBeGreaterThanOrEqual(4.5);
  });
});
describe('evaluation in words', () => {
  it.each([[engine(30), 52.76, 'White 53%'], [engine(null, 3), 100, 'White mates in 3'], [engine(null, -1), 0, 'Black mates in 1'], [{ reason: 'checkmate', mate: 0, winner: 'b' }, 0, 'Checkmate, Black wins'], [{ reason: 'checkmate', mate: 0, winner: 'w' }, 100, 'Checkmate, White wins'], [{ reason: 'stalemate', mate: null, winner: null }, 50, 'Stalemate'], [null, null, 'Not analyzed yet']])('%o', (result, chance, text) => expect(evaluationText({ result, claimableDraw: null }, chance)).toBe(text));
  it('names a claimable draw beside the engine evaluation', () => { expect(evaluationText({ result: engine(400), claimableDraw: 'threefold-repetition' }, 81.3)).toBe('White 81% · draw claimable (third repetition)'); expect(evaluationText({ result: engine(null, 2), claimableDraw: 'fifty-move-rule' }, 100)).toBe('White mates in 2 · draw claimable (50-move rule)'); expect(evaluationText({ result: engine(400), claimableDraw: 'threefold-repetition' }, 81.3, { brief: true })).toBe('White 81% · draw claimable'); });
});
describe('chart', () => {
  it('leaves a gap where a result is missing', () => { const at = ply => ({ ply, cp: 0 }); expect(chartRuns([0, 1, 3, 6].map(at)).map(run => run.map(point => point.ply))).toEqual([[0, 1], [3], [6]]); expect(chartRuns([])).toEqual([]); });
});
