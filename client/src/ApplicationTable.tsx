import { Badge } from '@/components/ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import type { OpenRecord } from './ApplicationCard'
import { formatDate } from './format'
import { STATUS_STYLE } from './statusStyle'
import type { Application } from './types'

// Clicking anywhere on a row opens it. The company is also a real button
// (its click bubbles up to the row) so keyboards can focus and open it.
export default function ApplicationTable({ applications, onOpen }: OpenRecord & { applications: Application[] }) {
  return (
    <div className="rounded-xl border bg-card shadow-xs">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Company</TableHead>
            <TableHead>Role</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Applied</TableHead>
            <TableHead>Interview</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {applications.map((a) => (
            <TableRow key={a.id} onClick={() => onOpen(a)} className="cursor-pointer">
              <TableCell className="font-medium">
                <button type="button" className="rounded-sm text-left outline-none focus-visible:ring-2 focus-visible:ring-ring">
                  {a.company}
                </button>
              </TableCell>
              <TableCell>{a.role}</TableCell>
              <TableCell>
                <Badge variant="secondary" className={STATUS_STYLE[a.status].badge}>{a.status}</Badge>
              </TableCell>
              <TableCell>{formatDate(a.date_applied)}</TableCell>
              <TableCell>{formatDate(a.interview_date)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}
