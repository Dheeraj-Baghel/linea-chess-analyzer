import { useEffect, useState } from 'react';
import { ArrowUp, CalendarDays, Check, Info, ListFilter } from 'lucide-react';
import { sections } from './useChapterNav.js';
import { CareerDialog, ReportMenu } from './CareerControls.jsx';
import { modeColor, Tabs } from './CareerCharts.jsx';
import { dateSpan, formatName, gameCount } from './careerReportData.js';
import { getPublicAvatar, normalizeUsername } from './chesscom.js';

const presets = ['All time', '7 days', '30 days', '90 days', 'This year', 'Last year', 'Custom'];

function ProfileAvatar({ name, ready, onCooldown }) {
  const username = normalizeUsername(name);
  const [avatar, setAvatar] = useState(null);
  useEffect(() => {
    // A partial archive is enough to show a profile. Wait for the active queue
    // to finish, and keep the previous picture if its independent fetch fails.
    if (!ready) return;
    const controller = new AbortController();
    getPublicAvatar(username, controller.signal).then(url => {
      if (url && !controller.signal.aborted) setAvatar(url);
    }).catch(error => {
      if (!controller.signal.aborted && error.retryAt) onCooldown?.(error.retryAt);
    });
    return () => controller.abort();
  }, [username, ready, onCooldown]);

  const parts = name.split(/[-_]+/).filter(Boolean);
  const initials = (parts.length > 1 ? parts[0][0] + parts[1][0] : name.slice(0, 2)).toUpperCase();
  return (
    <a className="chesscom-profile" href={`https://www.chess.com/member/${username}`} target="_blank" rel="noopener noreferrer"
      aria-label={`${initials} — ${name}’s Chess.com profile (opens in a new tab)`} title="View Chess.com profile">
      {avatar ? <img src={avatar} alt="" decoding="async" referrerPolicy="no-referrer" onError={() => setAvatar(null)} />
        : <span aria-hidden="true">{initials}</span>}
    </a>
  );
}

function Coverage({ report, close, onRefresh, refreshDisabled }) {
  return (
    <CareerDialog title="About this report" close={close} className="report-info">
      <p>Archive coverage · {report.done} of {report.total} months loaded</p>
      <p>{gameCount(report.rows.length)} imported from Chess.com · {gameCount(report.skipped)} skipped.</p>
      {report.savedAt && <p>Last complete update: <time dateTime={new Date(report.savedAt).toISOString()}>{new Date(report.savedAt).toLocaleString()}</time>.</p>}
      {onRefresh && <button type="button" className="button secondary" disabled={refreshDisabled} onClick={() => {
        close();
        onRefresh();
      }}>Refresh report</button>}
      <dl>
        <dt>Ratings</dt>
        <dd>Last recorded rating in each format, not a live rating. Change is last minus first, and peak is the highest in the period. Only rated standard games with a recorded rating count.</dd>
        <dt>Results</dt>
        <dd>Win rate divides wins by all completed games, including draws. A streak counts consecutive wins after applying your filters.</dd>
        <dt>Playtime</dt>
        <dd>Sum of live games with usable start and end times. Daily games are excluded. Dates use your local time.</dd>
      </dl>
    </CareerDialog>
  );
}

function FormatMenu({ modes, formats, setFormats }) {
  const title = !formats.length ? 'All formats' : formats.length === 1 ? formatName(formats[0]) : `${formats.length} formats`;
  const selected = formats.length ? formats : modes;
  function toggle(mode) {
    const next = selected.includes(mode) ? selected.filter(m => m !== mode) : [...selected, mode];
    setFormats(next.length === modes.length ? [] : next);
  }
  return (
    <ReportMenu className="format-menu" title={title} icon={ListFilter} label={`Report formats: ${title}`}>
      {close => <>
        <div role="group" aria-label="Report formats">
          <button aria-pressed={!formats.length} onClick={() => setFormats([])}>All formats</button>
          {modes.map(mode => <button key={mode} aria-pressed={selected.includes(mode)} onClick={() => toggle(mode)}>
            <i style={{ '--mode': modeColor[mode] }} />{formatName(mode)}
            {selected.includes(mode) && <Check size={16} aria-hidden="true" />}
          </button>)}
        </div>
        <button className="menu-done" onClick={close}>Done</button>
      </>}
    </ReportMenu>
  );
}

