"""Development-only. Checks claimed endgame results against Syzygy tables.

Input lines: FEN <tab> claim, where claim is w (White wins), b (Black wins) or
d (draw). Written by scripts/endgame-claims.mjs. Needs python-chess and a
folder with the WDL tables for the material involved. Nothing here ships.

    python scripts/syzygy-check.py <tablebase-folder> <claims.tsv> [max-examples]

A win that only exists without the fifty-move rule (a "cursed" win) is counted
separately: the claim is then neither confirmed nor refuted.
"""
import sys
import chess
import chess.syzygy

tables = chess.syzygy.open_tablebase(sys.argv[1])
limit = int(sys.argv[3]) if len(sys.argv) > 3 else 12
total = wrong = cursed = 0
examples = []
with open(sys.argv[2]) as claims:
    for line in claims:
        fen, claim = line.rstrip('\n').split('\t')
        board = chess.Board(fen)
        if not board.is_valid():
            continue
        total += 1
        if board.is_checkmate():
            wdl = -2
        elif board.is_stalemate() or board.is_insufficient_material():
            wdl = 0
        else:
            wdl = tables.probe_wdl(board)
        if abs(wdl) == 1:
            cursed += 1
            actual = 'cursed'
        elif wdl == 0:
            actual = 'd'
        else:
            actual = ('w' if board.turn == chess.WHITE else 'b') if wdl > 0 else ('b' if board.turn == chess.WHITE else 'w')
        if actual != claim:
            wrong += 1
            if len(examples) < limit and (wrong % 53 == 1 or wrong <= 4):
                examples.append(f'{fen}  claimed {claim}, tablebase {actual}')
print(f'{total} claims, {wrong} refuted ({cursed} cursed)')
for example in examples:
    print(' ', example)
sys.exit(1 if wrong else 0)
