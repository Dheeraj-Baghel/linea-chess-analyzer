# Linea benchmark set (Stage 10)

A fixed set of positions for measuring what Linea says about a move, with the
right answer taken from a source that is independent of Linea's own review.

## Files

| File | Content |
| --- | --- |
| `cases.mjs` | The authored cases: a short legal game fragment, the move under test, a theme, and the words the author expects in the explanation |
| `cases.json` | Built by `scripts/benchmark/build-set.mjs`: every fragment replayed and checked for legality |
| `truth-syzygy.json` | Syzygy result of every legal move in the 29 positions of five men or fewer (`scripts/benchmark/syzygy_moves.py`) |
| `truth-reference.json` | Deep searches by an official Stockfish 19 binary, 3,000,000 nodes, one thread (`scripts/benchmark/reference.mjs`) |
| `benchmark-set.json` | The frozen set: each case with its truth (`scripts/benchmark/truth.mjs`) |

## Where the truth comes from

In order of authority:

1. **Rules.** A move that mates is sound. A mate in one that was available and
   not played is a missed mate (4 cases).
2. **Syzygy tablebases.** The exact result before and after the move. A move
   that keeps the result is sound; one that drops it (win to draw, draw to
   loss) is an error (29 cases).
3. **Reference search.** An official Stockfish 19 binary at a fixed 3,000,000
   nodes. The loss is measured on Linea's own win-chance scale. 12 points or
   more is an error, 2 or less is sound, anything between is "unclear" and its
   label is not scored (31 cases, 1 unclear).

Linea calls a move a Mistake above 7 points and an Inaccuracy above 3, so both
limits sit away from Linea's own thresholds.

The reference engine is the same engine family that Linea ships, given about
twenty times as many nodes as a default review search (3,000,000 against a
median of 129,471). It is not a different opinion; it is a better informed one. The tablebase and rules cases do
not depend on any engine.

## What is scored

`scripts/benchmark/score.mjs` reads the real review record of each tested move
and the explanation the app builds from it:

- **Verdict.** An error must be labelled Mistake, Blunder or Miss. A sound move
  must not be labelled Inaccuracy, Mistake, Blunder or Miss. A missed mate in
  one must be flagged.
- **Best move.** For errors, the move Linea recommends must be one of the true
  best moves.
- **Wording.** The words the author expects in the explanation. This is a
  judgement call by the author of the set and is reported apart from the two
  checks above.

## How the set was made

- The cases were written from standard theory (opening traps, textbook
  endings) and from constructed positions, not taken from games or positions
  used while developing the coach.
- The truth was computed before Linea was run on the set. Two positions
  (`tactic-fork-*`, `tactic-pin-*`) were rebuilt at that point, because the
  reference showed that the intended mistake cost nothing: one side was already
  winning by too much. They were changed before any Linea output was seen.
- The set was committed before the first Linea run on it.

## Limits

- 64 positions is a small sample. A category has 3 to 10 cases, so a category
  figure moves by 10 to 33 points per case.
- The author of the set also wrote the coach. The verdict and best-move checks
  do not depend on the author's judgement; the wording check does.
- "Complex middlegames" and "range of playing strengths, game lengths and time
  controls" are not covered here. They are measured on ten held-out real games
  (the evaluation split of `tests/fixtures/review-comparison/validation-set.json`).
- Rebuilding the reference needs a native Stockfish binary, and rebuilding the
  tablebase truth needs python-chess and the Syzygy WDL tables. Neither ships
  with the app. The frozen files in this folder are what the scorer reads.

## Rebuild

```
node scripts/benchmark/build-set.mjs
python scripts/benchmark/syzygy_moves.py <tablebase-folder> < fens.txt > tests/fixtures/benchmark/truth-syzygy.json
node scripts/benchmark/reference.mjs <stockfish-binary> cases tests/fixtures/benchmark/cases.json tests/fixtures/benchmark/truth-reference.json 3000000
node scripts/benchmark/truth.mjs tests/fixtures/benchmark/cases.json tests/fixtures/benchmark/truth-syzygy.json tests/fixtures/benchmark/truth-reference.json tests/fixtures/benchmark/benchmark-set.json
node scripts/review-comparison/run-review.mjs --set benchmark --label <label>
node scripts/benchmark/score.mjs <label>
```
