/**
 * Satu sumber kebenaran untuk base URL API v2 (server & client).
 * Env kosong (string '') juga jatuh ke default — itu sebabnya memakai `||`, bukan `??`.
 */
export const API_BASE_URL: string =
  process.env.NEXT_PUBLIC_API_URL || 'https://app.sdmuhammadiyah3smd.com/api/v2'

/** Tanda backend lokal: di browser request diarahkan lewat rewrite /api-proxy. */
export const LOCAL_API_HOSTS = ['localhost:8000', '127.0.0.1:8000'] as const
