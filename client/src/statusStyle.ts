import type { Status } from './types'

// One color per pipeline stage, reused by the board lanes, table, and summary.
// Full class names (not built with string math) so Tailwind can see them.
export const STATUS_STYLE: Record<Status, { dot: string; badge: string }> = {
  Applied: { dot: 'bg-sky-500', badge: 'bg-sky-100 text-sky-800' },
  'Phone Screen': { dot: 'bg-amber-500', badge: 'bg-amber-100 text-amber-800' },
  Interview: { dot: 'bg-violet-500', badge: 'bg-violet-100 text-violet-800' },
  Offer: { dot: 'bg-emerald-500', badge: 'bg-emerald-100 text-emerald-800' },
  Rejected: { dot: 'bg-rose-500', badge: 'bg-rose-100 text-rose-800' },
}
