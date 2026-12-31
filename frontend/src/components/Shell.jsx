import { roleNames } from '../format'

const navigation = [
  { id: 'newspaper', label: 'Newspaper' },
  { id: 'status', label: 'Data status' },
  { id: 'export', label: 'Export preview' },
]

export default function Shell({ children, page, setPage, user, scope, onLogout }) {
  return <div className="app-shell">
    <header className="topbar screen-only">
      <div className="topbar-inner">
        <div className="topbar-brand">
          <button type="button" className="brand" onClick={() => setPage('newspaper')}>
            <span aria-hidden="true">P</span><strong>Prodify</strong>
          </button>
          <span className="topbar-identity">{roleNames[user.role]} / {scope}</span>
        </div>
        <nav aria-label="Workspace">
          {navigation.map(item => <button type="button" key={item.id} onClick={() => setPage(item.id)}
            aria-current={page === item.id ? 'page' : undefined}>{item.label}</button>)}
          {page === 'newspaper' && <button type="button" className="export-button" onClick={() => setPage('export')}>Export PDF ↓</button>}
          <button type="button" className="logout-button" onClick={onLogout}>Log out</button>
        </nav>
      </div>
    </header>
    <main className="main-content">{children}</main>
  </div>
}
