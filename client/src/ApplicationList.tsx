import { useState } from 'react'
import ApplicationForm from './ApplicationForm'
import { useApplications } from './useApplications'
import type { Application } from './types'

// Dates are 'YYYY-MM-DD'. Appending a time makes JS parse them as local
// midnight; without it they parse as UTC and can display a day early.
const formatDate = (date: string | null) => (date ? new Date(`${date}T00:00`).toLocaleDateString() : '—')

export default function ApplicationList({ base }: { base: string }) {
  const { applications, error, save } = useApplications(base)
  const [editing, setEditing] = useState<Application | 'new' | null>(null)

  if (error) return <p role="alert">{error}</p>
  if (!applications) return <p>Loading…</p>

  const record = editing === 'new' ? undefined : (editing ?? undefined)

  return (
    <>
      <button onClick={() => setEditing('new')}>Add</button>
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
      {applications.length === 0 ? (
        <p>No records yet.</p>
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
            {applications.map((a) => (
              <tr key={a.id}>
                <td>{a.company}</td>
                <td>{a.role}</td>
                <td>{a.status}</td>
                <td>{formatDate(a.date_applied)}</td>
                <td>{formatDate(a.interview_date)}</td>
                <td>
                  <button onClick={() => setEditing(a)}>Edit</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  )
}
