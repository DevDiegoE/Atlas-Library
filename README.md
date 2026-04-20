# Atlas Library Capstone

Atlas Library is a React + TypeScript + Vite single page application for exploring a university-style book catalog. The app uses the Open Library public API, local persistence for user activity, and a layered architecture inspired by clean architecture principles.

## Public URL

Deployment is prepared for Netlify and Vercel. A public URL can be added here after publishing.

## Core Features

- Search books by title, author, or keywords.
- Filter the catalog by subject.
- Sort results by relevance, title, author, year, popularity, and rating support.
- Browse detailed book pages with description, metadata, related titles, and availability.
- Borrow books with simulated due dates and persistent loan history.
- Manage reading states with `Reading`, `Completed`, and `Wishlist`.
- Persist user data with `localStorage`.
- Navigate the app as a SPA with lazy-loaded routes.

## Architecture

The project is organized in four main layers inside [src](src):

- `presentation`
  UI pages, reusable components, and styles.
- `application`
  Global state, reducer logic, and context providers.
- `domain`
  Core models and shared types.
- `infrastructure`
  API access, mappers, persistence, catalog config, and input sanitization.

## Main Routes

- `/`
  Home page with hero search, featured books, and genre shortcuts.
- `/catalog`
  Search, filter, sort, and switch between grid/list layouts.
- `/book/:bookId`
  Detailed view for a selected book.
- `/my-library`
  Active loans, overdue books, and loan history.
- `/reading-tracker`
  Reading progress, completed books, and wishlist.

## Accessibility, Performance, and Security

- Skip link and visible keyboard focus states.
- Semantic tablists, accessible status regions, and labeled controls.
- `AbortController` to cancel stale requests.
- `useDeferredValue` for smoother catalog search updates.
- Lazy loading per route for code splitting.
- Input sanitization for search text, subjects, and route book IDs.
- HTTPS API communication with Open Library.

## Testing

The project uses `Vitest` and `Testing Library`.

Current coverage includes:

- custom hook behavior for `useBooks`
- reducer transitions in `libraryReducer`
- search input normalization and submit behavior
- input sanitization utilities

## Scripts

Run these commands from the project root:

```bash
npm install
npm run dev
```

Available scripts:

- `npm run dev`
  Start the Vite development server.
- `npm run build`
  Create a production build in `dist`.
- `npm run preview`
  Preview the production build locally.
- `npm run lint`
  Run ESLint.
- `npm run test`
  Run the test suite once.
- `npm run test:watch`
  Run tests in watch mode.

## Deployment

The app is configured as a static SPA.

Prepared files:

- [netlify.toml](netlify.toml)
- [vercel.json](vercel.json)
- [public/_redirects](public/_redirects)

Suggested deployment options:

1. Netlify
   Build command: `npm run build`
   Publish directory: `dist`
2. Vercel
   Framework preset: `Vite`
   Output directory: `dist`

## Notes

- The app runs fully client-side, as planned in the capstone scope.
- Borrowing and reading flows are simulated locally and are not backed by a server.
- Open Library data can vary by title, so some books may have partial metadata.
