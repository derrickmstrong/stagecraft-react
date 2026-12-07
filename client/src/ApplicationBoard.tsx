import { formatDate } from './format'
import { STATUSES, type Application, type Status } from './types'

type Props = {
  applications: Application[]
  onEdit: (a: Application) => void
  onDelete: (a: Application) => void
  onMove: (a: Application, status: Status) => void
}

// One column per status. The list arrives already filtered and sorted, so
// each column just picks its own cards and keeps that order.
export default function ApplicationBoard({ applications, onEdit, onDelete, onMove }: Props) {
  return (
    <div className="board">
      {STATUSES.map((status) => {
        const cards = applications.filter((a) => a.status === status)
        return (
          <section key={status}>
            <h3>{status} ({cards.length})</h3>
            {cards.map((a) => (
              <article className="card" key={a.id}>
                <strong>{a.company}</strong>
                <span>{a.role}</span>
                <small>Applied {formatDate(a.date_applied)}</small>
                {a.interview_date && <small>Interview {formatDate(a.interview_date)}</small>}
                <select aria-label="Move to status" value={a.status} onChange={(e) => onMove(a, e.target.value as Status)}>
                  {STATUSES.map((s) => <option key={s}>{s}</option>)}
                </select>
                <div>
                  <button onClick={() => onEdit(a)}>Edit</button>
                  <button onClick={() => onDelete(a)}>Delete</button>
                </div>
              </article>
            ))}
          </section>
        )
      })}
    </div>
  )
}
