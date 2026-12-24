/**
 * Konfigurasi splash screen. Semua durasi dalam milidetik.
 * Ubah angka di sini untuk men-tweak timing tanpa menyentuh komponen.
 */
export const SPLASH_TIMINGS = {
  /** Durasi penuh (mode "full"): scene 1–4 sampai overlay ditutup. */
  full: 7300,
  /** Mode sederhana untuk koneksi lambat (logo + nama + tagline). */
  simple: 1800,
  /** Mode untuk prefers-reduced-motion: tampil singkat, tanpa gerak. */
  reduced: 1000,
  /** Durasi fade-out overlay saat menutup. */
  fadeOut: 600,
  /** Awal setiap scene (ms dari mount). */
  scene: {
    awaken: 0,
    world: 2000,
    identity: 4000,
    sweep: 5600,
  },
} as const

/** Kunci sessionStorage: splash tampil sekali per sesi browser. */
export const SPLASH_STORAGE_KEY = 'sd3-splash-seen'

export const SPLASH_COLORS = {
  base: '#1a4d2e',
  deep: '#0f2a1d',
  accent: '#20AD57',
  glow: '#5CE70B',
  gold: '#E8A33D',
  cream: '#F4C873',
} as const

export const SPLASH_TEXT = {
  nameLine1: 'SD MUHAMMADIYAH 3',
  nameLine2: 'SAMARINDA',
  tagline: 'Sekolah Kreatif Islam Terbaik di Samarinda',
  skip: 'Lewati',
  label: 'Memuat SD Muhammadiyah 3 Samarinda',
} as const

/** Kurva easing yang halus (tanpa bounce). */
export const SPLASH_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1]

export type SplashMode = 'full' | 'simple'

/**
 * Pilih mode dari preferensi pengguna dan kondisi jaringan.
 * - prefers-reduced-motion → simple (durasi reduced)
 * - koneksi lambat / data saver → simple (durasi simple)
 * - lainnya → full
 */
export function pickSplashMode(): { mode: SplashMode; duration: number } {
  if (typeof window === 'undefined') return { mode: 'full', duration: SPLASH_TIMINGS.full }

  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
    return { mode: 'simple', duration: SPLASH_TIMINGS.reduced }
  }

  const conn = (navigator as Navigator & {
    connection?: { saveData?: boolean; effectiveType?: string }
  }).connection

  if (conn?.saveData || conn?.effectiveType === 'slow-2g' || conn?.effectiveType === '2g') {
    return { mode: 'simple', duration: SPLASH_TIMINGS.simple }
  }

  return { mode: 'full', duration: SPLASH_TIMINGS.full }
}
