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

- [ ] What the move accomplishes
- [ ] What the opponent threatens
- [ ] Why the played move succeeds or fails
- [ ] Why an alternative is stronger
- [ ] The principle to remember
- [ ] Quiet, defensive, preventive and improving moves recognized

### P2 - Adaptive coaching

- [ ] Beginner explanations
- [ ] Intermediate explanations
- [ ] Advanced explanations
- [ ] Level taken from rating data or an explicit preference
- [ ] Bubble stays concise; depth lives in Explain
- [ ] No external generative AI dependency

## Stage 6 - Accuracy and classification improvements

### P0 - Classification reliability

- [ ] Audit of Best, Excellent, Good, Book, Brilliant, Great, Inaccuracy, Mistake, Miss, Blunder, Forced
- [ ] Evaluation volatility
- [ ] Winning probability changes
- [ ] Forced positions
- [ ] Unique defensive resources
- [ ] Multiple equivalent moves
- [ ] Already winning or losing positions
- [ ] Mate evaluations
- [ ] Insufficient engine depth

### P1 - Advanced classification

- [ ] Sound sacrifice detection
- [ ] Brilliant move verification
- [ ] Great move detection
- [ ] Missed winning opportunities
- [ ] Missed defensive opportunities
- [ ] Tactical complexity handling
- [ ] Consistency across repeated reviews

### P2 - Calibration

- [ ] Representative validation dataset
- [ ] Stable evaluations compared across depths
- [ ] Accuracy calculation review
- [ ] Estimated rating review
- [ ] False positive and false negative measurements
- [ ] Classification methodology documented
- [ ] Comparison with independently verified analysis
- [ ] Baseline recorded before any threshold change; versioned compatibility

## Stage 7 - Interactive learning

### P0 - Retry mistakes

- [ ] Retry a mistake on the board
- [ ] Exact position before the mistake restored
- [ ] Legal alternative attempts accepted
- [ ] Several sufficiently strong solutions recognized
- [ ] Immediate evidence-backed feedback
- [ ] Return to the original review

### P1 - Guided exercises

- [ ] Find-the-best-move challenges
- [ ] Progressive hints
- [ ] Tactical exercises
- [ ] Defensive exercises
- [ ] Positional exercises
- [ ] Endgame conversion exercises
- [ ] Guided solution playback

### P2 - Personalized practice

- [ ] Exercises generated from reviewed games
- [ ] Exercises saved and revisited locally
- [ ] Attempts and improvement tracked
- [ ] Recurring weaknesses prioritized
- [ ] Spaced repetition
- [ ] Personalized practice sessions
- [ ] Solutions never exposed early; original records never overwritten

## Stage 8 - Personalized player intelligence

### P0 - Player profiling

- [ ] Opening weaknesses
- [ ] Tactical blind spots
- [ ] Positional mistakes
- [ ] Endgame weaknesses
- [ ] Missed winning opportunities
- [ ] Defensive weaknesses
- [ ] Time management where clock data exists

### P1 - Performance analytics

- [ ] Phase-wise performance
- [ ] Performance by opening
- [ ] Performance by color
- [ ] Performance by time control
- [ ] Winning position conversion rate
- [ ] Defensive success rate
- [ ] Recurring mistake patterns
- [ ] Improvement trends
- [ ] Sample sizes and missing data respected

### P2 - Personalized recommendations

- [ ] Strength and weakness summaries
- [ ] Training priorities
- [ ] Practice plans
- [ ] Example positions
- [ ] Improvement tracking
- [ ] Recommendations linked to reviewed games
- [ ] Data stays local by default

## Stage 9 - Performance and production optimization

### P0 - Engine performance

- [ ] Stockfish initialization
- [ ] Analysis speed
- [ ] Worker scheduling
- [ ] CPU usage
- [ ] Memory management
- [ ] Background analysis
- [ ] Cancellation and recovery
- [ ] Engine request deduplication
- [ ] Safe evaluation caching

### P1 - Application performance

- [ ] React rendering efficiency
- [ ] Board animation responsiveness
- [ ] Homepage Three.js performance
- [ ] Large game imports
- [ ] Long move lists
- [ ] Chart performance
- [ ] Lazy loading
- [ ] Bundle size
- [ ] Mobile responsiveness

### P2 - Reliability

- [ ] Review restoration
- [ ] Cache invalidation
- [ ] Storage migrations
- [ ] Offline behavior
- [ ] Network failure recovery
- [ ] Browser compatibility
- [ ] Accessibility
- [ ] Keyboard navigation
- [ ] Theme consistency
- [ ] Production build verification
- [ ] Before and after measurements recorded

## Stage 10 - Final benchmarking and quality assurance

### P0 - Benchmark dataset

- [ ] Opening mistakes
- [ ] Quiet positional decisions
- [ ] Tactical combinations
- [ ] Sacrifices
- [ ] Defensive resources
- [ ] Forced moves
- [ ] Complex middlegames
- [ ] Pawn endings
- [ ] Rook endings
- [ ] Difficult drawing positions
- [ ] Promotion decisions
- [ ] Checkmates and stalemates
- [ ] Range of strengths, lengths and time controls

### P1 - Comparative benchmarking

- [ ] Reference reviews located (or their absence documented)
- [ ] Explanation correctness
- [ ] Explanation usefulness
- [ ] Classification consistency
- [ ] Tactical recognition
- [ ] Positional understanding
- [ ] Endgame intelligence
- [ ] Accuracy reliability
- [ ] Analysis speed
- [ ] Board interaction
- [ ] Overall user experience

### P2 - Final correction cycle

- [ ] Remaining deficiencies identified and ranked
- [ ] Critical and high-priority issues resolved
- [ ] Regression tests for discovered defects
- [ ] Affected benchmarks repeated
- [ ] Complete regression run
- [ ] Architecture reviewed for maintainability
- [ ] Limitations documented
- [ ] `FINAL_BENCHMARK_REPORT.md` written from actual results
