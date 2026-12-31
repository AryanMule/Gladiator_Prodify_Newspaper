import MetricCard from './MetricCard'
import ChartCard from './dashboard/ChartCard'
import ComparisonPanel from './dashboard/ComparisonPanel'
import { roleDashboardConfig } from '../config/dashboard'
import { cleanStory, formatDate, formatMetric, formatNumber, formatRange } from '../format'
import engineeringCover from './engineering-cover.webp'
import planningCover from './planning-cover.webp'

export const editionLabels = { past: 'Past week', current: 'Current week', next: 'Next week' }

const covers = {
  engineering: { image: engineeringCover, alt: 'Two engineers reviewing a software change', caption: 'Code review at an engineering workstation' },
  planning: { image: planningCover, alt: 'Colleagues reviewing a project roadmap', caption: 'Project planning and delivery review' },
}

function MetricStrip({ metrics, comparison, period, scope, section, onEvidence }) {
  return <div className="metric-grid issue-metrics">
    {metrics.map(metric => <MetricCard key={metric.id} metric={metric} comparison={comparison?.[metric.id]}
      period={period} scope={scope} section={section} onEvidence={onEvidence} />)}
  </div>
}

function IssueBriefs({ role, edition, next, onStory, onAttention, onEdition, freshness }) {
  const nextTargets = next?.metrics.find(metric => metric.id === 'upcoming_targeted' || metric.id === 'upcoming_assigned')
  const lookingAhead = edition.name !== 'next'
  const firstTarget = next?.stories[0]
  return <div className="issue-briefs">
    <section aria-label={edition.name === 'next' ? 'Planned work' : 'Completed work'}>
      <p className="eyebrow">{edition.name === 'next' ? 'Target dates' : 'In the records'}</p>
      <h2>{edition.name === 'next' ? 'What is planned' : role === 'DEVOPS' ? 'What merged this week' : 'What happened'}</h2>
      {edition.stories.length > 0
        ? <ul className="issue-story-list">{edition.stories.map((item, index) => <li key={item.sources?.[0]?.id ?? index}>
          {onStory && item.sources?.length
            ? <button type="button" onClick={() => onStory(item)}>{cleanStory(item.text)} <span aria-hidden="true">↗</span></button>
            : cleanStory(item.text)}
        </li>)}</ul>
        : <p className="issue-muted">No records for this period.</p>}
    </section>
    <section className="issue-attention" aria-label="Needs attention">
      <p className="eyebrow">Review indicators</p>
      <h2>Needs attention</h2>
      {edition.attention_groups?.length > 0
        ? <ul className="issue-flags">{edition.attention_groups.map(item => <li key={item.id}>
          <p><strong>{formatNumber(item.count)}</strong> {item.title}</p>
          <small>{item.why}</small>
          {onAttention && <button type="button" className="evidence-link screen-only" onClick={() => onAttention(item)}>Rules and records ↗</button>}
        </li>)}</ul>
        : <p className="issue-muted">No attention indicators for this edition.</p>}
    </section>
    <section className="issue-forward">
      {lookingAhead && <>
        <p className="eyebrow">{formatRange(next?.start_date, next?.end_date)}</p>
        <h2>{nextTargets ? `${formatMetric(nextTargets)} recorded targets` : 'Next week'}</h2>
        {firstTarget && <p className="issue-muted">{cleanStory(firstTarget.text)}</p>}
        {onEdition && <button type="button" className="evidence-link screen-only" onClick={() => onEdition('next')}>Open Next edition ↗</button>}
      </>}
      {freshness.length > 0 && <details className="issue-freshness" open>
        <summary>Source freshness</summary>
        <ul>{freshness.map(note => {
          const dated = note.match(/^(.*)(\d{4}-\d{2}-\d{2})$/)
          return <li key={note}>{dated ? <>{dated[1]}<time dateTime={dated[2]}>{formatDate(dated[2])}</time></> : note}</li>
        })}</ul>
      </details>}
      {!lookingAhead && freshness.length === 0 && <p className="issue-muted">This edition follows recorded target dates.</p>}
    </section>
  </div>
}

