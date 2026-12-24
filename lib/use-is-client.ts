'use client'

import { useSyncExternalStore } from 'react'

const noopSubscribe = (): (() => void) => () => {}

/**
 * false di server dan saat hydration, true setelah berjalan di browser.
 * Dipakai untuk menunda render yang hanya valid di client (tanpa setState di effect).
 */
export function useIsClient(): boolean {
  return useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  )
}
