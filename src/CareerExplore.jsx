import { useState, useEffect, useMemo, useId } from 'react';
import { Play, Pause, RotateCcw, ArrowUpRight } from 'lucide-react';
import { Chart, Tabs } from './CareerCharts.jsx';
import { groups } from './career.js';
import { mixColor, readableInk } from './contrast.js';
import { day, openingGroups, wdl } from './careerMetrics.js';
import { hasRating } from './careerReportData.js';
import pawn from '/pieces/cburnett/wp.svg?url&inline';
import knight from '/pieces/cburnett/wn.svg?url&inline';
import bishop from '/pieces/cburnett/wb.svg?url&inline';
import rook from '/pieces/cburnett/wr.svg?url&inline';
import queen from '/pieces/cburnett/wq.svg?url&inline';
import king from '/pieces/cburnett/wk.svg?url&inline';

// These six small, existing SVGs travel with the report. Opening the Chessboard
// section or changing its piece filter should not require another request.
const pieceImages = { p: pawn, n: knight, b: bishop, r: rook, q: queen, k: king };

const hues = { bullet: '#c9afff', blitz: '#ff975e', rapid: '#62dac0', daily: '#99c7ff' };
const monthName = (m) =>
  new Date(m + '-01T12:00:00').toLocaleDateString('en', { month: 'short', year: 'numeric' });
