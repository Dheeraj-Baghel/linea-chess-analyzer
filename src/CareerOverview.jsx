import { useId, useMemo, useRef, useState } from 'react';
import {
  ArrowRight, ArrowUpRight, BookOpen, CalendarDays, ChartNoAxesCombined, Check,
  ChevronLeft, ChevronRight, Clock, Flame, Rocket, Timer, Trophy, Zap,
} from 'lucide-react';
import { winRate } from './career.js';
import { careerRoast } from './careerRoast.js';
import { overviewHighlights, streakHighlight } from './careerHighlights.js';
import { formatName, gameCount, resultSummary, signed } from './careerReportData.js';
import { modeColor } from './CareerCharts.jsx';
import { RatingPreview, Sparkline } from './CareerRating.jsx';
import './careerOverview.css';

const icons = { rapid: Timer, blitz: Zap, bullet: Rocket, daily: CalendarDays };

function FormatCards({ pools, formats, setFormats, busy }) {
  return (
    <div className="format-cards" role="group" aria-label="Ratings by format">
      {pools.map(({ mode, games, rated, last, peak, delta }) => {
        const Icon = icons[mode] || Clock;
        const selected = formats.includes(mode);
        return (
          <button className="format-card" key={mode} style={{ '--mode': modeColor[mode] || 'var(--accent-text)' }}
            aria-pressed={selected} onClick={() => setFormats([mode])}>
            <span className="format-name">
              <i><Icon size={18} aria-hidden="true" /></i>
              <span className="sr-only">Show only </span>{formatName(mode)}
              {selected ? <Check size={16} aria-hidden="true" /> : <ArrowUpRight size={16} aria-hidden="true" />}
            </span>
            <span className="format-value">
              <strong>{last ?? '—'}</strong>
              {delta !== null && <b data-down={delta < 0}><span className="sr-only">Change </span>{signed(delta)}</b>}
            </span>
            <span className="format-sample">
              {!busy && <span>{peak ? `Peak ${peak}` : 'No rating'}</span>}
              <span>{gameCount(games.length)}</span>
              {rated.length > 0 && rated.length < games.length && <span>{rated.length} with rating</span>}
            </span>
            {rated.length > 1 && <Sparkline rated={rated} />}
          </button>
        );
      })}
    </div>
  );
}

const resultNames = [['win', 'wins'], ['draw', 'draws'], ['loss', 'losses']];
function Results({ rows, summary, pick, busy }) {
  const { outcomes, live, playtime, best } = summary;
  const metrics = [
    ['games', 'Games', rows.length.toLocaleString('en-US'), rows],
    ['rate', 'Win rate', winRate(rows), outcomes[0]],
    ['streak', 'Best streak', busy ? '—' : `${best.length} ${best.length === 1 ? 'win' : 'wins'}`, busy ? [] : best],
    ['time', 'Playtime', playtime ?? '—', live],
  ];
  return (
    <div className="life-kpis result-band" role="group" aria-label="Performance summary">
      {metrics.map(([area, label, value, games]) => (
        <button key={area} style={{ gridArea: area }} disabled={!games.length}
          onClick={() => pick(area === 'rate' ? 'Wins' : label, games)}>
          <span>{label}</span><strong>{value}</strong>
          {area === 'time' && <span className="sr-only">From {gameCount(live.length)} with valid durations</span>}
        </button>
      ))}
      <div className="result-distribution">
        <div className="result-labels">
          {outcomes.map((list, index) => {
            const noun = resultNames[index][list.length === 1 ? 0 : 1];
            return <button key={index} disabled={!list.length} onClick={() => pick(formatName(noun), list)}>
              <i aria-hidden="true" />{list.length} {noun}
            </button>;
          })}
        </div>
        <div className="result-bar" aria-hidden="true">
          {outcomes.map((list, index) => <i key={index} hidden={!list.length} style={{ flexGrow: list.length }} />)}
        </div>
      </div>
    </div>
  );
}

const storyIcons = { opening: BookOpen, rating: ChartNoAxesCombined, streak: Trophy, games: CalendarDays };
function StoryCopy({ story }) {
  const Icon = storyIcons[story.kind] || BookOpen;
  return (
    <div className="story-copy">
      <span className="story-category"><Icon size={15} aria-hidden="true" /> {story.category}</span>
      <h3>{story.headline}</h3>
      <p>{story.lead}{story.figure && <b>{story.figure}</b>}{story.detail}</p>
    </div>
  );
}

