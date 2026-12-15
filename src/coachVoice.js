// The coach's speaking voice. The fact producers write precise, testable
// sentences; this layer turns the chosen one into what the coach says in the
// bubble: fewer engine words, wording that fits the move's label, and at most
// two sentences. It never adds a claim: every rewrite keeps the same content.
const ERRORS = ['inaccuracy', 'mistake', 'blunder', 'miss'];
// How much better the alternative was, in the words of the label already shown.
const BETTER = { inaccuracy: 'Slightly better was', mistake: 'Better was', miss: 'Better was', blunder: 'Much better was' };
const better = type => BETTER[type] || 'The strongest move was';

const REWRITES = [
  // Fallbacks: nothing specific was established.
  [/^After (\S+), one line continues (.+?)\. The engine prefers (\S+) instead of \S+\.$/, (m, type) => `${better(type)} ${m[3]}. After ${m[1]}, play might continue ${m[2]}.`],
  [/^The engine prefers (\S+) here\. Compare the two continuations to see the difference\.$/, (m, type) => `${better(type)} ${m[1]}. Play through both lines to see the difference.`],
  [/^A concrete reason for this judgment is not established by the stored evidence\. Compare the available continuation\.$/, () => 'This move gives up some ground, but no single reason stands out. Play through the line to see how the game could continue.'],
  [/^After \S+, watch for (\S+)\. One possible answer is (\S+)\.$/, m => `Watch for ${m[1]} next. One good answer is ${m[2]}.`],
  [/^After \S+, watch for (\S+)\.$/, m => `Watch for ${m[1]} next.`],
  [/^The engine prefers this move here\.$/, () => 'This was the strongest move here.'],
  [/^The analysis has no verified continuation for this position\.$/, () => 'There is no reliable line to show for this position.'],
  // Same-position comparisons from the tactical reader.
  [/^(?:Your|Their) move allows the (\w+) on (\w+) to be taken with (\S+), and (?:your|their) pieces cannot recapture there\. (\S+) avoids that immediate capture\.$/,
    m => `This leaves the ${m[1]} on ${m[2]} unprotected: ${m[3]} takes it for free. ${m[4]} would have avoided that.`],
  [/^(?:Your|Their) move allows the (\w+) on (\w+) to be taken with (\S+), and the local exchange still favors (\w+) by (\d+) (points?)\. (\S+) avoids that immediate capture\.$/,
    m => `This lets ${m[3]} start an exchange on ${m[2]} that wins ${m[4]} ${m[5] === '1' ? 'a pawn' : `${m[5]} points of material`}. ${m[7]} would have avoided that.`],
  [/^(?:Your|Their) move allows checkmate on the next reply with (\S+)\. (\S+) avoids that immediate mate\.$/, m => `This allows ${m[1]}, checkmate on the spot. ${m[2]} would have prevented it.`],
  [/^(Your|Their) move passes up an immediate checkmate\. (\S+) delivers mate instead\.$/, m => `${m[1] === 'Your' ? 'You' : 'They'} had checkmate in one: ${m[2]}.`],
  // "The engine prefers X" as an opener or a closing remark.
  [/^The engine prefers (\S+?)(?: to \S+)?\. /, (m, type) => `${better(type)} ${m[1]}. `],
  [/^The engine prefers (\S+?), (which|a) /, (m, type) => `${better(type)} ${m[1]}, ${m[2]} `],
  [/ The engine prefers (\S+?), /, (m, type) => ` ${better(type)} ${m[1]}, `],
  [/ The engine prefers (\S+) instead of \S+\.$/, (m, type) => ` ${better(type)} ${m[1]}.`],
  [/ The engine prefers (\S+)\.$/, (m, type) => ` ${better(type)} ${m[1]}.`],
  [/^The engine prefers (\S+?): /, (m, type) => `${better(type)} ${m[1]}: `],
  [/^The engine prefers (\S+)\.$/, (m, type) => `${better(type)} ${m[1]}.`],
  [/ The engine had found a forced mate starting with (\S+)\.$/, m => ` There was a forced mate starting with ${m[1]}.`],
  [/ The engine prefers it to a queen\.$/, () => ' Here that is stronger than making a queen.'],
  [/, but the engine prefers (\S+?)(, which gives check)?\.$/, m => `, but ${m[1]} was stronger${m[2] ? ': it gives check' : ''}.`],
  // Mechanical phrasing.
  [/^(\S+) gives check\. (White|Black) has (\d+) legal replies\.$/, m => `${m[1]} gives check, and ${m[2]} has ${m[3]} ways to answer.`],
  [/^(\S+) gives check\. The only legal reply is (\S+)\.$/, m => `${m[1]} gives check, and ${m[2]} is the only reply.`],
  [/^(White|Black) threatened to take /, m => `${m[1]} was threatening to take `],
  [/ without an immediate recapture\b/g, () => ' for free'],
  [/\bonly legal reply\b/g, () => 'only reply'],
  [/\bAfter any legal reply, /, () => 'Whatever the reply, '],
  [/ is in check with no legal reply\./, () => ' is in check and has no way out.'],
  [/ (White|Black) has no immediate recapture on that square\./, m => ` ${m[1]} cannot take back there.`],
  [/^(\S+) puts the (\w+) on (\w+)\. (\S+) takes it for free\. (\S+) keeps the \w+ out of reach on (\w+)\.$/, m => `${m[1]} puts the ${m[2]} on ${m[3]}, where ${m[4]} takes it for free. ${m[5]} would have kept it safe on ${m[6]}.`],
  [/ opens a (route|diagonal) for the (\w+) on (\w+)\. It can now move along that route toward (\w+)\.$/, m => ` opens a ${m[1]} for the ${m[2]} on ${m[3]}, which can now head toward ${m[4]}.`],
  // Remaining engine vocabulary.
  [/\bIn the engine line\b/g, () => 'In the main line'],
  [/\bIn one engine line\b/g, () => 'In one line'],
  [/\bin the engine line\b/g, () => 'in the main line'],
  [/\bIn one calculated line\b/, () => 'In one line'],
  [/\bThe calculated line continues\b/, () => 'The line continues'],
];

