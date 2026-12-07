import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import DeleteButton from './DeleteButton'
import { formatDate } from './format'
import StatusSelect from './StatusSelect'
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
    <div className="mt-4 grid auto-cols-[minmax(14rem,1fr)] grid-flow-col gap-4 overflow-x-auto">
      {STATUSES.map((status) => {
        const cards = applications.filter((a) => a.status === status)
        return (
          <section key={status} className="grid content-start gap-2">
            <h3 className="text-sm font-medium">
              {status} <span className="text-muted-foreground">({cards.length})</span>
            </h3>
            {cards.map((a) => (
              <Card key={a.id} size="sm">
                <CardHeader>
                  <CardTitle>{a.company}</CardTitle>
                  <CardDescription>{a.role}</CardDescription>
                </CardHeader>
                <CardContent className="grid gap-2 text-xs text-muted-foreground">
                  <span>Applied {formatDate(a.date_applied)}</span>
                  {a.interview_date && <span>Interview {formatDate(a.interview_date)}</span>}
                  <StatusSelect
                    label="Move to status"
                    value={a.status}
                    onValueChange={(next) => onMove(a, next as Status)}
                    className="w-full"
                  />
                </CardContent>
                <CardFooter className="gap-2">
                  <Button variant="outline" size="sm" onClick={() => onEdit(a)}>Edit</Button>
                  <DeleteButton name={a.company} onConfirm={() => onDelete(a)} />
                </CardFooter>
              </Card>
            ))}
          </section>
        )
      })}
    </div>
  )
}
