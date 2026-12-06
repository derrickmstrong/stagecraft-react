import { useApplications } from './useApplications'

const formatDate = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString() : '—')

export default function ApplicationList({ base }: { base: string }) {
  const { applications, error } = useApplications(base)

  if (error) return <p role="alert">{error}</p>
  if (!applications) return <p>Loading…</p>
  if (applications.length === 0) return <p>No records yet.</p>

  return (
    <table>
      <thead>
        <tr>
          <th>Company</th>
          <th>Role</th>
          <th>Status</th>
          <th>Applied</th>
          <th>Interview</th>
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
          </tr>
        ))}
      </tbody>
    </table>
  )
}
