import NewspaperIssue from '../components/NewspaperIssue'
import { formatDate } from '../format'

export function IssueFilters({ asOf, paper, setAsOf, user, teamId, setTeamId, teamOptions }) {
  return <>
    {user.role === 'SM' && <label className="team-select">Team
      <select value={teamId ?? ''} onChange={event => setTeamId(Number(event.target.value))}>
        <option value="" disabled>Select a team</option>
        {teamOptions.map(team => <option key={team.team_id} value={team.team_id}>{team.name}</option>)}
      </select>
    </label>}
    <label className="report-date">As of
      <input type="date" value={asOf || paper?.as_of || ''} onChange={event => setAsOf(event.target.value)} />
    </label>
  </>
}

export function SprintSelect({ sprints, sprintId, setSprintId }) {
  if (!sprints.length) return null
  return <label className="sprint-select screen-only">Sprint
    <select value={sprintId ?? ''} onChange={event => setSprintId(Number(event.target.value))}>
      {sprints.map(item => <option key={item.sprint_id} value={item.sprint_id}>{item.name || `Sprint ${item.sprint_id}`}</option>)}
    </select>
  </label>
}

export default function NewspaperPage({
  user, scope, paper, sprint, sprints, sprintId, setSprintId, snapshots,
  selectedEdition, setSelectedEdition, compareOpen, setCompareOpen, onEvidence,
  teamOptions, teamId, setTeamId, asOf, setAsOf, loading, error,
}) {
  const edition = paper?.editions.find(item => item.name === selectedEdition)
  const filters = <IssueFilters {...{ asOf, paper, setAsOf, user, teamId, setTeamId, teamOptions }} />
  const sectionId = `#issue-${selectedEdition}`
  const hasAnalysis = edition && (edition.metrics.length > 0 || edition.charts?.length > 1)
  function toggleComparison() {
    setCompareOpen(!compareOpen)
    if (!compareOpen) requestAnimationFrame(() => {
      document.getElementById(`issue-${selectedEdition}-comparison`)?.scrollIntoView()
    })
  }
  const controls = <>
    <div className="issue-toolbar screen-only">
      <nav aria-label="Issue sections">
        <a href={sectionId}>Front page</a>
        {hasAnalysis && <a href={`${sectionId}-measures`}>Measures</a>}
        <a href={`${sectionId}-sprint`}>Sprint</a>
        {snapshots?.metrics?.length > 0 && <a href={`${sectionId}-insights`}>Insights</a>}
      </nav>
      <div className="issue-filters">
        <button type="button" className="header-button" aria-expanded={compareOpen} onClick={toggleComparison}>Compare previous week</button>
        {filters}
      </div>
    </div>
    <p className="issue-dateline print-only">As of {formatDate(paper?.as_of)} · Data extract {formatDate(paper?.data_as_of)}</p>
  </>
  return <>
    {!edition && <div className="issue-toolbar"><div className="issue-filters">{filters}</div></div>}
    {error && <p role="alert" className="error-box screen-only">{error}</p>}
    {loading && <p role="status" className="loading-box screen-only">Loading newspaper…</p>}
    {edition && <NewspaperIssue role={user.role} scope={scope} paper={paper} edition={edition}
      sprint={sprint} snapshots={snapshots} controls={controls}
      sprintControl={<SprintSelect {...{ sprints, sprintId, setSprintId }} />}
      compareOpen={compareOpen} onCloseCompare={() => setCompareOpen(false)}
      onEdition={setSelectedEdition} onEvidence={onEvidence} />}
  </>
}