function SnapshotSection({ snapshots, id, onEvidence, onPoint }) {
  if (!snapshots?.metrics?.length) return null
  return <section className="issue-section" id={id}>
    <header className="issue-section-title"><div>
      <p className="eyebrow">Latest snapshot · {formatDate(snapshots.as_of)}</p>
      <h2>Additional insights</h2>
    </div></header>
    <div className="snapshot-grid">
      {snapshots.metrics.map(metric => {
        const backlog = metric.id === 'backlog' && Array.isArray(metric.value) ? metric.value : null
        const totals = backlog?.reduce((sum, row) => ({
          total: sum.total + (row.total_sp ?? 0),
          done: sum.done + (row.completed_sp ?? 0),
          remaining: sum.remaining + (row.remaining_sp ?? 0),
          refined: sum.refined + (row.refined_sp ?? 0),
        }), { total: 0, done: 0, remaining: 0, refined: 0 })
        return <article className="panel snapshot-card" key={metric.id}>
          <h3>{metric.name}</h3>
          {totals ? <>
            <p><strong>{formatNumber(totals.remaining)} SP</strong> remaining of {formatNumber(totals.total)} SP</p>
            <div className="progress-track"><span style={{ width: `${totals.total ? 100 * totals.done / totals.total : 0}%` }} /></div>
            <small>{formatNumber(totals.done)} SP completed · {formatNumber(totals.refined)} SP refined · {backlog.length} team records</small>
          </> : <p>{formatMetric(metric)}</p>}
          {onEvidence && <button type="button" className="evidence-link screen-only" onClick={() => onEvidence(metric)}>View source evidence ↗</button>}
        </article>
      })}
    </div>
    {snapshots.charts?.length > 0 && <div className="chart-grid sprint-charts">
      {snapshots.charts.map(chart => <ChartCard key={chart.id} chart={chart} onPoint={onPoint && (point => onPoint(point, chart))} />)}
    </div>}
  </section>
}

