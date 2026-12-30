import { describe, expect, it } from 'vitest'
import { paginate, toSkipCount, totalPages } from './pagination'

describe('pagination helpers', () => {
  it('converts a 1-based page to a server skipCount', () => {
    expect(toSkipCount(1, 10)).toBe(0)
    expect(toSkipCount(2, 10)).toBe(10)
    expect(toSkipCount(3, 25)).toBe(50)
  })

  it('clamps invalid page and pageSize values', () => {
    expect(toSkipCount(0, 10)).toBe(0)
    expect(toSkipCount(-2, -8)).toBe(0)
    expect(toSkipCount(Number.NaN, 0)).toBe(0)
    expect(toSkipCount(2, 0)).toBe(1)
  })

  it('slices items for the requested page', () => {
    const items = Array.from({ length: 12 }, (_, index) => index + 1)
    expect(paginate(items, 1, 5)).toEqual([1, 2, 3, 4, 5])
    expect(paginate(items, 3, 5)).toEqual([11, 12])
    expect(paginate(items, 9, 5)).toEqual([])
  })

  it('computes a minimum of one page for empty data', () => {
    expect(totalPages(0, 5)).toBe(1)
    expect(totalPages(11, 5)).toBe(3)
    expect(totalPages(10, 5)).toBe(2)
  })
})
