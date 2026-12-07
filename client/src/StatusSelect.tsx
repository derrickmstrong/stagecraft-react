import type { ComponentProps } from 'react'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { STATUSES } from './types'

type Props = ComponentProps<typeof Select> & {
  label?: string // accessible name for the trigger
  allLabel?: string // when set, adds an "all" option (value 'all') for filters
  className?: string
}

// One status dropdown for the filter, the board's move control, and the form.
// Radix Select can't hold an empty-string value, hence 'all' for "no filter".
export default function StatusSelect({ label, allLabel, className, ...props }: Props) {
  return (
    <Select {...props}>
      <SelectTrigger aria-label={label} className={className}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {allLabel && <SelectItem value="all">{allLabel}</SelectItem>}
        {STATUSES.map((s) => (
          <SelectItem key={s} value={s}>{s}</SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
