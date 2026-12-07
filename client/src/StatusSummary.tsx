import { Badge } from '@/components/ui/badge'
import { countByStatus } from './applicationQuery'
import { STATUS_STYLE } from './statusStyle'
import type { Application } from './types'

// "6 total" plus one badge per status; empty statuses are outlined, not colored.
export default function StatusSummary({ applications }: { applications: Application[] }) {
  return (
    <div className="my-3 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
      <span>{applications.length} total</span>
      {countByStatus(applications).map(([s, n]) => (
        <Badge key={s} variant={n ? 'secondary' : 'outline'} className={n ? STATUS_STYLE[s].badge : ''}>
          {s}: {n}
        </Badge>
      ))}
    </div>
  )
}
