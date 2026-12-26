> **Historical document.** This describes the earlier review system, which was removed on the
> `rebuild-game-review` branch in December 2026. It is not current behaviour. The old code is
> in Git at `fa968bc` and on `backup/game-review-hosted`. The new review is described in
> `src/review/README.md`.

# Project progress

See the [follow-up audit](STAGE_AUDIT.md) for the latest local fixes, benchmark scores and remaining verification gaps.


Living record for the master goal (`MASTER_ROADMAP.md`). Read this first after
a context reset, then check `git status` and `git log`.

## Where we are

- **Current stage:** all stages of `MASTER_ROADMAP.md` are done (Stages 3 to 10).
- **Last verified checkpoint:** Stage 10, the final benchmark and its correction
  cycle (see Commits and `FINAL_BENCHMARK_REPORT.md`).
- **Next step:** none planned. The open items are the "Remaining" table in
  `FINAL_BENCHMARK_REPORT.md` and the limits listed per stage in
  `VALIDATION_REPORT.md`.
- **Blockers:** none. Nothing has been pushed or deployed.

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

### Stage 3 P1 - specialised endgames (done, 16 December 2026)

Implemented:

- Pawn endings: zugzwang and corresponding squares (solved ending only),
  triangulation, spare pawn moves, breakthroughs, connected and outside passed
  pawns, rook-pawn exceptions (corner, shut-in king).
- Rook endings: Lucena, bridge (first step and finale), Philidor, rook dropping
  back to check; rook behind a passed pawn, king cut-off, seventh rank,
  checking distance, check from too close, engine-preferred active rook move.
- Bishop endings: wrong-colored bishop, opposite and same colors, blockade on
  an unreachable color, fixed-pawn targets, pawns off the bishop's color.
