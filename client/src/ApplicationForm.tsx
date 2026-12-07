import { useState, type FormEvent, type ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import StatusSelect from './StatusSelect'
import { STATUSES, type Application, type ApplicationInput } from './types'

type Props = {
  initial?: Application // present when editing, absent when creating
  onSubmit: (input: ApplicationInput) => Promise<void>
  onCancel: () => void
  children?: ReactNode // extra actions at the end of the button row
}

// A label that wraps its control: no ids needed, and clicking the text focuses it.
const field = 'grid gap-1.5'

export default function ApplicationForm({ initial, onSubmit, onCancel, children }: Props) {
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
    <form onSubmit={handleSubmit} className="grid gap-3">
      <Label className={field}>Company <Input name="company" defaultValue={initial?.company} required /></Label>
      <Label className={field}>Role <Input name="role" defaultValue={initial?.role} required /></Label>
      {!initial && (
        <Label className={field}>
          Status
          {/* `name` makes Radix render a hidden input, so FormData still sees the value */}
          <StatusSelect name="status" defaultValue={STATUSES[0]} className="w-full" />
        </Label>
      )}
      <Label className={field}>
        Applied
        <Input name="date_applied" type="date" defaultValue={initial?.date_applied ?? today} required />
      </Label>
      <Label className={field}>
        Interview
        <Input name="interview_date" type="date" defaultValue={initial?.interview_date ?? ''} />
      </Label>
      <Label className={field}>Notes <Textarea name="notes" defaultValue={initial?.notes ?? ''} /></Label>
      <div className="flex gap-2">
        <Button>{initial ? 'Save' : 'Add'}</Button>
        <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>
        {children}
      </div>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    </form>
  )
}
