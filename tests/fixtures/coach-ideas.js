// Hand-authored independent witnesses, not sentences captured from the writer.
// Lowercase men are Black. Each mutation removes a necessary condition.
const ready='4k3/8/8/8/8/8/P7/4K1NR w K - 0 1';
const offer={board:'Ka1 Pe2 kh8 pd5',play:'e2e4',reply:'d5e4',book:true};
const shelter='4k3/8/8/8/8/8/5PPP/4K2R w K - 0 1';
const space={board:'Kh1 Na1 Pa2 kh8',play:'a2a3',best:'a1c2'};
const castling='r5k1/8/8/8/8/8/P7/4K2R w K - 0 1';
const retreat={board:'Kd1 Nd4 Pb2 Ph2 kh8 ra8',play:'d4f3',best:'b2b3',reply:'a8a4 h2h3 a4d4'};
export const quietCases=[
  {kind:'offer',...offer,words:'White offers a [pawn:e4].',bad:{book:false},why:'this is not a Book move'},
  {kind:'offer-reply',...offer,words:'Black can take it for free.',bad:{board:'Ka1 Pe2 Nc3 kh8 pd5'},why:'a knight can take back'},
  {kind:'ahead',board:'Kh1 Ra1 Bb1 Nb2 Qd1 kh8 qd7 rd8',play:'d1d7',reply:'d8d7',cp:600,
    words:'White is ahead in material, and trading [queens:d7] leaves Black with less to fight back.',bad:{board:'Kh1 Ra1 Qd1 kh8 qd7 rd8'},why:'the material is level'},
  {kind:'develop',board:ready,play:'g1f3',words:'White brings the [knight:f3] out and can castle next.',bad:{board:ready.replace('w K','w -')},why:'castling rights are gone'},
  {kind:'ready',board:ready,play:'g1f3',words:'White can castle next.',bad:{board:'4k3/8/8/1b6/8/8/P7/4K1NR w K - 0 1'},why:'a bishop controls the crossing square'},
  {kind:'shield',board:shelter,play:'e1g1',words:'The [king:g1] now stands behind three [pawns:f2,g2,h2].',bad:{board:'4k3/8/8/8/8/5P2/6PP/4K2R w K - 0 1'},why:'only two pawns remain directly in front'},
  {kind:'rooks',board:'Ka2 Ra1 Rh1 Nb1 kg8',play:'b1c3',words:"Nothing stands between White's [rooks:a1,h1] now, so they protect each other.",bad:{board:'Ka2 Ra1 Rh1 Nb1 Bd1 kg8'},why:'a bishop remains in the way'},
  {kind:'file',board:'Kg1 Ra1 kh8',play:'a1d1',words:"White's [rook:d1] now stands on a file with no pawns.",bad:{board:'Kg1 Ra1 kh8 pd6'},why:'an enemy pawn is still on that file'},
  {kind:'bishops',board:'Kh1 Bc1 Bf1 Nd4 kh8 bc8 be6',play:'d4e6',words:'White still has both [bishops:c1,f1], and Black does not.',bad:{board:'Kh1 Bc1 Bf1 Nd4 kh8 bc8 be6 ba6'},why:'the opponent still has two bishops'},
  {kind:'centre-path',board:'Kh1 Bf1 Pe2 kh8',play:'e2e4',words:'White puts a [pawn:e4] in the centre and opens a path for the [bishop:f1].',bad:{board:'Kh1 Bf1 Pe2 Pd3 kh8'},why:'a second pawn still blocks the way beyond the vacated square'},
  {kind:'path',board:'Kh1 Bf1 Pe2 kh8',play:'e2e3',words:"White's [pawn:e3] opens a path for the [bishop:f1].",bad:{board:'Kh1 Bf1 Pe2 Pd3 kh8'},why:'only one square of room, not a path'},
  {kind:'passer',board:'Kh1 Ra1 Pd5 kh8',play:'a1d1',words:"White's [rook:d1] supports the passed [pawn:d5].",bad:{board:'Kh1 Ra1 Pd5 kh8 pc6'},why:'the pawn is not passed'},
  {kind:'near-passer',board:'Ke2 Pd5 kh8',play:'e2d3',words:"White's [king:d3] moves closer to the passed [pawn:d5].",bad:{play:'e2f1',words:"White's [king:f1] moves closer to the passed [pawn:d5]."},why:'the king moved farther away'},
  {kind:'unpin',board:'Ke1 Ne2 kh8 re8',play:'e1d1',words:"White's [knight:e2] is no longer pinned to the [king:d1].",bad:{board:'Ke1 Ne2 kh8 re8 pe6'},why:'another blocker prevented the original pin'},
  {kind:'post',board:'Kh1 Ne2 Pc3 kh8',play:'e2d4',words:"A [pawn:c3] protects White's [knight:d4] here, and no enemy pawn can chase it away.",bad:{board:'Kh1 Ne2 Pc3 kh8 pe6'},why:'an enemy pawn can still advance to chase the knight'},
  {kind:'diagonal',board:'Ka1 Bf1 kh8',play:'f1g2',words:"White's [bishop:g2] now looks down the long diagonal through the centre.",bad:{board:'Ka1 Bf1 Pe4 kh8'},why:'the path across the centre is blocked'},
  {kind:'return',board:'3r2k1/pq2Rp1p/1p4p1/2p5/2Qp3P/1P1R2P1/P1P2P1K/8 b - - 0 29',play:'b7e7',
    previous:{fen:'3r2k1/pq2rp1p/1p4p1/2p5/2Qp3P/1P1R2P1/P1P2P1K/4R3 w - - 3 29',played:'e1e7'},
    words:"Black's [queen:e7] takes back and protects the [pawn:c5].",bad:{previous:null},why:'the previous capture is missing'},
  {kind:'aim',board:'Kh1 Ra1 kh8 pd6 qd8',play:'a1d1',words:"White's [rook:d1] lines up with Black's [queen:d8], with only Black's [pawn:d6] between them.",bad:{board:'Kh1 Ra1 kh8 pd6 pd5 qd8'},why:'there are two blockers'},
  {kind:'entry',board:'7k/pp4b1/4Q1Bp/8/8/1P5P/P2r2PK/8 b - - 4 37',play:'d2d8',words:"This keeps White's [queen:e6] out of a square where it could give check.",bad:{play:'d2d3'},why:'the rook does not cover the dangerous entry'},
  {kind:'room',board:'Kh1 Na1 kh8',play:'a1c2',words:"From here White's [knight:c2] has much more room.",bad:{board:'Kh1 Na1 kh8 pb3'},why:'the knight is immediately lost on the new square'},
  {kind:'safe',board:'Kh1 Na1 kh8 ra8 pd4',play:'a1b3',words:"White's [knight:b3] moves out of reach and attacks Black's unprotected [pawn:d4].",bad:{board:'Kh1 Na1 kh8 pd4'},why:'the knight was never attacked'},
  {kind:'central',board:'Kh1 Nf3 kh8 pe6',play:'f3d4',words:"White's [knight:d4] attacks Black's unprotected [pawn:e6] from the centre.",bad:{board:'Kh1 Nf3 kh8 pe4',play:'f3d2',words:"White's [knight:d2] attacks Black's unprotected [pawn:e4] from the centre."},why:'the new attack is not from the centre'},
  {kind:'control',board:'Kh1 Ng1 kh8',play:'g1f3',words:'White brings the [knight:f3] out and controls two squares in the centre.',bad:{play:'g1h3',words:'White brings the [knight:h3] out and controls two squares in the centre.'},why:'the rim square controls no central square'},
  {kind:'pair',board:'Kh1 Nb1 Pe4 kh8 rd5',play:'b1c3',words:"White's [knight:c3] attacks Black's unprotected [rook:d5] and protects White's [pawn:e4].",bad:{board:'Kd2 Nb1 Pe4 Pd3 kh8 rd5 bb4'},why:'the pinned knight cannot make either capture'},
  {kind:'alt-room',...space,words:'Moving the [knight:a1] to a more active square was better.',bad:{play:'a1b3',words:'Moving the [knight:b3] to a more active square was better.'},why:'the played move gains just as much room'},
  {kind:'alt-path',board:'start',play:'a2a3',best:'e2e4',words:"Opening a path for White's [bishop:f1] was better.",bad:{play:'d2d4'},why:'the played move also frees the pieces'},
  {kind:'alt-develop',board:'start',play:'a2a3',best:'g1f3',words:'Bringing the [knight:g1] into the game was better.',bad:{play:'b1c3'},why:'both moves develop a piece'},
  {kind:'home',board:'start',play:'a2a3',best:'g1f3',words:'White still has two [bishops:c1,f1] and two [knights:b1,g1] on their starting squares.',bad:{words:'White still has two [bishops:c1,f1] and a [knight:g1] on their starting squares.'},why:'the count leaves out a knight on its home square'},
  {kind:'alt-centre',board:'start',play:'a2a3',best:'e2e4',words:'Taking space in the centre with a [pawn:e2] was better.',bad:{play:'d2d4'},why:'both moves put a pawn in the centre'},
  {kind:'alt-file',board:'Kh1 Ra1 Pa2 kh8 pd5',play:'a2a3',best:'a1d1',words:'Moving the [rook:a1] to a file with no friendly pawns was better.',bad:{board:'Kh1 Ra1 Pa2 Pd2 kh8 pd5'},why:'a friendly pawn is still in the way'},
  {kind:'alt-castle',board:castling,play:'a2a3',best:'e1g1',words:"Castling was better: White's [king:e1] is still in the middle.",bad:{play:'e1f1',words:"Castling was better: White's [king:f1] is still in the middle."},why:'the king is no longer on a middle file'},
  {kind:'gap',board:'Kg1 Pf2 Pg2 Ph2 Pa2 kh8 qd8',play:'f2f4',best:'a2a3',reply:'d8b6',words:"Black's [queen:d8] gives check through the gap left by White's [pawn:f4].",bad:{reply:'d8d7'},why:'the opponent never uses the gap'},
  {kind:'recapture',board:'Kh1 Qc1 Pe3 Pf2 Pa2 ka8 pf4 bg5',play:'e3f4',best:'a2a3',reply:'g5f4',words:"Black's [bishop:g5] takes back and attacks White's [queen:c1].",bad:{board:'Kh1 Qd1 Pe3 Pf2 Pa2 ka8 pf4 bg5',words:"Black's [bishop:g5] takes back and attacks White's [queen:d1]."},why:'it is a plain recapture without a queen attack'},
  {kind:'doubled',board:'Kh1 Pe3 Pf2 Pa2 kh8 pf4 rd8',play:'e3f4',best:'a2a3',reply:'d8f8',words:"Black's [rook:d8] attacks one of White's two [pawns:f2,f4] on the same file.",bad:{board:'Kh1 Pe3 Pf2 Pd2 Pa2 kh8 pf4 pd4 rd8',best:'e3d4'},why:'the better move also doubles pawns'},
  {kind:'isolated',board:'Kh1 Pc3 Pd4 Pa2 kh8 pe5 rb8',play:'d4e5',best:'a2a3',reply:'b8c8',words:"Black's [rook:b8] attacks White's [pawn:c3], which has no friendly pawn on either neighbouring file.",bad:{board:'Kh1 Pc3 Pd4 Pa2 Pb2 kh8 pe5 rb8'},why:'a neighbouring pawn still exists'},
  {kind:'queen',board:'Ke1 Qd1 Bc1 Bf1 Nb1 Ng1 Pa2 ka8 ng8',play:'d1h5',best:'a2a3',reply:'g8f6',words:"White's [queen:h5] comes out early, and Black's [knight:g8] can attack it next.",bad:{reply:'g8e7'},why:'the knight does not attack the queen'},
  {kind:'rights',board:castling,play:'e1d1',best:'e1g1',reply:'a8d8',words:"This gives up the right to castle, and Black's [rook:a8] checks the [king:d1] in the middle.",bad:{reply:'a8a7'},why:'the saved reply does not check the uncastled king'},
  {kind:'retreat',...retreat,words:"White's [knight:f3] steps back although nothing attacked it, and Black's [rook:a8] uses the vacated square to give check.",bad:{board:'Kd1 Nd4 Pb2 Ph2 kh8 ra8 pc5'},why:'a pawn already attacked the knight'},
  {kind:'repeat',...retreat,board:'Kd1 Nd4 Pb2 Ph2 Nb1 Bc1 kh8 ra8',history:true,words:"White moves the same [knight:f3] again while two others are still at home, and Black's [rook:a8] uses the vacated square to give check.",bad:{history:false},why:'the previous move of the same piece is not established'},
];
