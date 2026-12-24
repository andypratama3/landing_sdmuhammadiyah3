"use client"

import { useCallback, useEffect, useRef, useState } from 'react'
import { AnimatePresence } from 'framer-motion'
import SplashScreen from './SplashScreen'
import { SPLASH_STORAGE_KEY, pickSplashMode, type SplashMode } from './config'

/**
 * Gate splash: overlay fixed di atas homepage yang sudah dirender.
 * - Tampil sekali per sesi browser (sessionStorage).
 * - Tidak merender apa pun di server (tidak ada CLS, tidak ada markup tambahan).
 * - Scroll dikunci selama splash; dibuka lagi saat ditutup.
 * - Ditutup oleh timer, tombol Lewati, atau tombol Escape.
 */
export default function SplashGate() {
  const [open, setOpen] = useState(false)
  const [mode, setMode] = useState<SplashMode>('full')
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const close = useCallback(() => {
    if (timer.current) clearTimeout(timer.current)
    timer.current = null
    setOpen(false)
    try {
      sessionStorage.setItem(SPLASH_STORAGE_KEY, '1')
    } catch {
      // sessionStorage bisa diblokir (mode privat); splash tetap berjalan normal.
    }
  }, [])

  // Mulai: cek sessionStorage, pilih mode, jadwalkan penutupan.
  useEffect(() => {
    let seen = false
    try {
      seen = sessionStorage.getItem(SPLASH_STORAGE_KEY) === '1'
    } catch {
      seen = false
    }
    if (seen) return

    const picked = pickSplashMode()
    // Sinkronisasi sekali saat mount dengan kondisi browser (sessionStorage,
    // matchMedia, koneksi) yang hanya tersedia di client.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMode(picked.mode)
    setOpen(true)
    timer.current = setTimeout(close, picked.duration)

    return () => {
      if (timer.current) clearTimeout(timer.current)
      timer.current = null
    }
  }, [close])

  // Kunci scroll dan tutup dengan Escape selama splash terbuka.
  useEffect(() => {
    if (!open) return
    const html = document.documentElement
    const prevOverflow = html.style.overflow
    html.style.overflow = 'hidden'

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close()
    }
    window.addEventListener('keydown', onKey)

    return () => {
      html.style.overflow = prevOverflow
      window.removeEventListener('keydown', onKey)
    }
  }, [open, close])

  return (
    <AnimatePresence>
      {open && <SplashScreen key="sd3-splash" mode={mode} onSkip={close} />}
    </AnimatePresence>
  )
}
