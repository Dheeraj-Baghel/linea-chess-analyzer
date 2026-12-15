"""Development-only reference for the exact endgame results in src/kpk.js and
src/endgameCoach.js.

Writes every valid position of king and one piece (pawn, queen or rook) against
a lone king with its Syzygy result, seen from the side to move (2 win, 0 draw,
-2 loss). Needs python-chess and a folder holding KPvK.rtbw, KQvK.rtbw and
KRvK.rtbw. Nothing here ships with the app.

    python scripts/endgame-reference.py <tablebase-folder> <output.tsv>
    node scripts/validate-endgames.mjs <output.tsv>
"""
import sys
import chess
import chess.syzygy

tables = chess.syzygy.open_tablebase(sys.argv[1])
count = 0
with open(sys.argv[2], 'w') as out:
    for piece_type in (chess.PAWN, chess.QUEEN, chess.ROOK):
        squares = range(8, 56) if piece_type == chess.PAWN else range(64)
        for color in (chess.WHITE, chess.BLACK):
            for square in squares:
                for white_king in range(64):
                    for black_king in range(64):
                        if len({square, white_king, black_king}) < 3 or chess.square_distance(white_king, black_king) <= 1:
                            continue
                        for turn in (chess.WHITE, chess.BLACK):
                            board = chess.Board(None)
                            board.set_piece_at(white_king, chess.Piece(chess.KING, chess.WHITE))
                            board.set_piece_at(black_king, chess.Piece(chess.KING, chess.BLACK))
                            board.set_piece_at(square, chess.Piece(piece_type, color))
                            board.turn = turn
                            if not board.is_valid():
                                continue
                            if board.is_checkmate():
                                result = -2
                            elif board.is_stalemate():
                                result = 0
                            else:
                                result = tables.probe_wdl(board)
                            out.write(f'{board.fen()}\t{result}\n')
                            count += 1
print(count, 'positions')
