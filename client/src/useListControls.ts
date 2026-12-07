import { useState } from 'react'
import type { SortName } from './applicationQuery'
import { useStoredState } from './useStoredState'
import type { Status } from './types'

export type View = 'list' | 'board'

// The list's view settings in one place. Status, sort and view survive a
// reload; the search text deliberately doesn't.
export function useListControls() {
  const [search, setSearch] = useState('')
  const [status, setStatus] = useStoredState<Status | ''>('status', '')
  const [sort, setSort] = useStoredState<SortName>('sort', 'Newest applied')
  const [view, setView] = useStoredState<View>('view', 'list')
  return { search, setSearch, status, setStatus, sort, setSort, view, setView }
}

// The return type of useListControls is used in ListToolbar, so export it for that.
// It's also used in ApplicationList, but that file imports useListControls directly.
export type ListControls = ReturnType<typeof useListControls>
