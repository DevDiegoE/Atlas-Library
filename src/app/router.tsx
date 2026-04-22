/* eslint-disable react-refresh/only-export-components */
import { lazy, Suspense, type ReactElement } from 'react'
import { createBrowserRouter, createRoutesFromElements, Route } from 'react-router-dom'
import { AppShell } from '@/presentation/layout/app-shell'
import { RouteFallback } from '@/presentation/components/route-fallback'
import { MyLibraryPage } from '@/presentation/pages/my-library-page'
import { ReadingTrackerPage } from '@/presentation/pages/reading-tracker-page'
import { RouteErrorPage } from '@/presentation/pages/route-error-page'
import { GuestOnlyRoute } from '@/presentation/routes/guest-only-route'
import { ProtectedRoute } from '@/presentation/routes/protected-route'

const HomePage = lazy(async () => ({
  default: (await import('@/presentation/pages/home-page')).HomePage,
}))
const CatalogPage = lazy(async () => ({
  default: (await import('@/presentation/pages/catalog-page')).CatalogPage,
}))
const BookDetailsPage = lazy(async () => ({
  default: (await import('@/presentation/pages/book-details-page')).BookDetailsPage,
}))
const AuthPage = lazy(async () => ({
  default: (await import('@/presentation/pages/auth-page')).AuthPage,
}))
const NotFoundPage = lazy(async () => ({
  default: (await import('@/presentation/pages/not-found-page')).NotFoundPage,
}))

function withRouteFallback(element: ReactElement) {
  return <Suspense fallback={<RouteFallback />}>{element}</Suspense>
}

export const router = createBrowserRouter(
  createRoutesFromElements(
    <Route element={<AppShell />} errorElement={<RouteErrorPage />}>
      <Route index element={withRouteFallback(<HomePage />)} />
      <Route path="/catalog" element={withRouteFallback(<CatalogPage />)} />
      <Route path="/book/:bookId" element={withRouteFallback(<BookDetailsPage />)} />
      <Route path="/books/:bookId" element={withRouteFallback(<BookDetailsPage />)} />
      <Route
        path="/auth/login"
        element={<GuestOnlyRoute>{withRouteFallback(<AuthPage />)}</GuestOnlyRoute>}
      />
      <Route
        path="/auth/register"
        element={<GuestOnlyRoute>{withRouteFallback(<AuthPage />)}</GuestOnlyRoute>}
      />
      <Route
        path="/my-library"
        element={
          <ProtectedRoute>{withRouteFallback(<MyLibraryPage />)}</ProtectedRoute>
        }
      />
      <Route
        path="/reading-tracker"
        element={
          <ProtectedRoute>{withRouteFallback(<ReadingTrackerPage />)}</ProtectedRoute>
        }
      />
      <Route path="*" element={withRouteFallback(<NotFoundPage />)} />
    </Route>
  )
)
