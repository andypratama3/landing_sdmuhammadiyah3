'use client'

import { resetConsent } from '@/lib/cookie-consent'

/** Membuka kembali banner cookie agar pengguna bisa mengubah pilihannya. */
export default function CookieSettingsButton() {
  return (
    <button
      type="button"
      onClick={() => resetConsent()}
      className="transition-colors dark:hover:text-white hover:text-gray-900 uppercase"
    >
      Pengaturan Cookie
    </button>
  )
}
