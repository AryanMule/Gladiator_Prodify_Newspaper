import { useEffect, useRef, useState } from 'react'
import { formatDate, formatNumber } from '../../format'

const colors = ['#b33f14', '#181613', '#355450', '#8d6e43', '#6e6559']

function labelFor(label) {
  return /^\d{4}-\d{2}-\d{2}$/.test(label) ? formatDate(label, { day: 'numeric', month: 'short' }) : label
}

function ChartMark({ title, onClick, onMouseEnter, onMouseLeave, onFocus, onBlur, className, style, children }) {
  const interactive = { onMouseEnter, onMouseLeave, onFocus, onBlur }
  return onClick
    ? <button type="button" className={className} style={style} title={title} aria-label={title} onClick={onClick} {...interactive}>{children}</button>
    : <span className={className} style={style} title={title} {...interactive}>{children}</span>
}

function useReveal(ref, resetKey) {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (prefersReduced) {
      setVisible(true)
      return undefined
    }
    setVisible(false)
    const node = ref.current
    if (!node || typeof IntersectionObserver === 'undefined') {
      const frame = requestAnimationFrame(() => setVisible(true))
      return () => cancelAnimationFrame(frame)
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true)
          observer.disconnect()
        }
      },
      { threshold: 0.14, rootMargin: '0px 0px -24px 0px' },
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [ref, resetKey])

  return visible
}

