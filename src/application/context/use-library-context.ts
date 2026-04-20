import { useContext } from 'react'
import {
  LibraryDispatchContext,
  LibraryStateContext,
} from '@/application/context/library-contexts'

export function useLibraryState() {
  const context = useContext(LibraryStateContext)

  if (!context) {
    throw new Error('useLibraryState must be used within LibraryProvider')
  }

  return context
}

export function useLibraryDispatch() {
  const context = useContext(LibraryDispatchContext)

  if (!context) {
    throw new Error('useLibraryDispatch must be used within LibraryProvider')
  }

  return context
}
