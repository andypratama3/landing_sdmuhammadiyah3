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
    console.log('✅ Backend is up')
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

    // Convert hex to buffer
    let secretKey: Buffer
    try {
      secretKey = Buffer.from(secretHex, 'hex')
    } catch (error) {
      console.error('❌ Failed to parse API_SECRET_KEY as hex:', error)
      return NextResponse.json(
        { 
          success: false, 
          message: 'Invalid API_SECRET_KEY format (must be hex)',
          error: 'INVALID_SECRET_FORMAT',
        },
        { status: 500 }
      )
    }

    // Create HMAC signature
    let signature: string
    try {
      signature = crypto
        .createHmac('sha256', secretKey)
        .update(stringToSign)
        .digest('hex')
    } catch (error) {
      console.error('❌ Failed to create signature:', error)
      return NextResponse.json(
        { 
          success: false, 
          message: 'Failed to create signature',
        },
        { status: 500 }
      )
    }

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
    let isNetworkError = false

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
      // Backend is responding but with error
      console.error(`❌ Backend error: ${backendResponse.status}`)
      
      const debugText = await backendResponse.text().catch(() => 'No response body')

      return NextResponse.json(
        { 
          success: false, 
          message: `Authentication failed: ${backendResponse.status} ${backendResponse.statusText}. Detail: ${debugText}`,
          error: 'BACKEND_ERROR'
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
    const tokenData = backendData?.data || backendData
    const accessToken = tokenData?.access_token || backendData?.access_token
    const refreshToken = tokenData?.refresh_token || backendData?.refresh_token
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
        sameSite: isLocalhost ? 'lax' : 'none',
        secure: !isLocalhost,
        ...(isLocalhost ? {} : { domain: cookieDomain }),
      })
    }
    if (refreshToken && typeof refreshToken === 'string') {
      response.cookies.set('refresh_token', refreshToken, {
        path: '/',
        httpOnly: true,
        maxAge: expiresIn * 12,
        sameSite: isLocalhost ? 'lax' : 'none',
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

    return NextResponse.json(
      { 
        success: false, 
        message: 'Internal server error',
        error: errorCode,
        retryAfter: 5 * 60 * 1000,
      },
      { status: 503 }
    )
  }
}

/**
 * GET /api/token
 * Check if user has valid token/session
 */
export async function GET(req: NextRequest) {
  try {
    const cookies = req.cookies.getAll()
    const hasAccessToken = cookies.some(c => c.name === 'access_token')

    if (hasAccessToken) {
      return NextResponse.json(
        { 
          success: true, 
          message: 'Valid session found',
          authenticated: true,
        },
        { status: 200 }
      )
    }

    return NextResponse.json(
      { 
        success: false, 
        message: 'No valid session',
        authenticated: false,
      },
      { status: 401 }
    )

  } catch (err: unknown) {
    const errorMessage = err instanceof Error ? err.message : 'Unknown error'
    return NextResponse.json(
      { 
        success: false, 
        message: 'Session check failed',
        error: errorMessage,
      },
      { status: 500 }
    )
  }
}