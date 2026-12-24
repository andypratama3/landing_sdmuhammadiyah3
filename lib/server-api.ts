import type { ApiResponse } from '@/types'
import crypto from 'crypto'
import { getDummyData, shouldUseDummyData, logDummyDataUsage } from '@/lib/dummy-data'
import { API_BASE_URL } from '@/lib/api-config'

/**
 * Tag global untuk semua data publik landing. Backend mengirim on-demand
 * revalidation (POST /api/revalidate) setiap data berubah.
 */
export const LANDING_TAG = 'landing'

const TOKEN_TTL_MS = 50 * 60 * 1000
const BACKOFF_MS = 30_000

let cachedSystemToken: string | null = null
let tokenExpiresAt = 0
let backoffUntil = 0
/** Satu permintaan token aktif — mencegah stampede saat cold start. */
let inflightToken: Promise<string | null> | null = null

type FetchInit = NonNullable<Parameters<typeof fetch>[1]>

async function requestSystemToken(): Promise<string | null> {
  const secretHex = process.env.API_SECRET_KEY
  if (!secretHex) return null

  try {
    const timestamp = Math.floor(Date.now() / 1000).toString()
    const nonce = crypto.randomUUID()
    const stringToSign = `${timestamp}.${nonce}`
    const secretKey = Buffer.from(secretHex, 'hex')
    const signature = crypto.createHmac('sha256', secretKey).update(stringToSign).digest('hex')

    const res = await fetch(`${API_BASE_URL}/auth/token`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-TIMESTAMP': timestamp,
        'X-NONCE': nonce,
        'X-SIGNATURE': signature,
        'User-Agent': 'NextJS-SSR-Internal/1.0',
      },
      // Tanpa cache: 'no-store' — opsi itu membuat setiap route menjadi dinamis
      // dan merusak ISR. Token sudah di-cache di memori (TOKEN_TTL_MS).
    })

    if (!res.ok) throw new Error(`Token API Failed: ${res.status}`)

    const body = (await res.json().catch(() => null)) as {
      data?: { access_token?: string }
      access_token?: string
    } | null
    let authToken = body?.data?.access_token ?? body?.access_token ?? null

    if (!authToken) {
      for (const cookie of res.headers.getSetCookie() ?? []) {
        if (cookie.startsWith('access_token=')) {
          authToken = cookie.split(';')[0].split('=')[1] ?? null
          break
        }
      }
    }

    if (!authToken) throw new Error('Token response missing access_token')

    cachedSystemToken = authToken
    tokenExpiresAt = Date.now() + TOKEN_TTL_MS
    return authToken
  } catch (error) {
    console.error('[server-api] Gagal mengambil system token:', error instanceof Error ? error.message : error)
    cachedSystemToken = null
    tokenExpiresAt = 0
    backoffUntil = Date.now() + BACKOFF_MS
    return null
  }
}

export async function getSystemAuthToken(forceRefresh = false): Promise<string | null> {
  if (!process.env.API_SECRET_KEY) return null

  if (forceRefresh) {
    cachedSystemToken = null
    tokenExpiresAt = 0
    backoffUntil = 0
  }

  if (Date.now() < backoffUntil) return null

  if (cachedSystemToken && Date.now() < tokenExpiresAt) {
    return cachedSystemToken
  }

  if (!inflightToken) {
    inflightToken = requestSystemToken().finally(() => {
      inflightToken = null
    })
  }
  return inflightToken
}

/**
 * Fetch data API v2 dengan Bearer token. Bila token di memori ternyata sudah
 * ditolak backend, ulangi sekali dengan token baru.
 */
export async function authenticatedFetch(endpoint: string, init: FetchInit = {}): Promise<Response> {
  const url = `${API_BASE_URL}${endpoint}`

  const withToken = (token: string | null): FetchInit => {
    const headers = new Headers(init.headers)
    if (!headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json')
    }
    if (token) {
      headers.set('Authorization', `Bearer ${token}`)
    }
    return { ...init, headers }
  }

  let token = await getSystemAuthToken()
  let res = await fetch(url, withToken(token))

  if (res.status === 401) {
    token = await getSystemAuthToken(true)
    if (token) {
      res = await fetch(url, withToken(token))
    }
  }

  return res
}

export async function serverGetPublic<T>(
  endpoint: string,
  options?: { revalidate?: number }
): Promise<ApiResponse<T>> {
  // 🎭 Dummy data hanya di development
  if (shouldUseDummyData()) {
    const dummyData = getDummyData<ApiResponse<T>>(endpoint)
    if (dummyData) {
      logDummyDataUsage(endpoint)
      return dummyData
    }
  }

  try {
    const res = await authenticatedFetch(endpoint, {
      next: {
        revalidate: options?.revalidate ?? 3600,
        tags: [LANDING_TAG],
      },
    })

    if (!res.ok) {
      return { success: false, data: [] as T, message: 'Server communication error' }
    }

    return (await res.json()) as ApiResponse<T>
  } catch {
    return { success: false, data: [] as T, message: 'Server unavailable' }
  }
}
