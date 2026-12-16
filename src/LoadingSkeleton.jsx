import './loading.css';

function Bar({ width = '100%', height = 12 }) {
  return <span className="skeleton-bar" style={{ width, height }} />;
}

export function SkeletonCharts() {
  return <div className="skeleton-charts" aria-hidden="true">
    {[0, 1].map(i => <div className="skeleton-panel" key={i}>
      <Bar width="38%" height={15} />
      <div className="skeleton-chart">
        {[28, 56, 42, 66, 49, 73, 60, 86, 68, 77].map((height, index) => <span key={index} className="skeleton-bar" style={{ height: `${height}%` }} />)}
      </div>
    </div>)}
  </div>;
}

export function ReportSkeleton({ kind = 'insights' }) {
  return <div className="report-skeleton" data-loading-surface={kind} aria-hidden="true">
    <div className="skeleton-metrics">
      {Array.from({ length: kind === 'insights' ? 4 : 3 }, (_, i) => <div className="skeleton-panel" key={i}>
        <Bar width="65%" /> <Bar width="40%" height={26} />
      </div>)}
    </div>
    <SkeletonCharts />
  </div>;
}

export function PlayerReportLoading({ onBack }) {
  return <main className="product-page player-report-page" aria-busy="true">
    {onBack && <button className="text-button" onClick={onBack}>← Back to games</button>}
    <h1>Saved player report</h1>
    <p className="sr-only" role="status">Loading the saved player report…</p>
    <ReportSkeleton kind="player-report" />
  </main>;
}

export function InsightsEntryLoading() {
  return <main className="insights-entry-skeleton" aria-busy="true" data-loading-surface="insights-entry">
    <p className="sr-only" role="status">Loading career insights…</p>
    <div className="skeleton-entry-nav" aria-hidden="true"><Bar width={102} height={24} /><Bar width={44} height={44} /></div>
    <div className="skeleton-entry-content" aria-hidden="true">
      <div className="skeleton-entry-copy">
        <Bar width="38%" /><Bar width="85%" height={50} /><Bar width="74%" height={50} />
        <Bar width="84%" /><Bar width="68%" /><Bar width="90%" height={48} />
      </div>
      <div className="skeleton-bar skeleton-entry-art" />
    </div>
  </main>;
}

export function HistorySkeleton() {
  return <div className="history-skeleton" aria-hidden="true" data-loading-surface="game-history">
    {Array.from({ length: 4 }, (_, i) => <div className="history-line" key={i}>
      <Bar width={18} height={18} /><Bar width="76%" height={16} />
      <Bar width="82%" /><Bar width="70%" height={22} />
      <Bar width="74%" /><Bar width="68%" /><Bar width="82%" />
    </div>)}
  </div>;
}
