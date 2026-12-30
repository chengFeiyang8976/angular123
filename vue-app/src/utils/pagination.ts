export function toSkipCount(page: number, pageSize: number): number {
  const safePage = Number.isFinite(page) ? Math.max(1, Math.floor(page)) : 1
  const safePageSize = Number.isFinite(pageSize) ? Math.max(1, Math.floor(pageSize)) : 10
  return (safePage - 1) * safePageSize
}

export function paginate<T>(items: readonly T[], page: number, pageSize: number): T[] {
  const safePageSize = Number.isFinite(pageSize) ? Math.max(1, Math.floor(pageSize)) : 10
  const start = toSkipCount(page, safePageSize)
  return items.slice(start, start + safePageSize)
}

export function totalPages(total: number, pageSize: number): number {
  const safePageSize = Number.isFinite(pageSize) ? Math.max(1, Math.floor(pageSize)) : 10
  return Math.max(1, Math.ceil(Math.max(0, total) / safePageSize))
}
