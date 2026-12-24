// lib/api.ts - FIXED VERSION
import { CacheManager } from './cache'
import type { ApiResponse, RequestOptions } from '@/types'
import { getDummyData, logDummyDataUsage, shouldUseDummyData } from './dummy-data'
import { API_BASE_URL, LOCAL_API_HOSTS } from './api-config'

/**
 * Token Ready State Manager
 * Memastikan token sudah di-generate sebelum API call
 */
class TokenReadyManager {
  private static isReady = false
  private static waitingQueue: Array<() => void> = []
  private static initPromise: Promise<void> | null = null

  /**
   * Set token sebagai ready
   */
  static markReady(): void {
    this.isReady = true
    // Process semua yang menunggu
    this.waitingQueue.forEach(resolve => resolve())
    this.waitingQueue = []
  }

  /**
   * Reset state (untuk logout)
   */
  static reset(): void {
    this.isReady = false
    this.initPromise = null
  }

  /**
   * Tunggu sampai token ready
   * Returns immediately jika sudah ready
   */
  static async waitUntilReady(timeout = 10000): Promise<boolean> {
    // Jika sudah ready, langsung return
    if (this.isReady) return true

    // Tunggu dengan timeout
    return new Promise((resolve) => {
      const timer = setTimeout(() => {
        if (process.env.NODE_ENV === 'development') {
          console.warn('⏱️ Token ready timeout')
        }
        resolve(false)
      }, timeout)

      this.waitingQueue.push(() => {
        clearTimeout(timer)
        resolve(true)
      })
    })
  }

  /**
   * Get current status
   */
  static getStatus(): boolean {
    return this.isReady
  }
}

export class ApiClient {
  private static maxRetries = 2
  private static retryDelay = 1000
  private static isInitializing = false
  
  private static readonly DEBUG = process.env.NODE_ENV === 'development'

  static getBaseUrl(): string {
    // Di browser, backend lokal diakses lewat rewrite /api-proxy (menghindari CORS)
    if (typeof window !== 'undefined' && LOCAL_API_HOSTS.some((host) => API_BASE_URL.includes(host))) {
      return '/api-proxy'
    }
    return API_BASE_URL
  }

  private static log(...args: unknown[]): void {
    if (this.DEBUG) console.log('[API]', ...args)
  }

  private static warn(...args: unknown[]): void {
    if (this.DEBUG) console.warn('[API-WARN]', ...args)
  }

  private static error(...args: unknown[]): void {
    if (this.DEBUG) console.error('[API-ERROR]', ...args)
  }

  /**
   * 🔐 Generate new token via Next.js server route
   * Token is stored in HttpOnly cookie by server — nothing to save client-side.
   */
  private static async generateNewToken(): Promise<boolean> {
    try {
      this.log('🔑 Generating token...')

      const response = await fetch(`/api/token`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
        },
        signal: AbortSignal.timeout(30000),
      })

      if (!response.ok) {
        throw new Error(`Token generation failed: ${response.status}`)
      }

      const data = await response.json()

      if (!data.success) {
        throw new Error('Invalid token response')
      }

      this.log('✅ Token generated successfully (cookie set)')
      
      // Mark token as ready — cookie is set by /api/token, no client-side token needed
      TokenReadyManager.markReady()
      
