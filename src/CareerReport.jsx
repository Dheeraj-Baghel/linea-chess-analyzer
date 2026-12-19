import { useCallback, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { groups } from './career.js';
import { day, rangeFor, wdl } from './careerMetrics.js';
import { formatName, gameCount, inDateRange, ratingPools, reportModes } from './careerReportData.js';
import { useChapterNav } from './useChapterNav.js';
import { BackToFilters, CareerHeader, ChapterNav } from './CareerHeader.jsx';
import { CareerDialog } from './CareerControls.jsx';
import { Context } from './CareerCards.jsx';
import { CareerSection } from './CareerSections.jsx';
import { Overview } from './CareerOverview.jsx';
import './reportLife.css';

function GameDrawer({ controller }) {
  const [visible, setVisible] = useState(false);
  const last = useRef(null);
  // Keep the selection in memory (never in history.state or a link). A browser
  // Back closes the list without unmounting the selected chart or its controls.
  useImperativeHandle(controller, () => ({
    open(title, games, note) {
      const id = crypto.randomUUID();
      last.current = { id, title, note, games: [...games].sort((a, b) => b.end - a.end) };
      history.pushState({ insightsDrawer: id }, '', location.href);
      setVisible(true);
    },
  }), []);
  useEffect(() => {
    const follow = event => setVisible(Boolean(last.current && event.state?.insightsDrawer === last.current.id));
    window.addEventListener('popstate', follow);
    return () => window.removeEventListener('popstate', follow);
  }, []);
  return visible ? <Games {...last.current} close={() => history.back()} /> : null;
}

function Games({ title, games, note, close }) {
  const [limit, setLimit] = useState(20);
  return (
    <CareerDialog title={title} close={close} closeLabel="Close games" className="game-drawer">
      <p>{gameCount(games.length)} · {wdl(games)}</p>
      {note && <p className="game-evidence-note">{note}</p>}
      <div className="life-tabs">
        {groups(games, g => g.format).map(([mode, bucket]) => (
          <small key={mode}>{formatName(mode)} · {wdl(bucket)}</small>
        ))}
      </div>
      {games.slice(0, limit).map(game => (
        <a key={game.url} className="life-row" href={game.url} target="_blank" rel="noreferrer">
          <span>{game.opponent}{game.strength ? ' · ' + game.strength : ''}
            <small>{day(game)} · {game.eco && game.eco !== game.opening && `${game.eco} · `}{game.opening}</small>
          </span>
          <b>{formatName(game.format)} · {game.result} ↗<small>as {formatName(game.side)}</small></b>
        </a>
      ))}
      {limit < games.length && <button className="more" onClick={() => setLimit(limit + 20)}>Show more games</button>}
    </CareerDialog>
  );
}

function useReportFilters(report, busy) {
  const { view, name, rows: all } = report;
  const [formats, setFormats] = useState(() => view?.formats || []);
  const [preset, setPreset] = useState(view?.preset || 'All time');
  const [range, setRange] = useState(() => preset === 'Custom' ? view.range : rangeFor(preset));
  const modes = useMemo(() => reportModes(all), [all]);
  const dates = useMemo(() => inDateRange(all, range), [all, range]);
  const rows = useMemo(() => formats.length ? dates.filter(g => formats.includes(g.format)) : dates, [formats, dates]);
  const pools = useMemo(() => ratingPools(dates), [dates]);
  useEffect(() => {
    if (busy) return;
    try {
      sessionStorage.setItem('linea-insights-view', JSON.stringify({ name, formats, preset, range }));
    } catch { /* Session storage is optional; in-memory filters still work. */ }
  }, [name, formats, preset, range, busy]);
  const choosePreset = value => {
    setPreset(value);
    if (value !== 'Custom') setRange(rangeFor(value));
  };
  const reset = () => { setFormats([]); choosePreset('All time'); };
  return { formats, setFormats, modes, dates, rows, pools, preset, range, choosePreset, setRange, reset };
}

function useReportReveal(section, scope, mode, busy) {
  const pane = useRef(null);
  const previous = useRef({ section, scope });
  useLayoutEffect(() => {
    const before = previous.current;
    previous.current = { section, scope };
    const selectionChanged = scope !== before.scope || (section !== before.section && mode === 'select');
    if (!selectionChanged || busy || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    // Only the results move. The pane keeps its layout position, and a rapid
    // second selection cancels the old reveal instead of queuing animations.
    const motion = pane.current?.animate?.([
      { opacity: .25, transform: 'translateY(6px)' },
      { opacity: 1, transform: 'translateY(0)' },
    ], { duration: 220, easing: 'cubic-bezier(.2,.75,.35,1)' });
    return () => motion?.cancel();
  }, [busy, mode, scope, section]);
  return pane;
}

export default function Report({ report, busy, avatarReady, onCooldown, onRefresh, refreshDisabled }) {
  const { name, done, total, stats } = report;
  const partial = busy || done < total;
  const filters = useReportFilters(report, busy);
  const { formats, rows, dates, preset, range: [start, end] } = filters;
  const format = formats.length ? formats.join(' + ') : 'All';
  const scope = [name, format, preset === 'Custom' ? `${start || 'First'} – ${end || 'Latest'}` : preset].join(' · ');
  const stamp = partial ? `${scope} · Partial` : scope;
  const navigation = useChapterNav(scope, !busy && rows.length > 0);
  const { section, target, mode, go } = navigation;
  const pane = useReportReveal(section, scope, mode, busy);
  const controller = useRef(null);
  const pick = useCallback((title, games, note) => {
    if (games.length) controller.current?.open(title, games, note);
  }, []);
  return (
    <Context.Provider value={{ stamp, pick }}>
      <CareerHeader report={report} busy={busy} avatarReady={avatarReady} onCooldown={onCooldown}
        onRefresh={onRefresh} refreshDisabled={refreshDisabled} {...filters} />
      <ChapterNav navigation={navigation} />
      <div ref={pane} className="report-pane">
        {!rows.length ? (
          <div className="range-empty" role="status">
            <p>{start && end && start > end ? 'Choose an end date after the start date.'
              : dates.length ? `No ${formats.map(formatName).join(' or ')} games in this range. Try another format or a wider date range.`
                : 'No games in this range. Try a wider date range.'}</p>
            <button className="button secondary" onClick={filters.reset}>Reset filters</button>
          </div>
        ) : section === 'Overview' || busy ? (
          <Overview {...filters} partial={partial} busy={busy} scope={stamp} go={go} pick={pick} />
        ) : (
          <CareerSection key={`${section}:${stamp}`} section={section} rows={rows} stats={stats} format={format} target={target} go={go} />
        )}
      </div>
      {!busy && rows.length > 0 && <div className="report-return"><BackToFilters /></div>}
      <GameDrawer key={stamp} controller={controller} />
    </Context.Provider>
  );
}
