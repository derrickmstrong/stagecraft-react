import { act, renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { useStoredState } from './useStoredState'

beforeEach(() => localStorage.clear())

describe('useStoredState', () => {
  it('starts with the initial value when nothing is saved', () => {
    const { result } = renderHook(() => useStoredState('view', 'list'))
    expect(result.current[0]).toBe('list')
  })

  it('starts with the saved value when there is one', () => {
    localStorage.setItem('view', JSON.stringify('board'))
    const { result } = renderHook(() => useStoredState('view', 'list'))
    expect(result.current[0]).toBe('board')
  })

  it('saves every change, not just the first value', () => {
    const { result } = renderHook(() => useStoredState('view', 'list'))
    act(() => result.current[1]('board'))
    expect(JSON.parse(localStorage.getItem('view')!)).toBe('board')
    act(() => result.current[1]('list'))
    expect(JSON.parse(localStorage.getItem('view')!)).toBe('list')
  })

  it('keeps each key separate', () => {
    const { result } = renderHook(() => ({ a: useStoredState('a', 1), b: useStoredState('b', 2) }))
    act(() => result.current.a[1](10))
    expect(localStorage.getItem('a')).toBe('10')
    expect(localStorage.getItem('b')).toBe('2')
  })
})
