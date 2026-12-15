import { useMemo } from 'react';
import { gameNarrative } from './gameNarrative.js';

// "The game in short": a few sentences about how the game went for the
// selected player, with the moves where the engine's view changed class.
export default function GameStory({ game, review, color, onNavigate }) {
  const story = useMemo(() => gameNarrative(game, review.records, color, review.generation), [game, review.records, review.generation, color]);
  if (!story || !story.sentences.length) return null;
  return <div className="game-story" role="group" aria-label="The game in short">
    <span className="eyebrow">THE GAME IN SHORT</span>
    <p>{story.text}</p>
    {story.turns.length > 0 && <ul aria-label="Moves where the game turned">
      {story.turns.map(turn => <li key={turn.ply}>
        <button onClick={() => onNavigate(turn.ply)}><strong>{turn.label}</strong><span>{turn.text}</span></button>
      </li>)}
    </ul>}
  </div>;
}