- Knight endings: blockade, covering the square in front of a passed pawn
  (with the king's protection), maneuvers from the engine line.
- Queen and mixed endings: perpetual check (given and allowed), check shelter,
  promotion threats with counted replies, simplification while ahead, capture
  into a mating piece.
- Basic mates: shrinking the lone king's room with queen, rook, two bishops or
  bishop and knight; the king joining; an error that loosens the net.
- Exchanges and multi-move plans from the middlegame code now also run in
  endgames; a plan from the engine line outranks a single-move activity remark.

Files added: `src/endgameFacts.js`, `src/pawnTechnique.js`,
`src/rookEndings.js`, `src/rookCoach.js`, `src/minorEndings.js`,
`src/minorCoach.js`, `src/heavyCoach.js`, `scripts/endgame-claims.mjs`,
`scripts/syzygy-check.py`, `tests/unit/endgame-pieces.test.js`,
`tests/unit/support/coach.js`, `tests/fixtures/endgame-rule-claims.tsv`.

Tests: lint pass; 692 unit tests; build pass; 5 endgame browser workflows with
the shipped engine. Five named definitions checked against Syzygy with 0
refutations (609,619 positions in total). Random testing: 0 exceptions.

### Stage 3 P2 - advanced endgame coaching (done, 16 December 2026)

Implemented: engine outlook with change-of-class fallback and the engine's
only move; queen-against-pawn fortress (tablebase-checked); missed perpetual
check; comparison table of played and engine move; route arrows for king
marches, promotion paths, triangulation and the bridge; per-game endgame
report with themes, weakness, highlights and positions to try again, shown in
the personal coach; endgame kinds in the within-game practice links.

Files added: `src/endgameOutlook.js`, `src/fortress.js`,
`src/endgameContrast.js`, `src/endgameReport.js`, `src/EndgameReview.jsx`,
`tests/unit/endgame-review.test.js`. Explanation version is now 14.

Tests: 720 unit tests; 6 endgame browser workflows; queen-against-pawn
definition 13,554 claims, 0 refuted.

### Stage 4 - unified coaching intelligence (done, 16 December 2026)

- P0: `src/explanationSelection.js` owns ranking, fallback sentences,
  confidence (`selection.confidence`, shown in Explain), restated-fact flagging
  and disclosed disagreement between exact results and engine labels.
- P1: `src/gameStory.js` links a move to the recorded game: plans played or
  completed, a threat left standing for several moves, the same engine move
  missed twice, the origin of an isolated pawn that falls; `phaseTransitions`.
- P2: brief form for a repeated verdict; `src/gameNarrative.js` and
  `src/GameStory.jsx` ("The game in short" in the coach dialog).

Explanation version is 15. Tests: 758 unit tests; 8 browser workflows in the
explanations config (6 endgame, 2 continuity).

### Stage 5 - human-like explanations (done, 16 December 2026)

- P0 (done, 16 December 2026): `src/coachVoice.js` turns the chosen sentence
  into what the coach says (`explanation.body`); the exact sentence stays in
  `explanation.reason`. Two sentences at most in a long bubble, the rest in
  `explanation.more` under Explain. Headings read as sentences. Explanation
  version is 16.
- P1 (done, 16 December 2026): `src/coachTeach.js` adds `explanation.teach`:
  the kind of move, the threat that stood before it and what became of it,
  what an error cost, what the better move offered, and a principle. Pins and
  skewers are kept only when they can win material.
- P2: `src/coachLevel.js` retells an explanation for a beginner, an
  intermediate or an advanced player; the level comes from an explicit choice
  under Explain or from the rating in the game. Tests: 856 unit tests;
  11 browser workflows in the explanations config.

### Stage 6 - accuracy and classification (done, 16 December 2026)

- P0 (done, 16 December 2026): baseline of five games reviewed twice, a pinned
  table of the classifier, the audit tool, `CLASSIFICATION.md`.
- P1 (done, 16 December 2026): `linea-classifier-4` (allowed forced mate, mate
  in one not played, no Great for an obvious capture) and
  `linea-review-policy-5` (gap accepted within the search noise, only-move
  probe). Explanation version 17 (a forced mate the move allows is explained).
  Each change was measured against the baseline and checked with the official
  Stockfish 19 where it added a label. Tests: 910 unit tests.
- P2: the held-out evaluation split (10 games, 707 moves) reviewed with the new
  versions; accuracy and game estimate compared with published values;
  `CLASSIFICATION.md` section 7.
- The official Stockfish 19 binary used for the independent checks is in
  `/tmp/linea-sf` (downloaded from the official release; not part of the
  project). `scripts/review-comparison/deep-disputes.mjs` takes its path.

### Stage 7 - interactive learning (done, 16 December 2026)

- `src/exercises.js`: an exercise from a reviewed error, three hints, and the
  verdict on an attempt. `src/RetryCard.jsx` and wiring in `App.jsx`: "Try this
  position again" on the normal board, attempts as live variation moves.
- `src/practiceStore.js`, `src/PracticePanel.jsx`: exercises saved in the
  browser with spaced repetition, attempts and improvement, practice sessions
  that start with the weakest kind.
- Tests: 932 unit tests; 15 browser workflows in the explanations config
  (6 endgame, 5 continuity and levels, 4 retry and practice).

### Stage 8 - player intelligence (done, 16 December 2026)

- `src/playerProfile.js`: profile over the fully reviewed games of a saved
  report: phases, color, time control, opening, conversion and defence rates,
  mistake patterns, trend, time; every figure with its sample size and a
  reliability mark; strengths, weaknesses and training priorities linked to the
  player's own positions, which can be added to saved practice.
- `src/PlayerProfilePanel.jsx` on the saved report page. (A component file
  named like a module, differing only in case, breaks extension-less imports on
  this file system; the panel was renamed for that reason.)
- Tests: 951 unit tests.

### Stage 9 - performance and reliability (done, 16 December 2026)

Measured first, then changed only what the measurements pointed at. Figures and
methods are in `VALIDATION_REPORT.md`, Stage 9.

- **Explanations 2.3 times faster.** `copyChess` copies a board directly
  (checked against the original, replay as fallback) and `positionChess` keeps a
  checkpoint every 16 plies: 480 explanations in 10.3 s instead of 24.2 s, byte
  for byte the same output.
- **Less to download.** The saved-report page loads on demand. The 3D homepage
  module (312 kB gzip) is no longer requested on review, games and report
  routes; that defect predates the master goal.
- **Engine and review measured, not changed:** start-up 0.1 s, one worker for a
  whole review, nothing searched twice after a pause, 549 ms per ply in the
  browser at the default quality, JS heap 11 MB after a full review.
- **Review under load:** with every core busy 2 of 99 labels changed and no
  serious-error verdict did. Documented as a limit of time-limited searches.
- **Accessibility:** new panels pass axe in both themes and work from the
  keyboard; two older defects fixed (line buttons and figurine move buttons
  whose spoken name did not contain their visible text).
- **Browser suites:** compared test by test with the baseline commit. One
  regression from this work (a test that listed the exact searches of a
  review), fixed. The older suites were already failing before the master goal
  because the redesign moved the import entry point; a shared helper revived 17
  tests, the rest need rewriting and are documented as stale.
- "Mistakes only" stepping now stops at a missed mate in one.
- Tools: `scripts/explanation-timing.mjs`, `scripts/review-timing.mjs`,
  `scripts/perf-measure.mjs`, `scripts/review-stability.mjs`.

### Stage 10 - final benchmark and quality assurance (done, 16 December 2026)

- **Benchmark set** (`tests/fixtures/benchmark`): 64 curated positions in 11
  categories, judged by the rules, Syzygy tablebases or a deep reference search,
  frozen and committed before Linea ran on it. Ten held-out real games (707
  moves) cover complex middlegames and the range of strengths and time controls.
- **Results:** labels 63 of 63 and recommended moves 27 of 27 on the curated
  set; on the held-out games 40 of 42 reference errors labelled as serious
  errors and 480 of 489 sound moves left unflagged. Figures and method:
  `FINAL_BENCHMARK_REPORT.md`.
- **Correction cycle:** reading every explanation found ten defects, four of
  them kinds of false statement (a pawn "pinned" on its own file, a piece that
  can be taken said to pin or to threaten, "for free" when it was not, a mating
  sacrifice said to "only delay"). All ten are fixed with regression tests
  (`tests/unit/benchmark-corrections.test.js`); `src/coachLines.js` adds the
  material and mate outcome of the calculated line. Classifier 5: a checkmating
  move is Best.
- **Left open:** eight items, ranked, in the report. The largest is that quiet
  moves often get a generic explanation.
- Tests: 974 unit tests.

### Findings to follow up

Seen while reading real-engine reviews in Stage 5; not yet investigated.

- **Stage 6 (resolved in classifier 4).** In `3r2k1/5ppp/8/8/3N4/8/5PPP/6K1 w`
  the move 40. Nf3 allows mate in two and was labelled an inaccuracy. It is now
  a blunder; see `CLASSIFICATION.md`, 4.1.
- **Stage 9 (resolved).** A mate-in-one Miss has a loss of zero, so "mistakes
  only" stepping in the guided review skipped it. It now stops there.
- **Stage 9 (reproduced and sized; see `VALIDATION_REPORT.md`, "The same
  review on a busy machine").** Once, with two browser reviews running at the same time, the
  same position was reviewed as a mistake with 40. Nb3 as the engine's move
  and a line without the mating reply. Alone, three runs gave 40. h3 at depth
  16 to 18. The review is time-budgeted (1100 ms per position), so check what
  depth is reached under load and whether such evidence is marked provisional.
- **Stage 9 (resolved: now about 21 ms on average).** An explanation cost about 48 ms on middlegame positions
  (818 explanations in 39 s in the language audit) against about 9 ms in
  endgames.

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
  MB), and no shipped table files at all. Named positions are predicates
  checked against Syzygy at development time over their whole domain
  (`scripts/endgame-claims.mjs`, `scripts/syzygy-check.py`). The dev-only
  tables live in `/tmp/linea-eg.mXaiUm` and can be downloaded again from the
  public Syzygy mirror.
- **Rank names** in coach text are always the board's own numbering ("seventh
  rank" is rank 7 for both colors).
- **Named positions for errors** describe the engine's move at tier
  `calculated`; they never claim what the played move cost.
- **Scratch work** lives in `.scratch/` (ignored through `.git/info/exclude`)
  and `/tmp/linea-eg.mXaiUm` (Python venv, Syzygy files, references).

## Known limitations

- See "Remaining inaccuracies and limits" in `VALIDATION_REPORT.md`.
- The older browser suites are stale against the redesigned interface and were
  already failing on the baseline commit (default suite: 8 of 94 passed there).
  After a shared import helper, 72 default, 11 product and 13 coaching-suite
  tests still fail; none of them passed at baseline. They need rewriting against
  the new interface. See `VALIDATION_REPORT.md`, Stage 9.
- Two generated reports were already modified before this work
  (`artifacts/testing/unit-results.json`,
  `artifacts/testing/phase3b/dataset-validation.json`); they are left
  uncommitted on purpose.

## Commits

| Commit | Content |
| --- | --- |
| `af3368f` | Baseline: opening and middlegame coaching (before the master goal) |
| `68d41bb` | Stage 3 P0: endgame coaching, solved pawn ending, project documents |
| `77d2e88` | Stage 3 P1a: pawn-ending technique |
| `4601409` | Stage 3 P1b-d: rook, bishop, knight, queen endings and basic mates |
| `101356d` | Stage 3 P2: outlook, fortress, comparison table, routes, endgame report |
| `3c0a7eb` | Stage 4 P0: central explanation selection |
| `3e279f8` | Stage 4 P1: links across the game |
| `41d9121` | Stage 4 P2: continuity and game narrative |
| `2d31d44` | Stage 5 P0: the coach's voice |
| `c12d289` | Stage 5 P1: the teaching layer |
| `f921ed3` | Stage 5 P2: coach level |
| `4090a6c`, `2b9d49e`, `1c6c5b6` | Stage 6: classification audit, classifier 4, policy 5, calibration |
| `6360f42` | Stage 7: retry on the board, exercises, saved practice |
| `c7832a7` | Stage 8: player profile |
| `68ac6b5` | Stage 10 P0: benchmark set frozen before any Linea run on it |
| `c1063f0` | Stage 9: performance and reliability; Stage 10: benchmark results, correction cycle, final report |
