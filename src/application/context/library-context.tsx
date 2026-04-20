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
}

export function LibraryProvider({ children }: LibraryProviderProps) {
  const [state, dispatch] = useReducer(
    libraryReducer,
    initialLibraryState,
    (fallbackState) => loadLibraryState() ?? fallbackState
  )

  useEffect(() => {
    saveLibraryState(state)
  }, [state])

  return (
    <LibraryStateContext.Provider value={state}>
      <LibraryDispatchContext.Provider value={dispatch}>
        {children}
      </LibraryDispatchContext.Provider>
    </LibraryStateContext.Provider>
  )
}
