import { formatDate, formatNumber } from '../format'

export default function DataStatusPage({ status, loading, error }) {
  return <div className="status-page">
    <header className="status-header">
      <p className="eyebrow">Workspace / Data ledger</p>
      <h1 className="status-title">Data status</h1>
      <p className="status-subtitle">Latest successful extract and the source files used to compose this newspaper.</p>
    </header>
    {loading && <p className="loading-box">Loading data status…</p>}
    {error && <p role="alert" className="error-box">{error}</p>}
    {status && <div className="status-sections">
      <div className="status-grid-top">
        <div className="status-card"><span>Load status</span><strong className="status-ok">{status.load?.status || '—'}</strong></div>
        <div className="status-card"><span>Data as of</span><strong>{formatDate(status.load?.as_of_date)}</strong></div>
        <div className="status-card"><span>Source files</span><strong>{status.sources?.length || 0}</strong></div>
      </div>

      <section className="status-panel">
        <header className="status-panel-head">
          <p className="eyebrow">Freshness</p>
          <h2>Latest record dates</h2>
        </header>
        <div className="status-dates-grid">
          {Object.entries(status.latest_record_dates || {}).map(([name, date]) =>
            <div key={name} className="status-date-cell">
              <p>{name.replaceAll('_', ' ')}</p>
              <strong>{formatDate(date)}</strong>
            </div>)}
        </div>
      </section>

      <section className="status-panel">
        <header className="status-panel-head">
          <p className="eyebrow">Provenance</p>
          <h2>Source files</h2>
          <p className="status-panel-note">SHA-256 hashes identify the exact files in this load.</p>
        </header>
        <div className="comparison-table-wrap">
          <table className="comparison-table">
            <thead><tr><th>File</th><th>SHA-256</th></tr></thead>
            <tbody>
              {status.sources?.map(source =>
                <tr key={source.file_name}>
                  <td className="status-file-name">{source.file_name}</td>
                  <td className="status-hash">{source.sha256}</td>
                </tr>)}
            </tbody>
          </table>
        </div>
      </section>

      <section className="status-panel">
        <header className="status-panel-head">
          <p className="eyebrow">Validation</p>
          <h2>ETL issue counts</h2>
        </header>
        <div className="status-issues">
          {Object.entries(status.issue_counts || {}).map(([severity, count]) =>
            <div key={severity} className="status-issue-chip">
              <span>{severity}</span>
              <strong>{formatNumber(count)}</strong>
            </div>)}
        </div>
      </section>
    </div>}
  </div>
}
