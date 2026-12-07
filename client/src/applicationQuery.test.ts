import { describe, expect, it } from 'vitest'
import { countByStatus, queryApplications } from './applicationQuery'
import type { Application } from './types'

let nextId = 1
const make = (overrides: Partial<Application> = {}): Application => ({
  id: nextId++,
  company: 'Acme',
  role: 'Engineer',
  status: 'Applied',
  date_applied: '2026-01-01',
  interview_date: null,
  notes: null,
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
  ...overrides,
})

const all = { status: '', search: '', sort: 'Newest applied' } as const
const companies = (list: Application[]) => list.map((a) => a.company)

describe('queryApplications', () => {
  const acme = make({ company: 'Acme', role: 'Frontend Engineer', status: 'Applied', date_applied: '2026-03-01' })
  const globex = make({ company: 'Globex', role: 'Staff Engineer', status: 'Interview', date_applied: '2026-01-15', interview_date: '2026-04-10' })
  const initech = make({ company: 'Initech', role: 'Designer', status: 'Interview', date_applied: '2026-02-01', interview_date: '2026-04-02' })
  const list = [acme, globex, initech]

  it('keeps everything when no status or search is set', () => {
    expect(queryApplications(list, all)).toHaveLength(3)
  })

  it('filters by status', () => {
    expect(companies(queryApplications(list, { ...all, status: 'Interview' }))).toEqual(['Initech', 'Globex'])
  })

  it('searches company and role, ignoring case and surrounding spaces', () => {
    expect(companies(queryApplications(list, { ...all, search: '  GLOBEX ' }))).toEqual(['Globex'])
    expect(companies(queryApplications(list, { ...all, search: 'engineer' }))).toEqual(['Acme', 'Globex'])
  })

  it('combines status and search', () => {
    expect(companies(queryApplications(list, { ...all, status: 'Interview', search: 'design' }))).toEqual(['Initech'])
  })

  it('sorts by date applied, newest or oldest first', () => {
    expect(companies(queryApplications(list, { ...all, sort: 'Newest applied' }))).toEqual(['Acme', 'Initech', 'Globex'])
    expect(companies(queryApplications(list, { ...all, sort: 'Oldest applied' }))).toEqual(['Globex', 'Initech', 'Acme'])
  })

  it('sorts by interview date with blanks last in both directions', () => {
    expect(companies(queryApplications(list, { ...all, sort: 'Interview soonest' }))).toEqual(['Initech', 'Globex', 'Acme'])
    expect(companies(queryApplications(list, { ...all, sort: 'Interview latest' }))).toEqual(['Globex', 'Initech', 'Acme'])
  })

  it('does not reorder or change the list it was given', () => {
    const input = [...list]
    queryApplications(input, { ...all, sort: 'Oldest applied' })
    expect(input).toEqual(list)
  })
})

describe('countByStatus', () => {
  it('lists every status in pipeline order, including empty ones', () => {
    const counts = countByStatus([make({ status: 'Interview' }), make({ status: 'Interview' }), make({ status: 'Rejected' })])
    expect(counts).toEqual([
      ['Applied', 0],
      ['Phone Screen', 0],
      ['Interview', 2],
      ['Offer', 0],
      ['Rejected', 1],
    ])
  })
})
