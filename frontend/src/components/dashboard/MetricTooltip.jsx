import { formatMetric } from '../../format'
import { metricInfo } from '../../config/dashboard'

export default function MetricTooltip({ metric, period, scope, previous, section }) {
  const info = metricInfo(metric.id, section)
  return (
    <div className="metric-tooltip">
      <button type="button" className="tooltip-trigger" aria-label={`Explain ${metric.name}`}>
        ⓘ
      </button>
      <div className="tooltip-body" role="tooltip">
        <strong>{metric.name}</strong>
        <p>{info.definition}</p>
        <p><b>Calculation:</b> {info.method}</p>
        <p><b>Period:</b> {period}</p>
        <p><b>Scope:</b> {scope}</p>
        {previous != null && <p><b>Previous:</b> {formatMetric({ ...metric, value: previous })}</p>}
        <p>{info.why}</p>
      </div>
    </div>
  )
}
