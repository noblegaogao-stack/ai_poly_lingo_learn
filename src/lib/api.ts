export type ApiError = { code: string; message?: string }

export type ApiResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: ApiError }

export async function apiFetch<T>(
  input: RequestInfo | URL,
  init?: RequestInit,
): Promise<T> {
  const res = await fetch(input, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  })

  const json = (await res.json()) as ApiResult<T>
  if (json.ok === false) {
    const err = new Error(json.error.code)
    ;(err as Error & { code?: string }).code = json.error.code
    throw err
  }
  return json.data
}
