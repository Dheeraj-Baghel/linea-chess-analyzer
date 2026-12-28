// Everything that decides a special label: Forced, Book, Brilliant, Great and Miss. Like the ordinary
// labels they are worked out whenever they are shown and never stored. They stand above the ordinary
// label and never change it, its loss, the accuracy or the reason of an error. Measurements are in
// ../README.md. Points are points of winning chance. Change `version` with any change of meaning.
export const SPECIAL = Object.freeze({
  version: 'linea-special-1',
  // The first rule that fits gives the label. A checkmate stays Best.
  order: Object.freeze(['forced', 'book', 'brilliant', 'great', 'miss']),
  book: Object.freeze({ plies: 40 }), // Known positions further into a game are not looked up.
  great: Object.freeze({
    chance: 40, // The least chance before the move.
    gap: 10, // Every other move is at least this much worse ...
    others: 80, // ... and leaves no more than this.
    takes: 3, // Taking a piece of this value or more is not Great,
    gains: 1, // nor is a capture that simply wins this much on its square.
  }),
  miss: Object.freeze({
    theirs: 10, loss: 5, chance: 60, left: 10, // The opponent's loss, the player's own, the chance before and what is left.
    mateLoss: 5, // A mate in two that is lost counts only with a loss like this.
  }),
  brilliant: Object.freeze({
    cost: 2, // Points the offered piece costs on its square, after what the move took.
    chance: 50, // The least chance afterwards.
    gap: 5, others: 85, // As for Great.
  }),
});

// The searches that Great and Brilliant need: the position again without the played move, and for a
// possible Brilliant also the position after it. `version` names the searches, not the rules above:
// results stay valid when a rule changes, and only missing ones are made.
export const SPECIAL_SEARCH = Object.freeze({
  version: 'linea-special-settings-1', multiPv: 1,
  great: Object.freeze({ depth: 14, nodes: 1000000 }),
  brilliant: Object.freeze({ depth: 20, nodes: 2000000 }),
});
