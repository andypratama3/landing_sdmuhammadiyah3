import { NextRequest, NextResponse } from 'next/server'
import crypto from 'crypto'

/**
 * In-memory cache untuk token generation attempts
 * Prevents hammering backend dengan retry spam
 */
class TokenRetryCache {
  private static lastAttempt: number = 0
  private static minRetryInterval: number = 5 * 60 * 1000 // 5 menit
  private static isBackendDown: boolean = false

  static shouldAttempt(): boolean {
    const now = Date.now()
    const timeSinceLastAttempt = now - this.lastAttempt

    // Jika backend down, wait 5 menit sebelum retry
    if (this.isBackendDown && timeSinceLastAttempt < this.minRetryInterval) {
      return false
    }

    this.lastAttempt = now
    return true
  }

  static markBackendDown(): void {
    this.isBackendDown = true
    this.lastAttempt = Date.now()
    console.warn('⚠️ Backend marked as down, will retry in 5 minutes')
  }

  static markBackendUp(): void {
    this.isBackendDown = false
    // Tidak log saat sukses: request ini dipanggil tiap sesi, akan jadi noise
  }

  static getTimeUntilNextRetry(): number {
    if (!this.isBackendDown) return 0
    const elapsed = Date.now() - this.lastAttempt
    return Math.max(0, this.minRetryInterval - elapsed)
  }
}

/**
 * POST /api/token
 * Generates/refreshes authentication token from backend
 * Handles HMAC signature validation and cookie management
 * With smart retry logic to prevent backend hammering
 */
export async function POST(req: NextRequest) {
  try {
    // ============================================
    // 0️⃣ CHECK RETRY COOLDOWN (Rate Limiting)
    // ============================================
    if (!TokenRetryCache.shouldAttempt()) {
      const retryAfter = TokenRetryCache.getTimeUntilNextRetry()
      return NextResponse.json(
        {
          success: false,
          message: 'Too many token generation attempts. Please try again later.',
          error: 'RATE_LIMIT_EXCEEDED',
          retryAfter: Math.ceil(retryAfter / 1000),
        },
        {
          status: 429,
          headers: {
            'Retry-After': Math.ceil(retryAfter / 1000).toString(),
          },
        }
      )
    }

    // ============================================
    // 1️⃣ GENERATE SIGNATURE
    // ============================================
    const timestamp = Math.floor(Date.now() / 1000).toString()
    const nonce = crypto.randomUUID()
    const stringToSign = `${timestamp}.${nonce}`

    // Get secret from environment
    const secretHex = process.env.API_SECRET_KEY
    if (!secretHex) {
      console.error('❌ API_SECRET_KEY not configured in environment')
      return NextResponse.json(
        { 
          success: false, 
          message: 'Server configuration error' 
        },
        { status: 500 }
      )
    }

    // Buffer.from(hex) diam-diam memotong input tidak valid → validasi format dulu
    if (!/^(?:[0-9a-fA-F]{2})+$/.test(secretHex)) {
      console.error('❌ API_SECRET_KEY bukan string hex genap yang valid')
      return NextResponse.json(
        {
          success: false,
          message: 'Invalid API_SECRET_KEY format (must be hex)',
          error: 'INVALID_SECRET_FORMAT',
        },
        { status: 500 }
      )
    }

    const secretKey = Buffer.from(secretHex, 'hex')
    const signature = crypto
      .createHmac('sha256', secretKey)
      .update(stringToSign)
      .digest('hex')

    // ============================================
    // 2️⃣ CALL BACKEND API
    // ============================================
    const apiUrl = process.env.NEXT_PUBLIC_API_URL
    if (!apiUrl) {
      console.error('❌ NEXT_PUBLIC_API_URL not configured')
      return NextResponse.json(
        { 
          success: false, 
          message: 'Server configuration error' 
        },
        { status: 500 }
      )
    }

    let backendResponse: Response
    const isNetworkError = false

    try {
      backendResponse = await fetch(
        `${apiUrl}/auth/token`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-TIMESTAMP': timestamp,
            'X-NONCE': nonce,
            'X-SIGNATURE': signature,
            'User-Agent': 'NextJS-Client/1.0',
          },
          cache: 'no-store',
          signal: AbortSignal.timeout(30000), // 30 second timeout
        }
      )
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Unknown network error'
      console.error('❌ Network error calling backend:', errorMessage)

      return NextResponse.json(
        { 
          success: false, 
          message: `Network error calling backend: ${errorMessage}`,
          error: 'BACKEND_UNAVAILABLE',
        },
        { status: 503 }
      )
    }

    // ============================================
    // 3️⃣ HANDLE RESPONSE
    // ============================================
    if (!backendResponse.ok) {
      console.error(`❌ Backend error: ${backendResponse.status}`)
      // 5xx = backend bermasalah → aktifkan cooldown agar tidak di-hammer
      if (backendResponse.status >= 500) {
        TokenRetryCache.markBackendDown()
      }

      // Detail backend tidak dikirim ke klien (bisa membocorkan info internal)
      return NextResponse.json(
        {
          success: false,
          message: `Authentication failed: ${backendResponse.status}`,
          error: 'BACKEND_ERROR',
        },
        { status: 503 }
      )
    }

    // ============================================
    // 4️⃣ SUCCESS - MARK BACKEND AS UP
    // ============================================
    TokenRetryCache.markBackendUp()

    // Parse response
    const responseText = await backendResponse.text()
    let backendData: { success?: boolean; message?: string; data?: Record<string, unknown>; access_token?: string; refresh_token?: string; expires_in?: number } = {}
    try {
      backendData = JSON.parse(responseText)
    } catch {
      backendData = { success: true, message: responseText }
    }

    // ============================================
    // 5️⃣ CREATE RESPONSE WITH COOKIES
    // ============================================
    const tokenData = (backendData?.data ?? backendData) as Record<string, unknown>
    const accessToken = tokenData?.access_token ?? backendData?.access_token
    const refreshToken = tokenData?.refresh_token ?? backendData?.refresh_token
    const expiresIn = Number(tokenData?.expires_in) || 3600

    // Cookie domain harus meng-cover BUKAN hanya landing host, tapi juga
    // subdomain API (app.sdmuhammadiyah3smd.com). Jika tanpa Domain, cookie
    // jadi host-only → tidak terkirim ke app. → semua request ter-auth 401.
    const host = req.headers.get('host') || ''
    const isLocalhost = host.includes('localhost') || host.includes('127.0.0.1')
    const cookieDomain = process.env.LANDING_COOKIE_DOMAIN || '.sdmuhammadiyah3smd.com'

    const response = NextResponse.json(
      { 
        success: true,
        message: 'Token generated successfully',
        // Security: Tokens are now only in HttpOnly cookies, not in response body
        // access_token: accessToken,
        // refresh_token: refreshToken,
        expires_in: expiresIn,
      },
      { 
        status: 200,
        headers: {
          'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
          'Pragma': 'no-cache',
        },
      }
    )

    // Explicitly set cookie via Next.js response cookies — HttpOnly melindungi
    // token dari XSS. Domain diperluas ke subdomain API (bukan host-only).
    if (accessToken && typeof accessToken === 'string') {
      response.cookies.set('access_token', accessToken, {
        path: '/',
        httpOnly: true,
        maxAge: expiresIn,
        sameSite: 'lax', // same-site (keduanya *.sdmuhammadiyah3smd.com): tidak perlu 'none'
        secure: !isLocalhost,
        ...(isLocalhost ? {} : { domain: cookieDomain }),
      })
    }
    if (refreshToken && typeof refreshToken === 'string') {
      response.cookies.set('refresh_token', refreshToken, {
        path: '/',
        httpOnly: true,
        maxAge: expiresIn * 12,
        sameSite: 'lax', // same-site (keduanya *.sdmuhammadiyah3smd.com): tidak perlu 'none'
        secure: !isLocalhost,
        ...(isLocalhost ? {} : { domain: cookieDomain }),
      })
    }

    return response

  } catch (err: unknown) {
    const errorMessage = err instanceof Error ? err.message : 'Unknown error'
    const errorCode = err instanceof Error && 'code' in err ? (err as Error & { code: string }).code : 'UNKNOWN_ERROR'
    console.error('❌ Token Generation Error:', errorMessage)

    // Mark backend as down
    TokenRetryCache.markBackendDown()

    // retryAfter dalam DETIK (konsisten dengan header Retry-After & jalur 429)
    const retryAfterSec = 5 * 60
    return NextResponse.json(
      {
        success: false,
        message: 'Internal server error',
        error: errorCode,
        retryAfter: retryAfterSec,
      },
      { status: 503, headers: { 'Retry-After': retryAfterSec.toString() } }
    )
  }
}

