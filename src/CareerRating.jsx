import { useId, useMemo, useState } from 'react';
import { ArrowRight, ArrowUpRight, ChevronDown, Maximize2, Play } from 'lucide-react';
import { day } from './careerMetrics.js';
import { CareerDialog } from './CareerControls.jsx';
import { formatName, ratingObservations, signed } from './careerReportData.js';

// The preview and card sparklines use the same chronological observations.
// Choose a four-interval scale wide enough to include the rounded endpoints.
function lineGeometry(rated, compact) {
  const points = ratingObservations(rated);
  const min = points.reduce((low, g) => Math.min(low, g.rating), Infinity);
  const max = points.reduce((high, g) => Math.max(high, g.rating), -Infinity);
  const stepBase = 10 ** Math.max(0, Math.floor(Math.log10(Math.max(1, (max - min) / 4))));
  const step = [1, 2, 3, 4, 5, 6, 8, 10, 12, 15].map(n => n * stepBase)
    .find(size => (Math.floor(min / size) + 4) * size >= max);
  const low = compact ? min : Math.max(0, Math.floor(min / step) * step - (min === max ? 2 * step : 0));
  const height = compact ? (max - min || 1) : step * 4;
  const x = i => points.length === 1 ? 50 : i * 100 / (points.length - 1);
  const y = i => compact && min === max ? 50 : 100 - (points[i].rating - low) / height * 100;
  const path = points.map((_, i) => `${i ? 'L' : 'M'}${x(i).toFixed(3)},${y(i).toFixed(3)}`).join('');
  return { points, monthly: points !== rated, path, x, y, ticks: [4, 3, 2, 1, 0].map(n => low + n * step) };
}

function Line({ path }) {
  const id = useId();
  return (
    <svg className="rating-line" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
        <stop stopColor="currentColor" stopOpacity=".24" />
        <stop offset="1" stopColor="currentColor" stopOpacity="0" />
      </linearGradient></defs>
      <path d={`${path}L100,100L0,100Z`} fill={`url(#${id})`} />
      <path d={path} fill="none" stroke="currentColor" vectorEffect="non-scaling-stroke" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}

export function Sparkline({ rated }) {
  const { path } = useMemo(() => lineGeometry(rated, true), [rated]);
  return <span className="format-spark"><Line path={path} /></span>;
}

function RatingPlot({ pool, pick }) {
  const { rated, mode } = pool;
  const { points, monthly, x, y, ticks, path } = useMemo(() => lineGeometry(rated, false), [rated]);
  const [cursor, move] = useState(null);
  const last = points.length - 1;
  const index = Math.min(cursor ?? last, last);
  const game = points[index];
  const label = `${formatName(mode)} · ${day(game)} · ${game.rating}`;
  const hint = useId();
  const intervals = Math.min(last, monthly ? 4 : 6);
  const labels = intervals ? Array.from({ length: intervals + 1 }, (_, i) => Math.round(last * i / intervals)) : [];
  const nearest = event => {
    const rect = event.currentTarget.getBoundingClientRect();
    return Math.min(last, Math.max(0, Math.round((event.clientX - rect.left) * last / rect.width)));
  };
  const open = at => {
    const point = points[at];
    pick(`${formatName(mode)} · ${day(point)} · ${point.rating}`, [point]);
  };
  if (!last) return (
    <button className="rating-single" onClick={() => open(0)}>
      <i />{label} · One recorded rating <ArrowUpRight size={15} aria-hidden="true" />
    </button>
  );
  return (
    <div className="preview-graph">
      <div className="rating-scale" aria-hidden="true">{ticks.map(v => <span key={v}>{v}</span>)}</div>
      <button className="rating-plot" aria-label={`${monthly ? 'Month-end' : 'Game-by-game'} ratings. Open ${label}`} aria-describedby={hint}
        onKeyDown={event => {
          const next = { ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: last }[event.key];
          if (next === undefined) return;
          event.preventDefault();
          move(Math.max(0, Math.min(next, last)));
        }}
        onPointerMove={event => { if (event.pointerType !== 'touch') move(nearest(event)); }}
        onPointerLeave={() => move(null)} onBlur={() => move(null)}
        onClick={event => open(event.detail ? nearest(event) : index)}>
        <span className="sr-only" id={hint}>Use Left and Right to inspect ratings and Enter to open the game.</span>
        <span className="rating-grid" aria-hidden="true">{ticks.map(v => <i key={v} />)}</span>
        <Line path={path} />
        <span className="rating-dot" style={{ left: `${x(index)}%`, top: `${y(index)}%` }} />
        {cursor !== null && <span aria-live="polite" className="rating-tip">{label}</span>}
      </button>
      <div className="rating-axis" aria-hidden="true">
        {labels.map(i => <span key={i}>{monthly
          ? new Date(points[i].end * 1000).toLocaleDateString('en-US', { month: 'short', year: '2-digit' })
          : i ? i + 1 : 'Game 1'}</span>)}
      </div>
    </div>
  );
}

function RatingSummary({ pool }) {
  const { first, last, mode, rated, delta } = pool;
  return (
    <div className="rating-summary">
      {delta !== null && <>{first}<ArrowRight size={14} aria-hidden="true" /><span className="sr-only">to</span></>}
      {last}{delta !== null && <b data-down={delta < 0}>{signed(delta)}</b>}
      <span>·</span>{rated.length} {formatName(mode)} {rated.length === 1 ? 'game' : 'games'}
    </div>
  );
}

export function RatingPreview({ pools, go, pick }) {
  const [mode, setMode] = useState('');
  const [expanded, expand] = useState(false);
  const pool = pools.find(p => p.mode === mode) || pools[0];
  if (!pool) return null;
  return (
    <div className="rating-preview">
      <div className="rating-heading">
        <h2>Rating progression</h2>
        {pools.length > 1 ? <label className="preview-picker">
          <select aria-label="Rating preview format" value={pool.mode} onChange={e => setMode(e.target.value)}>
            {pools.map(p => <option key={p.mode} value={p.mode}>{formatName(p.mode)}</option>)}
          </select>
          <ChevronDown size={14} aria-hidden="true" />
        </label> : <span className="preview-only">{formatName(pool.mode)}</span>}
        <button className="preview-zoom" aria-label="Expand rating preview" onClick={() => expand(true)}>
          <Maximize2 size={17} aria-hidden="true" />
        </button>
      </div>
      <RatingSummary pool={pool} />
      <RatingPlot key={pool.mode} pool={pool} pick={pick} />
      <div className="preview-links">
        <a href="#life-Replay" onClick={e => go('Replay', e)}><Play size={14} aria-hidden="true" />Career replay</a>
        <a href="#life-Performance" onClick={e => go('Performance', e)}>Full performance <ArrowUpRight size={16} aria-hidden="true" /></a>
      </div>
      {expanded && <CareerDialog title="Rating progression" className="expanded-preview" close={() => expand(false)}>
        <RatingSummary pool={pool} />
        <RatingPlot pool={pool} pick={pick} />
        <p>Peak in this period: {pool.peak}. Select a point, or use the arrow keys and Enter to open a game.</p>
      </CareerDialog>}
    </div>
  );
}
