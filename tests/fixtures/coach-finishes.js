// Before the last move. Each second diagram is *also* mate but a critical
// square is covered differently. Opening twins lose the full game history.
export const patterns = [
  ['a back-rank mate','a1a8','Kb2 Ra1 kh8 pg7 ph7','Kf6 Ra1 kh8 ph7'],
  ['a smothered mate','d6f7','Ka1 Nd6 kh8 rg8 pg7 ph7','Ka1 Nd6 Bc2 kh8 rg8 pg7'],
  ['an Arabian mate','g1g8','Ka1 Rg1 Nf6 kh8','Kf7 Rg1 Bc2 kh8'],
  ['Anastasia’s mate','a1h1','Ka2 Ra1 Ne7 kh7 pg7','Ka2 Ra1 Bf7 kh7 pg7'],
  ['Boden’s mate','b5a6','Ka1 Bb5 Be5 kc8 rd8 pd7','Ka1 Bb5 Be5 kc8 rd8 Pe6'],
  ['an Opera mate','d1d8','Ka1 Rd1 Bg5 ke8 pf7','Kg6 Rd1 Bg5 ke8'],
  ['a hook mate','a6h6','Ka1 Ra6 Ng4 Ph3 kh5 pg5','Ka1 Ra6 Ng4 Bf3 kh5 pg5'],
  ['an epaulette mate','b6e6','Ka1 Qb6 ke8 rd8 rf8','Ka1 Qb6 Bc7 ke8 rf8'],
  ['a dovetail mate','h4e4','Kf3 Qh4 kd5 pc5 pd6','Kf3 Qh4 kd5 Pb4 pd6'],
  ['a swallow’s tail mate','h4d4','Kd3 Qh4 kd5 pc6 pe6','Kd3 Qh4 kd5 Pb5 pe6'],
  ['a corridor mate','a1h1','Ka2 Ra1 kh5 pg4 pg5 pg6','Kf3 Ra1 kh5 pg5 pg6'],
];
export const traps = [
  ['Fool’s mate','f3 e5 g4 Qh4#'],
  ['Scholar’s mate','e4 e5 Bc4 Nc6 Qh5 Nf6 Qxf7#'],
  ['Legal’s mate','e4 e5 Nf3 d6 Bc4 Bg4 Nc3 Nc6 Nxe5 Bxd1 Bxf7+ Ke7 Nd5#'],
];
export const finishKinds=['board','next','miss','how','door','name','line','chance','draw'];
