"use client"

import { useEffect, useRef } from 'react'
import { SPLASH_COLORS } from './config'

interface Particle {
  x: number
  y: number
  r: number
  vy: number
  vx: number
  phase: number
  color: string
}

const PALETTE = [SPLASH_COLORS.accent, SPLASH_COLORS.glow, SPLASH_COLORS.gold, SPLASH_COLORS.cream, '#ffffff']

/**
 * Partikel cahaya di Canvas 2D. Ringan: jumlah dibatasi, DPR dibatasi 2,
 * berhenti menggambar saat tab tidak terlihat, dan semua listener/RAF
 * dibersihkan saat unmount.
 */
export default function ParticleField({ count = 40 }: { count?: number }) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    let width = 0
    let height = 0
    let particles: Particle[] = []
    let raf = 0
    let last = performance.now()

    const make = (): Particle => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 1 + Math.random() * 2.2,
      vy: 8 + Math.random() * 14, // px per detik, naik ke atas
      vx: (Math.random() - 0.5) * 6,
      phase: Math.random() * Math.PI * 2,
      color: PALETTE[Math.floor(Math.random() * PALETTE.length)],
    })

    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      width = rect.width
      height = rect.height
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      particles = Array.from({ length: count }, make)
    }

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame)
      if (document.hidden) {
        last = now
        return
      }
      const dt = Math.min((now - last) / 1000, 0.05)
      last = now
      ctx.clearRect(0, 0, width, height)

      for (const p of particles) {
        p.y -= p.vy * dt
        p.x += p.vx * dt
        if (p.y < -10) {
          p.y = height + 10
          p.x = Math.random() * width
        }
        const alpha = 0.3 + 0.5 * (0.5 + 0.5 * Math.sin(now * 0.002 + p.phase))
        ctx.globalAlpha = alpha
        ctx.fillStyle = p.color
        ctx.beginPath()
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.globalAlpha = 1
    }

    resize()
    window.addEventListener('resize', resize)
    raf = requestAnimationFrame(frame)

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
    }
  }, [count])

  return <canvas ref={ref} aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full" />
}
