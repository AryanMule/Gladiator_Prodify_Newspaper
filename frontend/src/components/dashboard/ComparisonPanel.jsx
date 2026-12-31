import { formatMetric, formatNumber, formatRange } from '../../format'

function deltaLabel(row) {
  const sign = row.delta > 0 ? '+' : ''
  if (row.change_unit === 'pp') return `${sign}${formatNumber(row.delta)} pp`
  const delta = formatMetric({ value: row.delta, unit: row.unit })
  const percent = row.percent_change == null ? '' : ` (${row.percent_change > 0 ? '+' : ''}${row.percent_change}%)`
  return `${sign}${delta}${percent}`
}

export default function ComparisonPanel({ comparison, onClose, onEvidence, id }) {
  if (!comparison) return null
  function evidenceValue(row, which) {
    const value = formatMetric({ value: which === 'previous' ? row.previous : row.current, unit: row.unit })
    return onEvidence
      ? <button type="button" onClick={() => onEvidence(row, which)} aria-label={`Inspect ${which} evidence for ${row.name}: ${value}`}>{value} <span aria-hidden="true">↗</span></button>
      : value
  }
  return <section id={id} className="comparison-panel">
    <header className="issue-section-title">
      <div><p className="eyebrow">Previous week comparison</p><h2>How the week changed</h2></div>
      {onClose && <button type="button" className="subtle-button screen-only" onClick={onClose}>Close ×</button>}
    </header>
    {!comparison.available ? <p className="issue-muted">{comparison.reason}</p> : <div className="comparison-table-wrap">
      <table className="comparison-table">
        <thead><tr>
          <th scope="col">Measure</th>
          <th scope="col">{formatRange(comparison.previous.start_date, comparison.previous.end_date)}</th>
          <th scope="col">{formatRange(comparison.selected.start_date, comparison.selected.end_date)}</th>
          <th scope="col">Change</th>
        </tr></thead>
        <tbody>{comparison.metrics.map(row => <tr key={row.id}>
          <th scope="row">{row.name}</th>
          <td>{evidenceValue(row, 'previous')}</td>
          <td>{evidenceValue(row, 'selected')}</td>
          <td>{deltaLabel(row)}</td>
        </tr>)}</tbody>
      </table>
    </div>}
  </section>
}
