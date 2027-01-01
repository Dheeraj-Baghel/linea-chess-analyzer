import { ArrowLeft } from 'lucide-react';

export default function ReviewBackBar({ label, onBack }) {
  return <div className="review-back-bar">
    <button type="button" className="gr-back" aria-label={label} title={label} onClick={onBack}>
      <ArrowLeft size={18} aria-hidden="true" />
    </button>
    <h2>Linea Review</h2>
  </div>;
}
