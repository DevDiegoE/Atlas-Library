import { AlertTriangle, RefreshCw } from 'lucide-react'
import { Link, isRouteErrorResponse, useRouteError } from 'react-router-dom'

function getErrorMessage(error: unknown) {
  if (isRouteErrorResponse(error)) {
    return error.statusText || 'The requested page could not be loaded.'
  }

  if (error instanceof Error) {
    return error.message
  }

  return 'Something unexpected happened while loading this route.'
}

export function RouteErrorPage() {
  const error = useRouteError()

  return (
    <section className="page route-error-page">
      <div className="container route-error-page__inner">
        <div className="empty-state">
          <span className="empty-state__icon" aria-hidden="true">
            <AlertTriangle size={22} />
          </span>
          <h1>We could not load this page</h1>
          <p>{getErrorMessage(error)}</p>
          <div className="empty-state__actions">
            <button
              className="button button--primary"
              type="button"
              onClick={() => window.location.reload()}
            >
              <RefreshCw size={16} aria-hidden="true" />
              <span>Reload page</span>
            </button>
            <Link className="button button--secondary" to="/">
              Back home
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}