function DateMenu({ dates, preset, range, choosePreset, setRange }) {
  const title = preset === 'All time' && dates.length ? dateSpan(dates, true) : preset;
  return (
    <ReportMenu className="date-menu" title={title} icon={CalendarDays} label={`Date range: ${title}${title !== preset ? ', ' + preset : ''}`}>
      {close => <>
        <Tabs items={presets} label="Date range" active={preset} set={choosePreset} />
        {preset === 'Custom' && <div className="custom-dates">
          {['From', 'To'].map((label, index) => <label key={label}>{label}
            <input type="date" value={range[index]} onChange={event => {
              const next = [...range];
              next[index] = event.target.value;
              setRange(next);
            }} />
          </label>)}
        </div>}
        <button className="menu-done" onClick={close}>Done</button>
      </>}
    </ReportMenu>
  );
}

export function CareerHeader({ report, rows, busy, avatarReady, onCooldown, onRefresh, refreshDisabled, ...filters }) {
  const [details, setDetails] = useState(false);
  return (
    <header id="career-filters" className="report-heading" tabIndex={-1}>
      <div className="player-identity">
        <ProfileAvatar key={report.name} name={report.name} ready={!busy && avatarReady} onCooldown={onCooldown} />
        <div className="player-identity-copy">
          <h1>{report.name}’s chess life<span aria-hidden="true">.</span></h1>
          <div className="player-meta" aria-live="polite">
            <span>Chess.com</span>
            {!!rows.length && <span>{dateSpan(rows)}</span>}
            <span className="player-game-count">
              <span>{busy && 'Provisional · '}{gameCount(rows.length)}</span>
              {!busy && <button className="archive-info" aria-label="About this report" aria-haspopup="dialog"
                onClick={() => setDetails(true)}><Info size={14} aria-hidden="true" /></button>}
            </span>
          </div>
        </div>
      </div>
      <div className="report-filters">
        <FormatMenu {...filters} />
        <DateMenu {...filters} />
      </div>
      {details && <Coverage report={report} close={() => setDetails(false)} onRefresh={onRefresh} refreshDisabled={refreshDisabled} />}
    </header>
  );
}

export function BackToFilters() {
  return <a className="filter-jump" href="#career-filters" onClick={event => {
    if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey || event.button > 0) return;
    event.preventDefault();
    const filters = document.getElementById('career-filters');
    filters.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: 'auto' });
  }}><ArrowUp size={15} aria-hidden="true" />Back to filters</a>;
}

export function ChapterNav({ navigation }) {
  const { nav, section, selectSection } = navigation;
  const more = sections.slice(3);
  const secondary = more.includes(section);
  const link = (name, close) => (
    <a key={name} href={`#life-${name}`} onClick={event => { if (selectSection(name, event)) close?.(); }}
      aria-current={section === name ? 'true' : undefined}>{name}</a>
  );
  return (
    <nav className="life-nav" ref={nav} aria-label="Analysis sections" tabIndex={-1}>
      <div className="nav-primary">{sections.slice(0, 3).map(name => link(name))}</div>
      <div className="nav-secondary">{more.map(name => link(name))}</div>
      <ReportMenu className="nav-more" current={secondary} title={secondary ? section : 'More'}
        label={secondary ? `More sections: ${section}` : 'More sections'}>
        {close => more.map(name => link(name, close))}
      </ReportMenu>
      <label className="section-picker"><span>Section</span>
        <select value={section} onChange={event => selectSection(event.target.value)}>
          {sections.map(name => <option key={name}>{name}</option>)}
        </select>
      </label>
    </nav>
  );
}
