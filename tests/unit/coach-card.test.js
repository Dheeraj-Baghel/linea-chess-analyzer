import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { parseGame } from '../../src/chess.js';
import BoardReview from '../../src/review/ui/BoardReview.jsx';
import MoveTable from '../../src/review/ui/MoveTable.jsx';
import ReviewPanel from '../../src/review/ui/ReviewPanel.jsx';
import { previewFor } from '../../src/review/practice/exercises.js';
import { movesFrom } from '../../src/review/ui/screenData.js';

// Make the solution and the exact note unique strings. The assertions inspect
// the whole markup (including titles and hidden accessible text), not just visible words.
const game = parseGame('1. f3 e5 2. g4 Qh4# 0-1');
const record = {type:'blunder',before:{cp:-20,mate:null},after:{cp:-100000,mate:-1},words:'Black mates in one'};
const plain = 'Black can checkmate in one move: the queen checks along a diagonal.';
const note = 'This allows Qh4#. Nc3 was much better.';
const lines = {played:game.moves.slice(2),better:movesFrom(game.moves[2].before,['b1c3'])};
const comment = {sentences:[plain],level:'A',parts:[],exact:{sentences:[note],level:'A',squares:[]}};
const scene = {record,lines,guided:true,comment,review:{status:'complete'},branch:{status:'complete',record,records:{1:record}},records:{3:record},evaluationAt:()=>null};
const render = (component, screen=scene, props={}) => renderToStaticMarkup(createElement(component,{game,screen,ply:3,...props}));

for (const [where,component] of [['Board tab',BoardReview],['review panel',ReviewPanel]]) {
  describe(where, () => {
    it('shows the same plain sentence on the game and the tried move, without the technical note', () => {
      for (const props of [{},{variation:{basePly:2,moves:lines.played},variationPly:1}]) {
        const html = render(component, scene, props);
        expect(html).toContain(plain);
        expect(html).not.toContain(note);
        expect(html).not.toContain('coach-exact');
      }
    });
    it('hides a missed checking move and its pattern name until reveal',()=>{
      const answer="White missed checkmate in one move: the queen could have given check right next to the king, protected by White's bishop.";
      const solution={...comment,sentences:[answer,'This is called Scholar’s mate.']};
      const preview=previewFor({played:lines.played[0]},null);
      const hidden=render(component,{...scene,comment:solution,preview},{onRetry:()=>{}});
      expect(hidden).toContain(preview);
      expect(hidden).not.toMatch(/Scholar|missed checkmate|given check right next to the king|protected by White(?:'|&#x27;)s bishop|coach-exact/);
      expect(render(component,{...scene,comment:solution})).toContain(answer.replaceAll("'",'&#x27;'));
    });
    it('does not leak any solution via markup when the reader has an unsolved retry', () => {
      const preview = previewFor({played:lines.played[0]},lines.played[1]);
      const html = render(component,{...scene,preview},{onRetry:()=>{}});
      expect(html).toContain(preview);
      expect(html).toContain('Show solution');
      expect(html).not.toContain(plain);
      expect(html).not.toMatch(/checks along a diagonal|Fool’s mate|could have given check right next to the king/);
      expect(html).not.toContain(note);
      expect(html).not.toMatch(/Nc3|coach-exact|coach-alternative|gr-explain|play-review-line/);
    });
  });
}
it('puts the exact note first, then the moves and evaluation, only under Explain', () => {
  const html = render(ReviewPanel,scene,{explain:true});
  expect(html).toContain(plain);
  expect(html).toContain(`<div class="gr-explain"><p class="coach-exact"><span>In moves</span>${note}</p>`);
  expect(html.indexOf('What can follow')).toBeGreaterThan(html.indexOf(note));
  expect(html.indexOf('move-coach-metrics')).toBeGreaterThan(html.indexOf('What can follow'));
});


it('names the mate playback only for a missed checkmate in the better line',()=>{
  const show=kind=>render(ReviewPanel,{...scene,comment:{...comment,parts:[{kind,from:'before',moves:['b1c3']}]}},{explain:true});
  for (const kind of ['finish-miss','finish-how','finish-chance','missed-mate']) expect(show(kind)).toContain('Show the checkmate');
  expect(show('finish-next')).toContain('Play the better line');
  expect(show('better')).not.toContain('Show the checkmate');
});

it('keeps the visible number and SAN together in the explored move’s button name',()=>{
  const move={color:'b',number:4,san:'Qxd1+'};
  const html=renderToStaticMarkup(createElement(MoveTable,{game:{moves:[]},variation:{basePly:0,moves:[move]},variationPly:1,branchRecords:{1:{type:'best'}}}));
  const [,label,body]=html.match(/aria-label="(Explore [^"]+)"[^>]*>(.*?)<\/button>/);
  const visible=body.replace(/<[^>]+>/g,'');
  expect(body).toContain('data-glyph="♛" aria-hidden="true"');
  expect(body).toContain('<span class="notation-san">Qxd1+</span>');
  expect(visible).toBe('4… Qxd1+');
  expect(label).toBe(`Explore ${visible}, Best`);
});

it('a concealed answer overrides the previous open explanation, including its button state',()=>{
  const hidden=render(ReviewPanel,{...scene,preview:'Find a better move.'},{explain:true,onRetry:()=>{}});
  expect(hidden).toMatch(/explain-toggle" aria-expanded="false"[^>]*>.*?Explain<\/button>/);
  expect(hidden).toContain('Try this position again');
  expect(hidden).not.toContain(note);
  const open=render(ReviewPanel,scene,{explain:true});
  expect(open).toMatch(/explain-toggle" aria-expanded="true"[^>]*>.*?Hide<\/button>/);
  expect(open).toContain(note);
});
