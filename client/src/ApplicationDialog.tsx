import { useRef } from 'react'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import ApplicationForm from './ApplicationForm'
import DeleteButton from './DeleteButton'
import StatusSelect from './StatusSelect'
import type { Application, ApplicationInput, Status } from './types'

type Props = {
  open: boolean
  record?: Application // absent when adding
  onClose: () => void
  onSave: (input: ApplicationInput, id?: number) => Promise<void>
  onDelete: (a: Application) => void
  onMove: (a: Application, status: Status) => void
}

// One modal for add, edit, delete and move. Moving saves right away; the
// form saves the rest. Radix handles focus trapping, Esc and focus return.
export default function ApplicationDialog({ open, record, onClose, onSave, onDelete, onMove }: Props) {
  // Radix only restores focus to a <Dialog.Trigger>, and this dialog is opened
  // from state, so remember what had focus and hand it back on close.
  const opener = useRef<Element | null>(null)
  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <DialogContent
        className="sm:max-w-md"
        onOpenAutoFocus={() => { opener.current = document.activeElement }}
        onCloseAutoFocus={(e) => {
          e.preventDefault()
          if (opener.current instanceof HTMLElement) opener.current.focus()
        }}
      >
        <DialogHeader>
          <DialogTitle>{record ? record.company : 'Add record'}</DialogTitle>
          <DialogDescription className="sr-only">{record ? 'Edit, move or delete this record.' : 'Fill in the details.'}</DialogDescription>
        </DialogHeader>
        {record && (
          <Label className="grid gap-1.5">
            Status
            <StatusSelect value={record.status} onValueChange={(s) => onMove(record, s as Status)} className="w-full" />
          </Label>
        )}
        <ApplicationForm
          initial={record}
          // When editing, status comes from the control above, not the form.
          onSubmit={(input) => onSave({ ...input, status: record?.status ?? input.status }, record?.id)}
          onCancel={onClose}
        >
          {record && (
            <div className="ml-auto">
              <DeleteButton name={record.company} onConfirm={() => onDelete(record)} />
            </div>
          )}
        </ApplicationForm>
      </DialogContent>
    </Dialog>
  )
}
