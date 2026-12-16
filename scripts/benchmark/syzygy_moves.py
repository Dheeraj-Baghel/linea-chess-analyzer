"""Development-only. For each FEN on stdin (one per line) prints the Syzygy
result for the side to move and for every legal move (from the mover's side):
2 win, 0 draw, -2 loss (1 / -1 are results changed by the fifty-move rule).

    python syzygy_moves.py <tablebase-folder> < fens.txt > results.json
"""
import sys, json
import chess, chess.syzygy

tables = chess.syzygy.open_tablebase(sys.argv[1])
out = []
for line in sys.stdin:
    fen = line.strip()
    if not fen:
        continue
    board = chess.Board(fen)
    entry = {'fen': fen, 'valid': board.is_valid(), 'moves': []}
    try:
        entry['wdl'] = tables.probe_wdl(board)
    except Exception as error:  # material outside the available tables
        entry['error'] = str(error)
        out.append(entry)
        continue
    for move in board.legal_moves:
        san = board.san(move)
        board.push(move)
        if board.is_checkmate():
            result = 2
        elif board.is_stalemate() or board.is_insufficient_material():
            result = 0
        else:
            result = -tables.probe_wdl(board)
        board.pop()
        entry['moves'].append({'san': san, 'uci': move.uci(), 'wdl': result})
    out.append(entry)
json.dump(out, sys.stdout)
