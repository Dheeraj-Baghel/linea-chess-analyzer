import { useContext, useState } from 'react';
import { groups, sessions, sum } from './career.js';
import { day, mean, openingGroups, results, runs, wdl } from './careerMetrics.js';
import { Bars, Calendar, Heat, Tabs } from './CareerCharts.jsx';
import { Footprint, NextGame, OpeningMap, Pieces } from './CareerExplore.jsx';
import { Card, Context, Facts, List } from './CareerCards.jsx';
import { Performance } from './CareerPerformance.jsx';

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

function Activity({ rows, pick }) {
  const { longest, between, gap, days } = runs(rows);
  const [busy, busyGames] = [...days].sort((a, b) => b[1].length - a[1].length)[0];
  return (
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
      <Card title="Year by year" hint="Annual games or hours played.">
        <Bars rows={rows} by={(g) => day(g).slice(0, 4)} pick={pick} label="Annual history" />
      </Card>
      <Card
        title="Playing habits"
        hint="Breaks count empty dates between active days. Streaks use local calendar days."
      >
        <Facts
          items={[
            ['Active days', days.length, '', rows],
            ['Games per active day', (rows.length / days.length).toFixed(1)],
            ['Active months', new Set(rows.map((g) => day(g).slice(0, 7))).size],
            ['Longest run', longest.length + ' days', longest[0] + ' → ' + longest.at(-1)],
            ['Longest break', gap + ' days', between],
            ['Busiest day', busyGames.length, busy + ' · ' + wdl(busyGames), busyGames],
          ]}
        />
      </Card>
      <Card wide title="Rules and variants" hint="Sorted by game count. Select a row to inspect games.">
        <List compact items={groups(rows, g => g.rules)} />
      </Card>
    </div>
  );
}

function RecordCards({ rows }) {
  const parsed = rows.filter(g => g.rules === 'chess' && g.moves);
  const { best } = runs(rows);
  const { worst } = sessions(rows);
  return (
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
    </div>
  );
}

const week = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const local = (g) => new Date(g.end * 1000);
function Patterns({ rows, pick, go }) {
  const { stages, after } = sessions(rows);
  return (
    <>
      <div className="section-jumps">
        <a href="#life-Sessions" onClick={e => go('Sessions', e)}>Sessions</a>
        <a href="#life-Rhythm" onClick={e => go('Rhythm', e)}>When you play</a>
      </div>
      <h3 id="life-Sessions" tabIndex={-1}>Sessions</h3>
      <p>
        Live sessions use estimated gaps of 30 minutes or less. The first game of each session is excluded
        from follow-up results.
      </p>
      <div className="life-grid">
        <Card title="Session length" hint="Grouped by your position in each live session.">
          <List items={groups(stages, g => g.label)} />
        </Card>
        <Card title="After a result" hint="Win rate following each result in the same live session.">
          <List items={groups(after, g => g.label)} />
        </Card>
        <Card
          wide
          title="What happens next?"
          hint="Each ribbon connects two consecutive results in the same live session. Width shows the number of game pairs. Select a ribbon to explore the second games."
        >
          <NextGame rows={after} pick={pick} />
        </Card>
      </div>
      <h3 id="life-Rhythm" tabIndex={-1}>When you play</h3>
      <div className="life-grid">
        <Card
          wide title="Weekly rhythm"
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
      </div>
    </>
  );
}

function Chessboard({ rows, pick }) {
  const parsed = rows.filter(g => g.rules === 'chess' && g.moves);
  if (!parsed.length) return <p>No usable standard moves in these games.</p>;
  const castles = parsed.filter((g) => g.castle !== 'Uncastled');
  return (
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
  );
}

function RivalCards({ rows, pick }) {
  const opponents = rows.filter(g => Number.isFinite(g.strength));
  return (
    <div className="life-grid">
      <Rivals rows={rows} />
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
    </div>
  );
}

const panels = {
  Performance,
  Openings: ({ rows }) => <Openings rows={rows.filter(g => g.rules === 'chess')} />,
  Records: RecordCards,
  Activity,
  Patterns,
  Chessboard,
  Rivals: RivalCards,
};

// Only the active section builds data series, canvas instances and listeners.
export function CareerSection({ section, ...props }) {
  const Panel = panels[section];
  const { pick } = useContext(Context);
  return (
    <div className="life-detail">
      <h2 id={`life-${section}`} className="life-chapter" tabIndex={-1}>{section}</h2>
      <Panel {...props} pick={pick} />
    </div>
  );
}