export function Journey({ rows, pick }) {
  const [metric, setMetric] = useState('Rating'),
    [cursor, move] = useState(null),
    [playing, play] = useState(false),
    [hidden, hide] = useState([]);
  const id = useId();
  const months = useMemo(
    () => [...groups(rows, (g) => day(g).slice(0, 7))].sort(([a], [b]) => a.localeCompare(b)),
    [rows],
  );
  const n = months.length,
    last = n - 1,
    index = Math.min(last, cursor ?? last);
  const modes = [...new Set(rows.map((g) => g.format))].sort();
  const visible = modes.filter((m) => !hidden.includes(m));
  const lines = modes
    .map((mode) => ({
      mode,
      points: months
        .map(([m, games], i) => {
          const list = games.filter(
            (g) => g.format === mode && (metric !== 'Rating' || hasRating(g)),
          );
          if (!list.length) return null;
          return {
            m,
            i,
            list,
            v:
              metric === 'Rating'
                ? list.at(-1).rating
                : metric === 'Games'
                  ? list.length
                  : Math.round((100 * list.filter((g) => g.result === 'Win').length) / list.length),
          };
        })
        .filter(Boolean),
    }))
    .filter((l) => !visible.length || visible.includes(l.mode));
  const vals = lines.flatMap((l) => l.points.map((p) => p.v));
  const min = metric === 'Rating' && vals.length ? Math.floor((Math.min(...vals) - 1) / 100) * 100 : 0;
  const max =
    metric === 'Win rate'
      ? 100
      : Math.max(
          min + 4,
          Math.ceil(Math.max(1, ...vals) / (metric === 'Rating' ? 100 : 4)) * (metric === 'Rating' ? 100 : 4),
        );
  const x = (i) => (n === 1 ? 480 : 18 + (924 * i) / last),
    y = (v) => 205 - ((v - min) / (max - min)) * 186;
  const suffix = metric === 'Win rate' ? '%' : '';
  useEffect(() => {
    if (!playing) return;
    if (index === last) {
      play(false);
      return;
    }
    const timer = setTimeout(() => move(index + 1), Math.max(240, Math.min(680, 13000 / n)));
    return () => clearTimeout(timer);
  }, [playing, index, last, n]);
  const seek = (i) => {
    play(false);
    move(Math.min(last, Math.max(0, i)));
  };
  const [month, games] = months[index];
  const selected = games.filter((g) => !visible.length || visible.includes(g.format));
  return (
    <div className="journey">
      <div className="journey-head">
        <Tabs items={['Rating', 'Games', 'Win rate']} active={metric} set={setMetric} />
        <button
          disabled={!selected.length}
          className="month-link"
          onClick={() => pick(monthName(month), selected)}
        >
          {monthName(month)} · {selected.length} games <ArrowUpRight size={16} />
        </button>
      </div>
      <div className="journey-values">
        {modes.map((mode) => {
          const p = lines.find((l) => l.mode === mode)?.points.find((p) => p.i === index);
          const on = !visible.length || visible.includes(mode);
          return (
            <button
              key={mode}
              style={{ '--mode': hues[mode] }}
              aria-pressed={on}
              onClick={() =>
                hide(on ? (visible.length === 1 ? [] : [...hidden, mode]) : hidden.filter((h) => h !== mode))
              }
            >
              <i />
              {mode}
              <b>{p ? p.v + suffix : '—'}</b>
            </button>
          );
        })}
      </div>
      <div className="journey-plot">
        <div className="ticks">
          {[4, 3, 2, 1, 0].map((i) => (
            <span key={i}>
              {Math.round(min + ((max - min) * i) / 4)}
              {suffix}
            </span>
          ))}
        </div>
        <svg
          viewBox="0 0 960 224"
          preserveAspectRatio="none"
          aria-label="Monthly comparison"
          role="img"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            const r = e.currentTarget.getBoundingClientRect();
            seek(Math.round(((((e.clientX - r.left) / r.width) * 960 - 18) / 924) * last));
          }}
          onPointerMove={(e) => {
            if (playing || (e.pointerType === 'touch' && !e.buttons)) return;
            const r = e.currentTarget.getBoundingClientRect();
            seek(Math.round(((((e.clientX - r.left) / r.width) * 960 - 18) / 924) * last));
          }}
        >
          {[0, 1, 2, 3, 4].map((i) => (
            <path key={i} d={'M0 ' + (19 + i * 46.5) + 'h960'} stroke="#ffffff22" strokeDasharray="4 5" />
          ))}
          {lines.map(({ mode, points }) => {
            const d = points.map((p, i) => (i ? 'L' : 'M') + x(p.i) + ' ' + y(p.v)).join(' ');
            const color = hues[mode];
            const current = points.find((p) => p.i === index);
            if (!points.length) return null;
            return (
              <g key={mode}>
                <defs>
                  <linearGradient id={id + mode} x2="0" y2="1">
                    <stop stopColor={color} stopOpacity=".24" />
                    <stop offset="1" stopColor={color} stopOpacity="0" />
                  </linearGradient>
                  <clipPath id={id + mode + 'cut'}>
                    <rect width={x(index) + 2} height="224" />
                  </clipPath>
                </defs>
                <path d={d} fill="none" stroke={color} opacity=".22" strokeWidth="2" />
                <g clipPath={'url(#' + id + mode + 'cut)'}>
                  <path
                    d={d + ' L' + x(points.at(-1).i) + ' 205 L' + x(points[0].i) + ' 205Z'}
                    fill={'url(#' + id + mode + ')'}
                  />
                  <path
                    className="journey-line"
                    key={metric}
                    pathLength="1"
                    d={d}
                    stroke={color}
                    fill="none"
                    strokeWidth="2.6"
                    strokeLinejoin="round"
                    vectorEffect="non-scaling-stroke"
                  />
                </g>
                {points.map((p) => (
                  <circle
                    key={p.i}
                    cx={x(p.i)}
                    cy={y(p.v)}
                    r={n < 45 ? 3 : 1.5}
                    fill={color}
                    opacity={p.i > index ? 0.4 : 1}
                  />
                ))}
                {current && (
                  <circle
                    cx={x(index)}
                    cy={y(current.v)}
                    r="7"
                    stroke="#242320"
                    fill={color}
                    strokeWidth="2"
                  />
                )}
              </g>
            );
          })}
          <path d={'M' + x(index) + ' 4v212'} stroke="#ffffff88" strokeDasharray="3 4" />
        </svg>
      </div>
      <div className="journey-controls">
        <button
          disabled={n < 2}
          aria-label={playing ? 'Pause replay' : 'Play replay'}
          onClick={() => {
            if (index === last) move(0);
            play(!playing);
          }}
        >
          {playing ? <Pause /> : <Play />}
        </button>
        <span>{monthName(months[0][0])}</span>
        <input
          type="range"
          min="0"
          max={last}
          aria-label="Replay month"
          aria-valuetext={monthName(month)}
          value={index}
          onChange={(e) => seek(+e.target.value)}
        />
        <span>{monthName(months[last][0])}</span>
        <button aria-label="Latest month" onClick={() => seek(last)}>
          <RotateCcw />
        </button>
      </div>
    </div>
  );
}
export function OpeningMap({ rows, order, pick }) {
  const [limit, set] = useState('5+');
  const data = openingGroups(rows, order)
    .filter(([, list]) => list.length >= parseInt(limit))
    .map(([label, games, c], i) => ({
      games,
      label,
      name: label,
      value: [games.length, +((c[0] * 100) / games.length).toFixed(1)],
      symbolSize: Math.min(48, 10 + Math.sqrt(games.length) * 1.7),
      itemStyle: { color: c[0] > c[2] ? '#198677' : c[0] === c[2] ? '#ae8534' : '#d76231', opacity: 0.76 },
      labelName: i < 5 ? label.split(' · ')[0].slice(0, 12) : '',
    }));
  return (
    <div className="opening-map">
      <div className="plot-options">
        <small>Win rate ↑　 Games played →</small>
        <Tabs items={['1+', '5+', '20+']} active={limit} set={set} />
      </div>
      {data.length ? (
        <Chart
          label="Opening frequency and win rate"
          pick={pick}
          height={310}
          option={{
            grid: { top: 30, left: 43, right: 32, bottom: 34 },
            xAxis: { type: 'value', min: 0, max: (v) => Math.ceil(v.max * 1.1), minInterval: 1 },
            yAxis: { type: 'value', min: 0, max: 100, axisLabel: { formatter: '{value}%' } },
            tooltip: {
              renderMode: 'richText',
              confine: true,
              formatter: (p) => p.data.label + '\n' + p.value[1] + '% wins · ' + wdl(p.data.games),
            },
            series: [
              {
                type: 'scatter',
                data,
                label: { show: true, position: 'top', formatter: (p) => p.data.labelName },
                labelLayout: { hideOverlap: true },
                emphasis: { scale: 1.25 },
              },
            ],
          }}
        />
      ) : (
        <p>No openings meet this minimum. Choose a smaller sample.</p>
      )}
      <small>
        Teal indicates more wins than losses. Orange indicates more losses. Select a bubble to inspect its
        games.
      </small>
    </div>
  );
}
export function Pieces({ rows, pick }) {
  const [view, set] = useState('Moves');
  const pieces = ['Pawn', 'Knight', 'Bishop', 'Rook', 'Queen', 'King'].map((name, i) => {
    const list = rows.filter((g) => g.pieces[i]),
      value = view === 'Moves' ? rows.reduce((a, g) => a + g.pieces[i], 0) : list.length;
    return { name, list, value, icon: 'pnbrqk'[i] };
  });
  const max = Math.max(1, ...pieces.map((p) => p.value));
  return (
    <>
      <Tabs items={['Moves', 'Games']} active={view} set={set} />
      <div className="piece-race">
        {pieces.map((p) => (
          <button key={p.name} disabled={!p.value} onClick={() => pick(p.name + ' moved', p.list)}>
            <img src={pieceImages[p.icon]} alt="" />
            <b>{p.name}</b>
            <span>
              <i style={{ width: (p.value / max) * 100 + '%' }} />
            </span>
            <b>{p.value.toLocaleString()}</b>
            <small>
              {rows.length
                ? ((p.value / rows.length) * (view === 'Moves' ? 1 : 100)).toFixed(1) +
                  (view === 'Moves' ? ' / game' : '%')
                : '—'}
            </small>
          </button>
        ))}
      </div>
    </>
  );
}
const names = ['Pawn', 'Knight', 'Bishop', 'Rook', 'Queen', 'King'];
const squareName = (i) => 'abcdefgh'[i % 8] + (8 - Math.floor(i / 8));
export function Footprint({ rows, pick }) {
  const [piece, choose] = useState('All'),
    [color, side] = useState('Both'),
    [kind, set] = useState('Moves'),
    [flip, turn] = useState(false),
    [hover, highlight] = useState(null);

  const cells = useMemo(() => {
    const board = Array.from({ length: 64 }, (_, i) => ({ i, name: squareName(i), games: [], count: 0 }));
    for (const game of rows) {
      if (color !== 'Both' && game.side !== color.toLowerCase()) continue;
      for (const code of game.destinations || []) {
        if ((piece !== 'All' && names[(code >> 6) & 7] !== piece) || (kind === 'Captures' && !(code & 512)))
          continue;
        const cell = board[code & 63];
        cell.count++;
        if (cell.games.at(-1) !== game) cell.games.push(game);
      }
    }
    return board;
  }, [rows, piece, color, kind]);
  const ranked = [...cells].sort((a, b) => b.count - a.count),
    max = ranked[0].count;
  const current = cells[hover] || ranked[0];
  return (
    <div className="square-layout">
      <div className="square-board" onPointerLeave={() => highlight(null)}>
        {(flip ? [...cells].reverse() : cells).map((c) => {
          const strength = max ? Math.sqrt(c.count / max) : 0;
          const odd = (Math.floor(c.i / 8) + c.i) % 2;
          const shade = odd ? '#f1e9df' : '#fcf7f1', night = odd ? '#28221d' : '#362e27';
          return (
            <button
              key={c.i}
              style={{
                '--intensity': strength,
                // Ink is chosen from the tile's real colour in each theme, so every
                // intensity keeps at least 4.5:1 for the count and the square name.
                '--night-ink': readableInk(mixColor('#ff9d59', night, strength), ['#1b100b', '#fff7ee']),
                '--night-tile': night,
                '--shade': shade,
                color: readableInk(mixColor('#983717', shade, strength), ['#332c28', '#ffffff']),
              }}
              onMouseEnter={() => highlight(c.i)}
              onFocus={() => highlight(c.i)}
              onClick={() => pick(c.name + ' · ' + piece + ' ' + kind, c.games)}
            >
              <span>{c.name}</span>{' '}
              {c.count ? c.count.toLocaleString('en-US') : <span className="sr-only">0</span>}
              <span className="sr-only"> {kind.toLowerCase()}</span>
            </button>
          );
        })}
      </div>
      <div className="square-controls">
        <Tabs items={['Moves', 'Captures']} active={kind} set={set} />
        <Tabs items={['Both', 'White', 'Black']} active={color} set={side} />
        <div className="piece-choice">
          {['All', ...names].map((name, i) => (
            <button
              aria-label={name + ' destinations'}
              title={name}
              key={name}
              aria-pressed={piece === name}
              onClick={() => choose(name)}
            >
              {i ? <img alt="" src={pieceImages['pnbrqk'[i - 1]]} /> : name}
            </button>
          ))}
        </div>
        <div className="square-focus">
          <b>{current.name}</b>
          <div>
            {current.count.toLocaleString()} {kind.toLowerCase()} · {current.games.length} games
            <br />
            <small>{wdl(current.games)}</small>
          </div>
        </div>
        <small>Most visited squares · Select a square to open games</small>
        {ranked
          .slice(0, 4)
          .filter((c) => c.count)
          .map((c) => (
            <button key={c.i} className="square-bar" onClick={() => pick(c.name, c.games)}>
              <b>{c.name}</b>
              <span>
                <i style={{ width: (100 * c.count) / max + '%' }} />
              </span>
              {c.count}
            </button>
          ))}
        <button className="more" onClick={() => turn(!flip)}>
          Flip board ↻
        </button>
      </div>
    </div>
  );
}
export function NextGame({ rows, pick }) {
  const outcomes = ['Win', 'Draw', 'Loss'],
    colors = ['#198677', '#b49156', '#d96232'];
  const [focus, set] = useState(null);
  if (!rows.length) return <p>No consecutive live games in this range.</p>;
  const links = outcomes
    .flatMap((from, i) =>
      outcomes.map((to, j) => ({
        from,
        to,
        i,
        j,
        games: rows.filter((g) => g.label === 'After a ' + from.toLowerCase() && g.result === to),
      })),
    )
    .filter((l) => l.games.length);
  const scale = 236 / rows.length;
  function place(side, attr) {
    let y = 14;
    return outcomes.map((name, i) => {
      const top = y;
      for (const l of links.filter((l) => l[side] === i)) {
        l[attr] = y;
        y += l.games.length * scale;
      }
      const size = y - top;
      y += 18;
      return { name, top, size };
    });
  }
  const left = place('i', 'start'),
    right = place('j', 'end');
  const active = links[focus] || [...links].sort((a, b) => b.games.length - a.games.length)[0];
  const label = (l) => l.from + ' → ' + l.to;
  const percent = (l) => Math.round((100 * l.games.length) / (left[l.i].size / scale)) + '%';
  return (
    <div className="result-flow">
      <div className="flow-label">
        <span>Previous game</span>
        <b>
          {label(active)} · {active.games.length} pairs · {percent(active)}
        </b>
        <span>Next game</span>
      </div>
      <svg
        viewBox="0 0 730 300"
        role="group"
        aria-label="Consecutive outcomes"
        onMouseLeave={() => set(null)}
      >
        {links.map((l, i) => {
          const h = l.games.length * scale;
          return (
            <path
              key={label(l)}
              role="button"
              tabIndex={0}
              aria-label={label(l) + ' · ' + l.games.length + ' games'}
              d={
                'M88 ' +
                l.start +
                ' C360 ' +
                l.start +
                ' 370 ' +
                l.end +
                ' 642 ' +
                l.end +
                'v' +
                h +
                ' C370 ' +
                (l.end + h) +
                ' 360 ' +
                (l.start + h) +
                ' 88 ' +
                (l.start + h) +
                'Z'
              }
              fill={colors[l.j]}
              opacity={active === l ? 0.88 : 0.23}
              onMouseEnter={() => set(i)}
              onFocus={() => set(i)}
              onClick={() => pick(label(l), l.games)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  pick(label(l), l.games);
                }
              }}
            />
          );
        })}
        {[left, right].map((nodes, j) =>
          nodes.map(({ top, size, name }, i) => (
            <g key={name + j}>
              <rect x={j ? 642 : 78} y={top} width="10" height={size} fill={colors[i]} rx="3" />
              <text x={j ? 658 : 66} textAnchor={j ? 'start' : 'end'} y={top + size / 2 + 5}>
                {name}
              </text>
            </g>
          )),
        )}
      </svg>
      <small>
        Percentages are relative to the previous result. Choose a ribbon to see the games that followed.
      </small>
    </div>
  );
}
