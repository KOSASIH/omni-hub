export interface SafeFetchResult<T> {
  ok: boolean
  status: number
  data: T | null
  error?: string
}

export async function safeFetchJson<T>(
  input: RequestInfo | URL,
  init?: RequestInit
): Promise<SafeFetchResult<T>> {
  try {
    const res = await fetch(input, init)
    const contentType = (res.headers.get('content-type') || '').toLowerCase()
    const rawText = await res.text()
    const trimmed = rawText.trim().toLowerCase()

    if (
      !rawText ||
      trimmed.startsWith('<!doctype') ||
      trimmed.startsWith('<html') ||
      trimmed.startsWith('<') ||
      (contentType && !contentType.includes('application/json') && !contentType.includes('+json'))
    ) {
      return {
        ok: false,
        status: res.status,
        data: null,
        error: 'Service temporarily unavailable. Please try again.',
      }
    }

    const parsed = JSON.parse(rawText) as T & { error?: string }
    if (!res.ok) {
      return {
        ok: false,
        status: res.status,
        data: parsed,
        error: parsed?.error || `Request failed (${res.status})`,
      }
    }

    return { ok: true, status: res.status, data: parsed }
  } catch {
    return {
      ok: false,
      status: 0,
      data: null,
      error: 'Unable to reach server. Please try again shortly.',
    }
  }
}
