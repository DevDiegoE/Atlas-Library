import { createContext, type Dispatch } from 'react'
import type { LibraryAction } from '@/application/reducer/library-reducer'
import type { LibraryState } from '@/domain/models/library'

export const LibraryStateContext = createContext<LibraryState | null>(null)
export const LibraryDispatchContext = createContext<Dispatch<LibraryAction> | null>(null)
