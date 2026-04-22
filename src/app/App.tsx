import { RouterProvider } from 'react-router-dom'
import { AuthProvider } from '@/application/context/auth-context'
import { useAuth } from '@/application/context/use-auth-context'
import { LibraryProvider } from '@/application/context/library-context'
import { router } from '@/app/router'

function AuthScopedLibraryProvider() {
  const { user } = useAuth()

  return (
    <LibraryProvider key={user?.id ?? 'guest'} userId={user?.id ?? null}>
      <RouterProvider router={router} />
    </LibraryProvider>
  )
}

function App() {
  return (
    <AuthProvider>
      <AuthScopedLibraryProvider />
    </AuthProvider>
  )
}

export default App