      return true

    } catch (error) {
      this.warn('❌ Token generation failed:', error)
      return false
    }
  }

  /**
   * 🚀 Initialize API Client
   * Generates a token via /api/token (sets HttpOnly cookie).
   * Only runs once per session — subsequent calls skip via TokenReadyManager.
   */
  static async initialize(): Promise<void> {
    // Already initialized this session — cookie is valid
    if (TokenReadyManager.getStatus()) {
      return
    }

    // Cegah double initialization
    if (this.isInitializing) {
      this.log('⏳ Already initializing, waiting...')
      await TokenReadyManager.waitUntilReady()
      return
    }

    this.isInitializing = true

    try {
      const success = await this.generateNewToken()
      
      if (!success) {
        this.warn('⚠️ Token generation failed, API calls may fail')
      }
    } finally {
      this.isInitializing = false
    }
  }

  /**
   * Generate cache key
   */
  private static generateCacheKey(endpoint: string, fetchOptions: { method?: string }): string {
    const method = fetchOptions.method || 'GET'
    return `api_${method}_${endpoint}`
  }

  /**
   * 🌐 Core request method
   */
  static async request<T>(
    endpoint: string,
    options: RequestOptions = {}
  ): Promise<ApiResponse<T>> {
    const {
      cache = true,
      cacheTTL = 5 * 60 * 1000,
      useCache = true,
      signal,
      ...fetchOptions
    } = options

    const cacheKey = this.generateCacheKey(endpoint, fetchOptions)
    const isGetRequest = !fetchOptions.method || fetchOptions.method === 'GET'

    // 🎭 Check for dummy data in development only
    if (shouldUseDummyData() && isGetRequest) {
      const dummyData = getDummyData<ApiResponse<T>>(endpoint)
      if (dummyData) {
        logDummyDataUsage(endpoint)
        return dummyData
      }
    }

    // 📦 Check cache untuk GET requests
    if (useCache && isGetRequest) {
      const cached = CacheManager.get<ApiResponse<T>>(cacheKey)
      if (cached) {
        this.log(`💾 Cache hit: ${endpoint}`)
        return cached
      }
    }

    // 🔐 Pastikan cookie sudah di-set sebelum request
    if (!TokenReadyManager.getStatus()) {
      await this.initialize()
    }

    let lastError: unknown = null

    for (let attempt = 0; attempt <= this.maxRetries; attempt++) {
      try {
        this.log(`🌐 Request (attempt ${attempt + 1}): ${endpoint}`)

        const response = await fetch(`${this.getBaseUrl()}${endpoint}`, {
          ...fetchOptions,
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json',
            ...fetchOptions.headers,
          },
          signal: signal || AbortSignal.timeout(30000),
        })

        // 🔥 Handle 401 — cookie expired, regenerate
        if (response.status === 401) {
          this.warn('🔐 Got 401, regenerating cookie...')
          
          TokenReadyManager.reset()
          
          const tokenGenerated = await this.generateNewToken()
          
          if (!tokenGenerated) {
            throw new Error('Failed to refresh token')
          }

          // Retry original request (hanya sekali)
          if (attempt === 0) {
            continue
          }
        }

        // Parse response
        const contentType = response.headers.get('content-type')
        let result: ApiResponse<T>

        if (contentType?.includes('application/json')) {
          result = await response.json()
        } else {
          const text = await response.text()
          result = {
            success: response.ok,
            message: response.ok ? 'Success' : text,
            data: (response.ok ? text : null) as unknown as T,
          }
        }

        // Cache GET requests yang sukses
        if (result.success && cache && isGetRequest) {
          try {
            CacheManager.set(cacheKey, result, cacheTTL)
            this.log(`💾 Cached: ${endpoint}`)
          } catch (cacheError) {
            this.warn('Failed to cache:', cacheError)
          }
        }

        return result

      } catch (error: unknown) {
        lastError = error
        const errName = error instanceof Error ? error.name : undefined
        const errMessage = error instanceof Error ? error.message : String(error)

        if (errName === 'AbortError') {
          return {
            success: false,
            message: 'Request timeout',
            errors: error,
          }
        }

        this.log(`❌ Error (attempt ${attempt + 1}): ${errMessage}`)

        // Retry dengan exponential backoff
        if (attempt < this.maxRetries) {
          await new Promise(resolve =>
            setTimeout(resolve, this.retryDelay * Math.pow(2, attempt))
          )
        }
      }
    }

    // 📦 Fallback ke stale cache
    if (useCache && isGetRequest) {
      const staleCache = CacheManager.get<ApiResponse<T>>(cacheKey)
      if (staleCache) {
        this.log(`♻️ Using stale cache: ${endpoint}`)
        return {
          ...staleCache,
          _fromCache: true,
          _stale: true,
        }
      }
    }

    return {
      success: false,
      message: lastError instanceof Error ? lastError.message : 'Network error',
      errors: lastError,
    }
  }

  static get<T>(endpoint: string, options?: RequestOptions) {
    return this.request<T>(endpoint, { ...options, method: 'GET' })
  }

  static post<T>(endpoint: string, data?: unknown, options?: RequestOptions) {
    return this.request<T>(endpoint, {
      ...options,
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  static put<T>(endpoint: string, data?: unknown, options?: RequestOptions) {
    return this.request<T>(endpoint, {
      ...options,
      method: 'PUT',
      body: JSON.stringify(data),
    })
  }

  static delete<T>(endpoint: string, options?: RequestOptions) {
    return this.request<T>(endpoint, { ...options, method: 'DELETE' })
  }

  static clearCache(): void {
    CacheManager.clear()
  }

  static logout(): void {
    TokenReadyManager.reset()
    this.clearCache()
    this.log('👋 Logged out')
  }

  /**
   * Get token ready status
   */
  static isTokenReady(): boolean {
    return TokenReadyManager.getStatus()
  }
}