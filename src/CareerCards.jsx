import { createContext, useContext, useRef, useState } from 'react';
import { Download, Info, Maximize2, Minimize2 } from 'lucide-react';
import { winRate } from './career.js';
import { counts, wdl } from './careerMetrics.js';
import { calendarPng } from './CareerCharts.jsx';

export const Context = createContext({});
export function Card({ title, hint, wide, children }) {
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
export function List({ items, limit = 5, compact = false }) {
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
export function Facts({ items }) {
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
