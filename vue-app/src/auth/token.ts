const ACCESS_TOKEN_KEY = 'indoor-lbs.access-token'

export function getAccessToken(): string {
  try {
    return sessionStorage.getItem(ACCESS_TOKEN_KEY) ?? ''
  } catch {
    return ''
  }
}

export function setAccessToken(token: string): void {
  try {
    if (token) sessionStorage.setItem(ACCESS_TOKEN_KEY, token)
    else sessionStorage.removeItem(ACCESS_TOKEN_KEY)
  } catch {
    // Private mode/storage failures should not crash the auth flow.
  }
}

export function clearAccessToken(): void {
  setAccessToken('')
}
