// Each position is reached from its parent by one legal move. The arrow
// describes a relationship in this position, not necessarily a legal move.
import { Chess } from 'chess.js';
export const positions = {};
function add(id, parent, san, title, text, arrow, choice, subtitle) {
  const prev = positions[parent];
  const chess = new Chess(prev?.fen);
  if (san) chess.move(san, {strict:true});
  positions[id] = {id, parent, san, title, text, arrow, choice, subtitle, fen:chess.fen(), path:[...(prev?.path || []),id], children:[]};
  if (prev) prev.children.push(id);
}
add('start',null,null,'Where do we start?','White wants room for the pieces and a foothold in the center. Move the king’s pawn two squares to open a diagonal for the bishop on f1.','e2e4');
add('e4','start','e4','One pawn opens two doors','Look behind the pawn. Both the queen and the bishop on f1 now have a way out. The pawn also controls d5, making it harder for Black to occupy that square.','f1c4');
add('e5','e4','e5','Black stakes a claim','Black mirrors your move. The pawn on e5 guards d4, so you can’t simply put two pawns in the center without expecting a fight. Can you attack e5 while developing a piece?','e5d4');
add('nf','e5','Nf3','Make Black answer a question','Your knight leaves the back rank and attacks the pawn on e5. Black can defend it with a pawn, but developing a piece at the same time is more efficient.','f3e5');
add('nc','nf','Nc6','A defender joins the game','The knight on c6 protects e5. Taking that pawn now would lose your knight after …Nxe5. Instead, bring out the bishop on f1 and point it at Black’s king.','c6e5');
add('idea','nc','Bc4','Why put the bishop on c4?','Follow the diagonal to f7. Only the king guards this pawn. Your bishop puts pressure on it, but if it takes alone, the king can take it back.\nYou’ve also cleared the way to castle. Now Black’s reply will shape your plan.','c4f7');
add('piano','idea','Bc5','Black has the same idea','Look at f2. Black’s bishop now points at your king’s weakest pawn, just as yours points at f7. You can challenge that bishop in the center or secure your king first.','c5f2','Match your bishop','Giuoco Piano · Build a pawn center');
add('knights','idea','Nf6','Your e4 pawn is under attack','The knight threatens to take your central pawn. You can protect it, or give Black a more urgent problem on f7. Which kind of game would you like?','f6e4','Attack your e4 pawn','Two Knights · Defend or counterattack');
add('prep','piano','c3','A small move with a big job','The pawn on c3 supports d4. If Black trades pawns there, you can recapture with a pawn instead of exposing your queen. The price? Your other knight can no longer develop to c3.','c3d4','Prepare a central push','Make room for two pawns side by side');
add('counter','prep','Nf6','Black doesn’t wait','Black attacks e4. Instead of stopping to defend it, push the d-pawn two squares. Look for the two things that pawn will attack.','f6e4');
add('push','counter','d4','One push, two targets','Your pawn attacks the bishop on c5 and the pawn on e5. If Black takes on d4, remember why you played c3.','d4c5');
add('trade','push','exd4','Which pawn takes back?','The black pawn now threatens to take on c3. Recapture from c3 to rebuild your center and attack the bishop again.','c3d4');
add('center','trade','cxd4','You’ve built the center','The pawns on d4 and e4 stand side by side. Your d-pawn attacks the bishop again, and c3 is free for your knight. But your king is still in the middle. Black has a check.','d4c5');
add('check','center','Bb4+','The price of playing quickly','Black saves the bishop with check. The diagonal to e1 opened when your d-pawn advanced. A practical answer is to put your other bishop in the way.','b4e1');
add('block','check','Bd2','Develop while meeting a threat','The bishop blocks the check and attacks its opposite number. If Black trades bishops, your knight can recapture on d2. Next, look to castle before Black challenges your center with …d5.','d2b4');
add('quiet','piano','d3','Keep the tension','Your d-pawn protects e4 and opens the diagonal for the bishop on c1. You’re delaying d4, not giving it up. First get your king safe.','d3e4','Take the quieter route','Giuoco Pianissimo · Castle and improve your pieces');
add('quietN','quiet','Nf6','The pawn is already covered','Black develops with an attack on e4, but your d3 pawn can take back. Use the time to castle.','d3e4');
add('castle','quietN','O-O','A safe king and an active rook','The rook arrived on f1. It can move to e1 to support your pawn and make room for a knight. Black also needs to finish developing.','f1e1');
add('d6','castle','d6','Black reinforces e5','The d6 pawn backs up e5 and frees the bishop on c8. Prepare d4 with c3, just as in the faster line.','d6e5');
add('slowC','d6','c3','Where will your knight go?','The c-pawn supports d4, but it blocks the knight’s natural square. There’s another route: d2, then f1, then g3. First the rook needs to move.','b1d2');
add('blackCastle','slowC','O-O','Both kings are safe','This is a good time to improve the rook. Moving it to e1 supports your e-pawn and frees f1 for the knight.','f1e1');
add('rook','blackCastle','Re1','A plan beyond the opening','If Black gives you time, bring the knight from b1 through d2 and f1 to g3, where it eyes f5. Watch for …d5 along the way. A fight in the center matters more than finishing the route.','b1d2');
add('defend','knights','d3','Defend and develop','Your pawn now protects e4 and frees the bishop on c1. If Black develops the bishop to c5, you’ll reach the same position as in the quiet Italian.','d3e4','Protect the pawn','Keep your center and prepare to castle');
add('transpose','defend','Bc5','Two paths, one position','Try reaching this board with …Bc5 first, then d3 and …Nf6. The order changed but the position didn’t. This is called a transposition. You can castle here too.','e1g1');
add('attack','knights','Ng5','Two attackers, one defender','Your knight joins the bishop against f7. A knight landing there would attack the queen and rook at once. Black can interrupt the bishop’s diagonal before that happens.','g5f7','Double the pressure','Knight Attack · Make Black find a defense');
add('break','attack','d5','Block the bishop, hit the center','Black’s pawn cuts the bishop off from f7 and attacks it at the same time. If the knight takes on f7 alone, the king can take it. Remove the blocker with your e-pawn.','d5c4');
add('take','break','exd5','Should Black take back?','Your own pawn now blocks the bishop. Black can leave the pawn in place and chase the bishop away, or recapture immediately and risk a dangerous sacrifice.','c4d5');
add('safe','take','Na5','Chase the attacker away','The knight attacks the bishop instead of taking your pawn. Black is willing to give up a pawn for activity. A useful response is Bb5+, moving the bishop with check.','a5c4','Chase the bishop','Give up a pawn for active play');
add('risk','take','Nxd5','The Fried Liver opportunity','The knight on d5 is now a target. Can White draw the king out so a queen check also attacks that knight? The sacrifice on f7 is about more than a fork.','g5f7','Recapture immediately','See why the Fried Liver Attack works');
add('sac','risk','Nxf7','Offer the knight','The knight forks the rook and queen. The bishop on c4 doesn’t protect f7 because the knight on d5 blocks it. That’s exactly why Black’s king can take the bait.','f7d8');
add('king','sac','Kxf7','Bring the queen with check','Black’s king has lost the right to castle. Look for a queen move that checks along the f-file and attacks d5 along a diagonal.','d1f3');
add('fork','king','Qf3+','Now the point is clear','The king must answer the check, and the bishop and queen both attack d5. Black can defend the knight with …Ke6, but the king will be exposed. White has an attack, not a guaranteed win.','f3d5');
export const drills = [
 ['nc','Develop the bishop to target the pawn guarded only by Black’s king.','idea','Trace the diagonal back from f7.'],
 ['piano','Prepare d4 so a pawn can recapture there.','prep','Use the pawn on the c-file.'],
 ['knights','Protect e4 with a pawn and free your other bishop.','defend','Your d-pawn can do both jobs.'],
 ['attack','Play as Black. Block the diagonal to f7 and attack the bishop in one move.','break','Advance the d-pawn two squares.'],
 ['king','Check the exposed king and attack the knight on d5 with your queen.','fork','Look for the intersection of the f-file and the diagonal to d5.'],
];
