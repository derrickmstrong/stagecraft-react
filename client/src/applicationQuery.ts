import { STATUSES, type Application, type SortField, type Status } from './types'

// 'YYYY-MM-DD' strings sort correctly as plain text. Missing dates go last
// in either direction, so "Interview soonest" never leads with blanks.
const byDate = (field: SortField, dir: 1 | -1) => (a: Application, b: Application) => {
  const x = a[field]
  const y = b[field]
  if (!x || !y) return x ? -1 : y ? 1 : 0
  return dir * x.localeCompare(y)
}

export const SORTS = {
  'Newest applied': byDate('date_applied', -1),
  'Oldest applied': byDate('date_applied', 1),
  'Interview soonest': byDate('interview_date', 1),
  'Interview latest': byDate('interview_date', -1),
}

export type SortName = keyof typeof SORTS

type Query = { status: Status | ''; search: string; sort: SortName }

// filter() returns a new array, so sorting it in place leaves the input untouched.
export function queryApplications(applications: Application[], { status, search, sort }: Query) {
  const needle = search.trim().toLowerCase()
  return applications
    .filter((a) => !status || a.status === status)
    .filter((a) => !needle || `${a.company} ${a.role}`.toLowerCase().includes(needle))
    .sort(SORTS[sort])
}

export const countByStatus = (applications: Application[]) =>
  STATUSES.map((s) => [s, applications.filter((a) => a.status === s).length] as const)
