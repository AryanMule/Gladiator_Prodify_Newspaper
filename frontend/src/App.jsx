import { useCallback, useEffect, useState } from 'react'
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { AnimatePresence, MotionConfig, motion } from 'framer-motion'
import { api, queryFor } from './api'
import Shell from './components/Shell'
import EvidencePanel from './components/EvidencePanel'
import LoginPage from './pages/LoginPage'
import NewspaperPage from './pages/NewspaperPage'
import DataStatusPage from './pages/DataStatusPage'
import ExportPreviewPage from './pages/ExportPreviewPage'
import { roleDashboardConfig } from './config/dashboard'

const CURTAIN_EASE = [0.22, 1, 0.36, 1]

function withoutSources(query) {
  return `${query}${query ? '&' : '?'}include_sources=false`
}

function defaultSprint(sprints, asOf) {
  return sprints.find(item => item.start_date <= asOf && item.end_date >= asOf)
    ?? sprints.find(item => item.start_date <= asOf)
    ?? sprints[0]
}

function PageTransition({ children }) {
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [])

  return <>
    {children}
    <motion.div
      className="route-slide-in"
      initial={{ scaleY: 0 }}
      animate={{ scaleY: 0 }}
      exit={{ scaleY: 1 }}
      transition={{ duration: 0.68, ease: CURTAIN_EASE }}
      aria-hidden="true"
    />
    <motion.div
      className="route-slide-out"
      initial={{ scaleY: 1 }}
      animate={{ scaleY: 0 }}
      exit={{ scaleY: 0 }}
      transition={{ duration: 0.68, ease: CURTAIN_EASE }}
      aria-hidden="true"
    />
  </>
}

export default function App() {
  const location = useLocation()
  const navigate = useNavigate()
  const [booting, setBooting] = useState(true)
  const [user, setUser] = useState(null)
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
  const [paperSpin, setPaperSpin] = useState('idle') // 'idle' | 'waiting' | 'running'

  const authExpired = useCallback(() => {
    setUser(null)
    setPaperSpin('idle')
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
    if (!user || location.pathname !== '/status') return
    let active = true
    setStatusLoading(true)
    setStatusError('')
    api('/data-status').then(result => { if (active) setStatus(result) }).catch(err => {
      if (!active) return
      if (err.status === 401) authExpired()
      else setStatusError(err.message)
    }).finally(() => { if (active) setStatusLoading(false) })
    return () => { active = false }
  }, [user, location.pathname, authExpired])

  async function login(username, password) {
    setLoginLoading(true)
    setLoginError('')
    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    try {
      const account = await api('/auth/login', { method: 'POST', body: JSON.stringify({ username, password }) })
      if (!prefersReduced) setPaperSpin('waiting')
      setUser(account)
      navigate('/', { replace: true })
      setAsOf('')
      setSelectedEdition('current')
      setCompareOpen(false)
      window.scrollTo({ top: 0, behavior: 'instant' })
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
      navigate('/', { replace: true })
    } catch (err) {
      if (err.status === 401) authExpired()
      else setDataError(err.message)
    }
  }

  const sameTeam = report => !user || user.role !== 'SM' || report?.team_id === teamId
  const activePaper = user && paper && sameTeam(paper) && paper.as_of === (asOf || paper.data_as_of) ? paper : null
  const activeSprint = user && sprint?.sprint_id === sprintId && sameTeam(sprint) ? sprint : null
  const reportError = dataError || sprintError

  useEffect(() => {
    document.body.classList.toggle('paper-spin-lock', paperSpin !== 'idle')
    return () => document.body.classList.remove('paper-spin-lock')
  }, [paperSpin])

  useEffect(() => {
    if (paperSpin !== 'waiting') return
    if (reportError || location.pathname !== '/') {
      setPaperSpin('idle')
      return
    }
    if (activePaper && !dataLoading && !sprintLoading) {
      const frame = requestAnimationFrame(() => setPaperSpin('running'))
      return () => cancelAnimationFrame(frame)
    }
    const safety = window.setTimeout(() => setPaperSpin('idle'), 4500)
    return () => window.clearTimeout(safety)
  }, [paperSpin, activePaper, dataLoading, sprintLoading, reportError, location.pathname])

  useEffect(() => {
    if (paperSpin !== 'running') return
    const timer = window.setTimeout(() => setPaperSpin('idle'), 2150)
    return () => window.clearTimeout(timer)
  }, [paperSpin])

  if (booting) return <div className="boot-screen">Loading Prodify…</div>
  if (!user) return <LoginPage onLogin={login} error={loginError} loading={loginLoading} />

  const teamName = user.role === 'SM' ? teamOptions.find(team => team.team_id === teamId)?.name : user.team_name
  const scope = teamName || (user.role === 'SM' ? 'Select a team' : 'All teams')
  const issueLoading = !reportError && (dataLoading || !activePaper || sprintLoading || (sprintId != null && !activeSprint))
  const reportProps = {
    user, scope, paper: activePaper, sprint: activeSprint, snapshots: sameTeam(snapshots) ? snapshots : null,
    sprints, sprintId, setSprintId, asOf, setAsOf, teamId, setTeamId, teamOptions,
    setSelectedEdition, compareOpen, setCompareOpen, loading: issueLoading, error: reportError,
  }

  const content = (
    <Shell user={user} scope={scope} onLogout={logout}>
      <AnimatePresence mode="wait" initial={false}>
        <Routes location={location} key={location.pathname}>
          <Route
            path="/"
            element={<PageTransition><NewspaperPage {...reportProps} selectedEdition={selectedEdition} onEvidence={setEvidence} /></PageTransition>}
          />
          <Route
            path="/status"
            element={<PageTransition><DataStatusPage status={status} loading={statusLoading} error={statusError} /></PageTransition>}
          />
          <Route
            path="/export"
            element={<PageTransition><ExportPreviewPage {...reportProps} edition={selectedEdition} /></PageTransition>}
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AnimatePresence>
      <AnimatePresence>
        {evidence && <EvidencePanel key="evidence-drawer" {...evidence} teamId={user.role === 'SM' ? teamId : null} onClose={() => setEvidence(null)} />}
      </AnimatePresence>
    </Shell>
  )

  return <MotionConfig reducedMotion="user">
    <div className={paperSpin === 'idle' ? undefined : 'paper-spin-stage'}>
      <div
        className={
          paperSpin === 'running'
            ? 'paper-spin-sheet is-running'
            : paperSpin === 'waiting'
              ? 'paper-spin-sheet is-waiting'
              : undefined
        }
        onAnimationEnd={event => {
          if (event.target === event.currentTarget && paperSpin === 'running') {
            setPaperSpin('idle')
          }
        }}
      >
        {content}
      </div>
    </div>
  </MotionConfig>
}
