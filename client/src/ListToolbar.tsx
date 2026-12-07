import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { SORTS, type SortName } from './applicationQuery'
import StatusSelect from './StatusSelect'
import type { Status } from './types'
import type { ListControls } from './useListControls'

type Props = { controls: ListControls; onAdd: () => void }

// Search, filter, sort, view toggle and Add. The state lives in useListControls.
export default function ListToolbar({ controls, onAdd }: Props) {
  const { search, setSearch, status, setStatus, sort, setSort, view, setView } = controls
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Input
        type="search"
        placeholder="Search company or role"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="w-full sm:w-56"
      />
      <StatusSelect
        label="Filter by status"
        allLabel="All statuses"
        className="flex-1 sm:flex-none"
        value={status || 'all'}
        onValueChange={(v) => setStatus(v === 'all' ? '' : (v as Status))}
      />
      <Select value={sort} onValueChange={(v) => setSort(v as SortName)}>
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
        <Button variant="outline" className="flex-1 sm:flex-none" onClick={() => setView(view === 'list' ? 'board' : 'list')}>
          {view === 'list' ? 'Board view' : 'List view'}
        </Button>
        <Button className="flex-1 sm:flex-none" onClick={onAdd}>Add</Button>
      </div>
    </div>
  )
}
