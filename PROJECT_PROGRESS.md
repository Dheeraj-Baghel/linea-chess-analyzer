# Project progress

Living record for the master goal (`MASTER_ROADMAP.md`). Read this first after
a context reset, then check `git status` and `git log`.

## Where we are

- **Current stage:** Stage 3 (endgame coaching), **P1** next.
- **Last verified checkpoint:** Stage 3 P0 (see Commits).
- **Next step:** Stage 3 P1 audit, starting with the 4-piece exact-result
  experiment (see Decisions) and rook endings.
- **Blockers:** none.

## How to resume

1. `git status`, `git log --oneline -8`.
2. `npm run lint && npm test && npm run build` (expect the unit count below).
3. Open the first unticked box in `MASTER_ROADMAP.md`.
4. Follow the per-substage workflow: audit, design, implement, validate,
   integrate, regression-test, self-review, checkpoint.

## Stage log

### Stage 3 P0 - essential endgame intelligence (done, 16 December 2026)

Implemented:

- Exact results: local king-and-pawn-versus-king solver; king and queen or rook
  against a lone king; stalemate, drawn material, fifty-move guard.
- Outcome changes (win to draw, draw to loss), only winning and only drawing
  moves, verdicts for drawn or lost endings with the concrete reply.
- Stalemate traps with the available mate or winning move and its reason.
- Promotion: safe queen, exchanged queen, queen lost at once, stalemate-avoiding
  and drawing underpromotions, knight-check underpromotion, weaker promotion,
  promotion timing (a safe promotion that was not played).
- Opposition: direct in the solved ending only where having to move decides the
  result; direct and distant with more pawns when the engine line shows the gain.
- Key squares, sixth-rank rule, rook-pawn corner and shut-in exceptions.
- Pawn races and the square of the pawn by legal replay.
- Passed pawns (created, advanced, protected, freed), blockades.
- King activity: support, rescue, attack, march, centralisation.
- Captures that bring the game into an endgame (material and passed pawns).
- Tactical coaching (threats, captures, overloads, mates) now also runs in endgames.
- Board marks and arrows for every endgame fact; topic line and lesson in the
  coach bubble and Explain; proven lines open as explorable branches.

Files added: `src/kpk.js`, `src/pawnEndings.js`, `src/endgameCoach.js`,
`tests/unit/endgame-coach.test.js`, `tests/browser/endgame-coach.spec.js`,
`tests/fixtures/endgame-syzygy-sample.tsv`, `scripts/endgame-reference.py`,
`scripts/validate-endgames.mjs`, the four project documents.

Files changed: `src/moveMeaning.js` (integration, explanation version 13),
`src/explanationVisuals.js`, `src/ExplanationPlayback.jsx`,
`src/MiddlegameDetails.jsx`, `src/ReviewWorkspacePanel.jsx`,
`playwright.explanations.config.js`, `tests/unit/move-meaning.test.js` (accepts
"isn't in check"), `README.md`, `VERIFICATION.md`, `tests/fixtures/README.md`.

Tests: lint pass; 613 unit tests pass (510 at baseline); build pass; 3 endgame
browser workflows pass with the shipped engine; desktop 1180x805 in light and
dark, phone 390x844 and saved-review reload checked by hand.

## Decisions

- **Evidence tiers** (proven / calculated / observed) are carried on every
  endgame fact; only proven facts may state a changed result.
- **Opposition relevance** is defined by the table: the result must be worse if
  the same side had to move. Exhaustive scan: 146 of 8,640 direct-opposition
  positions qualify; 0 of 8,712 distant ones. See `VALIDATION_REPORT.md`.
- **Tactics in endgames:** the existing tactical reading runs in endgames too.
  For errors the established same-root immediate comparison stays first there,
  so earlier endgame wording is unchanged.
- **Tablebases:** no remote service (privacy, offline), no 5-piece files (395
  MB). All 4-piece Syzygy WDL files total 1.25 MB; whether to ship exact
  4-piece results (own generated files or a prober) is decided in Stage 3 P1.
- **Scratch work** lives in `.scratch/` (ignored through `.git/info/exclude`)
  and `/tmp/linea-eg.mXaiUm` (Python venv, Syzygy files, references).

## Known limitations

- See "Remaining inaccuracies and limits" in `VALIDATION_REPORT.md`.
- 13 of 17 tests in `move-explanations.spec.js` and `branch-review.spec.js` fail
  on the baseline commit too (removed Show why button, old selector). Repair is
  planned under Stage 9 P2.
- Two generated reports were already modified before this work
  (`artifacts/testing/unit-results.json`,
  `artifacts/testing/phase3b/dataset-validation.json`); they are left
  uncommitted on purpose.

## Commits

| Commit | Content |
| --- | --- |
| `af3368f` | Baseline: opening and middlegame coaching (before the master goal) |
