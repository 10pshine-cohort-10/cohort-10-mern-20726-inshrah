import { Link } from 'react-router-dom'

function Sidebar({ activeView, onNavigate, onCreateNote, onSignOut, user }) {
  const initials = user.name
    ? user.name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((part) => part[0])
        .join('')
        .toUpperCase()
    : (user.email?.[0] || 'P').toUpperCase()

  return (
    <aside className="sidebar">
      <Link aria-label="Papertrail home" className="brand sidebar-brand" to="/dashboard">
        <span aria-hidden="true" className="brand-mark">
          <span />
          <span />
          <span />
        </span>
        <span>papertrail</span>
      </Link>

      <nav aria-label="Main navigation" className="sidebar-nav">
        <button
          aria-current={activeView === 'dashboard' ? 'page' : undefined}
          className={`sidebar-link${activeView === 'dashboard' ? ' is-active' : ''}`}
          onClick={() => onNavigate('dashboard')}
          type="button"
        >
          <svg aria-hidden="true" viewBox="0 0 24 24">
            <path d="M3.5 10.5 12 3l8.5 7.5v9a1 1 0 01-1 1h-15a1 1 0 01-1-1z" />
            <path d="M9 20.5v-7h6v7" />
          </svg>
          <span>Dashboard</span>
        </button>
        <button
          aria-current={activeView === 'all' ? 'page' : undefined}
          className={`sidebar-link${activeView === 'all' ? ' is-active' : ''}`}
          onClick={() => onNavigate('all')}
          type="button"
        >
          <svg aria-hidden="true" viewBox="0 0 24 24">
            <path d="M6 4.5h12a1.5 1.5 0 011.5 1.5v13a1.5 1.5 0 01-1.5 1.5H6A1.5 1.5 0 014.5 19V6A1.5 1.5 0 016 4.5z" />
            <path d="M8 9h8M8 13h8M8 17h5" />
          </svg>
          <span>All notes</span>
        </button>
      </nav>

      <button className="sidebar-create" onClick={onCreateNote} type="button">
        <span aria-hidden="true">+</span>
        <span>New note</span>
      </button>

      <div className="sidebar-footer">
        <div aria-hidden="true" className="user-avatar">
          {initials}
        </div>
        <div className="user-details">
          <span className="user-name">{user.name || 'Your account'}</span>
          <span className="user-email">{user.email || 'Signed in'}</span>
        </div>
        <button
          aria-label="Sign out"
          className="sidebar-signout"
          onClick={onSignOut}
          title="Sign out"
          type="button"
        >
          <svg aria-hidden="true" viewBox="0 0 24 24">
            <path d="M10 4H5.5A1.5 1.5 0 004 5.5v13A1.5 1.5 0 005.5 20H10" />
            <path d="M14 8l4 4-4 4m4-4H9" />
          </svg>
        </button>
      </div>
    </aside>
  )
}

export default Sidebar
