import { useSyncExternalStore, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import * as ec from 'echarts/core';
import { ScatterChart, BarChart, LineChart, PieChart, HeatmapChart } from 'echarts/charts';
import {
  GridComponent,
  TooltipComponent,
  LegendComponent,
  DataZoomComponent,
  VisualMapComponent,
  CalendarComponent,
  ToolboxComponent,
  AriaComponent,
} from 'echarts/components';
import { CanvasRenderer } from 'echarts/renderers';
import { groups, sum } from './career.js';
import { hasRating } from './careerReportData.js';
import { day, score, wdl, results, duration } from './careerMetrics.js';
ec.use([
  ScatterChart,
  BarChart,
  LineChart,
  PieChart,
  HeatmapChart,
  GridComponent,
  TooltipComponent,
  LegendComponent,
  DataZoomComponent,
  VisualMapComponent,
  CalendarComponent,
  ToolboxComponent,
  AriaComponent,
  CanvasRenderer,
]);
export const modeColor = { bullet: '#8457cf', blitz: '#e46a30', rapid: '#12867b', daily: '#4974bc' };
const colors = ['#bc5026', '#346c68', '#aa803d', '#776397', '#9d4b60'];
const outcome = ['#26786a', '#bc9b65', '#d46138'];
const measure = (list, unit) => (unit === 'Games' ? list.length : sum(list, 'duration') / 3600);
const value = (list, unit) => (unit === 'Games' ? list.length + ' games' : duration(sum(list, 'duration')));
export function Tabs({ items, active, set, label }) {
  const track = useRef(null), pill = useRef(null);
  const position = useRef(null), movement = useRef(null);
  useLayoutEffect(() => {
    const group = track.current, highlight = pill.current;
    const place = animate => {
      const target = group.querySelector('button[aria-pressed="true"]');
      if (!target || !target.offsetWidth) return;
      const { offsetLeft: x, offsetTop: y, offsetWidth: width, offsetHeight: height } = target;
      const old = position.current;
      if (old?.x === x && old.y === y && old.width === width && old.height === height) return;
      // Capture the interrupted animation's visual position, not its former destination.
      const before = old && highlight.getBoundingClientRect();
      movement.current?.cancel();
      Object.assign(highlight.style, { left: `${x}px`, top: `${y}px`, width: `${width}px`, height: `${height}px` });
      group.dataset.glideReady = 'true';
      position.current = { x, y, width, height };
      if (!before || !animate || matchMedia('(prefers-reduced-motion: reduce)').matches || !highlight.animate) return;
      const after = highlight.getBoundingClientRect();
      movement.current = highlight.animate([
        { transform: `translate(${before.x - after.x}px, ${before.y - after.y}px) scale(${before.width / after.width}, ${before.height / after.height})` },
        { transform: 'none' },
      ], { duration: 210, easing: 'cubic-bezier(.2,.75,.2,1)' });
    };
    place(true);
    const observer = new ResizeObserver(() => place(false));
    observer.observe(group);
    group.querySelectorAll('button').forEach(button => observer.observe(button));
    return () => observer.disconnect();
  }, [active]);
  useEffect(() => () => movement.current?.cancel(), []);
  return (
    <div className="life-tabs glide-tabs" ref={track} role={label ? 'group' : undefined} aria-label={label}>
      <span className="glide-pill" ref={pill} aria-hidden="true" />
      {items.map((x) => (
        <button type="button" key={x} aria-pressed={x === active} onClick={() => set(x)}>
          {x}
        </button>
      ))}
    </div>
  );
}
function subscribeTheme(update) {
  const observer = new MutationObserver(update);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  return () => observer.disconnect();
}
function palette(option, dark) {
  const text = dark ? '#e2d4c8' : '#61564d';
  const surface = dark ? '#24201d' : '#fff';
  const rule = dark ? '#514740' : '#e9e3dc';
  const axis = (a) => ({
    ...a,
    axisLabel: { ...a.axisLabel, color: text },
    axisLine: { ...a.axisLine, lineStyle: { color: rule } },
    splitLine: { ...a.splitLine, lineStyle: { ...a.splitLine?.lineStyle, color: rule } },
  });
  const themed = { textStyle: { fontFamily: 'DM Sans, sans-serif', color: text }, darkMode: dark };
  if (option.legend)
    themed.legend = {
      ...option.legend,
      textStyle: { color: text },
      inactiveColor: dark ? '#938277' : '#ada49c',
    };
  if (option.xAxis) themed.xAxis = axis(option.xAxis);
  if (option.yAxis) themed.yAxis = axis(option.yAxis);
  if (option.calendar)
    themed.calendar = {
      ...option.calendar,
      monthLabel: { ...option.calendar.monthLabel, color: text },
      dayLabel: { ...option.calendar.dayLabel, color: text },
      itemStyle: { ...option.calendar.itemStyle, color: dark ? '#342e29' : '#f8f3ec', borderColor: surface },
    };
  if (option.visualMap) {
    const range = option.visualMap.inRange.color;
    themed.visualMap = {
      ...option.visualMap,
      inRange: {
        color: dark
          ? range[0] === '#c04d22'
            ? ['#fc8858', '#453c34', '#46ceab']
            : ['#593329', '#c5602a', '#ffbc80']
          : range,
      },
    };
  }
  if (option.toolbox) themed.toolbox = { ...option.toolbox, iconStyle: { borderColor: text } };
  if (option.dataZoom)
    themed.dataZoom = option.dataZoom.map((z) => ({ ...z, textStyle: { color: text }, borderColor: rule }));
  return themed;
}
export function Chart({ option, pick, height = 290, label, year, unit }) {
  const dark = useSyncExternalStore(subscribeTheme, () => document.documentElement.dataset.theme === 'dark');
  const el = useRef(null);
  useEffect(() => {
    const chart = ec.init(el.current);
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const motion = () => chart.setOption({ animation: !media.matches });
    media.addEventListener('change', motion);
    chart.getZr().on('click', (event) => {
      if (!event.target) {
        const panel = el.current?.closest('.plot-dialog');
        if (panel && !panel.matches(':modal')) panel.querySelector('.expand-title')?.click();
      }
    });
    const observer = new ResizeObserver(() => chart.resize());
    observer.observe(el.current);
    return () => {
      media.removeEventListener('change', motion);
      observer.disconnect();
      chart.dispose();
    };
  }, []);
  useEffect(() => {
    const chart = ec.getInstanceByDom(el.current);
    // Keep source games outside ECharts. A single game can contribute to hundreds of points.
    const source = option.series.map((series) => series.data);
    const series = option.series.map((s) => ({
      ...s,
      ...(s.itemStyle?.borderColor
        ? { itemStyle: { ...s.itemStyle, borderColor: dark ? '#24201d' : '#fff' } }
        : {}),
      ...(s.label?.show ? { label: { ...s.label, color: dark ? '#f1e5d7' : '#55493d' } } : {}),
      data: s.data.map(({ games, ...point }) => point),
    }));
    const resolve = (p) => source[p.seriesIndex]?.[p.dataIndex];
    const tooltip = {
      ...option.tooltip,
      backgroundColor: dark ? '#392f29' : '#ffffff',
      textStyle: { color: dark ? '#fff4e9' : '#352920' },
      formatter: (payload) => {
        const enrich = (p) => ({ ...p, data: resolve(p) || p.data });
        return option.tooltip.formatter(Array.isArray(payload) ? payload.map(enrich) : enrich(payload));
      },
    };
    chart.setOption(
      {
        animation: !window.matchMedia('(prefers-reduced-motion: reduce)').matches,
        animationDuration: 580,
        animationDurationUpdate: 380,
        animationEasing: 'cubicOut',
        animationEasingUpdate: 'cubicOut',
        aria: { enabled: true },
        color: colors,
        ...option,
        ...palette(option, dark),
        series,
        tooltip,
      },
      { replaceMerge: ['series'] },
    );
    chart.on('click', (p) => {
      const point = resolve(p);
      if (point?.games?.length) pick(point.label || p.name, point.games);
    });
    // On unmount the instance is disposed first, by the effect above.
    return () => { if (!chart.isDisposed()) chart.off('click'); };
  }, [option, pick, dark]);
  return (
    <div
      ref={el}
      data-year={year}
      data-unit={unit}
      role="img"
      aria-label={label}
      className={height === 174 ? 'calendar-plot' : 'career-plot'}
      style={{ height, width: '100%' }}
    />
  );
}
const grid = { left: 5, right: 12, top: 48, bottom: 8, containLabel: true };
const legend = { top: 2, type: 'scroll', icon: 'circle', itemWidth: 10, itemHeight: 10 };
const tip = (formatter) => ({ formatter, renderMode: 'richText', confine: true });
export function Bars({ rows, by, labels, pick, resultsMode = false, label }) {
  const [unit, set] = useState('Games');
  const [layout, change] = useState('Grouped');
  const [off, hide] = useState([]);
  const modes = [...new Set(rows.map((g) => g.format))].sort();
  const active = modes.filter((m) => !off.includes(m));
  const enabled = active.length ? active : modes;
  const buckets = new Map(
    groups(
      rows.filter((g) => enabled.includes(g.format)),
      by,
    ),
  );
  const keys = labels || [...buckets.keys()].sort();
  const modeOnly = label === 'Mode totals';
  const names = resultsMode ? results : modeOnly ? ['Total'] : enabled;
  const line = layout === 'Lines' && !modeOnly;
  return (
    <>
      <div className="plot-options">
        {!resultsMode && (
          <Tabs
            items={['Games', 'Playtime', 'Win %']}
            active={unit}
            set={(v) => {
              set(v);
              if (v === 'Win %' && layout === 'Stacked') change('Grouped');
            }}
          />
        )}
        {!modeOnly && (
          <Tabs
            items={unit === 'Win %' ? ['Grouped', 'Lines'] : ['Grouped', 'Stacked', 'Lines']}
            active={layout}
            set={change}
          />
        )}
      </div>
      {modes.length > 1 && (
        <div className="mode-pills">
          {modes.map((m) => (
            <button
              key={m}
              aria-pressed={enabled.includes(m)}
              style={{ '--mode': modeColor[m] }}
              onClick={() =>
                hide(
                  enabled.includes(m)
                    ? enabled.length === 1
                      ? []
                      : modes.filter((x) => !enabled.includes(x) || x === m)
                    : off.filter((x) => x !== m),
                )
              }
            >
              <i />
              {m}
            </button>
          ))}
          <button onClick={() => hide([])}>Reset</button>
        </div>
      )}
      <Chart
        label={label}
        pick={pick}
        option={{
          grid: { ...grid, top: resultsMode ? 48 : 18 },
          legend: { ...legend, show: resultsMode },
          xAxis: { type: 'category', data: keys, axisTick: { show: false }, axisLine: { show: false } },
          yAxis: {
            type: 'value',
            max: unit === 'Win %' ? 100 : undefined,
            splitLine: { lineStyle: { type: 'dashed', color: '#e9e3dc' } },
            axisLabel: { formatter: (n) => n + (unit === 'Games' ? '' : unit === 'Win %' ? '%' : 'h') },
          },
          tooltip: {
            ...tip((ps) =>
              ps
                .filter((p) => p.data.games.length)
                .map(
                  (p) =>
                    p.data.label +
                    ' · ' +
                    (unit === 'Win %' ? p.value + '%' : value(p.data.games, unit)) +
                    '\n' +
                    wdl(p.data.games),
                )
                .join('\n'),
            ),
            trigger: 'axis',
            axisPointer: { type: line ? 'line' : 'shadow' },
          },
          series: names.map((mode, i) => ({
            id: mode,
            name: mode,
            type: line ? 'line' : 'bar',
            stack: layout === 'Stacked' ? 'total' : undefined,
            barMaxWidth: 68,
            barGap: '12%',
            symbolSize: 8,
            smooth: 0.2,
            itemStyle: {
              color: resultsMode ? outcome[i] : modeColor[mode],
              borderRadius: layout === 'Stacked' ? 0 : [5, 5, 0, 0],
            },
            emphasis: { focus: 'series' },
            data: keys.map((k) => {
              const games = (buckets.get(k) || []).filter(
                (g) =>
                  (modeOnly || (resultsMode ? g.result : g.format) === mode) &&
                  (unit !== 'Playtime' || g.duration != null),
              );
              return {
                games,
                label: modeOnly ? k : k + ' · ' + mode,
                itemStyle: modeOnly ? { color: modeColor[k] } : undefined,
                value:
                  unit === 'Win %'
                    ? games.length
                      ? Math.round((100 * games.filter((g) => g.result === 'Win').length) / games.length)
                      : null
                    : measure(games, unit),
              };
            }),
          })),
        }}
      />
    </>
  );
}
// Draw the complete year independently of the scroll position and device width.
// A fresh chart also avoids capturing an unfinished transition or a tooltip.
export function calendarPng(plot, stamp) {
  const option = ec.getInstanceByDom(plot).getOption();
  const dark = document.documentElement.dataset.theme === 'dark';
  const image = document.createElement('canvas');
  image.width = 1920;
  image.height = 600;
  const ctx = image.getContext('2d');
  ctx.scale(2, 2);
  ctx.fillStyle = dark ? '#24201d' : '#fff';
  ctx.fillRect(0, 0, 960, 300);
  ctx.fillStyle = dark ? '#fff4e9' : '#352920';
  ctx.font = '600 24px system-ui';
  ctx.fillText('Activity calendar · ' + plot.dataset.year + ' · ' + plot.dataset.unit, 26, 42);
  ctx.font = '15px system-ui';
  ctx.fillText('linea.   ' + stamp, 26, 270, 908);
  const chart = ec.init(document.createElement('canvas'), null, { width: 908, height: 174, devicePixelRatio: 2 });
  try {
    chart.setOption({ ...option, animation: false, aria: { enabled: false }, tooltip: { show: false } });
    ctx.drawImage(chart.renderToCanvas({ pixelRatio: 2 }), 26, 58, 908, 174);
    return image.toDataURL('image/png');
  } finally {
    chart.dispose();
  }
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const dayName = (label) => { const [, m, d] = label.split('-').map(Number); return d + ' ' + MONTH_NAMES[m - 1]; };
export function Calendar({ rows, pick }) {
  const years = [...new Set(rows.map((g) => day(g).slice(0, 4)))].sort().reverse();
  const [selected, setYear] = useState(''),
    [unit, set] = useState('Games');
  const year = years.includes(selected) ? selected : years[0];
  const data = groups(
    rows.filter((g) => day(g).startsWith(year)),
    day,
  ).map(([label, games]) => ({ label, games, value: [label, measure(games, unit)] }));
  // The same days as the canvas, as real controls: every month and every active
  // day can be opened from the keyboard, by voice or with a screen reader.
  const months = MONTHS.map((short, index) => {
    const days = data.filter((d) => Number(d.label.slice(5, 7)) === index + 1);
    return { short, name: MONTH_NAMES[index], days, games: days.flatMap((d) => d.games) };
  });
  const [open, setOpen] = useState(null);
  const shown = open !== null && months[open].days.length ? open : null;
  const scroller = useRef(null);
  const reveal = (index) => {
    const box = scroller.current;
    if (!box || box.scrollWidth <= box.clientWidth) return;
    // Month columns are evenly spaced after the 38px weekday gutter.
    const left = 38 + ((box.scrollWidth - 44) * index) / 12 - box.clientWidth / 2 + (box.scrollWidth - 44) / 24;
    box.scrollTo({ left: Math.max(0, left), behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  };
  // On a phone about half the year fits. Start at the latest month with games
  // instead of January, so recent activity is never hidden off screen.
  const latest = months.reduce((last, month, index) => (month.days.length ? index : last), -1);
  useEffect(() => {
    const box = scroller.current;
    if (!box || latest < 0 || box.scrollWidth <= box.clientWidth) return;
    box.scrollLeft = Math.max(0, 38 + ((box.scrollWidth - 44) * (latest + 1)) / 12 - box.clientWidth);
  }, [year, latest]);
  return (
    <>
      <div className="calendar-controls">
        <Tabs items={['Games', 'Playtime']} active={unit} set={set} label="Calendar metric" />
        {years.length > 1 ? (
          <label className="calendar-year">
            <span>Year</span>
            <select aria-label="Calendar year" value={year} onChange={(e) => setYear(e.target.value)}>
              {years.map((y) => <option key={y} value={y}>{y}</option>)}
            </select>
            <ChevronDown size={14} aria-hidden="true" />
          </label>
        ) : <span className="calendar-year-static"><span>Year</span> {year}</span>}
      </div>
      <div ref={scroller} className="life-scroll calendar-scroll" tabIndex={0} role="region" aria-label="Scrollable activity calendar">
        <div style={{ minWidth: 680 }}>
          <Chart
            height={174}
            year={year} unit={unit}
            label="Yearly activity calendar"
            pick={pick}
            option={{
              calendar: {
                range: year,
                top: 34,
                left: 38,
                right: 6,
                bottom: 5,
                yearLabel: { show: false },
                dayLabel: { firstDay: 1, nameMap: 'EN' },
                monthLabel: { nameMap: 'EN' },
                itemStyle: { color: '#f8f3ec', borderWidth: 2 },
                splitLine: { show: false },
              },
              visualMap: {
                show: false,
                min: 0,
                max: Math.max(0.01, ...data.map((d) => d.value[1])),
                inRange: { color: ['#f8dec8', '#e68650', '#923614'] },
              },
              tooltip: tip(
                (p) => p.data.label + '\n' + value(p.data.games, unit) + ' · ' + wdl(p.data.games),
              ),
              series: [{
                type: 'heatmap', coordinateSystem: 'calendar', data,
                emphasis: { itemStyle: { borderColor: '#c45226', borderWidth: 2, shadowBlur: 0 } },
              }],
            }}
          />
        </div>
      </div>
      <div className="calendar-months" role="group" aria-label={'Months of ' + year}>
        {months.map((month, index) => (
          <button
            type="button"
            key={month.short}
            disabled={!month.days.length}
            aria-expanded={month.days.length ? shown === index : undefined}
            onClick={() => { setOpen(shown === index ? null : index); reveal(index); }}
          >
            <span>{month.short}</span>
            <b>{month.days.length ? (unit === 'Games' ? month.games.length : duration(sum(month.games, 'duration'))) : <span aria-hidden="true">—</span>}</b>
            <span className="sr-only">
              {month.days.length ? (unit === 'Games' ? ' games' : '') + ' on ' + month.days.length + (month.days.length === 1 ? ' day' : ' days') + ' in ' : ' no games in '}
              {month.name} {year}
            </span>
          </button>
        ))}
      </div>
      {shown !== null && (
        <div className="calendar-days" role="group" aria-label={months[shown].name + ' ' + year + ' by day'}>
          <button type="button" className="calendar-month-all" onClick={() => pick(months[shown].name + ' ' + year, months[shown].games)}>
            All of {months[shown].name} · {value(months[shown].games, unit)}
          </button>
          {months[shown].days.map((d) => (
            <button type="button" key={d.label} onClick={() => pick(d.label, d.games)}>
              <span>{dayName(d.label)}</span>
              <b>{value(d.games, unit)} · {wdl(d.games)}</b>
            </button>
          ))}
        </div>
      )}
    </>
  );
}
export function Heat({ rows, pick }) {
  const [unit, set] = useState('Games');
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const data = groups(rows, (g) => {
    const d = new Date(g.end * 1000);
    return ((d.getDay() + 6) % 7) * 24 + d.getHours();
  }).map(([key, games]) => ({
    games,
    label: days[Math.floor(key / 24)] + ' ' + (key % 24) + ':00',
    value: [key % 24, Math.floor(key / 24), unit === 'Score' ? score(games) : measure(games, unit)],
  }));
  return (
    <>
      <Tabs items={['Games', 'Playtime', 'Score']} active={unit} set={set} />
      <small>
        {unit === 'Score'
          ? 'Orange to green · Wins count as 1 and draws as ½.'
          : 'Stronger color indicates more activity. Local finish times.'}
      </small>
      <Chart
        height={230}
        label="Activity by weekday and hour"
        pick={pick}
        option={{
          grid: { ...grid, top: 12 },
          xAxis: { type: 'category', data: Array.from({ length: 24 }, (_, i) => i + ':00') },
          yAxis: { type: 'category', inverse: true, data: days },
          visualMap: {
            show: false,
            min: 0,
            max: unit === 'Score' ? 100 : Math.max(0.01, ...data.map((d) => d.value[2])),
            inRange: {
              color: unit === 'Score' ? ['#c04d22', '#f2e6d4', '#207565'] : ['#fae6d4', '#d97a46', '#872e12'],
            },
          },
          tooltip: tip(
            (p) =>
              p.data.label +
              ' · ' +
              score(p.data.games) +
              '% score\n' +
              wdl(p.data.games) +
              ' · ' +
              duration(sum(p.data.games, 'duration')),
          ),
          series: [{ type: 'heatmap', data, itemStyle: { borderColor: '#fff', borderWidth: 2 } }],
        }}
      />
    </>
  );
}
export function Trend({ rows, pick, clock = false }) {
  let series;
  if (clock) {
    const moves = [];
    for (const g of rows)
      g.times?.forEach((t, i) => {
        if (t != null) {
          moves[i] ??= { games: [], total: 0 };
          moves[i].games.push(g);
          moves[i].total += t;
        }
      });
    series = [
      {
        name: 'Seconds',
        type: 'line',
        data: moves.flatMap((m, i) => [
          {
            games: m.games,
            label: 'Move ' + (i + 1),
            value: [i + 1, +(m.total / m.games.length).toFixed(2)],
          },
        ]),
      },
    ];
  } else
    series = groups(
      rows.filter(hasRating),
      (g) => g.format,
    ).map(([name, games]) => ({
      name,
      type: 'line',
      data: games.map((g) => ({
        value: [g.end * 1000, g.rating],
        label: day(g) + ' · ' + g.format + ' vs ' + g.opponent,
        games: [g],
      })),
    }));
  if (!series.some((s) => s.data.length)) return <p>No matching data</p>;
  return (
    <Chart
      label={clock ? 'Average seconds by move' : 'Rating progression'}
      height={330}
      pick={pick}
      option={{
        grid: { ...grid, bottom: 58 },
        legend: { ...legend, left: 0, right: 96 },
        toolbox: { right: 0, feature: { dataZoom: { yAxisIndex: 'none' }, restore: {} } },
        xAxis: { type: clock ? 'value' : 'time' },
        yAxis: { type: 'value', scale: true },
        dataZoom: [{ type: 'inside' }, { type: 'slider', height: 22, bottom: 10 }],
        tooltip: {
          ...tip((items) =>
            items
              .map(
                (p) =>
                  p.data.label + ' · ' + p.value[1] + (clock ? 's · ' + p.data.games.length + ' games' : ''),
              )
              .join('\n'),
          ),
          trigger: 'axis',
        },
        series: series.map((s) => ({
          ...s,
          showSymbol: true,
          symbolSize: s.data.length < 25 ? 6 : 3,
          triggerEvent: true,
          itemStyle: { color: modeColor[s.name] || colors[0] },
          lineStyle: { width: 2.4 },
          areaStyle: { opacity: 0.07 },
        })),
      }}
    />
  );
}
export function Outcomes({ rows, pick }) {
  const inner = [],
    outer = [];
  results.forEach((name, i) => {
    const games = rows.filter((g) => g.result === name);
    if (!games.length) return;
    inner.push({ name, games, value: games.length, itemStyle: { color: outcome[i] } });
    groups(games, (g) => g.reason).forEach(([reason, list], j) =>
      outer.push({
        name: name + ' · ' + reason,
        games: list,
        value: list.length,
        itemStyle: { color: outcome[i], opacity: 1 - j * 0.09 },
      }),
    );
  });
  return (
    <>
      <Chart
        label="Results and termination reasons"
        pick={pick}
        height={255}
        option={{
          tooltip: tip((p) => p.name + '\n' + p.value + ' games · ' + p.percent + '%'),
          series: [inner, outer].map((data, i) => ({
            type: 'pie',
            radius: i ? ['66%', '92%'] : ['35%', '63%'],
            label: { show: false },
            itemStyle: { borderColor: '#fff', borderWidth: 2 },
            data,
          })),
        }}
      />
      <div className="life-tabs">
        {inner.map((d) => (
          <button
            key={d.name}
            style={{ borderColor: d.itemStyle.color }}
            onClick={() => pick(d.name, d.games)}
          >
            {d.name} · {d.value}
          </button>
        ))}
      </div>
    </>
  );
}
