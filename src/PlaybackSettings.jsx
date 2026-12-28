// Touch alternatives to the Home, End, arrow and Space shortcuts in Analysis tools.
export default function PlaybackSettings({ speed, setSpeed, playing, current, total, onSelect, onToggle }) {
  return <>
    <label>Go to move <select value={current} onChange={event => onSelect(Number(event.target.value))}>
      {Array.from({ length: total + 1 }, (_, index) => <option key={index} value={index}>{index || 'Start'}</option>)}
    </select></label>
    <label>Playback speed <select className="speed-select" aria-label="Playback speed" title="Playback speed" value={speed} onChange={event => setSpeed(Number(event.target.value))}><option value={.5}>0.5×</option><option value={1}>1×</option><option value={1.5}>1.5×</option><option value={2}>2×</option></select></label>
    <button className="text-button" onClick={onToggle}>{playing ? 'Pause playback' : 'Play moves'}</button>
  </>;
}
