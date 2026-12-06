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
  // node-postgres serializes DATE/TIMESTAMP columns as ISO strings in JSON,
  // so these arrive as strings, not Date objects.
  date_applied: string
  interview_date: string | null
  notes: string | null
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
  notes: string | null
}

export type SortField = 'date_applied' | 'interview_date'
export type SortDir = 'asc' | 'desc'