export default function ChartCard({ chart, onPoint }) {
  const cardRef = useRef(null)
  const points = (chart.points || []).filter(point => point.value != null && Number.isFinite(Number(point.value)))
  const resetKey = `${chart.id}-${chart.type}-${points.map(p => `${p.label}:${p.value}`).join('|')}`
  const revealed = useReveal(cardRef, resetKey)
  const [hovered, setHovered] = useState(null)

  const max = Math.max(1, ...points.map(point => Number(point.value)))
  const valueText = point => `${labelFor(point.label)}: ${formatNumber(point.value)} ${chart.unit || ''}`
  const click = point => onPoint ? () => onPoint(point) : undefined
  const total = points.reduce((sum, point) => sum + Number(point.value), 0)
  const hoverHandlers = (id, label, value, extra = '') => ({
    onMouseEnter: () => setHovered({ id, label, value, extra }),
    onMouseLeave: () => setHovered(null),
    onFocus: () => setHovered({ id, label, value, extra }),
    onBlur: () => setHovered(null),
  })

  let content
  if (!points.length) {
    content = <p className="empty-chart">No records are available for this chart.</p>
  } else if (chart.type === 'timeline') {
    content = <div className={`timeline-chart${hovered ? ' has-hover' : ''}`}>
      {points.map((point, index) => (
        <ChartMark
          key={point.label}
          className={`timeline-row${hovered?.id === point.label ? ' is-hovered' : ''}`}
          style={{ '--stagger': `${index * 55}ms` }}
          title={valueText(point)}
          onClick={click(point)}
          {...hoverHandlers(point.label, labelFor(point.label), formatNumber(point.value))}
        >
          <span className="timeline-marker" />
          <strong>{labelFor(point.label)}</strong>
          <span className="chart-num">{formatNumber(point.value)} {chart.unit}</span>
        </ChartMark>
      ))}
    </div>
  } else if (chart.type === 'stacked') {
    content = <div className={`stacked-chart${hovered ? ' has-hover' : ''}`}>{points.map(point => {
      const remaining = Number(point.secondary || 0)
      const whole = Number(point.value) + remaining
      const compPct = whole ? (100 * point.value / whole) : 0
      const remPct = whole ? (100 * remaining / whole) : 0
      return <div key={point.label}>
        <strong>{point.label}</strong>
        <div className="stacked-track">
          <ChartMark
            className={`stacked-seg${hovered?.id === `${point.label}-c` ? ' is-hovered' : ''}`}
            title={`Completed: ${formatNumber(point.value)} ${chart.unit}`}
            onClick={click({ ...point, label: 'Completed' })}
            style={{ '--seg-w': `${compPct}%` }}
            {...hoverHandlers(`${point.label}-c`, 'Completed', formatNumber(point.value), `${formatNumber(compPct)}%`)}
          />
          <ChartMark
            className={`stacked-seg${hovered?.id === `${point.label}-r` ? ' is-hovered' : ''}`}
            title={`Remaining: ${formatNumber(remaining)} ${chart.unit}`}
            onClick={click({ ...point, label: 'Remaining', value: remaining })}
            style={{ '--seg-w': `${remPct}%`, '--stagger': '140ms' }}
            {...hoverHandlers(`${point.label}-r`, 'Remaining', formatNumber(remaining), `${formatNumber(remPct)}%`)}
          />
        </div>
        <div className="stacked-legend">
          <span className="chart-num">Completed: {formatNumber(point.value)}</span>
          <span className="chart-num">Remaining: {formatNumber(remaining)}</span>
        </div>
      </div>
    })}</div>
  } else if (chart.type === 'donut') {
    let offset = 0
    const slices = points.map((point, index) => {
      const start = offset
      offset += total ? 100 * Number(point.value) / total : 0
      return `${colors[index % colors.length]} ${start}% ${offset}%`
    })
    const activeSlice = hovered ? points.find(p => p.label === hovered.id) : null
    const centerVal = activeSlice ? formatNumber(activeSlice.value) : formatNumber(total)
    const centerSub = activeSlice && total ? `${Math.round(100 * Number(activeSlice.value) / total)}%` : 'Total'
    content = <div className={`donut-layout${hovered ? ' has-hover' : ''}`}>
      <div
        className="donut-ring"
        style={{ background: total ? `conic-gradient(${slices.join(', ')})` : 'var(--chart-track)' }}
        role="img"
        aria-label={`${chart.title}: ${formatNumber(total)} ${chart.unit || 'values'}`}
      >
        <span className="donut-center">
          <strong className="chart-num">{centerVal}</strong>
          <small>{centerSub}</small>
        </span>
      </div>
      <div className="donut-legend">
        {points.map((point, index) => (
          <ChartMark
            key={point.label}
            className={`donut-item${hovered?.id === point.label ? ' is-hovered' : ''}`}
            style={{ '--stagger': `${index * 45}ms` }}
            title={valueText(point)}
            onClick={click(point)}
            {...hoverHandlers(point.label, point.label, formatNumber(point.value), total ? `${Math.round(100 * Number(point.value) / total)}%` : '')}
          >
            <i style={{ background: colors[index % colors.length] }} />
            <span>{point.label}</span>
            <strong className="chart-num">{formatNumber(point.value)}</strong>
          </ChartMark>
        ))}
      </div>
    </div>
  } else if (chart.type === 'grouped') {
    const series = chart.series || ['First', 'Second']
    const maximum = Math.max(max, ...points.map(point => Number(point.secondary || 0)))
    content = <div className={`grouped-chart${hovered ? ' has-hover' : ''}`}>
      <div className="grouped-legend">{series.map(label => <span key={label}>■ {label}</span>)}</div>
      <div className="grouped-bars">
        {points.map((point, pIdx) => (
          <div key={point.label} className="grouped-pair">
            <div className="grouped-columns">
              {series.map((label, index) => {
                const value = index ? Number(point.secondary || 0) : Number(point.value)
                const markId = `${point.label}-${label}`
                const pct = maximum ? (100 * value / maximum) : 0
                return <ChartMark
                  key={label}
                  className={`grouped-column${hovered?.id === markId ? ' is-hovered' : ''}`}
                  style={{ '--bar-h': `${pct}%`, '--stagger': `${(pIdx * 2 + index) * 85}ms` }}
                  title={`${point.label} ${label}: ${value}`}
                  onClick={click({ ...point, label: `${point.label} ${label}`, value })}
                  {...hoverHandlers(markId, `${point.label} · ${label}`, formatNumber(value))}
                >
                  <div className="grouped-track">
                    <span className="grouped-fill" />
                    <b className="chart-num">{formatNumber(value)}</b>
                  </div>
                </ChartMark>
              })}
            </div>
            <span>{point.label}</span>
          </div>
        ))}
      </div>
    </div>
  } else if (chart.type === 'line') {
    const x = index => 36 + index * 268 / Math.max(1, points.length - 1)
    const y = point => 140 - 119 * Number(point.value) / max
    const linePoints = points.map((point, index) => `${x(index)},${y(point)}`).join(' ')
    const areaPath = points.length > 1
      ? `M${x(0)},140 L${points.map((p, i) => `${x(i)},${y(p)}`).join(' L')} L${x(points.length - 1)},140 Z`
      : ''
    const gradId = `line-grad-${String(chart.id || 'c').replace(/[^a-zA-Z0-9_-]/g, '')}`
    content = <div className="line-chart">
      <svg viewBox="0 0 320 164" role="img" aria-label={`${chart.title}, ${chart.unit || 'values'} by date`}>
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--primary)" stopOpacity="0.26" />
            <stop offset="100%" stopColor="var(--primary)" stopOpacity="0.01" />
          </linearGradient>
        </defs>
        <path d="M36 15V140H307" fill="none" stroke="var(--border)" />
        <line x1="36" y1="78" x2="307" y2="78" stroke="var(--border)" strokeDasharray="3 4" opacity="0.55" />
        <text x="29" y="25" textAnchor="end" className="line-tick chart-num">{formatNumber(max)}</text>
        <text x="29" y="143" textAnchor="end" className="line-tick chart-num">0</text>
        {areaPath && <path className="line-area" d={areaPath} fill={`url(#${gradId})`} />}
        <polyline className="line-stroke" pathLength="100" fill="none" stroke="var(--primary)" strokeWidth="2.8" strokeLinejoin="round" strokeLinecap="round" points={linePoints} />
        {points.map((point, index) => {
          const isHov = hovered?.id === point.label
          return <g key={point.label} className="line-point-group" style={{ '--stagger': `${260 + index * 65}ms` }}>
            {isHov && <line x1={x(index)} y1="15" x2={x(index)} y2="140" stroke="var(--primary)" strokeWidth="1" strokeDasharray="2 3" opacity="0.65" />}
            {isHov && <circle cx={x(index)} cy={y(point)} r="10" fill="var(--primary)" opacity="0.18" />}
            <circle
              className={`line-dot${isHov ? ' is-hovered' : ''}`}
              cx={x(index)}
              cy={y(point)}
              r={isHov ? 6.5 : 4.5}
              fill={isHov ? 'var(--ink)' : 'var(--primary)'}
              stroke="var(--paper)"
              strokeWidth="1.8"
              onClick={click(point)}
              tabIndex={onPoint ? '0' : undefined}
              role={onPoint ? 'button' : undefined}
              aria-label={valueText(point)}
              onMouseEnter={() => setHovered({ id: point.label, label: labelFor(point.label), value: formatNumber(point.value) })}
              onMouseLeave={() => setHovered(null)}
              onFocus={() => setHovered({ id: point.label, label: labelFor(point.label), value: formatNumber(point.value) })}
              onBlur={() => setHovered(null)}
              onKeyDown={onPoint && (event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); onPoint(point) } })}
            >
              <title>{valueText(point)}</title>
            </circle>
          </g>
        })}
      </svg>
      <div className="line-axis"><span>{labelFor(points[0].label)}</span><span>{labelFor(points.at(-1).label)}</span></div>
    </div>
  } else if (chart.type === 'scatter') {
    const maxX = Math.max(1, Math.ceil(Math.max(...points.map(p => Number(p.x))) / 1000)) * 1000
    content = <div className={`scatter-wrap${hovered ? ' has-hover' : ''}`}>
      <div className="scatter-ticks-y chart-num"><span>100%</span><span>50%</span><span>0%</span></div>
      <div className="scatter-plot" aria-label={`${chart.title}. Horizontal axis: changed lines. Vertical axis: rework percent.`}>
        {points.map((point, index) => {
          const markId = `${point.label}-${index}`
          return <ChartMark
            key={markId}
            className={`scatter-dot${hovered?.id === markId ? ' is-hovered' : ''}`}
            title={`${point.label}: ${formatNumber(point.x)} changed lines, ${formatNumber(point.value)}% rework`}
            style={{
              left: `${Number(point.x) / maxX * 100}%`,
              bottom: `${Math.min(100, Math.max(0, Number(point.value)))}%`,
              '--stagger': `${index * 35}ms`,
            }}
            onClick={click(point)}
            {...hoverHandlers(markId, point.label, `${formatNumber(point.value)}%`, `${formatNumber(point.x)} lines`)}
          />
        })}
      </div>
      <div className="scatter-ticks-x chart-num"><span>0</span><span>{formatNumber(maxX / 2)}</span><span>{formatNumber(maxX)}</span></div>
      <div className="scatter-axis-label">Changed lines</div>
    </div>
  } else {
    const horizontal = chart.type === 'horizontal'
    content = <div
      className={`${horizontal ? 'horizontal-bars' : 'vertical-bars'}${hovered ? ' has-hover' : ''}`}
      style={horizontal ? { '--half-rows': Math.ceil(points.length / 2) } : undefined}
    >
      {points.map((point, index) => {
        const pct = max ? (100 * point.value / max) : 0
        return <ChartMark
          key={point.label}
          className={`chart-bar-item${hovered?.id === point.label ? ' is-hovered' : ''}`}
          style={{ '--stagger': `${index * 42}ms` }}
          title={valueText(point)}
          onClick={click(point)}
          {...hoverHandlers(point.label, labelFor(point.label), formatNumber(point.value))}
        >
          {horizontal
            ? <>
              <span className="bar-label">{labelFor(point.label)}</span>
              <span className="horizontal-track"><span className="bar-fill" style={{ '--fill-w': `${pct}%` }} /></span>
              <strong className="chart-num">{formatNumber(point.value)}</strong>
            </>
            : <>
              <span className="vertical-track" style={{ '--bar-height': `${pct}%` }}>
                <span className="bar-fill" />
                <strong className="chart-num">{formatNumber(point.value)}</strong>
              </span>
              <span className="bar-label">{labelFor(point.label)}</span>
            </>}
        </ChartMark>
      })}
    </div>
  }

  const longList = chart.type === 'horizontal' && points.length > 10
  return <figure
    ref={cardRef}
    className={`panel chart-panel chart-${chart.type}${longList ? ' chart-long-list' : ''}${revealed ? ' is-revealed' : ''}`}
  >
    <div className="panel-heading">
      <div><h3>{chart.title}</h3><p>{chart.unit || 'Values'}</p></div>
      <div className={`chart-readout${hovered ? ' is-active' : ''}`} aria-live="polite">
        {hovered ? <>
          <span>{hovered.label}</span>
          <strong className="chart-num">{hovered.value}{hovered.extra ? ` · ${hovered.extra}` : ''}</strong>
        </> : null}
      </div>
    </div>
    {content}
    <figcaption className="chart-insight">{chart.insight}</figcaption>
  </figure>
}