function StoryCarousel({ stories, pick }) {
  const headingId = useId(), trackId = useId();
  const track = useRef(null);
  const [index, setIndex] = useState(0);
  const total = stories.length, hasPages = total > 1;
  const active = Math.min(index, total - 1);
  const story = stories[active];

  // Buttons and swipes share one native scroll track. There is no fixed set of slides.
  const nearest = node => Math.max(0, Math.min(total - 1, Math.round(node.scrollLeft / (node.clientWidth || 1))));
  function step(delta) {
    const node = track.current;
    const next = nearest(node) + delta;
    if (next < 0 || next >= total) return;
    node.scrollTo({ left: next * node.clientWidth, behavior: 'instant' });
    setIndex(next);
  }

  return (
    <section className="story-preview" aria-labelledby={headingId} aria-roledescription={hasPages ? 'carousel' : undefined}
      onKeyDown={event => {
        if (!hasPages || event.altKey || event.ctrlKey || event.metaKey) return;
        if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
        event.preventDefault();
        step(event.key === 'ArrowRight' ? 1 : -1);
      }}>
      <div className="story-heading">
        <h2 id={headingId}>Your chess story</h2>
        {hasPages && <span className="story-position" aria-hidden="true">{active + 1} of {total}</span>}
      </div>
      <div ref={track} id={trackId} className="story-track" tabIndex={hasPages ? 0 : undefined}
        role={hasPages ? 'group' : undefined} aria-label={hasPages ? 'Story slides' : undefined}
        onScroll={hasPages ? event => setIndex(nearest(event.currentTarget)) : undefined}>
        {stories.map((item, position) => (
          <div className="story-slide" key={item.id ?? position} aria-hidden={position !== active}
            role={hasPages ? 'group' : undefined} aria-roledescription={hasPages ? 'slide' : undefined}
            aria-label={hasPages ? `${position + 1} of ${total}` : undefined}>
            <StoryCopy story={item} />
          </div>
        ))}
      </div>
      {hasPages && <span className="sr-only" role="status">Story {active + 1} of {total}: {story.headline}</span>}
      <div className="story-actions">
        <button className="evidence" onClick={() => pick(story.title, story.games)}>
          {story.action} <ArrowRight size={16} aria-hidden="true" />
        </button>
        {hasPages && <div className="story-navigation" role="group" aria-label="Story navigation">
          <button type="button" aria-label="Previous story" title="Previous story" aria-controls={trackId} aria-disabled={active === 0}
            onClick={() => step(-1)}><ChevronLeft size={20} aria-hidden="true" /></button>
          <button type="button" aria-label="Next story" title="Next story" aria-controls={trackId} aria-disabled={active === total - 1}
            onClick={() => step(1)}><ChevronRight size={20} aria-hidden="true" /></button>
        </div>}
      </div>
    </section>
  );
}

function OverviewRoast({ rows, pick }) {
  const labelId = useId();
  const [turn, setTurn] = useState(0);
  const roasts = useMemo(() => careerRoast(rows), [rows]);
  if (!roasts.length) return null;
  const index = turn % roasts.length;
  const roast = roasts[index];
  const hasNext = roasts.length > 1;
  const note = [roast.supportingText, roast.details].filter(Boolean).join(' ');
  return (
    <aside className="overview-roast" aria-labelledby={labelId}>
      <div className="roast-header">
        <h2 id={labelId} className="roast-kicker"><Flame size={17} aria-hidden="true" /> The Roast</h2>
        {hasNext && <span className="roast-count" aria-hidden="true">{index + 1} of {roasts.length}</span>}
      </div>
      <div className="roast-body" key={turn} data-transition={turn > 0}>
        <div className="roast-copy">
          <h3 className="roast-headline"><span aria-hidden="true">“</span>{roast.headline}<span aria-hidden="true">”</span></h3>
          <p className="roast-stat">{roast.supportingText}</p>
        </div>
        <figure className="roast-portrait" aria-hidden="true">
          <img src={`/mascot/coach-${roast.mascot}.webp`} alt="" width="192"
            height={roast.mascot === 'king' || roast.mascot === 'bishop' ? 262 : 236} loading="lazy" decoding="async" />
        </figure>
      </div>
      {hasNext && <span className="sr-only" role="status">Roast {index + 1} of {roasts.length}: {roast.headline}</span>}
      <div className="roast-actions">
        <button type="button" className="roast-evidence" onClick={() => pick('Games behind this roast', roast.games, note)}>
          {roast.actionLabel} <ChevronRight size={16} aria-hidden="true" />
        </button>
        {hasNext && <button type="button" className="button primary roast-next" onClick={() => setTurn(value => value + 1)}>
          Next roast <ArrowRight size={16} aria-hidden="true" />
        </button>}
      </div>
    </aside>
  );
}

export function Overview({ rows, pools, formats, setFormats, partial, busy, pick, scope, go }) {
  const summary = useMemo(() => resultSummary(rows), [rows]);
  const eligible = pools.filter(p => p.rated.length && (!formats.length || formats.includes(p.mode)))
    .sort((a, b) => b.rated.length - a.rated.length);
  const primary = eligible[0];
  const record = !partial && streakHighlight(summary.best);
  const stories = partial ? [] : overviewHighlights(rows, primary, record);
  return (
    <div id="life-Overview" className="life-overview" tabIndex={-1}>
      {formats.length > 0 && <div className="selection-summary">
        <span>Showing {formats.map(formatName).join(' + ')}</span>
        <button onClick={() => setFormats([])}>All formats</button>
      </div>}
      <div className="overview-numbers" data-rated={Boolean(primary)}>
        <FormatCards pools={pools} formats={formats} setFormats={setFormats} busy={busy} />
        <Results rows={rows} summary={summary} pick={pick} busy={partial} />
      </div>
      {!primary && <p>No rated standard games with a recorded rating in this selection.</p>}
      {!busy && <div className="overview-features" key={`features:${scope}`}>
        {stories.length > 0 && <StoryCarousel stories={stories} pick={pick} />}
        {primary && <RatingPreview pools={eligible} go={go} pick={pick} />}
      </div>}
      {!partial && <OverviewRoast key={`roast:${scope}`} rows={rows} pick={pick} />}
    </div>
  );
}
