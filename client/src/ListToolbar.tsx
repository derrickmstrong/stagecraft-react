import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { SORTS, type SortName } from './applicationQuery'
import StatusSelect from './StatusSelect'
import type { Status } from './types'

export type View = 'list' | 'board'

type Props = {
  search: string
  onSearch: (value: string) => void
  status: Status | ''
  onStatus: (value: Status | '') => void
  sort: SortName
  onSort: (value: SortName) => void
  view: View
  onView: (value: View) => void
  onAdd: () => void
}

// Search, filter, sort, view toggle and Add. Holds no state of its own.
export default function ListToolbar({ search, onSearch, status, onStatus, sort, onSort, view, onView, onAdd }: Props) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Input
        type="search"
        placeholder="Search company or role"
        value={search}
        onChange={(e) => onSearch(e.target.value)}
        className="w-full sm:w-56"
      />
      <StatusSelect
        label="Filter by status"
        allLabel="All statuses"
        className="flex-1 sm:flex-none"
        value={status || 'all'}
        onValueChange={(v) => onStatus(v === 'all' ? '' : (v as Status))}
      />
      <Select value={sort} onValueChange={(v) => onSort(v as SortName)}>
        <SelectTrigger aria-label="Sort by" className="flex-1 sm:flex-none">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {Object.keys(SORTS).map((s) => (
            <SelectItem key={s} value={s}>{s}</SelectItem>
          ))}
        </SelectContent>
      </Select>
      <div className="flex w-full gap-2 sm:ml-auto sm:w-auto">
        <Button variant="outline" className="flex-1 sm:flex-none" onClick={() => onView(view === 'list' ? 'board' : 'list')}>
          {view === 'list' ? 'Board view' : 'List view'}
        </Button>
        <Button className="flex-1 sm:flex-none" onClick={onAdd}>Add</Button>
      </div>
    </div>
  )
}
