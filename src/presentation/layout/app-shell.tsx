import { BookOpen } from 'lucide-react'
import { Link, Outlet } from 'react-router-dom'
import { AuthStatus } from '@/presentation/components/auth-status'
import { MainNavigation } from '@/presentation/components/main-navigation'
import { SiteFooter } from '@/presentation/components/site-footer'

export function AppShell() {
  return (
    <div className="app-frame">
      <a className="skip-link" href="#main-content">
        Skip to main content
      </a>

      <div className="app-frame__glow app-frame__glow--top" aria-hidden="true" />
      <div className="app-frame__glow app-frame__glow--bottom" aria-hidden="true" />

      <div className="shell">
        <header className="shell__header">
          <div className="shell__header-inner">
            <div className="shell__brand">
              <Link to="/" className="brand-mark" aria-label="Atlas Library home">
                <BookOpen size={18} aria-hidden="true" />
              </Link>
              <div className="brand-copy">
                <p className="brand-title">Atlas Library</p>
                <p className="brand-subtitle">University Collection</p>
              </div>
            </div>

            <div className="shell__header-actions">
              <MainNavigation />
              <AuthStatus />
            </div>
          </div>
        </header>

        <main className="shell__content" id="main-content">
          <Outlet />
        </main>

        <SiteFooter />
      </div>
    </div>
  )
}
