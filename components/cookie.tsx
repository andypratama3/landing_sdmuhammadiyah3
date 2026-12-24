"use client"

import { useEffect, useState } from 'react'
import { Cookie } from 'lucide-react'
import { setConsent, useConsent } from '@/lib/cookie-consent'

const SHOW_DELAY_MS = 1000

/**
 * Banner persetujuan cookie. Tampil hanya jika pengguna belum memilih.
 * Pilihannya disimpan di lib/cookie-consent dan dibaca oleh semua script analytics.
 */
export default function CookieConsent() {
  const consent = useConsent()
  const [delayPassed, setDelayPassed] = useState(false)
  const [isVisible, setIsVisible] = useState(false)
  const showBanner = consent === null

  // Tampilkan setelah jeda singkat agar tidak mengganggu render awal
  useEffect(() => {
    if (!showBanner) return
    const timer = window.setTimeout(() => setDelayPassed(true), SHOW_DELAY_MS)
    return () => window.clearTimeout(timer)
  }, [showBanner])

  // Animasi masuk setelah elemen ter-mount
  useEffect(() => {
    if (!showBanner || !delayPassed) return
    const timer = window.setTimeout(() => setIsVisible(true), 100)
    return () => window.clearTimeout(timer)
  }, [showBanner, delayPassed])

  if (!showBanner || !delayPassed) return null

  const choose = (value: 'accepted' | 'declined') => {
    setIsVisible(false)
    setConsent(value)
  }

  return (
    <div
      role="dialog"
      aria-labelledby="cookie-consent-title"
      aria-describedby="cookie-consent-desc"
      className={`fixed inset-x-0 bottom-0 z-50 transition-all duration-300 ${
        isVisible ? 'translate-y-0 opacity-100' : 'translate-y-full opacity-0'
      }`}
    >
      <div className="border-t-4 border-emerald-500 dark:border-emerald-600 shadow-2xl bg-gradient-to-r from-green-50 to-emerald-50 dark:from-gray-900 dark:to-gray-950">
        <div className="container px-4 py-6 mx-auto sm:px-6 lg:px-8">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
            <div className="flex items-start flex-1 gap-4">
              <div className="flex items-center justify-center flex-shrink-0 w-12 h-12 bg-emerald-600 dark:bg-emerald-700 rounded-full shadow-md">
                <Cookie className="w-6 h-6 text-white" aria-hidden="true" />
              </div>

              <div className="flex-1">
                <h3 id="cookie-consent-title" className="mb-1 text-lg font-semibold text-gray-900 dark:text-white font-outfit">
                  Kami Menggunakan Cookie
                </h3>
                <p id="cookie-consent-desc" className="text-sm leading-relaxed text-gray-600 dark:text-gray-300 font-quicksand">
                  Website ini menggunakan cookie fungsional untuk menjalankan layanan dasar. Dengan izin Anda,
                  kami juga menggunakan cookie analitik untuk memahami cara pengunjung memakai website.
                  Pilihan &quot;Tolak&quot; tetap menjaga layanan berjalan, tanpa analitik.
                </p>
                <p className="mt-2 text-sm leading-relaxed text-gray-600 dark:text-gray-300 font-quicksand">
                  Detail selengkapnya ada di{' '}
                  <a
                    href="/privacy-policy"
                    className="font-semibold text-emerald-600 dark:text-emerald-400 underline hover:text-emerald-700"
                  >
                    Kebijakan Privasi
                  </a>
                  .
                </p>
              </div>
            </div>

            <div className="flex items-center w-full gap-3 sm:w-auto">
              <button
                type="button"
                onClick={() => choose('declined')}
                className="flex-1 sm:flex-none px-6 py-3 min-h-[44px] text-sm font-medium text-gray-700 dark:text-gray-200 bg-white dark:bg-gray-800 border-2 border-gray-300 dark:border-gray-700 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors duration-200"
              >
                Tolak
              </button>
              <button
                type="button"
                onClick={() => choose('accepted')}
                className="flex-1 sm:flex-none px-6 py-3 min-h-[44px] text-sm font-medium text-white bg-emerald-600 dark:bg-emerald-500 rounded-xl hover:bg-emerald-700 dark:hover:bg-emerald-600 transition-all duration-200 shadow-lg hover:shadow-xl"
              >
                Terima Semua
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
