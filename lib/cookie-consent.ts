'use client'

import { useSyncExternalStore } from 'react'

/**
 * Pilihan cookie pengguna. Satu sumber kebenaran untuk banner, tombol
 * pengaturan, dan seluruh script analytics (GA4, GTM, Clarity, visitor counter).
 *
 * - 'accepted' : analytics boleh aktif
 * - 'declined' : analytics dimatikan
 * - null       : belum memilih (banner tampil)
 */
export type ConsentValue = 'accepted' | 'declined' | null

export const CONSENT_STORAGE_KEY = 'sdmuh3-cookie-consent'
const CONSENT_EVENT = 'sdmuh3-consent-change'

export function getConsent(): ConsentValue {
  try {
    const value = window.localStorage.getItem(CONSENT_STORAGE_KEY)
    return value === 'accepted' || value === 'declined' ? value : null
  } catch {
    // localStorage bisa diblokir (mode privat / kebijakan browser)
    return null
  }
}

export function setConsent(value: Exclude<ConsentValue, null>): void {
  try {
    window.localStorage.setItem(CONSENT_STORAGE_KEY, value)
  } catch {
    // Pilihan tidak bisa disimpan; tetap beri sinyal agar UI konsisten di sesi ini
  }
  window.dispatchEvent(new Event(CONSENT_EVENT))
}

/** Hapus pilihan sehingga banner tampil lagi. */
export function resetConsent(): void {
  try {
    window.localStorage.removeItem(CONSENT_STORAGE_KEY)
  } catch {
    // abaikan
  }
  window.dispatchEvent(new Event(CONSENT_EVENT))
}

function subscribe(onChange: () => void): () => void {
  window.addEventListener(CONSENT_EVENT, onChange)
  window.addEventListener('storage', onChange)
  return () => {
    window.removeEventListener(CONSENT_EVENT, onChange)
    window.removeEventListener('storage', onChange)
  }
}

/** Pilihan cookie yang reaktif. Di server dan saat hydration: null. */
export function useConsent(): ConsentValue {
  return useSyncExternalStore(subscribe, getConsent, () => null)
}
