import { useState } from 'react'
import ApplicationBoard from './ApplicationBoard'
import ApplicationCard from './ApplicationCard'
import ApplicationDialog from './ApplicationDialog'
import ApplicationTable from './ApplicationTable'
import ListToolbar from './ListToolbar'
import StatusSummary from './StatusSummary'
import { useApplications } from './useApplications'
import { useListControls } from './useListControls'
import { queryApplications } from './applicationQuery'
import type { Application, Status } from './types'

export default function ApplicationList({ base }: { base: string }) {
  const { applications, error, save, remove } = useApplications(base)
  const [editing, setEditing] = useState<number | 'new' | null>(null) // a record id, or 'new'
  const controls = useListControls()

  if (error) return <p role="alert" className="text-sm text-destructive">{error}</p>
  if (!applications) return <p className="text-sm text-muted-foreground">Loading…</p>

  // Looked up by id (not stored) so the dialog always shows the latest saved status.
  const record = applications.find((a) => a.id === editing)
  const visible = queryApplications(applications, controls)

  // Delete and move have no form to show an error in, so surface it with an alert.
  const run = (action: Promise<unknown>) => action.catch((err: Error) => alert(err.message))
  const open = (a: Application) => setEditing(a.id)
  const handleDelete = (a: Application) => run(remove(a.id).then(() => setEditing(null)))
  // PATCH overwrites interview_date, so a move re-sends the whole record with the new status.
  const handleMove = (a: Application, next: Status) => run(save({ ...a, status: next, notes: a.notes ?? '' }, a.id))

  return (
    <>
      <ListToolbar controls={controls} onAdd={() => setEditing('new')} />
      <StatusSummary applications={applications} />
      <ApplicationDialog
        open={editing === 'new' || !!record}
        record={record}
        onClose={() => setEditing(null)}
        onSave={async (input, id) => {
          await save(input, id)
          setEditing(null)
        }}
        onDelete={handleDelete}
        onMove={handleMove}
      />
      {visible.length === 0 ? (
        <p className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
          {applications.length === 0 ? 'No records yet.' : 'Nothing matches this filter.'}
        </p>
      ) : controls.view === 'board' ? (
        <ApplicationBoard applications={visible} onOpen={open} />
      ) : (
        <>
          <div className="grid items-start gap-3 sm:grid-cols-2 lg:hidden">
            {visible.map((a) => (
              <ApplicationCard key={a.id} a={a} onOpen={open} />
            ))}
          </div>
          <div className="hidden lg:block">
            <ApplicationTable applications={visible} onOpen={open} />
          </div>
        </>
      )}
    </>
  )
}
