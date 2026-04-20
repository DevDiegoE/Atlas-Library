import {
  useLibraryDispatch,
  useLibraryState,
} from '@/application/context/use-library-context'

export function useLibrary() {
  return {
    state: useLibraryState(),
    dispatch: useLibraryDispatch(),
  }
}
