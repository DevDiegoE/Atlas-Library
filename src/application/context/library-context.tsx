import { useEffect, useReducer, type ReactNode } from 'react'
import {
  initialLibraryState,
  libraryReducer,
} from '@/application/reducer/library-reducer'
import {
  LibraryDispatchContext,
  LibraryStateContext,
} from '@/application/context/library-contexts'
import {
  loadLibraryState,
  saveLibraryState,
} from '@/infrastructure/storage/library-storage'

interface LibraryProviderProps {
  children: ReactNode
  userId?: string | null
}

export function LibraryProvider({ children, userId = null }: LibraryProviderProps) {
  const [state, dispatch] = useReducer(
    libraryReducer,
    initialLibraryState,
    (fallbackState) => loadLibraryState(userId) ?? fallbackState
  )

  useEffect(() => {
    saveLibraryState(state, userId)
  }, [state, userId])

  return (
    <LibraryStateContext.Provider value={state}>
      <LibraryDispatchContext.Provider value={dispatch}>
        {children}
      </LibraryDispatchContext.Provider>
    </LibraryStateContext.Provider>
  )
}
