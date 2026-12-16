import { Target, Upload } from 'lucide-react';
import { Modal } from './UI';
import PracticePanel from './PracticePanel';

// Keep practice available even when no game or player report is open.
export default function PracticeDialog({ onClose, onImport, saveFailed, ...panel }) {
  const saved = Object.keys(panel.practice.items).length;
  return <Modal title="Practice" className="practice-dialog" onClose={onClose}
    subtitle={saved ? 'Replay your mistakes. Positions due for review come first.' : 'Turn mistakes from your games into short exercises.'}>
    {saveFailed && <p role="alert" className="inline-error">This browser couldn’t save your latest practice changes. They’re available until you reload.</p>}
    {saved ? <PracticePanel {...panel} full /> : <div className="practice-start">
      <Target size={32} aria-hidden="true" />
      <h3>Find a better move</h3>
      <p>Review a game and choose your side. Linea saves positions where you missed a stronger move. Try them again with hints whenever you like.</p>
      <button className="button primary" onClick={onImport}><Upload size={16}/>Import a game</button>
    </div>}
  </Modal>;
}
