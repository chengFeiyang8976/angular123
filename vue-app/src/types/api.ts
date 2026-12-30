export interface AbpAjaxResponse<T> {
  result?: T
  success?: boolean
  error?: {
    code?: number
    message?: string
    details?: string
  }
  targetUrl?: string
  unauthenticatedRequest?: boolean
}

export interface PagedResult<T> {
  totalCount: number
  items: T[]
}

export interface FileDto {
  fileName: string
  fileType: string
  fileToken: string
}
