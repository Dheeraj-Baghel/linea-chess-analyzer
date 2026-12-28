import { useState } from 'react';
import { PHASE_RULES } from '../grading/phases.js';
import { accuracyText, ratingText } from '../ui/evaluation.js';
import MoveIcon, { ERRORS, FEEDBACK } from '../ui/labels.jsx';
import './reports.css';

const pct = value => Number.isFinite(value) ? `${accuracyText({ value }).text}%` : '—';
const date = value => value ? new Date(value).toLocaleDateString() : 'Date unavailable';
const side = color => color === 'w' ? 'White' : 'Black';
const record = ({ win, draw, loss }) => `${win} W · ${draw} D · ${loss} L`;
const stages = { loading: 'Reading game', scan: 'Quick scan', deep: 'Deep check', special: 'Special moves' };
const count = n => `${n} ${n === 1 ? 'game' : 'games'}`;

function download(manifest, report) {
  const { exercises: _drills, ...summary } = report;
  const url = URL.createObjectURL(new Blob([JSON.stringify({ manifest, report: summary }, null, 2)], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `linea-${manifest.username}-${manifest.key.replace(':', '-')}.json`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function Progress({ state, batch }) {
  const { manifest, report, progress, running } = state;
  return <section className="batch-progress" aria-label="Batch review progress">
    <div><strong>{running ? progress ? `Game ${progress.game} / ${report.selected}` : 'Checking saved games…' : manifest.status}</strong>
      <span role="status">{report.completed} of {report.selected} reviewed{report.unavailable > 0 && ` · ${report.unavailable} unavailable`}
        {progress && ` · ${running ? '' : `Game ${progress.game} · `}${stages[progress.stage]}${progress.total ? ` · ${progress.done} / ${progress.total} ${progress.stage === 'scan' ? 'positions' : 'moves'}` : ''}`}</span></div>
    <progress max={report.selected} value={report.completed} aria-label="Games reviewed" />
    {(running || manifest.status === 'paused') && <div className="batch-buttons">
      {running ? <button className="button secondary" onClick={batch.pause}>Pause batch</button> : <button className="button primary" onClick={batch.resume}>Resume batch</button>}
      <button className="text-button" onClick={batch.cancel}>Cancel batch</button>
    </div>}
  </section>;
}

function Games({ report, open }) {
  const best = report.games.filter(game => Number.isFinite(game.accuracy)).sort((a, b) => b.accuracy - a.accuracy)[0];
  return <>
    <section className="report-block"><h2>Your selected games</h2><p>Open a saved game to see the moves. Each score is for your side.</p>
      {report.games.map((game, i) => {
        const estimate = ratingText(game.rating);
        return <button key={game.key} className="report-game" disabled={!game.available} onClick={() => open(game.key)}>
          <span><strong>{i + 1}. vs {game.opponent}</strong>
            <small>{date(game.date)} · {game.format} · {side(game.color)} · {game.result}</small>
            <small>{game.status}{game.status === 'partial' && (game.waiting ? ` · ${stages[game.waiting]} incomplete` : ` · ${game.done}/${game.total} positions`)}{game.error && ` · ${game.error}`}
              {game.accuracyReason && ` · ${accuracyText({ value: null, reason: game.accuracyReason }).reason}`}</small>
            {(game.observedRating || estimate.range) && <small>{game.observedRating && `PGN rating ${game.observedRating}`}
              {estimate.range && `${game.observedRating ? ' · ' : ''}Game estimate ${estimate.text} (${estimate.range})`}</small>}
          </span><strong>{pct(game.accuracy)} {game.available && <span aria-hidden="true">↗</span>}</strong>
        </button>;
      })}
    </section>
    <section className="report-block"><h2>Accuracy across this sample</h2><p>Game numbers match the list. A dash means no score, not zero.</p>
      <div className="accuracy-trend" role="group" aria-label="Per-game accuracy">
        {report.games.map((game, i) => {
          const description = `Game ${i + 1} vs ${game.opponent}: ${game.accuracy === null ? 'no score' : pct(game.accuracy)}`;
          return <button key={game.key} disabled={!game.available} onClick={() => open(game.key)} aria-label={description} title={description}>
            {game.accuracy === null ? '—' : <span className="trend-bar" style={{ height: `${game.accuracy}%` }} />}
            <small>{i + 1}</small>
          </button>;
        })}
      </div>
      {best ? <p>Highest accuracy: <button className="text-button" onClick={() => open(best.key)}>vs {best.opponent} · {pct(best.accuracy)} ↗</button></p> : <p>No game scores available yet.</p>}
    </section>
  </>;
}

function Classifications({ report, open }) {
  const [filter, setFilter] = useState(null);
  const { distribution, moveCount } = report;
  const examples = filter ? report.games.flatMap(game => game.moves.filter(move => move.label === filter).map(move =>
    ({ ...move, key: game.key, color: game.color, opponent: game.opponent }))) : report.moments;
  const row = move => <button className="report-moment" key={`${move.key}:${move.ply}`} onClick={() => open(move.key, move.ply)}>
    <span><MoveIcon type={move.label} /> {move.number}{move.color === 'w' ? '.' : '…'} {move.san} · {FEEDBACK[move.label].label}
      <small>vs {move.opponent} · {move.phase}{move.doubt && ` · ${move.doubt}`}</small></span>
    <strong>{move.loss.toFixed(1)} pp lost ↗</strong>
  </button>;
  return <>
    <section className="report-block"><h2>Move classifications</h2><p>{moveCount} of your moves in {count(report.completed)}. Choose a label to see its moves.</p>
      <div className="quality-distribution">{Object.entries(FEEDBACK).map(([key, info]) =>
        <button key={key} disabled={!distribution[key]} aria-pressed={filter === key} onClick={() => setFilter(key === filter ? null : key)}>
          <MoveIcon type={key} /> {info.label}<progress aria-hidden="true" max={moveCount || 1} value={distribution[key]} /><strong>{distribution[key]}</strong>
        </button>)}</div>
    </section>
    <section className="report-block"><h2>{filter ? `${FEEDBACK[filter].label} · ${examples.length}` : 'Costly moments to revisit'}</h2>
      {filter ? <button className="text-button" onClick={() => setFilter(null)}>Show all errors</button> : <p>{ERRORS.map(key => FEEDBACK[key].label).join(', ')} · ordered by percentage points of winning chance lost.</p>}
      {examples.slice(0, 5).map(row)}
      {examples.length > 5 && <details key={filter}><summary>Show {examples.length - 5} more moves</summary>{examples.slice(5).map(row)}</details>}
      {!examples.length && <p>{report.moveCount ? 'No matching moves in the reviewed games.' : 'No reviewed moves yet. Unreviewed games do not count as error-free.'}</p>}
    </section>
  </>;
}

function Observations({ report, onPractise }) {
  const { observations: obs, exercises } = report;
  return <>
    <section className="report-block"><h2>Opening results</h2><p>All {count(report.selected)}, including games still waiting for review. Names come from PGNs or local opening data.</p>
      {report.openings.map(group => <div key={group.name ?? ''} className="opening-result"><strong>{group.name || 'Opening not identified'}</strong>
        <small>{count(group.count)} · {record(group)}</small></div>)}
    </section>
    <section className="report-block"><h2>Phase observations</h2>
      <p>The opening runs through move {PHASE_RULES.opening}. With at most {PHASE_RULES.endgame} points of knights, bishops, rooks and queens left on both sides combined, the position counts as an endgame instead. Other positions are middlegames.</p>
      {report.phases.map(part => <div key={part.name} className="opening-result"><strong>{part.name}</strong>
        <small>{part.moves ? `${part.errors} errors in ${part.moves} moves · ${part.meanLoss.toFixed(2)} points of winning chance lost per move` : 'No reviewed moves'}</small></div>)}
    </section>
    <section className="report-block player-profile"><h2>Your profile in these games</h2>
      {report.moveCount ? <><p>{report.gamesWithErrors} of {report.completed} reviewed games had at least one of the four error labels. Together they account for {report.moments.length} of your {report.moveCount} moves. Small groups describe this selection only.</p>
        <table aria-label="Reviewed games by color and format"><thead><tr><th scope="col">Side or format</th><th scope="col">Games</th><th scope="col">Mean accuracy (scored games)</th><th scope="col">Errors / moves</th></tr></thead>
          <tbody>{[...report.byColor, ...report.byFormat].map(group => <tr key={group.name}>
            <th scope="row">{['w', 'b'].includes(group.name) ? side(group.name) : group.name}</th><td>{group.count}</td>
            <td>{pct(group.meanGameAccuracy)} ({group.scored})</td><td>{group.errors} / {group.moves}</td>
          </tr>)}</tbody></table>
        <h3>Winning and saving games</h3>
        <p>You won {obs.converted} of {obs.ahead} games in which your winning chance reached 80% before one of your moves. You drew or won {obs.saved} of {obs.behind} games in which it dropped to 20% or less. A game can count in both groups.</p>
        {obs.timed > 0 && <p>Of your {obs.timed} moves with recorded clocks, {obs.low} ended with 30 seconds or less. Of those, {obs.errorsLow} were marked as errors.</p>}
        {obs.trend && <p>Mean accuracy in your first {obs.trend.count} dated games with scores: {pct(obs.trend.early)}. Last {obs.trend.count}: {pct(obs.trend.late)}.</p>}
        {exercises.length > 0 && onPractise && <button className="button secondary" onClick={() => onPractise(exercises)}>
          Add {exercises.length} {exercises.length === 1 ? 'position' : 'positions'} to practice
        </button>}
      </> : <p>Player observations need reviewed moves.</p>}
    </section>
  </>;
}

export default function PlayerReportPage({ state, batch, onOpen, onBack, onPractise }) {
  const { manifest, report, error } = state;
  const back = <button className="text-button" onClick={() => { batch.pause(); onBack(); }}>← Back to games</button>;
  if (!manifest || !report) return <main className="product-page">{back}<div className="product-empty"><h1>Player report</h1><p role="status">{error || 'Reading local games…'}</p></div></main>;
  const open = (key, ply = null) => { batch.pause(); onOpen(key, ply, manifest.key); };
  const dates = manifest.selectedGames.map(game => game.date).filter(Boolean).sort();
  return <main className="product-page player-report-page">{back}
    <div className="page-intro"><div><span className="eyebrow">IN THESE GAMES</span><h1>{manifest.username}’s review</h1>
      <p>{manifest.provider === 'lichess' ? 'Lichess' : 'Chess.com'} · {manifest.filter} · {dates.length ? `${date(dates[0])} – ${date(dates.at(-1))}` : 'Dates unavailable'}</p>
      <p className="subtle-note">Fixed selection · local analysis, not a lifetime profile.</p></div>
      <button className="button secondary" onClick={() => download(manifest, report)}>Export player report</button>
    </div>
    <Progress state={state} batch={batch} />
    {error && <p role="alert" className="inline-error">{error}</p>}
    {!report.bookAvailable && <p role="status">Opening book unavailable. Classifications omit Book labels until the data can load.</p>}
    <div className="player-report-metrics">
      <section><span>Reviewed games</span><strong>{report.completed}<small> / {report.selected}</small></strong><p>Only games with all required move checks count.</p></section>
      <section><span>Mean game accuracy</span><strong>{pct(report.meanGameAccuracy)}</strong><p>Equal weight for each of {count(report.scored)} with a score.</p></section>
      <section><span>Selected-game results</span><strong>{record(report.results)}</strong><p>All {count(report.selected)}, regardless of review progress.</p></section>
    </div>
    <div className="player-report-grid">
      <Games report={report} open={open} />
      <Classifications key={manifest.key} report={report} open={open} />
      <Observations report={report} onPractise={onPractise} />
    </div>
    <details className="report-provenance"><summary>Sample, methodology and saved data</summary>
      <p>Results use the recorded finish and your color in each game. Short games may have move labels but no accuracy. Errors use the labels shown in review, including Miss. Ratings from PGNs are historical; game estimates are ranges, not changes to your rating.</p>
      <p>Closing this tab stops analysis. Resume from saved reports in this browser. Cancel ends the queue but keeps the games and any saved work. Export downloads this snapshot as JSON, without PGNs.</p>
      <p>{Object.values(report.versions).join(' · ')}</p>
    </details>
  </main>;
}
