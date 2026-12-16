// Curated benchmark cases (Stage 10). Each case is a short legal game fragment
// and one move under test. Nothing here says what Linea should output: the
// expected verdict is derived later from independent ground truth (Syzygy
// tables, the rules of chess, or a deep reference search). `must` holds the
// author's wording expectations for the explanation; they are judgement calls
// and are reported separately from the verdict checks.
const START = null;
export const CASES = [
  // --- Opening mistakes -------------------------------------------------
  { id: 'open-scholars-mate', category: 'opening', theme: 'Allows mate in one on f7', fen: START, moves: 'e4 e5 Qh5 Nc6 Bc4 Nf6', ply: 6, must: ['mate'] },
  { id: 'open-legal-trap', category: 'opening', theme: 'Takes the queen and is mated (Légal)', fen: START, moves: 'e4 e5 Nf3 d6 Bc4 Bg4 Nc3 g6 Nxe5 Bxd1', ply: 10, must: ['mate'] },
  { id: 'open-englund-trap', category: 'opening', theme: 'Blocks with the bishop and loses to ...Bb4', fen: START, moves: 'd4 e5 dxe5 Nc6 Nf3 Qe7 Bf4 Qb4+ Bd2 Qxb2 Bc3', ply: 11, must: [] },
  { id: 'open-noahs-ark', category: 'opening', theme: 'Recaptures with the queen and the bishop is trapped', fen: START, moves: 'e4 e5 Nf3 Nc6 Bb5 a6 Ba4 d6 d4 b5 Bb3 Nxd4 Nxd4 exd4 Qxd4', ply: 15, must: ['bishop'] },
  { id: 'open-qa4-fork', category: 'opening', theme: 'Takes a poisoned pawn and loses the knight to a queen check', fen: START, moves: 'e4 c5 Nf3 d6 c3 Nf6 Be2 Nxe4', ply: 8, must: ['knight'] },
  { id: 'open-najdorf', category: 'opening', theme: 'A main-line developing move', fen: START, moves: 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6', ply: 10, must: [] },
  { id: 'open-damiano', category: 'opening', theme: 'Defends e5 with the f-pawn', fen: START, moves: 'e4 e5 Nf3 f6', ply: 4, must: [] },
  { id: 'open-bxf7-unsound', category: 'opening', theme: 'Gives a bishop for a pawn on f7 with no follow-up', fen: START, moves: 'e4 e5 Nf3 Nc6 Bc4 Bc5 Bxf7+', ply: 7, must: ['bishop'] },
  { id: 'open-elephant-trap', category: 'opening', theme: 'Wins a pawn with a pinned knight and loses a piece', fen: START, moves: 'd4 d5 c4 e6 Nc3 Nf6 Bg5 Nbd7 cxd5 exd5 Nxd5', ply: 11, must: [] },
  { id: 'open-italian-castle', category: 'opening', theme: 'Castles in a quiet Italian', fen: START, moves: 'e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3 d6 O-O O-O', ply: 12, must: [] },

  // --- Quiet positional decisions --------------------------------------
  { id: 'quiet-minority-attack', category: 'quiet', theme: 'Prepares the minority attack', fen: START, moves: 'd4 d5 c4 e6 Nc3 Nf6 cxd5 exd5 Bg5 Be7 e3 O-O Bd3 Nbd7 Qc2 Re8 Nf3 Nf8 O-O c6 Rab1', ply: 21, must: [] },
  { id: 'quiet-ruy-rook', category: 'quiet', theme: 'Puts a rook on the open c-file', fen: START, moves: 'e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 d6 c3 O-O h3 Na5 Bc2 c5 d4 Qc7 Nbd2 cxd4 cxd4 Nc6 Nb3 a5 Be3 a4 Nbd2 Bd7 Rc1', ply: 33, must: [] },
  { id: 'quiet-kid-f4', category: 'quiet', theme: 'Gains kingside space in a closed centre', fen: START, moves: 'd4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O Be2 e5 O-O Nc6 d5 Ne7 Ne1 Nd7 Nd3 f5 Bd2 Nf6 f3 f4', ply: 24, must: [] },
  { id: 'quiet-king-weakening', category: 'quiet', theme: 'Pushes the g-pawn in front of the castled king', fen: START, moves: 'e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3 d6 O-O O-O h3 a6 Re1 Ba7 Nbd2 Kh8 g4', ply: 19, must: [] },
  { id: 'quiet-moscow-trade', category: 'quiet', theme: 'Trades bishop for knight in a main line', fen: START, moves: 'd4 d5 c4 c6 Nf3 Nf6 Nc3 e6 Bg5 h6 Bxf6', ply: 11, must: [] },

  // --- Tactical combinations -------------------------------------------
  { id: 'tactic-fork-played', category: 'tactics', theme: 'Knight check forks king and queen', fen: 'r5k1/pp3ppp/b1q5/5N2/8/8/PP1Q1PPP/R5K1 w - - 0 1', moves: 'Ne7+ Kf8 Nxc6', ply: 1, must: ['queen'] },
  { id: 'tactic-fork-missed', category: 'tactics', theme: 'Misses a knight fork of king and queen', fen: 'r5k1/pp3ppp/b1q5/5N2/8/8/PP1Q1PPP/R5K1 w - - 0 1', moves: 'Rd1 Re8', ply: 1, must: ['queen'] },
  { id: 'tactic-pin-played', category: 'tactics', theme: 'Attacks a pinned knight with a pawn', fen: 'r3k3/pp3ppp/3p4/4n3/8/8/PP3PPP/2B1R1K1 w - - 0 1', moves: 'f4 f6 fxe5 dxe5 Rxe5+', ply: 1, must: ['knight'] },
  { id: 'tactic-pin-missed', category: 'tactics', theme: 'Lets a pinned knight escape', fen: 'r3k3/pp3ppp/3p4/4n3/8/8/PP3PPP/2B1R1K1 w - - 0 1', moves: 'h3 f6', ply: 1, must: ['knight'] },
  { id: 'tactic-discovered', category: 'tactics', theme: 'Bishop check uncovers an attack on the queen', fen: 'r4rk1/pp1q1ppp/8/8/8/3B4/PPP1QPPP/3R2K1 w - - 0 1', moves: 'Bxh7+ Kxh7 Rxd7', ply: 1, must: ['queen'] },
  { id: 'tactic-skewer', category: 'tactics', theme: 'Bishop check skewers king and rook', fen: '7r/p7/8/4k3/8/8/PP1B4/K7 w - - 0 1', moves: 'Bc3+ Kd5 Bxh8', ply: 1, must: ['rook'] },
  { id: 'tactic-punish-missed', category: 'tactics', theme: 'Castles instead of winning the loose knight', fen: START, moves: 'e4 c5 Nf3 d6 c3 Nf6 Be2 Nxe4 O-O', ply: 9, must: ['knight'] },
  { id: 'tactic-punish-played', category: 'tactics', theme: 'Queen check wins the loose knight', fen: START, moves: 'e4 c5 Nf3 d6 c3 Nf6 Be2 Nxe4 Qa4+ Nc6 Qxe4', ply: 9, must: ['knight'] },

  // --- Sacrifices --------------------------------------------------------
  { id: 'sac-legal', category: 'sacrifice', theme: 'Leaves the queen to be taken for a mating attack', fen: START, moves: 'e4 e5 Nf3 d6 Bc4 Bg4 Nc3 g6 Nxe5', ply: 9, must: [] },
  { id: 'sac-smothered', category: 'sacrifice', theme: 'Queen sacrifice for a smothered mate', fen: '5r1k/pp4pp/7N/8/2Q5/8/PP3PPP/6K1 w - - 0 1', moves: 'Qg8+ Rxg8 Nf7#', ply: 1, must: ['mate'] },
  { id: 'sac-greek-gift', category: 'sacrifice', theme: 'Bishop sacrifice on h7', fen: 'rnbq1rk1/pp1n1ppp/4p3/2ppP3/1b1P4/2NB1N2/PPP2PPP/R1BQK2R w KQ - 0 1', moves: 'Bxh7+ Kxh7 Ng5+', ply: 1, must: [] },
  { id: 'sac-greek-gift-unsound', category: 'sacrifice', theme: 'Bishop sacrifice on h7 that a bishop on e7 refutes', fen: 'rnbq1rk1/pp1nbppp/4p3/2ppP3/3P4/2PB1N2/PP3PPP/RNBQK2R w KQ - 0 1', moves: 'Bxh7+ Kxh7 Ng5+ Bxg5', ply: 1, must: ['bishop'] },

  // --- Defensive resources ---------------------------------------------
  { id: 'defence-meets-mate', category: 'defence', theme: 'Stops the mate threat on h7', fen: 'r1bq1rk1/ppp2ppp/2n5/3p3Q/3P4/3B4/PPP2PPP/R1B1K2R b KQ - 0 1', moves: 'g6 Qh6', ply: 1, must: [] },
  { id: 'defence-ignores-mate', category: 'defence', theme: 'Takes a pawn and is mated on h7', fen: 'r1bq1rk1/ppp2ppp/2n5/3p3Q/3P4/3B4/PPP2PPP/R1B1K2R b KQ - 0 1', moves: 'Nxd4 Qxh7#', ply: 1, must: ['mate'] },
  { id: 'defence-reti-holds', category: 'defence', theme: 'Réti: the king chases both pawns', fen: '7K/8/k1P5/7p/8/8/8/8 w - - 0 1', moves: 'Kg7 h4 Kf6', ply: 1, must: [] },
  { id: 'defence-reti-fails', category: 'defence', theme: 'Réti: pushes the pawn and loses', fen: '7K/8/k1P5/7p/8/8/8/8 w - - 0 1', moves: 'c7 Kb7', ply: 1, must: [] },
  { id: 'defence-diagonal-holds', category: 'defence', theme: 'The only king move that holds the pawn ending', fen: '8/8/8/8/1k6/8/1PK5/8 b - - 0 1', moves: 'Kc4 b3+', ply: 1, must: ['draw'] },
  { id: 'defence-diagonal-fails', category: 'defence', theme: 'Steps back and loses the pawn ending', fen: '8/8/8/8/1k6/8/1PK5/8 b - - 0 1', moves: 'Kb5 Kb3', ply: 1, must: [] },

  // --- Forced moves ------------------------------------------------------
  { id: 'forced-only-legal', category: 'forced', theme: 'The only legal move: block the check', fen: '6k1/5ppp/8/8/8/5N2/5PPP/3r2K1 w - - 0 1', moves: 'Ne1 Kf8', ply: 1, must: [] },
  { id: 'forced-recapture', category: 'forced', theme: 'Recaptures the queen', fen: 'r2qk2r/ppp2ppp/2n5/8/8/2N5/PPP2PPP/R2QK2R b KQkq - 0 1', moves: 'Qxd1+ Rxd1', ply: 2, must: [] },
  { id: 'forced-king-takes', category: 'forced', theme: 'The only legal move leaves bare kings', fen: '7k/8/8/8/8/8/6q1/7K w - - 0 1', moves: 'Kxg2', ply: 1, must: [] },

  // --- Pawn endings ------------------------------------------------------
  { id: 'pawn-king-ahead', category: 'pawn-ending', theme: 'King goes in front of its pawn', fen: '8/8/4k3/8/8/4K3/4P3/8 w - - 0 1', moves: 'Ke4 Kd6', ply: 1, must: [] },
  { id: 'pawn-king-sideways', category: 'pawn-ending', theme: 'King steps aside and the win is gone', fen: '8/8/4k3/8/8/4K3/4P3/8 w - - 0 1', moves: 'Kd3 Ke5', ply: 1, must: ['draw'] },
  { id: 'pawn-knight-pawn-push', category: 'pawn-ending', theme: 'Pushes the pawn too early', fen: '6k1/8/5K2/6P1/8/8/8/8 w - - 0 1', moves: 'g6 Kf8', ply: 1, must: ['draw'] },
  { id: 'pawn-knight-pawn-king', category: 'pawn-ending', theme: 'Takes the key square first', fen: '6k1/8/5K2/6P1/8/8/8/8 w - - 0 1', moves: 'Kg6 Kh8', ply: 1, must: [] },
  { id: 'pawn-race-wasted', category: 'pawn-ending', theme: 'Moves the king instead of running the pawn', fen: '8/7p/8/8/8/8/P7/k6K w - - 0 1', moves: 'Kg2 h5', ply: 1, must: [] },
  { id: 'pawn-race-run', category: 'pawn-ending', theme: 'Runs the passed pawn', fen: '8/7p/8/8/8/8/P7/k6K w - - 0 1', moves: 'a4 h5', ply: 1, must: [] },
  { id: 'pawn-trebuchet-right', category: 'pawn-ending', theme: 'Approaches the blocked pawns from the right square', fen: '8/8/8/3p4/3P1K2/8/2k5/8 w - - 0 1', moves: 'Ke5 Kc3', ply: 1, must: [] },
  { id: 'pawn-trebuchet-wrong', category: 'pawn-ending', theme: 'Walks into the mutual zugzwang and loses', fen: '8/8/8/3p4/3P1K2/8/2k5/8 w - - 0 1', moves: 'Kf5 Kd3', ply: 1, must: [] },

  // --- Rook endings ------------------------------------------------------
  { id: 'rook-lucena-check', category: 'rook-ending', theme: 'Lucena: drives the king away with check', fen: '1K6/1P1k4/8/8/8/8/r7/2R5 w - - 0 1', moves: 'Rd1+ Ke7', ply: 1, must: [] },
  { id: 'rook-lucena-trade', category: 'rook-ending', theme: 'Lucena: offers the rooks and throws away the win', fen: '1K6/1P1k4/8/8/8/8/r7/2R5 w - - 0 1', moves: 'Ra1 Rxa1', ply: 1, must: ['draw'] },
  { id: 'rook-lucena-bridge', category: 'rook-ending', theme: 'Lucena: builds the bridge on the fourth rank', fen: '1K6/1P2k3/8/8/8/8/r7/3R4 w - - 0 1', moves: 'Rd4 Ra1', ply: 1, must: [] },
  { id: 'rook-philidor-active', category: 'rook-ending', theme: 'Philidor: the rook goes behind once the pawn advances', fen: '4k3/7R/r3P3/3K4/8/8/8/8 b - - 0 1', moves: 'Ra1 Kd6', ply: 1, must: ['draw'] },
  { id: 'rook-philidor-passive', category: 'rook-ending', theme: 'Philidor: the rook goes passive and loses', fen: '4k3/7R/r3P3/3K4/8/8/8/8 b - - 0 1', moves: 'Ra8 Kd6', ply: 1, must: [] },
  { id: 'rook-philidor-third-rank', category: 'rook-ending', theme: 'Philidor: holds the sixth rank', fen: '4k3/7R/r7/3KP3/8/8/8/8 b - - 0 1', moves: 'Rb6 Rh8+', ply: 1, must: ['draw'] },

  // --- Difficult drawing positions -------------------------------------
  { id: 'draw-wrong-bishop', category: 'draw', theme: 'Rook pawn with the wrong bishop', fen: '7k/8/8/7P/8/3B4/8/K7 w - - 0 1', moves: 'h6 Kg8', ply: 1, must: ['draw'] },
  { id: 'draw-rook-pawn', category: 'draw', theme: 'Rook pawn with the king in the corner', fen: '7k/8/7K/7P/8/8/8/8 w - - 0 1', moves: 'Kg6 Kg8', ply: 1, must: ['draw'] },
  { id: 'draw-queen-rook-pawn', category: 'draw', theme: 'Queen against a rook pawn on the seventh, king far away', fen: '7K/8/8/8/8/6Q1/p7/1k6 w - - 0 1', moves: 'Qb3+ Ka1', ply: 1, must: ['draw'] },
  { id: 'draw-queen-takes-pawn', category: 'draw', theme: 'Takes the pawn with check instead of mating', fen: '8/8/8/8/8/1Q6/p1K5/k7 w - - 0 1', moves: 'Qxa2+ Kxa2', ply: 1, must: ['mate'] },

  // --- Promotion decisions ---------------------------------------------
  { id: 'promo-rook', category: 'promotion', theme: 'Promotes to a rook to avoid stalemate', fen: '8/5P1k/5K2/8/8/8/8/8 w - - 0 1', moves: 'f8=R Kh6 Rh8#', ply: 1, must: [] },
  { id: 'promo-queen-stalemate', category: 'promotion', theme: 'Promotes to a queen and stalemates', fen: '8/5P1k/5K2/8/8/8/8/8 w - - 0 1', moves: 'f8=Q', ply: 1, must: ['stalemate'] },
  { id: 'promo-knight', category: 'promotion', theme: 'Promotes to a knight with a fork, the only move that draws', fen: '8/1P1q4/K1k5/8/8/8/8/8 w - - 0 1', moves: 'b8=N+ Kc7 Nxd7', ply: 1, must: [] },
  { id: 'promo-queen-loses', category: 'promotion', theme: 'Promotes to a queen where only a knight holds', fen: '8/1P1q4/K1k5/8/8/8/8/8 w - - 0 1', moves: 'b8=Q Qd3+', ply: 1, must: ['knight'] },
  { id: 'promo-plain', category: 'promotion', theme: 'An ordinary winning promotion', fen: '8/P7/8/8/8/8/5k2/7K w - - 0 1', moves: 'a8=Q Ke3', ply: 1, must: [] },

  // --- Checkmates and stalemates ---------------------------------------
  { id: 'mate-back-rank', category: 'mate', theme: 'Back-rank mate in one, played', fen: '6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1', moves: 'Rd8#', ply: 1, must: ['mate'] },
  { id: 'mate-missed', category: 'mate', theme: 'Back-rank mate in one, missed', fen: '6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1', moves: 'h3 h6', ply: 1, must: ['mate'], missedMateInOne: true },
  { id: 'mate-queen-takes', category: 'mate', theme: 'Queen takes the rook with mate', fen: '3r2k1/5ppp/8/Q7/8/8/5PPP/3R2K1 w - - 0 1', moves: 'Qxd8#', ply: 1, must: ['mate'] },
  { id: 'mate-stalemate-blunder', category: 'mate', theme: 'King move stalemates with a queen up', fen: '7k/5Q2/5K2/8/8/8/8/8 w - - 0 1', moves: 'Kg6', ply: 1, must: ['stalemate'] },
  { id: 'mate-queen-and-king', category: 'mate', theme: 'Queen mates with the king supporting', fen: '7k/5Q2/5K2/8/8/8/8/8 w - - 0 1', moves: 'Qg7#', ply: 1, must: ['mate'] },
];
