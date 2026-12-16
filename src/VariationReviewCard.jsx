import { useMemo, useState } from 'react';
import { ArrowLeft, Lightbulb, Play, RefreshCw, Star } from 'lucide-react';
import { coachHeading, FEEDBACK, moveLabel, scoreText } from './chess.js';
import { moveExplanation } from './review.js';
import { practicePreview } from './exercises.js';
import { REVIEW_POLICIES } from './reviewPolicy.js';
import { MoveReviewEvidence } from './ReviewDetails.jsx';
import MoveIcon from './MoveIcon.jsx';
import { ExplanationFacts, ExplanationUncertainty } from './ExplanationPlayback.jsx';

const labelFor = (review, ply) => review.record ? FEEDBACK[review.record.type].label : !ply ? 'Branch starting point' : review.status === 'error' ? 'Move review unavailable' : review.status === 'paused' ? 'Move review paused' : 'Analyzing this move...';

// An inline part of the normal review, not a modal or a replacement for the
// original game. Pending/unavailable searches never receive a made-up label.
export default function VariationReviewCard({ game, variation, variationPly, variationReview: review, onShowWhy, onReturn, onRetryVariation, exercise = null, hideAnswer = false }) {
  const [explain, setExplain] = useState(false);
  const move = variation.moves[variationPly - 1], record = review.record;
  const feedback = record && FEEDBACK[record.type];
  const explanation = useMemo(() => moveExplanation(move, record, { game, variation, variationPly }), [move, record, game, variation, variationPly]);
  return <>
    <section className="gr-card commentary-box variation-review-card" role="region" aria-label="Live variation move review" data-review-status={review.status} data-branch-ply={variationPly} style={feedback ? { '--tone': feedback.color } : undefined}>
    {exercise}
    <p className="variation-review-context">{exercise ? 'YOUR MOVE, REVIEWED LIVE' : 'LIVE EXPLORATION'} <span>{REVIEW_POLICIES[review.quality].label}</span></p>
    <div className="gr-card-head" aria-live="polite" aria-atomic="true">
      <span className={`gr-card-icon ${record ? '' : 'empty'}`}>{record && <MoveIcon type={record.type} size={24} />}</span>
      <div><h3 data-feedback-type={record?.type} style={feedback ? { color: feedback.color } : undefined}>{feedback ? coachHeading(move.san, record.type) : labelFor(review, variationPly)}</h3>{(!feedback || record?.provisional) && <p className="gr-move-label">{feedback ? null : move ? moveLabel(move) : moveLabel(game.moves[variation.basePly - 1])}{record?.provisional && <span className="variation-provisional">Provisional</span>}</p>}</div>
      {record && <strong className="gr-eval-box" title="Evaluation after this branch move, White's perspective">{scoreText(record.after)}</strong>}
    </div>
    <p className="gr-text">{explanation ? hideAnswer ? practicePreview(explanation) : explanation.body : review.error || review.stage}</p>
    <ExplanationUncertainty explanation={explanation} />
    {record && !hideAnswer && <button className="text-button variation-explain-toggle" aria-expanded={explain} onClick={() => setExplain(value => !value)}><Lightbulb size={15} />{explain ? 'Hide move explanation' : 'Explain this move'}</button>}
    {explain && explanation && !hideAnswer && <div className="gr-explain">
      <button className="text-button play-review-line" onClick={() => onShowWhy(explanation)}><Play size={14} />Play reviewed line</button>
      <ExplanationFacts explanation={explanation} />
      <div className="move-coach-metrics"><span>Evaluation <b>{explanation.before} → {explanation.after}</b></span><span>Move accuracy <b>{Number.isFinite(explanation.accuracy) ? `${explanation.accuracy.toFixed(1)}%` : '—'}</b></span></div>
      {explanation.alternative && <p>Engine preferred: <strong>{explanation.alternatives.map(moveLabel).join(' ')}</strong></p>}
      <MoveReviewEvidence record={record} />
    </div>}
    {['error', 'paused'].includes(review.status) && <button className="button secondary variation-retry" onClick={onRetryVariation}><RefreshCw size={15} />{review.status === 'error' ? 'Retry move review' : 'Resume move review'}</button>}
    </section>
    {!exercise && <div className="gr-actions">
      <button className="button secondary" disabled={!explanation} onClick={() => onShowWhy(explanation, Boolean(explanation.alternative))}>
        <Star size={16}/>{explanation?.alternative ? 'Best' : 'Show why'}
      </button>
      <button className="button primary resume-recording" onClick={onReturn}><Play size={14} fill="currentColor" />Resume</button>
    </div>}
  </>;
}

// Phones and focus view keep the live judgment beside the board, not behind a tab.
export function VariationFeedbackSummary({ review, ply, onDetails, onRetry, onReturn }) {
  const feedback = review.record && FEEDBACK[review.record.type];
  return <div className="variation-feedback-summary" role="region" aria-label="Variation move feedback">
    <div aria-live="polite" aria-atomic="true">{feedback && <MoveIcon type={review.record.type} size={22} />}<span><strong data-feedback-type={review.record?.type} style={feedback ? { color: feedback.color } : undefined}>{labelFor(review, ply)}</strong><small>{review.record ? `${scoreText(review.record.after)} · ${review.record.provisional ? 'Provisional · ' : ''}Branch move only` : review.error || review.stage}</small></span></div>
    {['error', 'paused'].includes(review.status) ? <button className="text-button" onClick={onRetry}>{review.status === 'error' ? 'Retry' : 'Resume'}</button> : <button className="text-button" onClick={onDetails}>Details</button>}
    {/* Phase 1D: leaving a detour is one tap from where it started, not on another tab. */}
    {onReturn && <button type="button" className="branch-return-button" onClick={onReturn}><ArrowLeft size={14} aria-hidden="true" /><span>Return to game</span></button>}
  </div>;
}
