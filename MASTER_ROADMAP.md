> **Historical document.** This describes the earlier review system, which was removed on the
> `rebuild-game-review` branch in December 2026. It is not current behaviour. The old code is
> in Git at `fa968bc` and on `backup/game-review-hosted`. The new review is described in
> `src/review/README.md`.

# Linea master roadmap

Source: the master goal set on 16 December 2026 ("Complete Linea Chess Coaching
Intelligence Through Stage 10"). A box is ticked only when the item is
implemented, integrated, tested (positive and negative, both colors) and its
limits are written down. Status notes live in `PROJECT_PROGRESS.md`.

Standing rules (apply to every stage):

- Accuracy first. Never invent an explanation; never claim a forced result from
  an evaluation score; replay every displayed line legally; say less when the
  evidence is thin.
- Work locally. Commit verified milestones. No push, no deploy until the user asks.
- Preserve the existing UI, themes, imports, navigation, classifications and
  accuracy unless a stage explicitly changes them with a documented baseline.
- Per substage: audit, design, implement, validate, integrate, regression-test,
  self-review, checkpoint.

## Stage 3 - Endgame coaching

### P0 - Essential endgame intelligence

- [x] King activity
- [x] King centralization
- [x] King approaches and interception
- [x] Direct and distant opposition
- [x] Passed pawn creation
- [x] Passed pawn advancement
- [x] Passed pawn protection
- [x] Passed pawn blockades
- [x] Pawn races
- [x] Promotion timing
- [x] Rule of the square
- [x] Key squares (including rook-pawn exceptions)
- [x] Winning and drawing opportunities
- [x] Stalemate prevention
- [x] Promotion decisions
- [x] Underpromotion
- [x] Immediate endgame tactical opportunities
- [x] Local king-and-pawn versus king solver
- [x] Solver validated against an independent tablebase over all legal positions
- [x] Broader tablebase integration investigated and decision documented
- [x] Exchanges that take the game into an endgame
- [x] No regression in opening or middlegame coaching

### P1 - Specialized endgame coaching

Pawn endings

- [x] Triangulation
- [x] Zugzwang
- [x] Corresponding squares where verifiable
- [x] Pawn breakthroughs
- [x] Protected passed pawns
- [x] Connected passed pawns
- [x] Outside passed pawns
- [x] Reserve tempi
- [x] Rook-pawn exceptions

Rook endings

- [x] Lucena positions
- [x] Philidor positions
- [x] Active versus passive rooks
- [x] Cutting off the enemy king
- [x] Rooks behind passed pawns
- [x] Checking distance
- [x] Bridge building
- [x] Defensive checking techniques

Bishop endings

- [x] Opposite-colored bishops
- [x] Same-colored bishops
- [x] Wrong-colored bishop and rook-pawn endings
- [x] Pawn color weaknesses
- [x] Bishop activity

Knight endings

- [x] Knight blockades
- [x] Knight maneuvering
- [x] Stopping passed pawns
- [x] King and knight coordination

Queen and mixed endings

- [x] Perpetual checks
- [x] King exposure
- [x] Promotion threats
- [x] Piece exchanges
- [x] Favorable simplifications
- [x] Material conversion

Basic checkmates

- [x] King and queen
- [x] King and rook
- [x] Two bishops
- [x] Bishop and knight when sufficiently supported

### P2 - Advanced endgame coaching

- [x] Winning position conversion
- [x] Defensive resource identification
- [x] Missed drawing opportunities
- [x] Verified fortress recognition
- [x] Endgame-specific alternative comparisons
- [x] Interactive king routes and promotion paths
- [x] Personalized endgame exercises
- [x] Endgame error categorization
- [x] Recurring endgame weakness detection
- [x] Endgame performance summaries

## Stage 4 - Unified coaching intelligence

### P0 - Explanation selection

- [x] Centralized evidence ranking
- [x] Tactical versus positional prioritization
- [x] Phase-aware reasoning
- [x] Confidence handling
- [x] Duplicate explanation removal
- [x] Contradiction detection
- [x] Consistent fallback behavior

### P1 - Multi-move understanding

- [x] Plans across consecutive moves
- [x] Earlier decisions linked to later weaknesses
- [x] Missed opportunities over multiple turns
- [x] Transitions between game phases
- [x] Consequences of exchanges
- [x] Causal links separated from coincidence

### P2 - Coaching continuity

- [x] Coaching context kept through a game
- [x] Less repetition
- [x] Recognize a player following an earlier plan
- [x] Recurring tactical and positional patterns
- [x] Important turning points
- [x] Concise evidence-backed game narrative
- [x] Explanations stay correct when navigating back, forward or into a branch

## Stage 5 - Human-like explanations

### P0 - Natural language

- [x] Clear, conversational explanations
- [x] Short default commentary
- [x] Natural grammar for every classification
- [x] Context-aware wording
- [x] Less engine terminology
- [x] Fewer repeated templates
- [x] Correct player and opponent perspective

### P1 - Educational explanations

- [x] What the move accomplishes
- [x] What the opponent threatens
- [x] Why the played move succeeds or fails
- [x] Why an alternative is stronger
- [x] The principle to remember
- [x] Quiet, defensive, preventive and improving moves recognized

### P2 - Adaptive coaching

- [x] Beginner explanations
- [x] Intermediate explanations
- [x] Advanced explanations
- [x] Level taken from rating data or an explicit preference
- [x] Bubble stays concise; depth lives in Explain
- [x] No external generative AI dependency

## Stage 6 - Accuracy and classification improvements

### P0 - Classification reliability

- [x] Audit of Best, Excellent, Good, Book, Brilliant, Great, Inaccuracy, Mistake, Miss, Blunder, Forced
- [x] Evaluation volatility
- [x] Winning probability changes
- [x] Forced positions
- [x] Unique defensive resources
- [x] Multiple equivalent moves
- [x] Already winning or losing positions
- [x] Mate evaluations
- [x] Insufficient engine depth

### P1 - Advanced classification

- [x] Sound sacrifice detection
- [x] Brilliant move verification
- [x] Great move detection
- [x] Missed winning opportunities
- [x] Missed defensive opportunities
- [x] Tactical complexity handling
- [x] Consistency across repeated reviews

### P2 - Calibration

- [x] Representative validation dataset
- [x] Stable evaluations compared across depths
- [x] Accuracy calculation review
- [x] Estimated rating review
- [x] False positive and false negative measurements
- [x] Classification methodology documented
- [x] Comparison with independently verified analysis
- [x] Baseline recorded before any threshold change; versioned compatibility

## Stage 7 - Interactive learning

### P0 - Retry mistakes

- [x] Retry a mistake on the board
- [x] Exact position before the mistake restored
- [x] Legal alternative attempts accepted
- [x] Several sufficiently strong solutions recognized
- [x] Immediate evidence-backed feedback
- [x] Return to the original review

### P1 - Guided exercises

- [x] Find-the-best-move challenges
- [x] Progressive hints
- [x] Tactical exercises
- [x] Defensive exercises
- [x] Positional exercises
- [x] Endgame conversion exercises
- [x] Guided solution playback

### P2 - Personalized practice

- [x] Exercises generated from reviewed games
- [x] Exercises saved and revisited locally
- [x] Attempts and improvement tracked
- [x] Recurring weaknesses prioritized
- [x] Spaced repetition
- [x] Personalized practice sessions
- [x] Solutions never exposed early; original records never overwritten

## Stage 8 - Personalized player intelligence

### P0 - Player profiling

- [x] Opening weaknesses
- [x] Tactical blind spots
- [x] Positional mistakes
- [x] Endgame weaknesses
- [x] Missed winning opportunities
- [x] Defensive weaknesses
- [x] Time management where clock data exists

### P1 - Performance analytics

- [x] Phase-wise performance
- [x] Performance by opening
- [x] Performance by color
- [x] Performance by time control
- [x] Winning position conversion rate
- [x] Defensive success rate
- [x] Recurring mistake patterns
- [x] Improvement trends
- [x] Sample sizes and missing data respected

### P2 - Personalized recommendations

- [x] Strength and weakness summaries
- [x] Training priorities
- [x] Practice plans
- [x] Example positions
- [x] Improvement tracking
- [x] Recommendations linked to reviewed games
- [x] Data stays local by default

## Stage 9 - Performance and production optimization

### P0 - Engine performance

- [x] Stockfish initialization
- [x] Analysis speed
- [x] Worker scheduling
- [x] CPU usage
- [x] Memory management
- [x] Background analysis
- [x] Cancellation and recovery
- [x] Engine request deduplication
- [x] Safe evaluation caching

### P1 - Application performance

- [x] React rendering efficiency
- [x] Board animation responsiveness
- [x] Homepage Three.js performance
- [x] Large game imports
- [x] Long move lists
- [x] Chart performance
- [x] Lazy loading
- [x] Bundle size
- [x] Mobile responsiveness

### P2 - Reliability

- [x] Review restoration
- [x] Cache invalidation
- [x] Storage migrations
- [x] Offline behavior
- [x] Network failure recovery
- [x] Browser compatibility
- [x] Accessibility
- [x] Keyboard navigation
- [x] Theme consistency
- [x] Production build verification
- [x] Before and after measurements recorded

## Stage 10 - Final benchmarking and quality assurance

### P0 - Benchmark dataset

- [x] Opening mistakes
- [x] Quiet positional decisions
- [x] Tactical combinations
- [x] Sacrifices
- [x] Defensive resources
- [x] Forced moves
- [x] Complex middlegames
- [x] Pawn endings
- [x] Rook endings
- [x] Difficult drawing positions
- [x] Promotion decisions
- [x] Checkmates and stalemates
- [x] Range of strengths, lengths and time controls

### P1 - Comparative benchmarking

- [x] Reference reviews located (or their absence documented)
- [x] Explanation correctness
- [x] Explanation usefulness
- [x] Classification consistency
- [x] Tactical recognition
- [x] Positional understanding
- [x] Endgame intelligence
- [x] Accuracy reliability
- [x] Analysis speed
- [x] Board interaction
- [x] Overall user experience

### P2 - Final correction cycle

- [x] Remaining deficiencies identified and ranked
- [x] Critical and high-priority issues resolved
- [x] Regression tests for discovered defects
- [x] Affected benchmarks repeated
- [x] Complete regression run
- [x] Architecture reviewed for maintainability
- [x] Limitations documented
- [x] `FINAL_BENCHMARK_REPORT.md` written from actual results
