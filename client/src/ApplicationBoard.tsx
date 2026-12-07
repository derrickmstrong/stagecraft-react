import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import DeleteButton from './DeleteButton'
import { formatDate } from './format'
import StatusSelect from './StatusSelect'
import { STATUS_STYLE } from './statusStyle'
import { STATUSES, type Application, type Status } from './types'

type Props = {
  applications: Application[]
  onEdit: (a: Application) => void
  onDelete: (a: Application) => void
  onMove: (a: Application, status: Status) => void
}

// One lane per status. The list arrives already filtered and sorted, so
// each lane just picks its own cards and keeps that order. The scroll
// container's padding keeps card outlines from being clipped at the edges.
export default function ApplicationBoard({ applications, onEdit, onDelete, onMove }: Props) {
  return (
    <div className="mt-4 grid auto-cols-[minmax(13.5rem,1fr)] grid-flow-col gap-4 overflow-x-auto pb-2">
      {STATUSES.map((status) => {
        const cards = applications.filter((a) => a.status === status)
        return (
          <section key={status} className="grid content-start gap-3 rounded-xl bg-muted/70 p-3">
            <h3 className="flex items-center gap-2 px-1 text-sm font-medium">
              <span className={`size-2 rounded-full ${STATUS_STYLE[status].dot}`} />
              {status}
              <span className="ml-auto text-muted-foreground">{cards.length}</span>
            </h3>
            {cards.length === 0 && <p className="py-6 text-center text-xs text-muted-foreground">Nothing here</p>}
            {cards.map((a) => (
              <Card key={a.id} className="shadow-xs transition-shadow hover:shadow-md">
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