export default function NewspaperIssue({
  role, scope, paper, edition, sprint, snapshots, controls, sprintControl,
  compareOpen, onCloseCompare, onEdition, onEvidence, publication = false,
}) {
  const config = roleDashboardConfig[role]
  const cover = covers[config.cover]
  const period = formatRange(edition.start_date, edition.end_date)
  const id = `issue-${edition.name}`
  const metricsById = Object.fromEntries(edition.metrics.map(metric => [metric.id, metric]))
  const comparison = Object.fromEntries((edition.comparison?.metrics || []).map(row => [row.id, row]))
  const primary = edition.name === 'next' ? edition.metrics : config.primary.map(key => metricsById[key]).filter(Boolean)
  const primaryIds = new Set(primary.map(metric => metric.id))
  const extras = edition.metrics.filter(metric => !primaryIds.has(metric.id))
  const weeklyCharts = (edition.charts || []).filter(chart => edition.name === 'next' || config.weeklyCharts.includes(chart.id))
  const [leadChart, ...remainingCharts] = weeklyCharts
  const sprintCharts = (sprint?.charts || []).filter(chart => config.sprintCharts.includes(chart.id))
  const sprintPeriod = formatRange(sprint?.start_date, sprint?.end_date)
  const sprintStatus = sprint?.start_date > paper.data_as_of ? 'Planned' : sprint?.end_date > paper.data_as_of ? 'Provisional' : 'Recorded'
  const openWeekly = onEvidence && (metric => onEvidence({
    metric, section: 'weekly', startDate: edition.start_date, endDate: edition.end_date, scope,
  }))
  const openComparison = onEvidence && ((row, which) => {
    const previous = which === 'previous'
    const range = previous ? edition.comparison.previous : edition
    onEvidence({
      metric: { ...(metricsById[row.id] || row), value: previous ? row.previous : row.current },
      section: 'weekly', startDate: range.start_date, endDate: range.end_date, scope,
    })
  })
  const openPoint = (point, chart, section) => {
    if (point.source) {
      onEvidence({ metric: { name: point.label, value: point.value, unit: chart.unit }, source: point.source, scope })
    } else {
      onEvidence({
        metric: { id: chart.id, name: `${chart.title}: ${point.label}`, value: point.value, unit: chart.unit },
        section: 'chart', startDate: edition.start_date, endDate: edition.end_date,
        sprintId: section === 'sprint' ? sprint?.sprint_id : null, pointLabel: point.label, scope,
      })
    }
  }

  return <article className="newspaper-issue" id={id} aria-label={`${config.title}, ${editionLabels[edition.name]}`}>
    <header className="issue-masthead">
      <h1>{config.title}</h1>
      <div><strong>{config.label} · {scope}</strong><span>{editionLabels[edition.name]} · {period} {edition.end_date.slice(0, 4)}</span></div>
    </header>
    <div className="issue-editions">
      {paper.editions.map(item => {
        const selected = edition.name === item.name
        const text = <><strong>{editionLabels[item.name]}</strong><span>{formatRange(item.start_date, item.end_date)}</span></>
        return onEdition
          ? <button type="button" key={item.name} aria-pressed={selected} onClick={() => onEdition(item.name)}>{text}</button>
          : <div key={item.name} aria-current={selected ? 'true' : undefined}>{text}</div>
      })}
    </div>
    {controls}
    {!controls && <p className="issue-dateline">As of {formatDate(paper.as_of)} · Data extract {formatDate(paper.data_as_of)}</p>}

    <div className={`issue-lead${leadChart ? '' : ' issue-lead-no-chart'}`}>
      <div className="issue-lead-copy">
        <p className="eyebrow">{edition.name === 'next' ? 'Looking ahead' : config.desk}</p>
        <h2>{edition.story?.headline || edition.headline?.text || 'No data for this period'}</h2>
        {edition.story?.explanation && <p className="issue-deck">{edition.story.explanation}</p>}
        {edition.notes?.length > 0 && <p className="issue-notes">{edition.notes.join(' · ')}</p>}
        {onEvidence && primary.length > 0 && <a className="evidence-link screen-only" href={`#${id}-measures`}>Figures and sources ↓</a>}
      </div>
      <figure className="issue-photo">
        <img src={cover.image} alt={cover.alt} width="800" height="520" />
        <figcaption>{cover.caption} · illustration</figcaption>
      </figure>
      {leadChart && <ChartCard chart={leadChart} onPoint={onEvidence && (point => openPoint(point, leadChart, 'weekly'))} />}
    </div>

    <section id={`${id}-measures`} aria-label="Key measures">
      {primary.length > 0
        ? <MetricStrip metrics={primary} comparison={comparison} period={period} scope={scope} onEvidence={openWeekly} />
        : <p className="empty-chart">No measures are available for this edition.</p>}
    </section>
    <IssueBriefs role={role} edition={edition} next={paper.editions.find(item => item.name === 'next')} freshness={paper.freshness_notices || []}
      onEdition={onEdition}
      onStory={onEvidence && (item => onEvidence({ metric: { name: cleanStory(item.text), sources: item.sources }, scope }))}
      onAttention={onEvidence && (item => onEvidence({
        metric: { id: item.id, name: item.title, value: item.count, source: item.rule, detail: item.why },
        section: 'attention', startDate: edition.start_date, endDate: edition.end_date, scope,
      }))} />

    {(remainingCharts.length > 0 || extras.length > 0 || compareOpen) && <section className="issue-section" id={`${id}-analysis`}>
      <header className="issue-section-title"><div><p className="eyebrow">{editionLabels[edition.name]} · {period}</p><h2>Weekly analysis</h2></div></header>
      {remainingCharts.length > 0 && <div className="chart-grid">
        {remainingCharts.map(chart => <ChartCard key={chart.id} chart={chart} onPoint={onEvidence && (point => openPoint(point, chart, 'weekly'))} />)}
      </div>}
      {extras.length > 0 && <details className="issue-more" open={publication || undefined}>
        <summary>All measures <span>· {extras.length} additional</span></summary>
        <MetricStrip metrics={extras} comparison={comparison} period={period} scope={scope} onEvidence={openWeekly} />
      </details>}
      {compareOpen && <ComparisonPanel comparison={edition.comparison} id={`${id}-comparison`} onClose={onCloseCompare} onEvidence={openComparison} />}
    </section>}

    <section className="issue-section" id={`${id}-sprint`}>
      <header className="issue-section-title"><div>
        <p className="eyebrow">Whole sprint{sprint && ` · ${sprintPeriod} · ${sprintStatus}`}</p>
        <h2>{sprint ? `Sprint ${sprint.sprint_id}` : 'Sprint report'}</h2>
      </div>{sprintControl}</header>
      {sprint?.metrics?.length > 0
        ? <MetricStrip metrics={sprint.metrics} period={sprintPeriod} scope={scope} section="sprint"
          onEvidence={onEvidence && (metric => onEvidence({ metric, section: 'sprint', sprintId: sprint.sprint_id, scope }))} />
        : <p className="empty-chart">No sprint measures are available for this scope.</p>}
      {sprintCharts.length > 0 && <div className="chart-grid sprint-charts">
        {sprintCharts.map(chart => <ChartCard key={chart.id} chart={chart} onPoint={onEvidence && (point => openPoint(point, chart, 'sprint'))} />)}
      </div>}
    </section>
    <SnapshotSection snapshots={snapshots} id={`${id}-insights`}
      onEvidence={onEvidence && (metric => onEvidence({ metric, section: 'snapshot', scope }))}
      onPoint={onEvidence && ((point, chart) => openPoint(point, chart, 'snapshot'))} />
    <footer className="issue-footer"><span>Prodify · {config.title}</span><span>Data extract · {formatDate(paper.data_as_of)}</span></footer>
  </article>
}
