import { useState } from 'react'
import ApplicationForm from './ApplicationForm'
import { useApplications } from './useApplications'
import { STATUSES, type Application, type SortField, type Status } from './types'

// Dates are 'YYYY-MM-DD'. Appending a time makes JS parse them as local
// midnight; without it they parse as UTC and can display a day early.
const formatDate = (date: string | null) => (date ? new Date(`${date}T00:00`).toLocaleDateString() : '—')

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
  const [status, setStatus] = useState<Status | ''>('')
  const [sort, setSort] = useState<keyof typeof SORTS>('Newest applied')

  if (error) return <p role="alert">{error}</p>
  if (!applications) return <p>Loading…</p>

  const record = editing === 'new' ? undefined : (editing ?? undefined)
  // filter() returns a new array, so sorting it in place leaves state untouched.
  const visible = applications.filter((a) => !status || a.status === status).sort(SORTS[sort])

  function handleDelete(a: Application) {
    if (confirm(`Delete ${a.company}?`)) remove(a.id).catch((err: Error) => alert(err.message))
  }

  return (
    <>
      <button onClick={() => setEditing('new')}>Add</button>
      <select value={status} onChange={(e) => setStatus(e.target.value as Status | '')}>
        <option value="">All statuses</option>
        {STATUSES.map((s) => <option key={s}>{s}</option>)}
      </select>
      <select value={sort} onChange={(e) => setSort(e.target.value as keyof typeof SORTS)}>
        {Object.keys(SORTS).map((s) => <option key={s}>{s}</option>)}
      </select>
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
