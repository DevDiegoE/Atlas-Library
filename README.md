# Atlas Library Capstone

Atlas Library is a React + TypeScript + Vite single page application for browsing a university-style book catalog. It uses the Open Library public API for book data, Supabase Auth for email/password authentication, and per-user local persistence for loans, reservations, and reading progress.

## Public URL

- Live app: [https://atlas-library.netlify.app/](https://atlas-library.netlify.app/)

## Core Features

- Search books by title, author, or keywords.
- Filter by subject and sort by relevance, title, author, year, popularity, and rating.
- Browse a dedicated detail page for each title with metadata, description, availability, and related books.
- Sign up, sign in, and sign out with Supabase email/password authentication.
- Protect user-only routes for `My Library` and `Reading Tracker`.
- Borrow available books with simulated 14-day due dates.
- Reserve unavailable books and manage active reservations.
- Track reading states with `Reading`, `Completed`, and `Wishlist`.
- Persist loans, reservations, and reading entries locally per authenticated user.

## Architecture

The app follows a layered structure:

- `presentation`
  Pages, route wrappers, reusable UI components, and global styles.
- `application`
  Context providers, reducer logic, and shared app state.
- `domain`
  Core entities and shared models.
- `infrastructure`
  API clients, auth integration, local storage, mappers, and input sanitization.

## Main Routes

- `/`
  Home page with hero search, featured content, and shortcuts.
- `/catalog`
  Search, filter, sort, and browse the catalog.
- `/book/:bookId`
  Detailed book page with borrow, reserve, and reading actions.
- `/auth/login`
  Sign-in form with client-side validation.
- `/auth/register`
  Registration form with client-side validation.
- `/my-library`
  Protected page for loans, due dates, history, and reservations.
- `/reading-tracker`
  Protected page for reading progress, completed titles, and wishlist.

## Authentication Setup

This project expects a Supabase project with email/password authentication enabled.

1. Create a Supabase project.
2. Copy your project URL and publishable key.
3. Copy `.env.example` to `.env`.
4. Fill these environment values in your local `.env` file:

```bash
VITE_APP_ENV=development
VITE_SUPABASE_URL=your-project-url
VITE_SUPABASE_PUBLISHABLE_KEY=your-publishable-key
```

Notes:

- `.env` is local-only and must not be committed to the repository.
- Change `VITE_APP_ENV` to `development` for local work and `production` for deployed environments.
- `.env.example` is the only environment file intended to stay in the repo.

Recommended Supabase dashboard configuration:

- Enable Email provider in Auth.
- Add `http://localhost:5173/auth/login?confirmed=true` or your local site URL to the allowed redirect URLs.
- Add your deployed URL to the allowed redirect URLs before production testing.

## Accessibility, Performance, and Security

- Skip link and visible focus states for keyboard users.
- Semantic tablists, labeled controls, and live regions for feedback messages.
- Lazy-loaded routes for code splitting.
- Lazy-loaded book cover images.
- `AbortController` and deferred catalog search updates.
- Input sanitization for search terms, subjects, route IDs, display names, and emails.
- HTTPS-only communication with the external books API.
- Client-side form validation for login and registration.

## Testing

The project uses `Vitest` and `Testing Library`.

Current automated coverage includes:

- custom hook behavior for `useBooks`
- reducer transitions for loans, reading entries, and reservations
- search bar normalization and submit behavior
- input sanitization utilities
- auth form validation rules

## Scripts

Run from the project root:

```bash
npm install
npm run dev
```

Available scripts:

- `npm run dev`
  Starts the Vite development server.
- `npm run build`
  Creates the production build in `dist`.
- `npm run preview`
  Previews the production build locally.
- `npm run lint`
  Runs ESLint.
- `npm run test`
  Runs the test suite once.
- `npm run test:watch`
  Runs tests in watch mode.

## Deployment

The project is configured as a static SPA and includes:

- `netlify.toml`
- `vercel.json`
- `public/_redirects`

Suggested deployment settings:

1. Netlify
   Build command: `npm run build`
   Publish directory: `dist`
2. Vercel
   Framework preset: `Vite`
   Output directory: `dist`

Before deploying, set the same `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, and `VITE_APP_ENV=production` values in your hosting provider environment settings.

## Notes

- The catalog data comes from Open Library, so some titles may have partial metadata.
- Borrowing, reservations, and reading status are client-side domain features backed by per-user local storage.
- If Supabase environment variables are missing, the auth pages stay visible with a setup notice instead of crashing the app.
