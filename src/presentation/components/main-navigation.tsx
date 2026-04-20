import { BookMarked, BookOpen, Library, Menu, Search, X } from 'lucide-react'
import { useState } from 'react'
import { NavLink } from 'react-router-dom'

const navigationItems = [
  { to: '/', label: 'Home', icon: BookOpen, end: true },
  { to: '/catalog', label: 'Catalog', icon: Search },
  { to: '/my-library', label: 'My Library', icon: Library },
  { to: '/reading-tracker', label: 'Reading', icon: BookMarked },
]

export function MainNavigation() {
  const [isMobileOpen, setIsMobileOpen] = useState(false)

  return (
    <div className="main-nav">
      <nav className="main-nav__desktop" aria-label="Primary navigation">
        {navigationItems.map((item) => {
          const Icon = item.icon

          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                isActive ? 'main-nav__link main-nav__link--active' : 'main-nav__link'
              }
            >
              <Icon className="main-nav__icon" aria-hidden="true" />
              <span>{item.label}</span>
            </NavLink>
          )
        })}
      </nav>

      <button
        type="button"
        className="main-nav__toggle"
        onClick={() => setIsMobileOpen((currentValue) => !currentValue)}
        aria-label={isMobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
        aria-expanded={isMobileOpen}
      >
        {isMobileOpen ? <X size={18} /> : <Menu size={18} />}
      </button>

      {isMobileOpen ? (
        <nav className="main-nav__mobile" aria-label="Mobile navigation">
          {navigationItems.map((item) => {
            const Icon = item.icon

          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setIsMobileOpen(false)}
              className={({ isActive }) =>
                isActive
                  ? 'main-nav__mobile-link main-nav__mobile-link--active'
                  : 'main-nav__mobile-link'
              }
            >
                <Icon className="main-nav__icon" aria-hidden="true" />
                <span>{item.label}</span>
            </NavLink>
          )
          })}
        </nav>
      ) : null}
    </div>
  )
}
