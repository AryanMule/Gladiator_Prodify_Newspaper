import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { roleDashboardConfig } from '../config/dashboard'
import { roleNames } from '../format'

const navigation = [
  { path: '/', label: 'Newspaper' },
  { path: '/status', label: 'Data status' },
  { path: '/export', label: 'Export preview' },
]

export default function Shell({ children, user, scope, onLogout }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef(null)
  const location = useLocation()
  const navigateTo = useNavigate()
  const title = roleDashboardConfig[user.role]?.title || 'Prodify Newspaper'

  useEffect(() => {
    if (!menuOpen) return
    function onKey(event) {
      if (event.key === 'Escape') setMenuOpen(false)
    }
    function onClick(event) {
      if (menuRef.current && !menuRef.current.contains(event.target)) setMenuOpen(false)
    }
    window.addEventListener('keydown', onKey)
    window.addEventListener('mousedown', onClick)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('mousedown', onClick)
    }
  }, [menuOpen])

  function navigate(targetPath) {
    setMenuOpen(false)
    if (location.pathname !== targetPath) navigateTo(targetPath)
  }

  return <div className="app-shell">
    <header className="topbar screen-only">
      <div className="topbar-inner">
        <div className="topbar-left">
          <button type="button" className="topbar-scope" onClick={() => navigate('/')}>
            {roleNames[user.role]} <span aria-hidden="true">/</span> {scope}
          </button>
        </div>

        <button type="button" className="topbar-masthead" onClick={() => navigate('/')} aria-label={`${title} front page`}>
          {title}
        </button>

        <div className="topbar-right" ref={menuRef}>
          <button type="button" className="topbar-link" onClick={() => navigate('/status')}
            aria-current={location.pathname === '/status' ? 'page' : undefined}>
            Data status
          </button>
          <button type="button" className="menu-toggle" aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen} aria-controls="workspace-menu" onClick={() => setMenuOpen(open => !open)}>
            <span aria-hidden="true" />
            <span aria-hidden="true" />
          </button>
          {menuOpen && <nav id="workspace-menu" className="workspace-menu" aria-label="Workspace">
            <div className="workspace-menu-meta">
              <strong>{user.username}</strong>
              <span>{roleNames[user.role]} · {scope}</span>
            </div>
            {navigation.map(item => <button type="button" key={item.path} onClick={() => navigate(item.path)}
              aria-current={location.pathname === item.path ? 'page' : undefined}>
              {item.label}
            </button>)}
            <button type="button" className="menu-logout" onClick={() => { setMenuOpen(false); onLogout() }}>
              Log out
            </button>
          </nav>}
        </div>
      </div>
    </header>
    <main className="main-content">{children}</main>
  </div>
}
