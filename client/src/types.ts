// Mirrors the JSON shape returned by server/src/routes/applications.ts.
// If the API changes, this file is the one place the client learns about it.

export const STATUSES = [
  'Applied',
  'Phone Screen',
  'Interview',
  'Offer',
  'Rejected',
] as const

export type Status = (typeof STATUSES)[number]

export type Application = {
  id: number
  company: string
  role: string
  status: Status
  // 'YYYY-MM-DD' strings (server/src/db/pool.ts keeps DATE columns as text),
  // which is exactly what <input type="date"> reads and writes.
  date_applied: string
  interview_date: string | null
  notes: string | null
  // ISO timestamps
  created_at: string
  updated_at: string
}

// What the create/edit forms will submit. The server fills in id and timestamps.
export type ApplicationInput = {
  company: string
  role: string
  status: Status
  date_applied: string
  interview_date: string | null
  notes: string
}

export type SortField = 'date_applied' | 'interview_date'
export type SortDir = 'asc' | 'desc'
