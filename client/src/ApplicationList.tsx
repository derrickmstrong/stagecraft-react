import { useState } from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import ApplicationBoard from './ApplicationBoard'
import ApplicationCard from './ApplicationCard'
import ApplicationForm from './ApplicationForm'
import DeleteButton from './DeleteButton'
import { formatDate } from './format'
import ListToolbar, { type View } from './ListToolbar'
import { STATUS_STYLE } from './statusStyle'
import { useApplications } from './useApplications'
import { useStoredState } from './useStoredState'
import { countByStatus, queryApplications, type SortName } from './applicationQuery'
import type { Application, Status } from './types'

export default function ApplicationList({ base }: { base: string }) {
  const { applications, error, save, remove } = useApplications(base)
  const [editing, setEditing] = useState<Application | 'new' | null>(null)
  const [query, setQuery] = useState('')
  const [status, setStatus] = useStoredState<Status | ''>('status', '')
  const [sort, setSort] = useStoredState<SortName>('sort', 'Newest applied')
  const [view, setView] = useStoredState<View>('view', 'list')

  if (error) return <p role="alert" className="text-sm text-destructive">{error}</p>
  if (!applications) return <p className="text-sm text-muted-foreground">Loading…</p>

  const record = editing === 'new' ? undefined : (editing ?? undefined)
  const visible = queryApplications(applications, { status, search: query, sort })
  const counts = countByStatus(applications)

  // Row/card actions have no form to show an error in, so surface it with an alert.
  const run = (action: Promise<unknown>) => action.catch((err: Error) => alert(err.message))
  const handleDelete = (a: Application) => run(remove(a.id))
  // PATCH overwrites interview_date, so a move re-sends the whole record with the new status.
  const handleMove = (a: Application, next: Status) => run(save({ ...a, status: next, notes: a.notes ?? '' }, a.id))

  return (
    <>
      <ListToolbar
        search={query}
        onSearch={setQuery}
        status={status}
        onStatus={setStatus}
        sort={sort}
        onSort={setSort}
        view={view}
        onView={setView}
        onAdd={() => setEditing('new')}
      />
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
