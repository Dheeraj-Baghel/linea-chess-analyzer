import { useEffect, useMemo, useRef, useState, createContext, useContext, useImperativeHandle } from 'react';
import { Flame, Shuffle, Download, Info, X, Maximize2, Minimize2 } from 'lucide-react';
import { groups, sum, sessions, winRate } from './career.js';
import {
  day,
  counts,
  runs,
  wdl,
  mean,
  control,
  rangeFor,
  openingGroups,
  duration,
  results,
} from './careerMetrics.js';
import { calendarPng, modeColor, Tabs, Bars, Trend, Calendar, Heat, Outcomes } from './CareerCharts.jsx';
import { useChapterNav } from './useChapterNav.js';
import './reportLife.css';
import { careerRoast } from './careerRoast.js';
import { SkeletonCharts } from './LoadingSkeleton.jsx';
import { Journey, OpeningMap, Pieces, Footprint, NextGame } from './CareerExplore.jsx';
const Context = createContext({});
function Card({ title, hint, wide, children }) {
  const { stamp } = useContext(Context);
  const node = useRef(null);
  const host = useRef(null),
    panel = useRef(null),
    trigger = useRef(null);
  const [expanded, expand] = useState(false);
  function toggle() {
    const dialog = panel.current;
    if (dialog.matches(':modal')) {
      dialog.close();
      dialog.open = true;
      host.current.style.height = '';
      expand(false);
      trigger.current.focus({ preventScroll: true });
    } else {
      host.current.style.height = host.current.offsetHeight + 'px';
      dialog.open = false;
      dialog.showModal();
      dialog.scrollTop = 0;
      expand(true);
    }
  }
  const [info, show] = useState(false),
    [error, fail] = useState(false);
  async function save() {
    try {
      fail(false);
      const calendar = node.current.querySelector('.calendar-plot[data-year]');
      const a = document.createElement('a');
      a.download = 'Linea-' + title + '.png';
      a.href = calendar ? calendarPng(calendar, stamp) : await (await import('html-to-image')).toPng(node.current, {
        pixelRatio: 2,
        skipFonts: true,
        backgroundColor: getComputedStyle(node.current).getPropertyValue('--surface').trim(),
        filter: (n) => !n.classList?.contains('life-tools'),
      });
      a.click();
    } catch {
      fail(true);
    }
  }
  return (
    <div ref={host} className={'card-host ' + (wide ? 'wide' : '')}>
      <dialog
        open
        ref={panel}
        aria-label={title}
        className={'plot-dialog ' + (title === 'Career replay' ? 'spotlight' : '')}
        onCancel={(e) => {
          e.preventDefault();
          toggle();
        }}
        onClick={(e) => {
          if (e.target === panel.current && expanded) toggle();
        }}
      >
        <section
          ref={node}
          onClick={(e) => {
            if (
              !expanded &&
              !e.target.closest('button,a,input,select,canvas,svg,.career-plot,.calendar-plot')
            )
              toggle();
          }}
        >
          <div className="life-title">
            <h2>
              <button className="expand-title" onClick={toggle}>
                {title}
              </button>
            </h2>
            <div className="life-tools">
              <button ref={trigger} aria-label={(expanded ? 'Close ' : 'Expand ') + title} onClick={toggle}>
                {expanded ? <Minimize2 size={18} /> : <Maximize2 size={17} />}
              </button>
              <button
                aria-label={'About ' + title}
                aria-expanded={info}
                title={hint}
                onClick={() => show(!info)}
              >
                <Info size={16} />
              </button>
              <button aria-label={'Save ' + title + ' as image'} onClick={save}>
                <Download size={16} />
              </button>
            </div>
          </div>
          {(expanded || info) && <p>{hint}</p>}
          {error && <p>Image export failed. Try again.</p>}
          {children}
          <div className="life-foot">linea.　{stamp}</div>
        </section>
      </dialog>
    </div>
  );
}
function List({ items, limit = 5, compact = false }) {
  const { pick } = useContext(Context);
  const [n, set] = useState(limit);

  return (
    <div className={compact ? 'compact-results' : 'result-list'}>
      {!items.length && <p>No qualifying games</p>}
      {items.slice(0, n).map(([name, list]) => (
        <button className="life-row" key={name} onClick={() => pick(name, list)}>
          <span>
            {name}
            <small>{wdl(list)}</small>
          </span>
          <b>
            {list.length} · {winRate(list)}
          </b>
          <i className="result-stripe">
            {counts(list).map((count, i) => (
              <em key={i} style={{ width: (100 * count) / list.length + '%' }} />
            ))}
          </i>
        </button>
      ))}
      {items.length > limit && (
        <button className="more" onClick={() => set(n >= items.length ? limit : n + 5)}>
          {n >= items.length ? 'Show less' : 'Show ' + Math.min(5, items.length - n) + ' more'}
        </button>
      )}
    </div>
  );
}
function Facts({ items }) {
  const { pick } = useContext(Context);
  return (
    <div className="life-facts">
      {items.map(([k, v, n, list]) => (
        <button key={k} disabled={!list?.length} onClick={() => pick(k, list)}>
          <small>{k}</small>
          <strong>{v ?? '—'}</strong>
          <small>{n}</small>
        </button>
      ))}
    </div>
  );
}
function GameDrawer({ controller }) {
  const [selection, select] = useState(null);
  useImperativeHandle(controller, () => ({ open: (label, list) => select([label, list]) }), []);
  return selection ? <Games selection={selection} close={() => select(null)} /> : null;
}
function Games({ selection, close }) {
  const ref = useRef(null);
  const [limit, set] = useState(20);
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  const [title, list] = selection;
  return (
    <dialog
      ref={ref}
      className="life-dialog"
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div>
        <button className="life-close" aria-label="Close games" onClick={close}>
          <X />
        </button>
        <h2>{title}</h2>
        <p>
          {list.length} games · {wdl(list)}
        </p>
        <div className="life-tabs">
          {groups(list, (g) => g.format).map(([mode, bucket]) => (
            <small key={mode}>
              {mode} · {wdl(bucket)}
            </small>
          ))}
        </div>
        {[...list]
          .sort((a, b) => b.end - a.end)
          .slice(0, limit)
          .map((g) => (
            <a key={g.url} className="life-row" href={g.url} target="_blank" rel="noreferrer">
              <span>
                {g.opponent} · {g.strength}
                <small>
                  {day(g)} · {g.opening}
                </small>
              </span>
              <b>
                {g.format} · {g.result} ↗
              </b>
            </a>
          ))}
        {limit < list.length && (
          <button className="more" onClick={() => set(limit + 20)}>
            Show more games
          </button>
        )}
      </div>
    </dialog>
  );
}
function Openings({ rows }) {
  const { pick } = useContext(Context);
  const [side, setSide] = useState('Both'),
    [order, setOrder] = useState('Popular');
  const filtered = rows.filter(
    (g) => g.opening !== 'Unknown' && (side === 'Both' || g.side === side.toLowerCase()),
  );
  return (
    <Card
      title="Opening explorer"
      wide
      hint="Grouped by ECO code when available, using the most common recorded name. Best, worst and drawn require the corresponding outcome to outnumber each other outcome. Ranked by count."
    >
      <Tabs items={['Both', 'White', 'Black']} active={side} set={setSide} />
      <Tabs items={['Popular', 'Best', 'Worst', 'Drawn']} active={order} set={setOrder} />
      <OpeningMap rows={filtered} order={order} pick={pick} />
      <small>{filtered.length} games with opening data · Games and win rate</small>
      <List key={side + order} items={openingGroups(filtered, order)} />
    </Card>
  );
}
function Records({ rows, parsed }) {
  const rated = rows.filter((g) => g.strength).sort((a, b) => a.strength - b.strength);
  const mates = parsed.filter((g) => g.reason === 'checkmated').sort((a, b) => a.length - b.length);
  const fact = (label, g, mate = false) => [
    label,
    g && (mate ? g.length + ' moves' : g.strength),
    g && g.opponent + ' · ' + day(g),
    g && [g],
  ];
  return (
    <Card
      wide
      title="Personal records"
      hint="Opponent ratings are taken from the game. Mate lengths use full move numbers for standard chess."
    >
      <Facts
        items={[
          fact(
            'Best win',
            [...rated].reverse().find((g) => g.result === 'Win'),
          ),
          fact(
            'Worst loss',
            rated.find((g) => g.result === 'Loss'),
          ),
          fact('Strongest opponent', rated.at(-1)),
          fact('Weakest opponent', rated[0]),
          fact(
            'Fastest mate delivered',
            mates.find((g) => g.result === 'Win'),
            true,
          ),
          fact(
            'Fastest mate received',
            mates.find((g) => g.result === 'Loss'),
            true,
          ),
        ]}
      />
    </Card>
  );
}
function Rivals({ rows }) {
  const pairs = groups(rows, (g) => g.opponent);
  const facts = ['Most played', 'Most wins against', 'Most draws against', 'Most losses against'].map(
    (k, i) => {
      const [name, list, n] = pairs
        .map(([name, list]) => [
          name,
          list,
          i ? list.filter((g) => g.result === results[i - 1]).length : list.length,
        ])
        .sort((a, b) => b[2] - a[2])[0];
      return [k, n ? name : '—', n ? wdl(list) : '', n ? list : null];
    },
  );
  return (
    <Card
      title="Rivalries"
      wide
      hint="Ranked by the number of games with each opponent and by total wins, draws or losses. Select an opponent to view all meetings."
    >
      <Facts items={facts} />
      <List items={pairs} />
    </Card>
  );
}
const chapters = ['Activity', 'Performance', 'Records', 'Accuracy', 'Time', 'Openings', 'Rivals', 'Pieces'];
const chapterIds = chapters.map((name) => 'life-' + name);
function ChapterNav() {
  const { nav, active } = useChapterNav(chapterIds);
  return (
    <nav ref={nav} className="life-nav" aria-label="Analysis sections">
      <a href="#career-filters">↑ Filters</a>
      {chapters.map((c) => (
        <a key={c} href={'#life-' + c} aria-current={active === 'life-' + c ? 'true' : undefined}>
          {c}
        </a>
      ))}
    </nav>
  );
}
const sectionTitle = (name) => (
  <h2 className="life-chapter" id={'life-' + name}>
    <span>0{chapters.indexOf(name) + 1}</span>
    {name}
  </h2>
);
const week = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const local = (g) => new Date(g.end * 1000);
function Details({ rows, stats, format }) {
  const { pick } = useContext(Context);
  const standard = rows.filter((g) => g.rules === 'chess'),
    parsed = standard.filter((g) => g.moves);
  const live = rows.filter((g) => g.duration != null),
    scored = rows.filter((g) => Number.isFinite(g.accuracy));
  const timed = sum(parsed, 'timed'),
    { stages, after, worst } = sessions(rows);
  const { longest, between, gap, best, days } = runs(rows);
  const [busy, busyGames] = [...days].sort((a, b) => b[1].length - a[1].length)[0];
  const opponents = rows.filter((g) => g.strength),
    mates = parsed.filter((g) => g.reason === 'checkmated');
  const controls = groups(rows, control);
  const ratings = standard.filter((g) => g.rated && g.rating);
  const latest = groups(ratings, (g) => g.format)
    .map(([, list]) => list.at(-1))
    .sort((a, b) => b.rating - a.rating)[0];
  const peak = [...ratings].sort((a, b) => b.rating - a.rating)[0];
  const deviation = stats?.['chess_' + format]?.last?.rd;
  const castles = parsed.filter((g) => g.castle !== 'Uncastled');
  const split = (title, data, by, full = false) => (
    <Card
      title={title}
      wide={full}
      hint="Sorted by game count. The percentage is wins divided by games. Select a row for the game list."
    >
      <List compact={full} items={groups(data, by)} />
    </Card>
  );
  return (
    <>
      {sectionTitle('Activity')}
      <div className="life-grid">
        <Card
          wide
          title="Activity calendar"
          hint="Switch years and select a day. Playtime uses live games with valid timestamps."
        >
          <Calendar rows={rows} pick={pick} />
        </Card>
        <Card
          title="Mode overview"
          hint="All available formats. Select a legend label to hide or restore a series."
        >
          <Bars rows={rows} by={(g) => g.format} pick={pick} label="Mode totals" />
          <List compact items={groups(rows, (g) => g.format)} />
        </Card>
        <Card
          title="Weekly rhythm"
          hint="Explore activity or performance by weekday and hour. Empty cells have no games. The rows below show the three busiest slots."
        >
          <Heat rows={rows} pick={pick} />
          <List
            compact
            items={groups(
              rows,
              (g) =>
                week[(local(g).getDay() + 6) % 7] +
                ' · ' +
                String(local(g).getHours()).padStart(2, '0') +
                ':00',
            ).slice(0, 3)}
          />
        </Card>
        <Card title="Day of week" hint="Compare formats in local time.">
          <Bars
            rows={rows}
            by={(g) => week[(local(g).getDay() + 6) % 7]}
            labels={week}
            pick={pick}
            label="Weekdays"
          />
        </Card>
        <Card title="Time of day" hint="Local hours from midnight to 11 pm.">
          <Bars
            rows={rows}
            by={(g) => local(g).getHours()}
            labels={Array.from({ length: 24 }, (_, i) => i)}
            pick={pick}
            label="Hours"
          />
        </Card>
        <Card title="Year by year" hint="Annual games or hours played.">
          <Bars rows={rows} by={(g) => day(g).slice(0, 4)} pick={pick} label="Annual history" />
        </Card>
        <Card
          title="Playing habits"
          hint="Breaks count empty dates between active days. Streaks use local calendar days."
        >
          <Facts
            items={[
              ['Days played', days.length],
              ['Games per active day', (rows.length / days.length).toFixed(1)],
              ['Active months', new Set(rows.map((g) => day(g).slice(0, 7))).size],
              ['Longest run', longest.length + ' days', longest[0] + ' → ' + longest.at(-1)],
              ['Longest break', gap + ' days', between],
              ['Busiest day', busyGames.length, busy + ' · ' + wdl(busyGames), busyGames],
            ]}
          />
        </Card>
      </div>
      {sectionTitle('Performance')}
      <div className="life-grid">
        <Card
          wide
          title="Rating progression"
          hint="Rated standard games only. Drag the slider handles or scroll on the plot to zoom. Use the legend to compare formats. Rating deviation is the current Chess.com figure, independent of date filters."
        >
          <Facts
            items={[
              ['Highest latest rating', latest?.rating, latest?.format],
              ['Highest peak', peak?.rating, peak && peak.format + ' · ' + day(peak), peak && [peak]],
              ['Total games', rows.length, wdl(rows), rows],
              [
                'Current deviation',
                deviation,
                format === 'All' ? 'Choose a format' : deviation ? 'Lower means more certain' : 'Unavailable',
              ],
            ]}
          />
          <Trend rows={rows} pick={pick} />
          <Facts
            items={groups(ratings, (g) => g.format).map(([mode, list]) => [
              mode,
              list.at(-1).rating,
              'Peak ' +
                list.reduce((v, g) => Math.max(v, g.rating), 0) +
                ' · RD ' +
                (stats?.['chess_' + mode]?.last?.rd ?? '—'),
              list,
            ])}
          />
        </Card>
        <Card
          title="Game results"
          hint="Inner ring shows outcomes. The outer ring shows the exact ending. Select a segment to inspect games."
        >
          <Outcomes rows={rows} pick={pick} />
        </Card>
        <Card title="White and Black" hint="Select a colored bar segment to see those games.">
          <Bars rows={rows} by={(g) => g.side} pick={pick} resultsMode label="Results by side" />
          <List compact items={groups(rows, (g) => g.side)} />
        </Card>
        {split('Session length', stages, (g) => g.label)}
        {split('After a result', after, (g) => g.label)}
        <Card
          wide
          title="What happens next?"
          hint="Each ribbon connects two consecutive results in the same live session. Width shows the number of game pairs. Select a ribbon to explore the second games."
        >
          <NextGame rows={after} pick={pick} />
        </Card>
      </div>
      <p>
        Live sessions use estimated gaps of 30 minutes or less. The first game of each session is excluded
        from follow-up results.
      </p>
      {sectionTitle('Records')}
      <div className="life-grid">
        <Records rows={rows} parsed={parsed} />
        <Card
          wide
          title="Streaks"
          hint="Consecutive wins across the filtered games. Loss streaks count only live games."
        >
          <Facts
            items={[
              [
                'Best win streak',
                best.length,
                best.length ? day(best[0]) + ' → ' + day(best.at(-1)) : '',
                best,
              ],
              ['Live loss streak', worst],
            ]}
          />
        </Card>
        {split('Endings', rows, (g) => g.reason, true)}
      </div>
      {sectionTitle('Accuracy')}
      <div className="life-grid">
        <Card
          wide={!scored.length || !parsed.length}
          title="Chess.com accuracy"
          hint="Only explicitly supplied scores are included. Games with available scores may not represent the entire history."
        >
          {scored.length > 0 && (
            <Bars
              rows={scored}
              by={(g) => Math.min(90, Math.floor(g.accuracy / 10) * 10) + '%+'}
              labels={['0%+', '10%+', '20%+', '30%+', '40%+', '50%+', '60%+', '70%+', '80%+', '90%+']}
              resultsMode
              pick={pick}
              label="Accuracy by ten-point band"
            />
          )}
          <Facts
            items={[
              [
                'Player',
                mean(scored, 'accuracy', '%'),
                scored.length + ' of ' + rows.length + ' games',
                scored,
              ],
              [
                'Opponents',
                mean(
                  rows.filter((g) => Number.isFinite(g.otherAccuracy)),
                  'otherAccuracy',
                  '%',
                ),
              ],
              ...results.map((r) => {
                const list = scored.filter((g) => g.result === r);
                return [r, mean(list, 'accuracy', '%'), list.length + ' games', list];
              }),
            ]}
          />
        </Card>
        <Card
          wide={!scored.length || !parsed.length}
          title="Game length"
          hint="Move counts use full move numbers, including a final White move. Duration excludes daily games."
        >
          {!!parsed.length && (
            <Bars
              rows={parsed}
              label="Results by game length in moves"
              resultsMode
              pick={pick}
              labels={['1–10', '11–20', '21–30', '31–40', '41–50', '51–60', '61+']}
              by={(g) => {
                const base = Math.floor((g.length - 1) / 10) * 10;
                return base >= 60 ? '61+' : base + 1 + '–' + (base + 10);
              }}
            />
          )}
          <Facts
            items={[
              [
                'Longest game',
                parsed.reduce((n, g) => Math.max(n, g.length), 0) || '—',
                'Full moves',
                parsed.length ? [parsed.reduce((a, b) => (a.length > b.length ? a : b))] : [],
              ],
              [
                'Average duration',
                mean(
                  live.map((g) => ({ min: g.duration / 60 })),
                  'min',
                  ' min',
                ),
                live.length + ' games',
              ],
              ['Average moves', mean(parsed, 'length'), parsed.length + ' games'],
              ['Moves to mate', mean(mates, 'length'), mates.length + ' checkmates', mates],
              ['Favorite control', controls[0][0], controls[0][1].length + ' games', controls[0][1]],
            ]}
          />
        </Card>
      </div>
      {sectionTitle('Time')}
      <div className="life-grid">
        <Card
          wide
          title="Time per move"
          hint="Clock changes adjusted for increment. Premove estimates count exactly 0.1 seconds and cannot confirm intent. Select a point to see contributing games."
        >
          <Facts
            items={[
              [
                'Average think',
                timed ? (sum(parsed, 'spent') / timed).toFixed(2) + 's' : '—',
                timed.toLocaleString() + ' timed moves',
              ],
              ['Estimated premoves', timed ? sum(parsed, 'fast') : '—', 'Exactly 0.1 seconds'],
              [
                'Timeout losses',
                rows.filter((g) => g.result === 'Loss' && g.reason === 'timeout').length,
                '',
                rows.filter((g) => g.result === 'Loss' && g.reason === 'timeout'),
              ],
            ]}
          />
          <Trend rows={parsed} pick={pick} clock />
        </Card>
        {split('Time control performance', rows, control, true)}
        {split('Rules and variants', rows, (g) => g.rules, true)}
      </div>
      {sectionTitle('Openings')}
      <div className="life-grid">
        <Openings rows={standard} />
      </div>
      {sectionTitle('Rivals')}
      <div className="life-grid">
        <Card
          title="Opponent ratings"
          wide
          hint="Hundred-point rating bands. Toggle results using the legend."
        >
          <small>Average opponent · {mean(opponents, 'strength')}</small>
          <Bars
            rows={opponents}
            by={(g) => Math.floor(g.strength / 100) * 100}
            labels={[...new Set(opponents.map((g) => Math.floor(g.strength / 100) * 100))].sort(
              (a, b) => a - b,
            )}
            resultsMode
            pick={pick}
            label="Opponent rating bands"
          />
        </Card>
        <Rivals rows={rows} />
      </div>
      {sectionTitle('Pieces')}
      <div className="life-grid">
        <Card
          wide
          title="Your chessboard"
          hint="Destinations of your moves, seen from White’s side unless flipped. Castling counts the king destination. Promotions count as pawn moves."
        >
          <Footprint rows={parsed} pick={pick} />
        </Card>
        <Card
          wide
          title="Piece activity"
          hint="Totals and averages per parsed standard game. Castling counts as a king move."
        >
          <small>
            {parsed.length} of {rows.length} games with usable standard moves
          </small>
          <Pieces rows={parsed} pick={pick} />
          <Facts
            items={[
              ...['captures', 'checks', 'promotions'].map((k) => [
                k,
                sum(parsed, k),
                parsed.filter((g) => g[k]),
              ]),
            ].map(([s, n, list]) => [
              s,
              n.toLocaleString(),
              parsed.length ? (n / parsed.length).toFixed(2) + ' per game' : '—',
              list,
            ])}
          />
        </Card>
        <Card
          wide
          title="Castling"
          hint="Percent of standard games with usable moves. Select a side to see outcomes."
        >
          <Facts
            items={[['Any castle', castles], ...groups(parsed, (g) => g.castle)].map(([k, list]) => [
              k,
              list.length,
              (parsed.length ? ((100 * list.length) / parsed.length).toFixed(1) + '% · ' : '') + wdl(list),
              list,
            ])}
          />
        </Card>
      </div>
    </>
  );
}
function Roast({ rows, name, pick }) {
  const [offset, rotate] = useState(0);
  const lines = useMemo(() => careerRoast(rows), [rows]);
  if (!lines.length) return null;
  const visible = [...lines.slice(offset), ...lines.slice(0, offset)].slice(0, 4);
  return (
    <aside className="career-roast" aria-label="Player roast">
      <div>
        <h2>
          <Flame size={19} /> The roast of {name}
        </h2>
        {lines.length > 4 && (
          <button onClick={() => rotate((offset + 3) % lines.length)}>
            <Shuffle size={15} /> Roast me again
          </button>
        )}
      </div>
      <div aria-live="polite">
        {visible.map(({ kind, fact, punch, games }) => (
          <button key={kind} title="See the games behind this joke" onClick={() => pick(fact, games)}>
            <b>{fact}</b> {punch} <span aria-hidden="true">↗</span>
          </button>
        ))}
      </div>
    </aside>
  );
}
export default function Report({ all, name, stats, partial, busy, view }) {
  const [formats, setFormats] = useState(() => view?.formats || []),
    [preset, setPreset] = useState(view?.preset || 'All time'),
    [range, setRange] = useState(() => preset === 'Custom' ? view.range : rangeFor(preset));
  useEffect(() => {
    try {
      if (busy) return;
      sessionStorage.setItem('linea-insights-view', JSON.stringify({ name, formats, preset, range }));
    } catch { /* The dashboard works without session storage. */ }
  }, [name, formats, preset, range, busy]);
  const controller = useRef(null);
  const [start, end] = range;
  const modes = [...new Set(all.map((g) => g.format))].sort();
  const format = formats.length ? formats.join(' + ') : 'All';
  const rows = all
    .filter(
      (g) =>
        (!formats.length || formats.includes(g.format)) &&
        (!start || day(g) >= start) &&
        (!end || day(g) <= end),
    )
    .sort((a, b) => a.end - b.end);
  const live = rows.filter((g) => g.duration != null);
  const stamp = [
    name,
    format,
    preset === 'Custom' ? (start || 'First') + ' – ' + (end || 'Latest') : preset,
    partial ? 'Partial' : '',
  ]
    .filter(Boolean)
    .join(' · ');
  const pick = (label, list) => {
    if (list.length) controller.current?.open(label, list);
  };
  return (
    <Context.Provider value={{ stamp, pick }}>
      <div id="career-filters">
        <div className="mode-pills global-modes" aria-label="Report formats">
          <button aria-pressed={!formats.length} onClick={() => setFormats([])}>
            All
          </button>
          {modes.map((m) => (
            <button
              key={m}
              style={{ '--mode': modeColor[m] }}
              aria-pressed={!formats.length || formats.includes(m)}
              onClick={() => {
                const next = (formats.length ? formats : modes).includes(m)
                  ? (formats.length ? formats : modes).filter((f) => f !== m)
                  : [...formats, m];
                setFormats(next.length === modes.length ? [] : next);
              }}
            >
              <i />
              {m}
            </button>
          ))}
        </div>
        <Tabs
          label="Date range"
          items={['All time', '7 days', '30 days', '90 days', 'This year', 'Last year', 'Custom']}
          active={preset}
          set={(p) => {
            setPreset(p);
            if (p !== 'Custom') setRange(rangeFor(p));
          }}
        />
        {preset === 'Custom' && (
          <div className="life-tabs">
            {['From', 'To'].map((label, i) => (
              <label key={label}>
                {label}{' '}
                <input
                  type="date"
                  value={range[i]}
                  onChange={(e) => setRange(range.map((v, j) => (i === j ? e.target.value : v)))}
                />
              </label>
            ))}
          </div>
        )}
      </div>
      {!rows.length ? (
        <p>
          {start && end && start > end
            ? 'Choose an end date after the start date.'
            : 'No games in this range. Try a wider date range.'}
        </p>
      ) : (
        <>
          <div className="life-kpis">
            {[
              ['Games', rows.length.toLocaleString()],
              ['Win rate', winRate(rows)],
              ['Active days', groups(rows, day).length],
              ['Playtime', live.length ? duration(sum(live, 'duration')) : '—'],
            ].map(([label, value]) => (
              <button
                key={label}
                onClick={() =>
                  pick(
                    label,
                    label === 'Playtime'
                      ? live
                      : label === 'Win rate'
                        ? rows.filter((g) => g.result === 'Win')
                        : rows,
                  )
                }
              >
                <small>{label}</small>
                <strong>{value}</strong>
              </button>
            ))}
          </div>
          {!busy && !partial && <Roast key={stamp} rows={rows} name={name} pick={pick} />}
          {!busy && (
            <Card
              wide
              title="Career replay"
              hint="Scrub across active months. Rating uses the last rated standard game in each month. Lines connect available observations across gaps. Select the date to open games."
            >
              <Journey key={stamp} rows={rows} pick={pick} />
            </Card>
          )}
          {busy ? <SkeletonCharts /> : (
            <div className="loading-handoff">
              <ChapterNav />
              <Details rows={rows} format={format} stats={stats} />
            </div>
          )}
        </>
      )}
      <GameDrawer controller={controller} />
    </Context.Provider>
  );
}