/**
 * GET /api/token
 * Check if user has valid token/session
 */
export async function GET(req: NextRequest) {
  const token = req.cookies.get('access_token')?.value
  const noStore = { 'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0' }

  if (!token) {
    return NextResponse.json(
      { success: false, message: 'No valid session', authenticated: false },
      { status: 401, headers: noStore }
    )
  }

  // Cookie saja tidak cukup: verifikasi isinya ke backend.
  const apiUrl = process.env.NEXT_PUBLIC_API_URL
  if (!apiUrl) {
    return NextResponse.json(
      { success: false, message: 'Session check unavailable', authenticated: false },
      { status: 503, headers: noStore }
    )
  }

  try {
    const backendRes = await fetch(`${apiUrl}/auth/validate`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
      cache: 'no-store',
      signal: AbortSignal.timeout(5000),
    })

    if (backendRes.ok) {
      return NextResponse.json(
        { success: true, message: 'Valid session found', authenticated: true },
        { status: 200, headers: noStore }
      )
    }

    if (backendRes.status === 401) {
      // Token ditolak backend: hapus cookie agar tidak dipakai lagi.
      const response = NextResponse.json(
        { success: false, message: 'Session expired', authenticated: false },
        { status: 401, headers: noStore }
      )
      response.cookies.delete('access_token')
      response.cookies.delete('refresh_token')
      return response
    }

    return NextResponse.json(
      { success: false, message: 'Session check failed', authenticated: false },
      { status: 503, headers: noStore }
    )
  } catch {
    return NextResponse.json(
      { success: false, message: 'Session check failed', authenticated: false },
      { status: 503, headers: noStore }
    )
  }
}
