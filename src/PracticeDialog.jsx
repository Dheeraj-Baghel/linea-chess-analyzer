import { Modal } from './UI';
import PracticePanel from './review/practice/PracticePanel.jsx';

export default function PracticeDialog({ practice, onClose, onImport, onStart }) {
  return <Modal title="Practice" subtitle="Replay your mistakes. Positions due for review come first." onClose={onClose} className="practice-dialog">
    <PracticePanel practice={practice} onImport={onImport} onStart={onStart} />
  </Modal>;
}
