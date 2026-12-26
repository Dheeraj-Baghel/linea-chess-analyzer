import fs from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { createElement } from 'react';
import { describe, expect, it } from 'vitest';
import { GRADING } from '../../src/review/grading/config.js';
import { graphRuns } from '../../src/review/ui/EvaluationGraph.jsx';
import { evaluationText } from '../../src/review/ui/evaluation.js';
import { LABELS, LabelIcon } from '../../src/review/ui/labels.jsx';

const engine = (cp, mate = null) => ({ source: 'engine', reason: null, cp, mate, winner: mate === null ? null : mate > 0 ? 'w' : 'b' });
describe('label icons', () => {
  const markup = Object.keys(LABELS).map(label => renderToStaticMarkup(createElement(LabelIcon, { label })));
  it('covers every label that grading can give', () => expect(Object.keys(LABELS)).toEqual(['best', ...GRADING.limits.map(([label]) => label)]));
  it('differs in shape, not only in colour, and is silent for screen readers', () => {
    const shapes = markup.map(text => text.match(/<(path d|circle)[^>]*>/)[0]);
    expect(new Set(shapes).size).toBe(6); for (const text of markup) { expect(text).toContain('aria-hidden="true"'); expect(text).not.toMatch(/<image|href/); }
    expect(markup.slice(3).map(text => text.match(/<text[^>]*>([^<]*)/)[1])).toEqual(['?!', '?', '??']);
    expect(renderToStaticMarkup(createElement(LabelIcon, { label: undefined }))).toBe('');
  });
  it.each([['light', 'styles.css'], ['dark', 'appearance.css']])('is readable on every row colour in the %s theme', (_, file) => {
    const css = fs.readFileSync(`src/${file}`, 'utf8'), token = name => css.match(new RegExp(`--${name}: (#[\\da-fA-F]{6})`))[1];
    const light = hex => { const [r, g, b] = [1, 3, 5].map(at => parseInt(hex.slice(at, at + 2), 16) / 255).map(value => value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; };
    const contrast = (a, b) => { const [high, low] = [light(a), light(b)].sort((x, y) => y - x); return (high + .05) / (low + .05); };
    for (const label of Object.keys(LABELS)) { for (const row of ['surface', 'surface-raised', 'surface-hover']) expect(contrast(token(`label-${label}`), token(row)), `${label} on ${row}`).toBeGreaterThanOrEqual(3); expect(contrast(token(`label-${label}`), token('surface')), `sign in ${label}`).toBeGreaterThanOrEqual(4.5); }
  });
});
describe('evaluation in words', () => {
  it.each([[engine(30), 52.76, 'White 53%'], [engine(null, 3), 100, 'White mates in 3'], [engine(null, -1), 0, 'Black mates in 1'], [{ reason: 'checkmate', mate: 0, winner: 'b' }, 0, 'Checkmate, Black wins'], [{ reason: 'checkmate', mate: 0, winner: 'w' }, 100, 'Checkmate, White wins'], [{ reason: 'stalemate', mate: null, winner: null }, 50, 'Stalemate'], [null, null, 'Not analyzed yet']])('%o', (result, chance, text) => expect(evaluationText({ result, claimableDraw: null }, chance)).toBe(text));
  it('names a claimable draw beside the engine evaluation', () => { expect(evaluationText({ result: engine(400), claimableDraw: 'threefold-repetition' }, 81.3)).toBe('White 81% · draw claimable (third repetition)'); expect(evaluationText({ result: engine(null, 2), claimableDraw: 'fifty-move-rule' }, 100)).toBe('White mates in 2 · draw claimable (50-move rule)'); expect(evaluationText({ result: engine(400), claimableDraw: 'threefold-repetition' }, 81.3, { brief: true })).toBe('White 81% · draw claimable'); });
});
describe('graph', () => {
  it('leaves a gap where a result is missing', () => { expect(graphRuns([50, 60, null, 40, null, null, 0])).toEqual([[[0, 50], [1, 60]], [[3, 40]], [[6, 0]]]); expect(graphRuns([null, null])).toEqual([]); });
});
