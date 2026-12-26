> **Historical document.** This describes the earlier review system, which was removed on the
> `rebuild-game-review` branch in December 2026. It is not current behaviour. The old code is
> in Git at `fa968bc` and on `backup/game-review-hosted`. The new review is described in
> `src/review/README.md`.

# Linea coaching audit · 16 December 2026

The local audit covers the opening and middlegame work as Stages 1 and 2, followed by Stages 3–10 in [the roadmap](MASTER_ROADMAP.md). It builds on the existing implementation. The original measurements in [the benchmark report](FINAL_BENCHMARK_REPORT.md) refer to the earlier version.

## What changed

| Stage | Findings and action |
| --- | --- |
| 1. Openings | Checked legal replay of all 3,865 variations. The coaching check covered 150 families, 7,982 positions and 37,698 half-moves. Added an explanation of the pawn chase in Noah’s Ark when the recorded line shows both attacks and the capture. |
| 2. Middlegame | A new attack could get praise when the attacker could be taken immediately. The coach now checks legal captures first. A pinned defender alone does not disprove the attack. |
| 3. Endgames | Fixed missed Philidor defenses with the attacking rook on the seventh. Expanded the rule enumeration and verified 144,838 positions for the setup and 74,365 for rear checks against Syzygy, with zero refutations. Separately, the three-piece checks covered 2,197,832 positions with zero mismatches. |
| 4. Explanation selection | Give an immediate stalemate reply priority over material gain. Compare king routes to locked pawns only when both legal lines show which king takes a pawn first. |
| 5. Coach language | Explain how opposition saves a draw and name the checking underpromotion. The explanation of an already poor position now puts the mate in context. Play reviewed line is under Explain. |
| 6. Classification | Preserved the existing classifier and accuracy formula. A small numerical loss alone no longer earns a solve for an error or missed mate. Exclude mate transitions from defensive exercises when the starting evaluation was already below minus seven pawns for the mover. |
| 7. Practice | Added direct toolbar access on the home, games, report and review screens. The dialog includes future exercises and puts due items first. No automatic solution, arrow or target marks before the choice to reveal or explain. Restored the previous game after a cross-game exercise. Kept practice variations out of saved drafts. Count only unassisted first tries, retain the original first attempt, and reject damaged saved exercises. |
| 8. Player reports | Aligned phase reporting with the coach. Low material takes priority even at move one of an imported position. Updated the phase rule version. |
| 9. Reliability | Fixed selected move contrast, keyboard navigation and graph accessibility. Restored candidate arrow display during explicit live analysis and closed the tools dialog when choosing a line. Added settings, help and local games to Analysis tools. |
| 10. Verification | Updated browser scenarios for the current controls. Added regression positions for both colors and negative cases. Replayed the frozen benchmark with the revised coach. |

## Evidence and limits

- The curated benchmark has 64 positions. Labels agreed on all 63 scorable positions, one was inconclusive, and all 27 checked best moves matched. Expected wording improved from 28/33 to 33/33. These are targeted checks on saved Stockfish evidence. A wording match alone cannot establish chess accuracy.
- The separate 10-game, 707-move comparison still has disagreements. Linea flagged 42/42 reference errors, with 40 marked serious. It flagged 9 of 489 reference sound moves, including three marked serious in already losing positions. Another 176 moves were between the thresholds. One suggested move differed from the deeper reference. The coach now distinguishes the prior disadvantage. The underlying labels remain unchanged.
- Browser runs used the local Stockfish worker. Across targeted runs the 37 Chromium coaching workflows passed, including reruns of the two initial failures. The 27 board and accessibility checks, three production checks and two offline checks passed. Previously failing product and engine scenarios were rerun separately. Focused runs also covered Firefox and WebKit.
- The earlier default browser suite had failures against outdated screens. A complete green run of all 114 default browser cases has not been established. Remaining legacy navigation, import and review tests need a separate pass. Vite still reports large chunks, including the on-demand 3D scene. Timing the 707 saved explanations during concurrent checks gave a 28.1 ms median and 134.1 ms p95. This is not an idle-machine comparison.
- No production deployment, remote push, or changes to the frozen reference answers.

## Recheck locally

Run these commands from the project directory. Benchmark scoring requires the saved final2 evidence under artifacts/testing/review-comparison.

```sh
npm run lint
npm run check:openings
npm run check:coaching
npx vitest run --maxWorkers=2
npm run build
npx playwright test -c playwright.explanations.config.js
npx playwright test -c playwright.coach-crossbrowser.config.js
npx playwright test -c playwright.production.config.js
npx playwright test -c playwright.product-production.config.js
node scripts/benchmark/score.mjs final2
node scripts/benchmark/heldout-score.mjs final2 tests/fixtures/benchmark/heldout-reference.json
```
