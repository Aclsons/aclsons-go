import { useState } from 'react'

export type ViewMode = 'list' | 'grid'

/** Persists a list page's list/grid view choice per page (localStorage-keyed), so it's remembered across visits. */
export function useViewMode(key: string, initial: ViewMode = 'list') {
  const storageKey = `admin-view-${key}`
  const [view, setViewState] = useState<ViewMode>(() => {
    if (typeof window === 'undefined') return initial
    try {
      return (localStorage.getItem(storageKey) as ViewMode | null) ?? initial
    } catch {
      return initial
    }
  })

  function setView(next: ViewMode) {
    setViewState(next)
    try {
      localStorage.setItem(storageKey, next)
    } catch {
      // localStorage unavailable (private browsing, etc.) — view choice just won't persist
    }
  }

  return [view, setView] as const
}
