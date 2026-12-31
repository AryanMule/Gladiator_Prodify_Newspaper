import { useRef, useState } from 'react'
import NewspaperIssue, { editionLabels } from '../components/NewspaperIssue'
import { IssueFilters, SprintSelect } from './NewspaperPage'

export default function ExportPreviewPage({
  user, scope, paper, sprint, snapshots, sprints, sprintId, setSprintId,
  asOf, setAsOf, edition, setSelectedEdition, compareOpen, setCompareOpen,
  teamId, setTeamId, teamOptions, loading, error,
}) {
  const [allEditions, setAllEditions] = useState(false)
  const [printing, setPrinting] = useState(false)
  const [printError, setPrintError] = useState('')
  const publication = useRef(null)
  const editions = paper?.editions.filter(item => allEditions || item.name === edition) || []

  async function savePdf() {
    if (!publication.current) return
    setPrinting(true)
    setPrintError('')
    try {
      await document.fonts.ready
      await Promise.all(Array.from(publication.current.querySelectorAll('img'), image => image.decode()))
      window.print()
    } catch {
      setPrintError('The newspaper could not load for printing. Try again.')
    } finally {
      setPrinting(false)
    }
  }

  return <div className="publication-preview-page">
    <header className="publication-preview-heading screen-only">
      <div><p className="eyebrow">Publication</p><h1>Export preview</h1></div>
      <button type="button" className="export-button" onClick={savePdf}
        disabled={loading || printing || Boolean(error) || editions.length === 0}>
        {printing ? 'Preparing PDF…' : 'Save as PDF ↓'}
      </button>
    </header>
    <div className="publication-preview-controls screen-only">
      <label>Edition
        <select value={allEditions ? 'all' : edition} onChange={event => {
          const value = event.target.value
          setAllEditions(value === 'all')
          if (value !== 'all') setSelectedEdition(value)
        }}>
          {Object.entries(editionLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
          <option value="all">All editions</option>
        </select>
      </label>
      <IssueFilters {...{ asOf, paper, setAsOf, user, teamId, setTeamId, teamOptions }} />
      <SprintSelect {...{ sprints, sprintId, setSprintId }} />
      <label className="include-comparison">
        <input type="checkbox" checked={compareOpen} onChange={event => setCompareOpen(event.target.checked)} />
        Include week comparison
      </label>
    </div>
    <p className="preview-print-hint screen-only">Choose <strong>Save as PDF</strong> in your browser’s print dialog.</p>
    {loading && <p role="status" className="loading-box screen-only">Preparing newspaper…</p>}
    {(error || printError) && <p role="alert" className="error-box screen-only">{error || printError}</p>}
    <div ref={publication} className="publication-issues">
      {editions.map(item => <NewspaperIssue key={item.name} role={user.role} scope={scope} paper={paper}
        edition={item} sprint={sprint} snapshots={snapshots} publication
        compareOpen={compareOpen && item.name !== 'next'} />)}
    </div>
  </div>
}
