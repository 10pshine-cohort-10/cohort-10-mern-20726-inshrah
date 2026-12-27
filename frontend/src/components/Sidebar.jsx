import { Link } from 'react-router-dom'
import { getCategoryColor } from '../utils/categoryColor.js'

function SidebarIcon({ name }) {
  const paths = {
    dashboard: (
      <>
        <path d="m3.5 10 8.5-7 8.5 7v9.5a1 1 0 0 1-1 1h-15a1 1 0 0 1-1-1z" />
        <path d="M9 20.5v-7h6v7" />
      </>
    ),
    all: (
      <>
        <rect height="16" rx="2" width="14" x="5" y="4" />
        <path d="M8 9h8M8 12.5h8M8 16h5" />
      </>
    ),
    favourites: <path d="M20.8 8.8c0 4.1-8.8 10-8.8 10s-8.8-5.9-8.8-10a4.6 4.6 0 0 1 8.8-1.6 4.6 4.6 0 0 1 8.8 1.6Z" />,
    archived: (
      <>
        <path d="M4 7h16v13H4zM3 4h18v3H3z" />
        <path d="M9 11h6" />
      </>
    ),
    trash: (
      <>
        <path d="M4.5 7h15m-13.5 0 .8 13h10.4L18 7M9 7V4.5h6V7" />
        <path d="M10 10v6m4-6v6" />
      </>
    ),
    category: (
      <>
        <path d="M9 3 6 21M18 3l-3 18M3.5 9h18M2.5 15h18" />
      </>
    ),
  }

  return (
    <svg
      aria-hidden="true"
      className="sidebar-link-symbol"
      viewBox="0 0 24 24"
    >
      {paths[name]}
    </svg>
  )
}

function Sidebar({
  activeView,
  categories = [],
  onNavigate,
  onCreateNote,
  onManageCategories,
  onOpenSettings,
  onSignOut,
  user,
}) {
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
        {[
          ['dashboard', 'Dashboard'],
          ['all', 'All notes'],
          ['favourites', 'Favourites'],
          ['archived', 'Archive'],
          ['trash', 'Trash'],
        ].map(([view, label]) => (
          <button
            aria-current={activeView === view ? 'page' : undefined}
            className={`sidebar-link sidebar-link-feature-${view}${activeView === view ? ' is-active' : ''}`}
            key={view}
            onClick={() => onNavigate(view)}
            type="button"
          >
            <SidebarIcon name={view} />
            <span>{label}</span>
          </button>
        ))}
        {categories.length > 0 && (
          <div className="sidebar-category-list">
            <span className="sidebar-section-label">CATEGORIES</span>
            {categories.map((category) => {
              const view = `category:${category.id}`
              return (
                <button
                  aria-current={activeView === view ? 'page' : undefined}
                  className={`sidebar-link sidebar-category-link category-tone-${getCategoryColor(category.id)}${activeView === view ? ' is-active' : ''}`}
                  key={category.id}
                  onClick={() => onNavigate(view)}
                  type="button"
                >
                  <SidebarIcon name="category" />
                  <span>{category.name}</span>
                </button>
              )
            })}
          </div>
        )}
      </nav>

      <div className="sidebar-create-group">
        <button className="sidebar-create" onClick={onCreateNote} type="button">
          <span aria-hidden="true">+</span>
          <span>New note</span>
        </button>
        <button className="sidebar-manage" onClick={onManageCategories} type="button">
          Manage categories
        </button>
      </div>

      <div className="sidebar-footer">
        <div aria-hidden="true" className="user-avatar">
          {initials}
        </div>
        <div className="user-details">
          <span className="user-name">{user.name || 'Your account'}</span>
          <span className="user-email">{user.email || 'Signed in'}</span>
        </div>
        <div className="sidebar-account-actions">
          <button
            aria-label="Account settings"
            className="sidebar-account-button"
            onClick={onOpenSettings}
            type="button"
          >
            <svg aria-hidden="true" viewBox="0 0 24 24">
              <circle cx="12" cy="8" r="3.5" />
              <path d="M5 20c.7-3.1 3.2-5 7-5s6.3 1.9 7 5" />
            </svg>
            <span>Account settings</span>
          </button>
          <button
            aria-label="Log out"
            className="sidebar-account-button"
            onClick={onSignOut}
            type="button"
          >
            <svg aria-hidden="true" viewBox="0 0 24 24">
              <path d="M10 4H5.5A1.5 1.5 0 004 5.5v13A1.5 1.5 0 005.5 20H10" />
              <path d="M14 8l4 4-4 4m4-4H9" />
            </svg>
            <span>Log out</span>
          </button>
        </div>
      </div>
    </aside>
  )
}

export default Sidebar
