/* eslint-disable react-refresh/only-export-components */
import { lazy, Suspense, type ReactElement } from 'react'
import { createBrowserRouter, createRoutesFromElements, Route } from 'react-router-dom'
import { AppShell } from '@/presentation/layout/app-shell'
import { RouteFallback } from '@/presentation/components/route-fallback'

const HomePage = lazy(async () => ({
  default: (await import('@/presentation/pages/home-page')).HomePage,
}))
const CatalogPage = lazy(async () => ({
  default: (await import('@/presentation/pages/catalog-page')).CatalogPage,
}))
const BookDetailsPage = lazy(async () => ({
  default: (await import('@/presentation/pages/book-details-page')).BookDetailsPage,
}))
const MyLibraryPage = lazy(async () => ({
  default: (await import('@/presentation/pages/my-library-page')).MyLibraryPage,
}))
const ReadingTrackerPage = lazy(async () => ({
  default: (await import('@/presentation/pages/reading-tracker-page')).ReadingTrackerPage,
}))
const NotFoundPage = lazy(async () => ({
  default: (await import('@/presentation/pages/not-found-page')).NotFoundPage,
}))

function withRouteFallback(element: ReactElement) {
  return <Suspense fallback={<RouteFallback />}>{element}</Suspense>
}

export const router = createBrowserRouter(
  createRoutesFromElements(
    <Route element={<AppShell />}>
      <Route index element={withRouteFallback(<HomePage />)} />
      <Route path="/catalog" element={withRouteFallback(<CatalogPage />)} />
      <Route path="/book/:bookId" element={withRouteFallback(<BookDetailsPage />)} />
      <Route path="/books/:bookId" element={withRouteFallback(<BookDetailsPage />)} />
      <Route path="/my-library" element={withRouteFallback(<MyLibraryPage />)} />
      <Route
        path="/reading-tracker"
        element={withRouteFallback(<ReadingTrackerPage />)}
      />
      <Route path="*" element={withRouteFallback(<NotFoundPage />)} />
    </Route>
  )
)
