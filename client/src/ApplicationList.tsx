import { useState } from 'react'
import ApplicationBoard from './ApplicationBoard'
import ApplicationForm from './ApplicationForm'
import { formatDate } from './format'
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

  if (error) return <p role="alert">{error}</p>
  if (!applications) return <p>Loading…</p>

  const record = editing === 'new' ? undefined : (editing ?? undefined)
  // filter() returns a new array, so sorting it in place leaves state untouched.
  const needle = query.trim().toLowerCase()
  const visible = applications
    .filter((a) => !status || a.status === status)
    .filter((a) => !needle || `${a.company} ${a.role}`.toLowerCase().includes(needle))
    .sort(SORTS[sort])
  const summary = STATUSES.map((s) => `${s}: ${applications.filter((a) => a.status === s).length}`).join(' · ')

  // Row/card actions have no form to show an error in, so surface it with an alert.
  const run = (action: Promise<unknown>) => action.catch((err: Error) => alert(err.message))
  const handleDelete = (a: Application) => confirm(`Delete ${a.company}?`) && run(remove(a.id))
  // PATCH overwrites interview_date, so a move re-sends the whole record with the new status.
  const handleMove = (a: Application, next: Status) => run(save({ ...a, status: next, notes: a.notes ?? '' }, a.id))

  return (
    <>
      <button onClick={() => setEditing('new')}>Add</button>
      <button onClick={() => setView(view === 'list' ? 'board' : 'list')}>
        {view === 'list' ? 'Board view' : 'List view'}
      </button>
      <input type="search" placeholder="Search company or role" value={query} onChange={(e) => setQuery(e.target.value)} />
      <select value={status} onChange={(e) => setStatus(e.target.value as Status | '')}>
        <option value="">All statuses</option>
        {STATUSES.map((s) => <option key={s}>{s}</option>)}
      </select>
      <select value={sort} onChange={(e) => setSort(e.target.value as keyof typeof SORTS)}>
        {Object.keys(SORTS).map((s) => <option key={s}>{s}</option>)}
      </select>
      <p>{applications.length} total · {summary}</p>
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
        <p>{applications.length === 0 ? 'No records yet.' : 'Nothing matches this filter.'}</p>
      ) : view === 'board' ? (
        <ApplicationBoard applications={visible} onEdit={setEditing} onDelete={handleDelete} onMove={handleMove} />
      ) : (
        <table>
          <thead>
            <tr>
              <th>Company</th>
              <th>Role</th>
              <th>Status</th>
              <th>Applied</th>
              <th>Interview</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {visible.map((a) => (
              <tr key={a.id}>
                <td>{a.company}</td>
                <td>{a.role}</td>
                <td>{a.status}</td>
                <td>{formatDate(a.date_applied)}</td>
                <td>{formatDate(a.interview_date)}</td>
                <td>
                  <button onClick={() => setEditing(a)}>Edit</button>
                  <button onClick={() => handleDelete(a)}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  )
}
