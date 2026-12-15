import { useMemo, useState } from 'react';
import { buildPlayerProfile, profileGames } from './playerProfile.js';

// The player's profile inside the saved report: what recurs across the reviewed
// games, with the size of every sample and the positions it comes from.
const pct = value => value === null || value === undefined ? '—' : `${value}%`;
const few = (reliable, text = 'few games') => reliable ? null : <em className="profile-few">{text}</em>;
const phaseName = { opening: 'Opening (to move 12)', middlegame: 'Middlegame', endgame: 'Endgame' };
const colorName = { w: 'White', b: 'Black' };

function Table({ label, rows, name }) {
  if (!rows.length) return null;
  return <table className="profile-table" aria-label={label}>
    <thead><tr><th scope="col">{label}</th><th scope="col">Games</th><th scope="col">Score</th><th scope="col">Accuracy</th><th scope="col">Serious errors per game</th></tr></thead>
    <tbody>{rows.map(row => <tr key={row.key}><th scope="row">{name ? name(row.key) : row.key} {few(row.reliable)}</th><td>{row.games}</td><td>{pct(row.score)}</td><td>{pct(row.accuracy)}</td><td>{row.seriousPerGame}</td></tr>)}</tbody>
  </table>;
}

// `given` is a ready profile (tests and previews); otherwise it is built from the saved report.
export default function PlayerProfilePanel({ manifest, report, onOpen, onPractise, profile: given = null }) {
  const profile = useMemo(() => given || buildPlayerProfile(profileGames(manifest, report)), [given, manifest, report]);
  const [added, setAdded] = useState(0);
  if (!profile.games) return null;
  const { conversion, defence, trend, time } = profile;
  return <section className="report-block player-profile" aria-label="Player profile">
    <h2>Your profile in these games</h2>
    <p>Counted from {profile.games} fully reviewed {profile.games === 1 ? 'game' : 'games'} and {profile.decisions} of your moves. Figures from small samples are marked and are not conclusions.</p>
    {profile.note && <p className="profile-note" role="note">{profile.note}</p>}

    {(profile.strengths.length > 0 || profile.weaknesses.length > 0) && <div className="profile-columns">
      {profile.strengths.length > 0 && <div><h3>Strengths</h3><ul>{profile.strengths.map(item => <li key={item.kind}>{item.text}</li>)}</ul></div>}
      {profile.weaknesses.length > 0 && <div><h3>Weaknesses</h3><ul>{profile.weaknesses.map(item => <li key={item.kind}>{item.text}</li>)}</ul></div>}
    </div>}

    <h3>What to train first</h3>
    {profile.priorities.length ? <ol className="profile-priorities">{profile.priorities.map(priority => <li key={priority.kind}>
      <strong>{priority.name}</strong> <span>{priority.count} times in {priority.games} games</span>
      <p>{priority.advice}</p>
      <div className="profile-examples">{priority.examples.map(example => <button key={`${example.key}:${example.ply}`} className="report-moment" onClick={() => onOpen(example.key, example.ply)}>
        {example.label} <span>against {example.opponent}</span>
      </button>)}</div>
    </li>)}</ol> : <p>No mistake pattern has yet occurred {profile.minimum.pattern} times in {profile.minimum.patternGames} or more games. That is the least this report calls a pattern.</p>}
    {profile.exercises.length > 0 && onPractise && <button className="button secondary" onClick={() => { onPractise(profile.exercises); setAdded(profile.exercises.length); }} disabled={added > 0}>
      {added ? `${added} positions added to practice` : `Add these ${profile.exercises.length} positions to practice`}
    </button>}

    <h3>By phase</h3>
    <table className="profile-table" aria-label="Performance by phase">
      <thead><tr><th scope="col">Phase</th><th scope="col">Moves</th><th scope="col">Move accuracy</th><th scope="col">Serious errors</th><th scope="col">Per 100 moves</th></tr></thead>
      <tbody>{profile.phases.map(row => <tr key={row.phase}><th scope="row">{phaseName[row.phase]} {few(row.reliable, 'few moves')}</th><td>{row.moves}</td><td>{pct(row.accuracy)}</td><td>{row.serious}</td><td>{row.seriousPer100 ?? '—'}</td></tr>)}</tbody>
    </table>

    <h3>Winning and saving games</h3>
    <ul className="profile-rates">
      <li><strong>Clearly winning at some point:</strong> {conversion.games ? `${conversion.games} games, ${conversion.count} won (${pct(conversion.rate)})` : 'no such game in this sample'} {conversion.games > 0 && few(conversion.reliable)}</li>
      <li><strong>Clearly losing at some point:</strong> {defence.games ? `${defence.games} games, ${defence.count} saved (${pct(defence.rate)})` : 'no such game in this sample'} {defence.games > 0 && few(defence.reliable)}</li>
    </ul>

    <Table label="Color" rows={profile.byColor} name={key => colorName[key]} />
    <Table label="Time control" rows={profile.byFormat} />
    <Table label="Opening" rows={profile.byOpening} />

    <h3>Trend</h3>
    {trend.reliable ? <p>Earlier half of the dated games: {pct(trend.earlyAccuracy)} accuracy and {trend.earlySerious} serious errors per game. Later half: {pct(trend.lateAccuracy)} and {trend.lateSerious}. {trend.direction === 'improving' ? 'The later games are more accurate.' : trend.direction === 'declining' ? 'The later games are less accurate.' : 'No clear change between the two halves.'} Two halves of {trend.games} games are a small sample.</p>
      : <p>{trend.games} dated {trend.games === 1 ? 'game' : 'games'}: a trend needs at least {profile.minimum.trend}.</p>}

    {time.moves > 0 && <><h3>Time</h3>
      <p>{time.moves} of your moves have a clock reading. {time.reliable ? `${pct(time.troubleShare)} of them were played with little time left, and ${time.troubleErrors} of your ${time.errors} errors fell there. You thought ${time.meanThinkBeforeError ?? '—'} s on average before an error and ${time.meanThinkOtherwise ?? '—'} s before your other moves.` : `Time figures need at least ${profile.minimum.clockMoves} such moves.`}{time.lostOnTime > 0 && ` ${time.lostOnTime} ${time.lostOnTime === 1 ? 'game was' : 'games were'} lost on time.`}</p></>}

    <h3>Mistake patterns</h3>
    {profile.patterns.length ? <ul className="profile-patterns">{profile.patterns.map(pattern => <li key={pattern.kind}>
      <strong>{pattern.name}</strong> <span>{pattern.count} in {pattern.games} {pattern.games === 1 ? 'game' : 'games'}</span> {pattern.recurring ? <em className="profile-recurring">recurring</em> : <em className="profile-few">seen, not yet a pattern</em>}
    </li>)}</ul> : <p>No costly errors in the fully reviewed games.</p>}
    <p className="subtle-note">Patterns are read from the board and the stored engine lines of each error, one exchange deep. Everything stays in this browser.</p>
  </section>;
}
