import { Shuffle } from 'lucide-react';
import '../review/glossary/glossary.css';
import '../review/glossary/browse.css';

export default function LibraryTitle({ section, count, lead, emphasis, randomLabel, onRandom, heading }) {
  return <header className="gl-title">
    <div>
      <div className="gl-edition">{section} <span>{count}</span></div>
      <h1 ref={heading} tabIndex={-1}>{lead} <em>{emphasis}<svg viewBox="0 0 150 15" aria-hidden="true" preserveAspectRatio="none">
        <path fill="currentColor" d="M2 11Q58 -4 145 4Q152 6 146 7Q81 4 21 13Q-3 17 2 11Z"/>
      </svg></em>.</h1>
    </div>
    <button aria-label={randomLabel} onClick={onRandom}><Shuffle size={16}/>{randomLabel}</button>
  </header>;
}
