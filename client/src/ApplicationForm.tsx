import { useState, type FormEvent } from 'react'
import { STATUSES, type Application, type ApplicationInput } from './types'

type Props = {
  initial?: Application // present when editing, absent when creating
  onSubmit: (input: ApplicationInput) => Promise<void>
  onCancel: () => void
}

export default function ApplicationForm({ initial, onSubmit, onCancel }: Props) {
  const [error, setError] = useState('')
  const [today] = useState(() => new Date().toLocaleDateString('en-CA')) // 'YYYY-MM-DD' in local time

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fields = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>
    try {
      // The server's PATCH overwrites interview_date every time, so we always
      // send the whole record. Editing other fields can never wipe it.
      await onSubmit({ ...fields, interview_date: fields.interview_date || null } as ApplicationInput)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong')
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <label>Company <input name="company" defaultValue={initial?.company} required /></label>
      <label>Role <input name="role" defaultValue={initial?.role} required /></label>
      <label>
        Status
        <select name="status" defaultValue={initial?.status}>
          {STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
      </label>
      <label>
        Applied
        <input
          name="date_applied"
          type="date"
          defaultValue={initial?.date_applied ?? today}
          required
        />
      </label>
      <label>Interview <input name="interview_date" type="date" defaultValue={initial?.interview_date ?? ''} /></label>
      <label>Notes <textarea name="notes" defaultValue={initial?.notes ?? ''} /></label>
      <button>{initial ? 'Save' : 'Add'}</button>
      <button type="button" onClick={onCancel}>Cancel</button>
      {error && <p role="alert">{error}</p>}
    </form>
  )
}
