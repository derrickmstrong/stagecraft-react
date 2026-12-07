import ApplicationCard, { type OpenRecord } from './ApplicationCard'
import { STATUS_STYLE } from './statusStyle'
import { STATUSES, type Application } from './types'

// One lane per status. The list arrives already filtered and sorted, so
// each lane just picks its own cards and keeps that order. Lanes stack on
// phones and sit side by side (scrolling sideways if needed) from md up.
export default function ApplicationBoard({ applications, onOpen }: OpenRecord & { applications: Application[] }) {
  return (
    <div className="mt-4 grid gap-4 md:auto-cols-[minmax(13.5rem,1fr)] md:grid-flow-col md:overflow-x-auto md:pb-2">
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
              <ApplicationCard key={a.id} a={a} onOpen={onOpen} showStatus={false} />
            ))}
          </section>
        )
      })}
    </div>
  )
}
