import { formatDate, formatNumber } from '../../format'

const colors = ['#2854ab', '#217669', '#a94838', '#78628e', '#637c9c']

function labelFor(label) {
  return /^\d{4}-\d{2}-\d{2}$/.test(label) ? formatDate(label, { day: 'numeric', month: 'short' }) : label
}

function ChartMark({ title, onClick, className, style, children }) {
  return onClick
    ? <button type="button" className={className} style={style} title={title} aria-label={title} onClick={onClick}>{children}</button>
    : <span className={className} style={style} title={title}>{children}</span>
}

export default function ChartCard({ chart, onPoint }) {
  const points = (chart.points || []).filter(point => point.value != null && Number.isFinite(Number(point.value)))
  const max = Math.max(1, ...points.map(point => Number(point.value)))
  const valueText = point => `${labelFor(point.label)}: ${formatNumber(point.value)} ${chart.unit || ''}`
  const click = point => onPoint ? () => onPoint(point) : undefined
  const total = points.reduce((sum, point) => sum + Number(point.value), 0)
  let content
  if (!points.length) {
    content = <p className="empty-chart">No records are available for this chart.</p>
  } else if (chart.type === 'timeline') {
    content = <div className="timeline-chart">{points.map(point => <ChartMark key={point.label}
      className="timeline-row" title={valueText(point)} onClick={click(point)}>
      <span className="timeline-marker" /><strong>{labelFor(point.label)}</strong><span>{formatNumber(point.value)} {chart.unit}</span>
    </ChartMark>)}</div>
  } else if (chart.type === 'stacked') {
    content = <div className="stacked-chart">{points.map(point => {
      const remaining = Number(point.secondary || 0)
      const whole = Number(point.value) + remaining
      return <div key={point.label}><strong>{point.label}</strong>
        <div className="stacked-track">
          <ChartMark title={`Completed: ${formatNumber(point.value)} ${chart.unit}`} onClick={click({ ...point, label: 'Completed' })}
            style={{ width: `${whole ? 100 * point.value / whole : 0}%` }} />
          <ChartMark title={`Remaining: ${formatNumber(remaining)} ${chart.unit}`} onClick={click({ ...point, label: 'Remaining', value: remaining })}
            style={{ width: `${whole ? 100 * remaining / whole : 0}%` }} />
        </div>
        <div className="stacked-legend"><span>Completed: {formatNumber(point.value)}</span><span>Remaining: {formatNumber(remaining)}</span></div>
      </div>
    })}</div>
  } else if (chart.type === 'donut') {
    let offset = 0
    const slices = points.map((point, index) => {
      const start = offset
      offset += total ? 100 * Number(point.value) / total : 0
      return `${colors[index % colors.length]} ${start}% ${offset}%`
    })
    content = <div className="donut-layout">
      <div className="donut-ring" style={{ background: total ? `conic-gradient(${slices.join(', ')})` : 'var(--chart-track)' }}
        role="img" aria-label={`${chart.title}: ${formatNumber(total)} ${chart.unit || 'values'}`}><span>{formatNumber(total)}</span></div>
      <div className="donut-legend">{points.map((point, index) => <ChartMark key={point.label} className="donut-item"
        title={valueText(point)} onClick={click(point)}><i style={{ background: colors[index % colors.length] }} />
        <span>{point.label}</span><strong>{formatNumber(point.value)}</strong></ChartMark>)}</div>
    </div>
  } else if (chart.type === 'grouped') {
    const series = chart.series || ['First', 'Second']
    const maximum = Math.max(max, ...points.map(point => Number(point.secondary || 0)))
    content = <div className="grouped-chart">
      <div className="grouped-legend">{series.map(label => <span key={label}>■ {label}</span>)}</div>
      <div className="grouped-bars">{points.map(point => <div key={point.label} className="grouped-pair">
        <div className="grouped-columns">{series.map((label, index) => {
          const value = index ? Number(point.secondary || 0) : Number(point.value)
          return <ChartMark key={label} className="grouped-column" title={`${point.label} ${label}: ${value}`}
            onClick={click({ ...point, label: `${point.label} ${label}`, value })}>
            <div className="grouped-track"><span style={{ height: `${100 * value / maximum}%` }} /><b style={{ bottom: `${100 * value / maximum}%` }}>{formatNumber(value)}</b></div>
          </ChartMark>
        })}</div><span>{point.label}</span>
      </div>)}</div>
    </div>
  } else if (chart.type === 'line') {
    const x = index => 36 + index * 268 / Math.max(1, points.length - 1)
    const y = point => 140 - 119 * Number(point.value) / max
    content = <div className="line-chart">
      <svg viewBox="0 0 320 164" role="img" aria-label={`${chart.title}, ${chart.unit || 'values'} by date`}>
        <path d="M36 15V140H307" fill="none" stroke="var(--border)" />
        <text x="29" y="25" textAnchor="end" className="line-tick">{formatNumber(max)}</text>
        <text x="29" y="143" textAnchor="end" className="line-tick">0</text>
        <polyline fill="none" stroke="var(--primary)" strokeWidth="3" points={points.map((point, index) => `${x(index)},${y(point)}`).join(' ')} />
        {points.map((point, index) => <circle key={point.label} cx={x(index)} cy={y(point)} r="5" fill="var(--primary)"
          onClick={click(point)} tabIndex={onPoint ? '0' : undefined} role={onPoint ? 'button' : undefined} aria-label={valueText(point)}
          onKeyDown={onPoint && (event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); onPoint(point) } })}>
          <title>{valueText(point)}</title>
        </circle>)}
      </svg>
      <div className="line-axis"><span>{labelFor(points[0].label)}</span><span>{labelFor(points.at(-1).label)}</span></div>
    </div>
  } else if (chart.type === 'scatter') {
    const maxX = Math.max(1, Math.ceil(Math.max(...points.map(p => Number(p.x))) / 1000)) * 1000
    content = <div className="scatter-wrap">
      <div className="scatter-ticks-y"><span>100%</span><span>50%</span><span>0%</span></div>
      <div className="scatter-plot" aria-label={`${chart.title}. Horizontal axis: changed lines. Vertical axis: rework percent.`}>
        {points.map((point, index) => <ChartMark key={`${point.label}-${index}`} className="scatter-dot"
          title={`${point.label}: ${formatNumber(point.x)} changed lines, ${formatNumber(point.value)}% rework`}
          style={{ left: `${Number(point.x) / maxX * 100}%`, bottom: `${Math.min(100, Math.max(0, Number(point.value)))}%` }} onClick={click(point)} />)}
      </div>
      <div className="scatter-ticks-x"><span>0</span><span>{formatNumber(maxX / 2)}</span><span>{formatNumber(maxX)}</span></div>
      <div className="scatter-axis-label">Changed lines</div>
    </div>
  } else {
    const horizontal = chart.type === 'horizontal'
    content = <div className={horizontal ? 'horizontal-bars' : 'vertical-bars'}
      style={horizontal ? { '--half-rows': Math.ceil(points.length / 2) } : undefined}>
      {points.map(point => <ChartMark key={point.label} className="chart-bar-item" title={valueText(point)} onClick={click(point)}>
        {horizontal
          ? <><span className="bar-label">{labelFor(point.label)}</span><span className="horizontal-track">
            <span style={{ width: `${100 * point.value / max}%` }} /></span><strong>{formatNumber(point.value)}</strong></>
          : <><span className="vertical-track" style={{ '--bar-height': `${100 * point.value / max}%` }}>
            <span /><strong>{formatNumber(point.value)}</strong>
          </span><span className="bar-label">{labelFor(point.label)}</span></>}
      </ChartMark>)}
    </div>
  }
  const longList = chart.type === 'horizontal' && points.length > 10
  return <figure className={`panel chart-panel chart-${chart.type}${longList ? ' chart-long-list' : ''}`}>
    <div className="panel-heading"><div><h3>{chart.title}</h3><p>{chart.unit || 'Values'}</p></div></div>
    {content}
    <figcaption className="chart-insight">{chart.insight}</figcaption>
  </figure>
}
