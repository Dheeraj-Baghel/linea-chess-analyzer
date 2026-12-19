import { groups, sum } from './career.js';
import { control, day, mean, results, wdl } from './careerMetrics.js';
import { hasRating } from './careerReportData.js';
import { Card, Facts, List } from './CareerCards.jsx';
import { Bars, Outcomes, Trend } from './CareerCharts.jsx';
import { Journey } from './CareerExplore.jsx';

export function Performance({ rows, stats, format, go, target, pick }) {
  const standard = rows.filter((g) => g.rules === 'chess'),
    parsed = standard.filter((g) => g.moves);
  const live = rows.filter((g) => g.duration != null),
    scored = rows.filter((g) => Number.isFinite(g.accuracy));
  const timed = sum(parsed, 'timed');
  const timeouts = rows.filter(g => g.result === 'Loss' && g.reason === 'timeout');
  const mates = parsed.filter(g => g.reason === 'checkmated');
  const controls = groups(rows, control);
  const ratings = rows.filter(hasRating);
  const latest = groups(ratings, (g) => g.format)
    .map(([, list]) => list.at(-1))
    .sort((a, b) => b.rating - a.rating)[0];
  const peak = [...ratings].sort((a, b) => b.rating - a.rating)[0];
  const deviation = stats?.['chess_' + format]?.last?.rd;
  const replay = target === 'Replay';
  const switchTo = replay ? 'Performance' : 'Replay';
  return (
    <>
      <div className="section-jumps">
        <a href={`#life-${switchTo}`} onClick={e => go(switchTo, e)}>{replay ? 'Rating progression' : 'Career replay'}</a>
        <a href="#life-Results" onClick={e => go('Results', e)}>Results</a>
        <a href="#life-Time" onClick={e => go('Time', e)}>Clock</a>
        <a href="#life-Accuracy" onClick={e => go('Accuracy', e)}>Accuracy</a>
      </div>
      {replay ? (
        <Card wide title="Career replay" hint="Scrub across active months. Rating uses the last rated standard game in each month. Select a month to open its games.">
          {day(rows[0]).slice(0, 7) === day(rows.at(-1)).slice(0, 7) && (
            <p>Monthly playback needs games in two or more months. See Rating progression for individual games.</p>
          )}
          <Journey rows={rows} pick={pick} />
        </Card>
      ) : ratings.length ? (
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
      ) : <p>No recorded ratings for standard games in this selection.</p>}
      <h3 id="life-Results" tabIndex={-1}>Results</h3>
      <div className="life-grid">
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
        <Card title="Time control performance" wide hint="Game count and win rate by clock setting.">
          <List compact items={controls} />
        </Card>
        <Card title="Endings" wide hint="Game count and win rate by ending. Select a row to see games.">
          <List compact items={groups(rows, g => g.reason)} />
        </Card>
      </div>
      <h3 id="life-Time" tabIndex={-1}>Clock</h3>
      <div className="life-grid">
        <Card
          wide={!timed || !parsed.length}
          title="Time per move"
          hint="Clock changes adjusted for increment. Premove estimates count exactly 0.1 seconds and cannot confirm intent. Select a point to see contributing games."
        >
          <Facts
            items={[
              ...(timed ? [
                ['Average think', (sum(parsed, 'spent') / timed).toFixed(2) + 's', timed.toLocaleString() + ' timed moves'],
                ['Estimated premoves', sum(parsed, 'fast'), 'Exactly 0.1 seconds'],
              ] : []),
              ['Timeout losses', timeouts.length, '', timeouts],
            ]}
          />
          {timed > 0 && <Trend rows={parsed} pick={pick} clock />}
        </Card>
        <Card
          wide={!timed || !parsed.length}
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
      <h3 id="life-Accuracy" tabIndex={-1}>Accuracy</h3>
      {!scored.length ? <p>Chess.com didn’t provide accuracy for these games.</p> : (
        <div className="life-grid">
          <Card
            wide
            title="Chess.com accuracy"
            hint="Only explicitly supplied scores are included. Games with available scores may not represent the entire history."
          >
            <Bars
              rows={scored}
              by={(g) => Math.min(90, Math.floor(g.accuracy / 10) * 10) + '%+'}
              labels={['0%+', '10%+', '20%+', '30%+', '40%+', '50%+', '60%+', '70%+', '80%+', '90%+']}
              resultsMode
              pick={pick}
              label="Accuracy by ten-point band"
            />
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
        </div>
      )}
    </>
  );
}