// options.kind is the kind of the chosen explanation and options.stronger the
// engine's first move in SAN. A sentence about the missed move that starts with
// that move ("e5 attacks the pawn on d4.") is introduced as the better move.
// What the better move would have done, said in the past: these sentences only
// ever close the explanation of an error.
const HINDSIGHT = [
  [/ (\S+) prevents that reply\.$/, m => ` ${m[1]} would have prevented that.`],
  [/ (\S+) moves the (\w+) out of reach before that attack\.$/, m => ` ${m[1]} would have moved the ${m[2]} out of reach first.`],
  [/ (\S+) avoids doubling them\.$/, m => ` ${m[1]} would have avoided that.`],
  [/ (\S+) preserves that option\.$/, m => ` ${m[1]} would have kept that option.`],
];
// Two ways of saying the most common sentences, so that a game does not repeat
// one template. The choice depends only on options.variant (the ply), so a move
// always reads the same.
const ALTERNATE = [
  [/^(Slightly better|Better|Much better) was (\S+)\. After (\S+), play might continue (.+)\.$/, m => `${m[2]} was ${m[1].toLowerCase()} here. After ${m[3]}, a likely continuation is ${m[4]}.`],
  [/^Watch for (\S+) next\. One good answer is (\S+)\.$/, m => `${m[1]} is the move to expect now, and ${m[2]} is a good answer to it.`],
  [/^(\S+) gives check, and (White|Black) has (\d+) ways to answer\.$/, m => `${m[1]} is check. ${m[2]} has ${m[3]} ways out of it.`],
];
export function coachVoice(text, type, options = {}) {
  if (!text) return text;
  let spoken = text;
  const { kind, stronger, variant = 0 } = options;
  if (ERRORS.includes(type) && stronger && /^missed-/.test(kind || '') && spoken.startsWith(`${stronger} `) && /^[a-z]/.test(spoken.slice(stronger.length + 1))) {
    spoken = `${better(type)} ${stronger}, which ${spoken.slice(stronger.length + 1)}`;
  }
  for (const [pattern, write] of REWRITES) {
    const match = spoken.match(pattern);
    if (match) spoken = spoken.replace(pattern, write(match, ERRORS.includes(type) ? type : null));
  }
  for (const [pattern, write] of [...(ERRORS.includes(type) ? HINDSIGHT : []), ...(variant % 2 ? ALTERNATE : [])]) {
    const match = spoken.match(pattern);
    if (match) spoken = spoken.replace(pattern, write(match));
  }
  return spoken;
}

// Sentence boundaries, without breaking after a move number such as "40.".
export function sentences(text) {
  const parts = [];
  for (const piece of text.split(/(?<=[.!?])\s+(?=[A-Z"])/)) {
    if (parts.length && /(^|\s)\d+\.$/.test(parts.at(-1))) parts[parts.length - 1] += ' ' + piece;
    else parts.push(piece);
  }
  return parts;
}

// During an exercise the review of an attempt must not name the better move.
// Sentences that do are left out; what the attempt itself does wrong stays.
const ANSWER = /would have|[Bb]etter was|strongest move was|was (slightly |much )?better here|[Tt]he engine prefers/;
export function withoutAnswer(text) {
  if (!text) return text;
  return sentences(text).filter(sentence => !ANSWER.test(sentence)).join(' ');
}

// The bubble shows at most two sentences when the text is long; the rest moves
// to the Explain section so nothing is lost.
export function bubble(text, maxLength = 230) {
  const parts = sentences(text || '');
  if (parts.length <= 2 || text.length <= maxLength) return { short: text, more: '' };
  return { short: parts.slice(0, 2).join(' '), more: parts.slice(2).join(' ') };
}
