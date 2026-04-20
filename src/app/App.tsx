import { RouterProvider } from 'react-router-dom'
import { LibraryProvider } from '@/application/context/library-context'
import { router } from '@/app/router'

function App() {
  return (
    <LibraryProvider>
      <RouterProvider router={router} />
    </LibraryProvider>
  )
}

export default App
