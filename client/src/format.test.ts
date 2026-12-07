import { describe, expect, it } from 'vitest'
import { formatDate } from './format'

describe('formatDate', () => {
  it('shows the calendar day it was given, not a day earlier', () => {
    // Built from local parts, so the expectation doesn't depend on locale.
    expect(formatDate('2026-12-03')).toBe(new Date(2026, 11, 3).toLocaleDateString())
  })

  it('shows a dash when there is no date', () => {
    expect(formatDate(null)).toBe('—')
  })
})
