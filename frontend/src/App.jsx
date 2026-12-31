import { useCallback, useEffect, useState } from 'react'
import { api, queryFor } from './api'
import Shell from './components/Shell'
import EvidencePanel from './components/EvidencePanel'
import LoginPage from './pages/LoginPage'
import NewspaperPage from './pages/NewspaperPage'
import DataStatusPage from './pages/DataStatusPage'
import ExportPreviewPage from './pages/ExportPreviewPage'
import { roleDashboardConfig } from './config/dashboard'

function withoutSources(query) {
  return `${query}${query ? '&' : '?'}include_sources=false`
}

function defaultSprint(sprints, asOf) {
  return sprints.find(item => item.start_date <= asOf && item.end_date >= asOf)
    ?? sprints.find(item => item.start_date <= asOf)
    ?? sprints[0]
}

export default function App() {
  const [booting, setBooting] = useState(true)
  const [user, setUser] = useState(null)
  const [page, setPage] = useState('newspaper')
  const [teamOptions, setTeamOptions] = useState([])
  const [teamId, setTeamId] = useState(null)
  const [asOf, setAsOf] = useState('')
  const [paper, setPaper] = useState(null)
  const [sprint, setSprint] = useState(null)
  const [sprints, setSprints] = useState([])
  const [sprintId, setSprintId] = useState(null)
  const [compareOpen, setCompareOpen] = useState(false)
  const [snapshots, setSnapshots] = useState(null)
  const [status, setStatus] = useState(null)
  const [selectedEdition, setSelectedEdition] = useState('current')
  const [evidence, setEvidence] = useState(null)
  const [dataLoading, setDataLoading] = useState(false)
  const [sprintLoading, setSprintLoading] = useState(false)
  const [statusLoading, setStatusLoading] = useState(false)
  const [loginLoading, setLoginLoading] = useState(false)
  const [loginError, setLoginError] = useState('')
  const [dataError, setDataError] = useState('')
  const [sprintError, setSprintError] = useState('')
  const [statusError, setStatusError] = useState('')

  const authExpired = useCallback(() => {
    setUser(null)
    setPaper(null)
    setSprint(null)
    setSprints([])
    setSprintId(null)
    setSnapshots(null)
    setStatus(null)
    setEvidence(null)
    setTeamId(null)
    setTeamOptions([])
    setDataError('')
    setSprintError('')
    setDataLoading(false)
    setSprintLoading(false)
    setLoginError('Your session expired. Please sign in again.')
  }, [])

  useEffect(() => {
    let active = true
    api('/auth/me').then(account => { if (active) setUser(account) }).catch(() => {}).finally(() => {
      if (active) setBooting(false)
    })
    return () => { active = false }
  }, [])

  useEffect(() => {
    document.title = user ? roleDashboardConfig[user.role].title : 'Prodify Newspaper'
  }, [user])

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [page])

  useEffect(() => {
    if (user?.role !== 'SM') return
    let active = true
    api('/teams').then(teams => {
      if (active) {
        setTeamOptions(teams)
        setTeamId(teams[0]?.team_id ?? null)
      }
    }).catch(err => {
      if (!active) return
      if (err.status === 401) authExpired()
      else setDataError(err.message)
    })
    return () => { active = false }
  }, [user, authExpired])

  useEffect(() => {
    if (!user || (user.role === 'SM' && teamId == null)) return
    let active = true
    setDataLoading(true)
    setDataError('')
    const scopedTeamId = user.role === 'SM' ? teamId : null
    const teamQuery = queryFor(scopedTeamId, '')
    Promise.all([
      api(`/newspaper${withoutSources(queryFor(scopedTeamId, asOf))}`),
      api(`/sprints${teamQuery}`),
      api(`/snapshots${withoutSources(teamQuery)}`),
    ]).then(([newspaper, sprintList, snapshotData]) => {
      if (!active) return
      setPaper(newspaper)
      setSprints(sprintList.sprints)
      setSnapshots(snapshotData)
      setSprintId(current => sprintList.sprints.some(item => item.sprint_id === current)
        ? current : defaultSprint(sprintList.sprints, newspaper.as_of)?.sprint_id ?? null)
    }).catch(err => {
      if (!active) return
      if (err.status === 401) authExpired()
      else setDataError(err.message)
    }).finally(() => { if (active) setDataLoading(false) })
    return () => { active = false }
  }, [user, teamId, asOf, authExpired])

  useEffect(() => {
    if (!user || sprintId == null || (user.role === 'SM' && teamId == null)) return
    let active = true
    setSprintLoading(true)
    setSprintError('')
    const query = queryFor(user.role === 'SM' ? teamId : null, '')
    api(`/sprints/${sprintId}${withoutSources(query)}`).then(result => {
      if (active) setSprint(result)
    }).catch(err => {
      if (!active) return
      if (err.status === 401) authExpired()
      else setSprintError(err.message)
    }).finally(() => { if (active) setSprintLoading(false) })
    return () => { active = false }
  }, [user, sprintId, teamId, authExpired])

  useEffect(() => {
    if (!user || page !== 'status') return
    let active = true
    setStatusLoading(true)
    setStatusError('')
    api('/data-status').then(result => { if (active) setStatus(result) }).catch(err => {
      if (!active) return
      if (err.status === 401) authExpired()
      else setStatusError(err.message)
    }).finally(() => { if (active) setStatusLoading(false) })
    return () => { active = false }
  }, [user, page, authExpired])

  async function login(username, password) {
    setLoginLoading(true)
    setLoginError('')
    try {
      const account = await api('/auth/login', { method: 'POST', body: JSON.stringify({ username, password }) })
      setUser(account)
      setPage('newspaper')
      setAsOf('')
      setSelectedEdition('current')
      setCompareOpen(false)
    } catch (err) {
      setLoginError(err.message)
    } finally {
      setLoginLoading(false)
    }
  }

  async function logout() {
    try {
      await api('/auth/logout', { method: 'POST' })
      authExpired()
      setLoginError('')
    } catch (err) {
      if (err.status === 401) authExpired()
      else setDataError(err.message)
    }
  }

  if (booting) return <div className="boot-screen">Loading Prodify…</div>
  if (!user) return <LoginPage onLogin={login} error={loginError} loading={loginLoading} />

  const teamName = user.role === 'SM' ? teamOptions.find(team => team.team_id === teamId)?.name : user.team_name
  const scope = teamName || (user.role === 'SM' ? 'Select a team' : 'All teams')
  const sameTeam = report => user.role !== 'SM' || report?.team_id === teamId
  const activePaper = paper && sameTeam(paper) && paper.as_of === (asOf || paper.data_as_of) ? paper : null
  const activeSprint = sprint?.sprint_id === sprintId && sameTeam(sprint) ? sprint : null
  const reportError = dataError || sprintError
  const issueLoading = !reportError && (dataLoading || !activePaper || sprintLoading || (sprintId != null && !activeSprint))
  const reportProps = {
    user, scope, paper: activePaper, sprint: activeSprint, snapshots: sameTeam(snapshots) ? snapshots : null,
    sprints, sprintId, setSprintId, asOf, setAsOf, teamId, setTeamId, teamOptions,
    setSelectedEdition, compareOpen, setCompareOpen, loading: issueLoading, error: reportError,
  }

  return <Shell page={page} setPage={setPage} user={user} scope={scope} onLogout={logout}>
    {page === 'newspaper' && <NewspaperPage {...reportProps} selectedEdition={selectedEdition} onEvidence={setEvidence} />}
    {page === 'status' && <DataStatusPage status={status} loading={statusLoading} error={statusError} />}
    {page === 'export' && <ExportPreviewPage {...reportProps} edition={selectedEdition} />}
    {evidence && <EvidencePanel {...evidence} teamId={user.role === 'SM' ? teamId : null} onClose={() => setEvidence(null)} />}
  </Shell>
}
