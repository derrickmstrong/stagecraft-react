import { useState } from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import ApplicationBoard from './ApplicationBoard'
import ApplicationCard from './ApplicationCard'
import ApplicationForm from './ApplicationForm'
import DeleteButton from './DeleteButton'
import { formatDate } from './format'
import StatusSelect from './StatusSelect'
import { STATUS_STYLE } from './statusStyle'
import { useApplications } from './useApplications'
import { useStoredState } from './useStoredState'
import { STATUSES, type Application, type SortField, type Status } from './types'

// 'YYYY-MM-DD' strings sort correctly as plain text. Missing dates go last
// in either direction, so "Interview soonest" never leads with blanks.
const byDate = (field: SortField, dir: 1 | -1) => (a: Application, b: Application) => {
  const x = a[field]
  const y = b[field]
  if (!x || !y) return x ? -1 : y ? 1 : 0
  return dir * x.localeCompare(y)
}

const SORTS = {
  'Newest applied': byDate('date_applied', -1),
  'Oldest applied': byDate('date_applied', 1),
  'Interview soonest': byDate('interview_date', 1),
  'Interview latest': byDate('interview_date', -1),
}

export default function ApplicationList({ base }: { base: string }) {
  const { applications, error, save, remove } = useApplications(base)
  const [editing, setEditing] = useState<Application | 'new' | null>(null)
  const [query, setQuery] = useState('')
  const [status, setStatus] = useStoredState<Status | ''>('status', '')
  const [sort, setSort] = useStoredState<keyof typeof SORTS>('sort', 'Newest applied')
  const [view, setView] = useStoredState<'list' | 'board'>('view', 'list')

  if (error) return <p role="alert" className="text-sm text-destructive">{error}</p>
  if (!applications) return <p className="text-sm text-muted-foreground">Loading…</p>

  const record = editing === 'new' ? undefined : (editing ?? undefined)
  // filter() returns a new array, so sorting it in place leaves state untouched.
  const needle = query.trim().toLowerCase()
  const visible = applications
    .filter((a) => !status || a.status === status)
    .filter((a) => !needle || `${a.company} ${a.role}`.toLowerCase().includes(needle))
    .sort(SORTS[sort])
  const counts = STATUSES.map((s) => [s, applications.filter((a) => a.status === s).length] as const)

  // Row/card actions have no form to show an error in, so surface it with an alert.
  const run = (action: Promise<unknown>) => action.catch((err: Error) => alert(err.message))
  const handleDelete = (a: Application) => run(remove(a.id))
  // PATCH overwrites interview_date, so a move re-sends the whole record with the new status.
  const handleMove = (a: Application, next: Status) => run(save({ ...a, status: next, notes: a.notes ?? '' }, a.id))

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <Input
          type="search"
          placeholder="Search company or role"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="w-full sm:w-56"
        />
        <StatusSelect
          label="Filter by status"
          allLabel="All statuses"
          className="flex-1 sm:flex-none"
          value={status || 'all'}
          onValueChange={(v) => setStatus(v === 'all' ? '' : (v as Status))}
        />
        <Select value={sort} onValueChange={(v) => setSort(v as keyof typeof SORTS)}>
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
          <Button className="flex-1 sm:flex-none" onClick={() => setEditing('new')}>Add</Button>
        </div>
      </div>
      <div className="my-3 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
        <span>{applications.length} total</span>
        {counts.map(([s, n]) => (
          <Badge key={s} variant={n ? 'secondary' : 'outline'} className={n ? STATUS_STYLE[s].badge : ''}>
            {s}: {n}
          </Badge>
        ))}
      </div>
      {editing && (
        <ApplicationForm
          key={record?.id ?? 'new'} // remount so defaultValues reset when switching records
          initial={record}
          onSubmit={async (input) => {
            await save(input, record?.id)
            setEditing(null)
          }}
          onCancel={() => setEditing(null)}
        />
      )}
      {visible.length === 0 ? (
        <p className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
          {applications.length === 0 ? 'No records yet.' : 'Nothing matches this filter.'}
        </p>
      ) : view === 'board' ? (
        <ApplicationBoard applications={visible} onEdit={setEditing} onDelete={handleDelete} onMove={handleMove} />
      ) : (
        <>
          <div className="grid items-start gap-3 sm:grid-cols-2 lg:hidden">
            {visible.map((a) => (
              <ApplicationCard key={a.id} a={a} onEdit={setEditing} onDelete={handleDelete} onMove={handleMove} />
            ))}
          </div>
          <div className="hidden rounded-xl border bg-card shadow-xs lg:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Company</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Applied</TableHead>
                  <TableHead>Interview</TableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                {visible.map((a) => (
                  <TableRow key={a.id}>
                    <TableCell className="font-medium">{a.company}</TableCell>
                    <TableCell>{a.role}</TableCell>
                    <TableCell>
                      <Badge variant="secondary" className={STATUS_STYLE[a.status].badge}>{a.status}</Badge>
                    </TableCell>
                    <TableCell>{formatDate(a.date_applied)}</TableCell>
                    <TableCell>{formatDate(a.interview_date)}</TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        <Button variant="outline" size="sm" onClick={() => setEditing(a)}>Edit</Button>
                        <DeleteButton name={a.company} onConfirm={() => handleDelete(a)} />
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </>
      )}
    </>
  )
}
