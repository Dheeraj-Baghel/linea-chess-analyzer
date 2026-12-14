import { useMemo } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { moveLabel } from './chess.js';
import { openingExample } from './openingCoach.js';

export default function OpeningDetails({ explanation, onCompare }) {
  const { opening: lesson } = explanation;
  const steps = useMemo(() => openingExample(explanation), [explanation]);
  return <section className="opening-details" aria-label="Opening ideas">
    {lesson.family && <strong>{[lesson.family.eco, lesson.family.name, lesson.family.variation].filter(Boolean).join(' · ')}</strong>}
    {lesson.status === 'departure' && <p>This is the first position outside Linea’s book. Leaving the book alone doesn’t lower the grade.</p>}
    {lesson.status === 'last' && <p>The next move leads to a position outside Linea’s book.</p>}
    {lesson.option?.plan && <p><b>With {lesson.option.san}</b> · {lesson.option.plan}</p>}
    {steps.length > 0 && <>
      <h4>One engine line</h4>
      {steps.map(({ move, plan }) => <p key={move.uci}><b>{moveLabel(move)}</b> · {plan.text}</p>)}
      <button className="text-button" onClick={() => onCompare(lesson.ply, steps.map(step => step.move.uci), true)}>
        Explore this line <ArrowUpRight size={14} />
      </button>
    </>}
  </section>;
}
