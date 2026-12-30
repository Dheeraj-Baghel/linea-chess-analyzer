// Tiny teaching positions. Upper case is White. A mark has a square, a
// dashed line two squares; > denotes a playable move, never a later ray.
const tones={r:'danger',g:'good',b:'active',y:'key',p:'gift'};
const labels={r:'in danger',g:'recommended square',b:'active',y:'key to the idea',p:'offered piece'};
function fen(setup,turn='w',rights='-',ep='-',clock=0) {
  if (setup.includes('/')) return setup;
  const rows=Array.from({length:8},()=>Array(8).fill('.'));
  for (const [piece,file,rank] of setup.split(' ')) {
    const row=rows[8-Number(rank)],col=file.charCodeAt(0)-97;
    if (row[col]!=='.') throw Error('Duplicate square: '+file+rank);
    row[col]=piece;
  }
  const cells=rows.map(row=>row.join('').replace(/\.+/g,empty=>empty.length)).join('/');
  return `${cells} ${turn} ${rights} ${ep} ${clock} ${clock ? 100 : 40}`;
}
function board(setup,move,ink,caption,...state) {
  const marks=[],arrows=[];
  for (const token of ink.split(' ')) {
    const code=token[0],tone=tones[code],line=token[1]!== '>';
    for (const item of token.slice(2).split(',')) {
      if(item.length===2) marks.push({square:item,tone,label:labels[code]});
      else arrows.push({from:item.slice(0,2),to:item.slice(2),type:line?'line':'move',tone,label:caption});
    }
  }
  return {fen:fen(setup,...state),move:move||null,marks,arrows,caption};
}
const checks='6k1/6p1/8/7Q/8/8/rq4PP/7K w - - 0 1';
export const boards={
  fork:board('2r3k1/5ppp/8/3N4/8/8/5PPP/6K1 w - - 0 1','d5e7','y:e7 r:e7g8,e7c8,g8,c8','The knight attacks the king and rook together.'),
  'royal-fork':board('2q3k1/5ppp/8/3N4/8/8/5PPP/6K1 w - - 0 1','d5e7','y:e7 r:e7g8,e7c8,g8,c8','The king must answer before the queen can escape.'),
  pin:board('Ka1 Bc1 kd8 nf6','c1g5','y:f6 r:g5d8','The knight must stay between bishop and king.'),
  'absolute-pin':board('Kg1 Re1 ke8 ne5',null,'y:e5 r:e1e8','The knight has no legal move.','b'),
  'relative-pin':board('3q2k1/5ppp/5n2/8/8/8/4QPPP/2B3K1 w - - 0 1','c1g5','y:f6 r:g5d8','Moving the knight would expose the queen.'),
  skewer:board('Kb1 Rh1 kd5 qd8','h1d1','r:d5,d1d8 y:d8','The king must step off the line of the rook.'),
  'discovered-attack':board('4q1k1/8/8/8/4B3/6P1/8/4R1K1 w - - 0 1','e4h7','y:e4 r:h7g8,g8,e1e8,e8','The bishop checks and lets the rook attack the queen.'),
  'discovered-check':board('4k3/8/1q6/8/8/4B3/6P1/4R1K1 w - - 0 1','e3b6','y:e3,b6 r:e1e8,e8','The bishop takes the queen while the rook gives check.'),
  'double-check':board('Kh1 Re1 Be2 ke8','e2b5','r:e8,e1e8,b5e8','Only the king can answer these two checks.'),
  deflection:board('3r2k1/5ppp/8/3n4/8/8/5PPP/3QR1K1 w - - 0 1','d1d5','p:d5 y:d8 b:e1e8 r>d8d5','Taking the queen would leave the last row without its guard.'),
  decoy:board('3q2k1/5p2/8/4N3/8/8/6P1/6KR w - - 0 1','h1h8','p:h8 r:h8g8,g8 y:d8,e5','Taking the rook would invite a knight fork.'),
  overloading:board('5rk1/5ppp/5n2/3b4/8/2NQ4/2B5/6K1 w - - 0 1','c3d5','y:f6,d5,h7 b:f6d5,f6h7','If the knight takes back, the queen gives checkmate.'),
  'removing-the-defender':board('6k1/3b2p1/5n2/6B1/8/8/6P1/3R2K1 w - - 0 1','g5f6','y:f6 r:d1d7,d7','The bishop took the knight that guarded the other bishop.'),
  'x-ray':board('Kc2 Ra1 Na3 kh8 ra7',null,'y:a3,a7 b:a1a7','The rooks face each other through the knight.'),
  'in-between-move':board('3qr1k1/5pp1/7p/8/3n4/5N2/5PPP/3QR1K1 w - - 0 1','e1e8','r:g8,e8g8 y:d4 b:d1d4','White checks before taking the knight back.'),
  desperado:board('5r1N/5pk1/6p1/8/8/8/5PPP/3R2K1 w - - 0 1','h8f7','p:f7 r>f8f7','The trapped knight takes a pawn before it is lost.'),
  'greek-gift':board('Kg1 Bd3 Nf3 Qd1 kg8 rf8 pf7 pg7 ph7','d3h7','p:h7 r:g8,h7g8 b:f3,d1','The bishop invites the king out towards knight and queen.'),
  'exchange-sacrifice':board('Kg1 Rc1 Pa6 ke8 nc6 pb7','c1c6','p:c6 y:a6 r>b7c6','Taking the rook lets the edge pawn run.'),
  underpromotion:board('8/q1P1k3/8/8/8/8/6P1/7K w - - 0 1','c7c8n','y:c8 r:c8e7,c8a7,e7,a7','Only a knight gives this check and attacks the queen.'),
  'trapped-piece':board('Kf3 Rh8 ka1 nh1',null,'r:h1,h8h1 b:f2,g3','The king covers both places the knight could land.','b'),
  'hanging-piece':board('Kg1 Rb1 kh8 nb6',null,'r:b6 r>b1b6','The rook can take the knight without being taken back.'),
  'unprotected-piece':board('Kg1 Ne4 kg8 rb8',null,'y:e4','Nobody guards the knight, but nobody attacks it yet.'),
  pressure:board('Kg1 Ra1 kg8 pc6 pb7','a1c1','b:c1c6,b7c6 y:c6','The rook eyes a pawn that another pawn protects.'),
  sacrifice:board('Ka1 Rh1 Qe2 Ng5 kg8 rf8 pf7 pg7','h1h8','p:h8 r:g8,h8g8 b:e2,g5','Giving up the rook draws the king into a mating net.'),

  tempo:board('rnb1kbnr/ppp1pppp/8/3q4/8/8/PPPP1PPP/RNBQKBNR w KQkq - 0 3','b1c3','b:c3 r:c3d5,d5','White brings out a knight while attacking the queen.'),
  initiative:board('Kg1 Qe5 Re1 kh7 pg7 ph6','e5f5','r:h7,f5h7 b:e1','Black must answer the queen before the rook joins in.'),
  prevention:board('3r2k1/R4ppp/8/8/8/8/5PPP/6K1 w - - 0 1','h2h3','b:g1,h2','Without this quiet move, Black’s rook could give checkmate.'),
  fianchetto:board('Ke1 Bf1 Pf2 Pg3 Ph2 ke8','f1g2','b:g2,g2a8 y:g3','The bishop looks through the middle from behind its pawn.'),
  'bishop-pair':board('Kg1 Bb2 Bc4 kg8 nf6',null,'b:b2,c4,b2f6,c4g8','The bishops reach across squares of both colours.','b'),
  outpost:board('Kg1 Nf4 Pc4 kg8 pc5 pf6','f4d5','y:d5 b:c4,c4d5','A pawn holds the knight beyond the enemy pawns.'),
  'weak-square':board('Kg1 Pc5 kg8 pc6 pe6',null,'y:d6 b:c5d6','Both black pawns have passed the highlighted square.'),
  'backward-pawn':board('Kg1 Pc4 Pd3 Pe4 kg8 pc5 rd8',null,'y:d3,d4 b:c4,e4 r:c5d4,d8d3','The middle pawn falls behind and cannot safely catch up.'),
  'isolated-pawn':board('Kg1 Pa2 Pd4 Pg2 kg8 rd8',null,'y:d4 r:d8d4','No friendly pawn can come alongside the middle pawn.'),
  'doubled-pawns':board('Kg1 Pc2 Pb2 kg8 nc3','b2c3','y:c2,c3','The rear pawn cannot pass the one in front.'),
  'passed-pawn':board('Ka1 Pd5 ka8 pc5 pf6',null,'y:d5 b:d5d8','No black pawn stands ahead on the three nearby columns.'),
  'pawn-islands':board('Kg1 Pa2 Pb2 Pd3 Pf2 Pg2 kh8',null,'y:a2,b2,d3,f2,g2','Two empty columns split the white pawns into three groups.'),
  'minority-attack':board('1r4k1/pp3pp1/2p5/8/PP6/8/5PPP/1R4K1 w - - 0 1','b4b5','y:b5,c6 r:b5c6','Two white pawns challenge three black ones.'),
  'open-file':board('Kg1 Ra1 Pc3 ke8 pe6','a1d1','b:d1,d1d8','No pawn stands on this column.'),
  'half-open-file':board('Kg1 Ra1 Pc3 ke8 pd6','a1d1','b:d1 r:d6,d1d6','The only pawn on this column belongs to Black.'),
  'bad-bishop':board('Kg1 Bc1 Pb2 Pd2 kg8 pb3 pd3',null,'y:c1,b2,d2','Two locked pawns shut in their own bishop.'),
  'strong-knight':board('Kg1 Nd5 Pc4 kg8 pc5 pe5 rb6',null,'y:d5 b:c4d5 r:d5b6,b6','The protected knight reaches over the pawns to attack a rook.'),
  'king-safety':board('Kg1 Pf2 Pg2 Ph2 Rf1 kg8 qd6',null,'b:g1,f2,g2,h2','The king’s shelter interrupts the queen’s diagonal.'),
  'pawn-shield':board('Kg1 Pf2 Pg2 Ph2 kg8',null,'b:g1,f2,g2,h2','Three pawns guard the front of the king.'),
  space:board('Kg1 Pc4 Pd4 Pe4 kg8 pd6 pe6',null,'b:c4,d4,e4,c5,d5,e5','Three pawns keep enemy pieces off the next row.'),
  'piece-activity':board('Kg1 Na1 kg8 ph7','a1b3','b:b3,c5,d4,d2,a5','The knight can reach more squares after leaving the corner.'),
  'colour-weakness':board('Kg1 Pf3 Pg2 Ph3 ke8 bc5',null,'y:f2,g3,h2 r:c5g1,g1','The bishop checks through one of three dark gaps.'),
  'escape-square':board('Kg1 Pf2 Pg2 Ph2 ka8','h2h3','b:g1,h2','The king can use the square the pawn left.'),
  'connected-rooks':board('Kg1 Ra1 Rf1 Nb1 kg8','b1c3','b:a1,f1,a1f1','Moving the knight lets the rooks protect each other.'),
  development:board('Ke1 Ng1 ke8 pe7','g1f3','b:f3,d4,e5','The knight comes out and reaches two central squares.'),

  'back-rank-mate':board('Kb2 Ra1 kh8 pg7 ph7','a1a8','r:h8,a8h8 y:g7,h7','The king’s own pawns seal the exits.'),
  'smothered-mate':board('Ka1 Nd6 kh8 rg8 pg7 ph7','d6f7','r:h8,f7h8 y:g8,g7,h7','The knight jumps over the king’s crowded shelter.'),
  'arabian-mate':board('Ka1 Rg1 Nf6 kh8','g1g8','r:h8,g8h8 b:f6,f6g8,h7','The knight protects the rook and covers the corner exit.'),
  'anastasia-mate':board('Ka2 Ra1 Ne7 kh7 pg7','a1h1','r:h7,h1h7 y:g7 b:e7,g8,g6','A knight covers both exits beside the blocking pawn.'),
  'boden-mate':board('Ka1 Bb5 Be5 kc8 rd8 pd7','b5a6','r:c8,a6c8 b:e5,c7,b8 y:d7,d8','Crossing bishop lines leave the king no escape.'),
  'opera-mate':board('Ka1 Rd1 Bg5 ke8 pf7','d1d8','r:e8,d8e8 b:g5,g5d8,e7 y:f7','The bishop guards the rook and the king’s way forward.'),
  'hook-mate':board('Ka1 Ra6 Ng4 Ph3 kh5 pg5','a6h6','r:h5,h6h5 b:h3g4,g4h6 y:g5','Pawn protects knight, knight protects rook, rook gives mate.'),
  'epaulette-mate':board('Ka1 Qb6 ke8 rd8 rf8','b6e6','r:e8,e6e8 y:d8,f8','The two rooks trap their king between them.'),
  'dovetail-mate':board('Kf3 Qh4 kd5 pc5 pd6','h4e4','r:d5,e4d5 y:c5,d6 b:f3e4','The queen checks diagonally beside two blocked exits.'),
  'swallows-tail-mate':board('Kd3 Qh4 kd5 pc6 pe6','h4d4','r:d5,d4d5 y:c6,e6 b:d3d4','The queen checks straight on; the far corners are blocked.'),
  'corridor-mate':board('Ka2 Ra1 kh5 pg4 pg5 pg6','a1h1','r:h5,h1h5 y:g4,g5,g6','A wall of pawns traps the king along the edge.'),
  'scholars-mate':board('r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4','h5f7','r:e8,f7e8 b:c4f7','The bishop guards the queen on the king’s weak pawn.'),
  'fools-mate':board('rnbqkbnr/pppp1ppp/8/4p3/6P1/5P2/PPPPP2P/RNBQKBNR b KQkq - 0 2','d8h4','r:e1,h4e1 y:f2,g3','Two pawn moves leave a clear diagonal to the king.'),
  'legals-mate':board('r2q1bnr/ppp1kBpp/2np4/4N3/4P3/2N5/PPPP1PPP/R1BbK2R w KQ - 1 7','c3d5','r:e7,d5e7 b:e5,f7 y:d1','The knights and bishop finish without their queen.'),
  'perpetual-check':board(checks,'h5e8','r:e8g8,g8 y:h5','The queen checks from two squares and Black cannot escape.'),
  'mating-net':board('Ka1 Rg1 Rb7 Bc2 kh8',null,'y:h8 b:b7,g1 g>b7b8','Rooks and bishop cover every exit. One check ends it.'),

  'active-king':board('Ke3 Pd5 kg7','e3d4','b:d4,d4d5 y:d5','The king steps up to protect its pawn.'),
  opposition:board('Kd5 Pd4 kd7',null,'y:d5,d7,d6','Black must give way to the white king.','b'),
  'distant-opposition':board('Kc4 Pd4 kc8',null,'y:c4,c8 b:c5,c6,c7','Black steps closer; White can keep the kings lined up.','b'),
  zugzwang:board('Kd5 Pd4 kd7',null,'y:d5,d7,d6','White would win if Black had to move first.'),
  triangulation:board('2k5/8/p1P5/P2K4/8/8/8/8 w - - 0 1','d5c4','y:d5,c4,d4 b:c8','White walks a triangle and leaves Black to move.'),
  'rule-of-the-square':board('Ka1 Pc5 kh6',null,'y:c5,c8,f8,f5 b:c5c8','The king is too far away, even moving first.','b'),
  'key-squares':board('Kd4 Pd3 kd7',null,'g:c5,d5,e5','Any of these three squares gives the white king a win.'),
  'outside-passed-pawn':board('Ke4 Pa5 Pg3 Ph2 ke6 pg6 ph7',null,'y:a5 b:a5a8','The lone runner can pull Black away from the other pawns.'),
  'protected-passed-pawn':board('Ka1 Pd5 Pc4 ke5',null,'y:d5 b:c4,c4d5','The king cannot take the pawn while its neighbour guards it.','b'),
  'connected-passed-pawns':board('Ka1 Pd5 Pe5 kh8',null,'y:d5,e5 b:d6,e6','Whichever pawn advances first will have a guard.'),
  'wrong-bishop':board('Kc6 Pa6 Bd4 ka8',null,'y:a6,a8 b:d4','The bishop can never reach the corner the pawn needs.'),
  lucena:board('3K4/3P2k1/8/8/8/8/2r5/5R2 w - - 0 1',null,'y:d7,d8 b:f1,f1f8 g>f1f4','The white rook can prepare cover before the king steps out.'),
  philidor:board('Ke1 Ra3 kd4 pe4 rh7',null,'b:a3,a3h3 y:e1','The rook bars the third row until the pawn advances.'),
  'building-a-bridge':board('Kc5 Pc7 Rd4 kf7 rc1','d4c4','b:c4,c5c4 y:c7','The king protects the rook as it blocks the check.'),
  'active-rook':board('Kg1 Ra1 kg8 pb7 pf7 ph7','a1a7','b:a7 r:a7b7,b7','The rook attacks the pawns from the side.'),
  fortress:board('Kb6 Pa5 Bd4 ka8',null,'y:a8 b:a6,a5,d4','Black stays near the corner despite being a bishop down.','b'),
  breakthrough:board('Kh1 Pa5 Pb5 Pc5 kh8 pa7 pb7 pc7','b5b6','p:b6 y:a5,c5','Which outside pawn can run depends on which pawn takes.'),
  repetition:board(checks,'h5e8','r:e8g8,g8 y:h5','The queen and king can return to this exact position.'),
  'stalemate-trick':board('Ka1 Rc2 kc3 qb3','c3c2','y:a1,c2,b3','Black took the last rook but left White no move.','b'),

  material:board('6k1/5ppp/4n3/8/8/8/5PPP/3R2K1 w - - 0 1',null,'b:d1 y:e6','White is ahead: a rook counts more than a knight.'),
  pgn:board('Ke1 Ra1 ke8 ra8','a1a8','y:a1,a8 r:a8e8','A game record can replay this capture and check.'),
  fen:board('Kg1 Pf2 Pg2 Ph2 kg8 rd8',null,'y:g1,g8 b:d8','A position record can restore this board with Black to move.','b'),
  promotion:board('Ke1 Pb7 kh7','b7b8q','y:b8','The pawn reaches the edge and becomes a queen.'),
  notation:board('Ke1 Nb1 Nf1 ke8','b1d2','y:b1,d2,f1','The starting column tells us which knight moved.'),
  eco:board('rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1','c7c5','y:e4,c5','These first two moves start the Sicilian Defence.'),
  castling:board('Ke1 Rh1 Pf2 Pg2 Ph2 ke8','e1g1','b:g1,f1 y:e1,h1','The king moves two squares and the rook crosses it.','w','K'),
  'en-passant':board('Ka1 Pe5 kh8 pd5','e5d6','y:d5,d6','White takes the pawn as if it moved one square.','w','-','d6'),
  stalemate:board('Kc6 Qb6 ka8',null,'y:a8 b:a7,b7,b8','Black has no move, but the king is not in check.','b'),
  'threefold-repetition':board('Ke1 Ng1 ke8 pe7 ng8',null,'y:g1,g8','Both knights can go out and back twice.'),
  'fifty-move-rule':board('Kh1 Ra1 kh8','a1a2','y:a2','This quiet rook move completes the required count.','w','-','-',99),
};
