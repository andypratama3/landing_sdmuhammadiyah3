'use client'

import { useSyncExternalStore } from 'react'

/**
 * Nilai media query yang reaktif tanpa setState di effect.
 * Di server dan saat hydration selalu `false` (aman: fitur opsional dimatikan dulu).
 */
export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const mql = window.matchMedia(query)
      mql.addEventListener('change', onChange)
      return () => mql.removeEventListener('change', onChange)
    },
    () => window.matchMedia(query).matches,
    () => false,
  )
}
