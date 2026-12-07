import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { formatDate } from './format'
import { STATUS_STYLE } from './statusStyle'
import type { Application } from './types'

export type OpenRecord = { onOpen: (a: Application) => void }

// One record as a card, used by the board lanes and the phone/tablet list.
// The title is a real button stretched over the whole card (after:inset-0),
// so a click anywhere opens it and keyboards get a single tab stop.
// The board hides the status badge, since the lane already says it.
export default function ApplicationCard({ a, onOpen, showStatus = true }: OpenRecord & { a: Application; showStatus?: boolean }) {
  return (
    <Card className="relative shadow-xs transition-shadow hover:shadow-md has-focus-visible:ring-2 has-focus-visible:ring-ring">
      <CardHeader>
        <CardTitle>
          <button type="button" onClick={() => onOpen(a)} className="text-left outline-none after:absolute after:inset-0">
            {a.company}
          </button>
        </CardTitle>
        <CardDescription>{a.role}</CardDescription>
      </CardHeader>
      <CardContent className="grid justify-items-start gap-2 text-xs text-muted-foreground">
        {showStatus && <Badge variant="secondary" className={STATUS_STYLE[a.status].badge}>{a.status}</Badge>}
        <span>Applied {formatDate(a.date_applied)}</span>
        {a.interview_date && <span>Interview {formatDate(a.interview_date)}</span>}
      </CardContent>
    </Card>
  )
}
