"use client"

import Image from 'next/image'
import { motion } from 'framer-motion'
import { PenTool, Sparkles, Star } from 'lucide-react'
import ParticleField from './ParticleField'
import {
  SPLASH_COLORS,
  SPLASH_EASE,
  SPLASH_TEXT,
  SPLASH_TIMINGS,
  type SplashMode,
} from './config'

interface SplashScreenProps {
  mode: SplashMode
  onSkip: () => void
}

const s = (ms: number) => ms / 1000
const { scene } = SPLASH_TIMINGS

/** Fade masuk-keluar untuk satu scene: tampil dari `start` sampai `end` (ms). */
function sceneWindow(start: number, end: number) {
  const dur = s(end - start)
  return {
    initial: { opacity: 0 },
    animate: { opacity: [0, 1, 1, 0] },
    transition: { duration: dur, times: [0, 0.12, 0.88, 1], delay: s(start), ease: 'easeInOut' as const },
  }
}

/** Partikel buku: posisi akhir (px dari pusat) dan isi simbolnya. */
const SYMBOLS: Array<{ x: number; y: number; kind: 'A' | 'B' | '1' | '2' | 'star' | 'pen' | 'spark' | 'geo' }> = [
  { x: -150, y: -82, kind: 'A' },
  { x: 150, y: -96, kind: '1' },
  { x: -120, y: -150, kind: 'star' },
  { x: 128, y: -150, kind: 'geo' },
  { x: -178, y: 26, kind: 'B' },
  { x: 178, y: 34, kind: '2' },
  { x: -60, y: -190, kind: 'pen' },
  { x: 60, y: -196, kind: 'spark' },
]

function Symbol({ kind }: { kind: (typeof SYMBOLS)[number]['kind'] }) {
  const glow = { textShadow: `0 0 18px ${SPLASH_COLORS.glow}AA` }
  const base = 'font-[family-name:var(--font-baloo2)] text-3xl font-bold leading-none'
  switch (kind) {
    case 'A':
    case 'B':
      return <span className={base} style={{ ...glow, color: SPLASH_COLORS.cream }}>{kind}</span>
    case '1':
    case '2':
      return <span className={base} style={{ ...glow, color: SPLASH_COLORS.glow }}>{kind}</span>
    case 'star':
      return <Star size={34} strokeWidth={1.6} color={SPLASH_COLORS.gold} style={glow} />
    case 'pen':
      return <PenTool size={32} strokeWidth={1.6} color={SPLASH_COLORS.glow} style={glow} />
    case 'spark':
      return <Sparkles size={34} strokeWidth={1.6} color={SPLASH_COLORS.cream} style={glow} />
    case 'geo':
      return (
        <svg width="40" height="40" viewBox="0 0 40 40" aria-hidden="true" style={glow}>
          <polygon
            points="20,2 26,13 38,13 28,21 32,33 20,26 8,33 12,21 2,13 14,13"
            fill="none"
            stroke={SPLASH_COLORS.gold}
            strokeWidth="1.6"
          />
        </svg>
      )
  }
}

/** Mode sederhana: logo + nama + tagline, hanya opacity. Dipakai untuk reduced motion & koneksi lambat. */
function SimpleIdentity() {
  return (
    <motion.div
      className="flex flex-col items-center text-center"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.45, ease: 'easeOut' }}
    >
      <Image
        src="/SD3_logo1.png"
        alt="Logo SD Muhammadiyah 3 Samarinda"
        width={284}
        height={406}
        priority
        className="h-[150px] w-auto"
      />
      <p className="mt-5 text-xl font-extrabold tracking-[0.12em] text-white">{SPLASH_TEXT.nameLine1}</p>
      <p className="mt-1 text-sm font-semibold tracking-[0.5em]" style={{ color: SPLASH_COLORS.gold }}>
        {SPLASH_TEXT.nameLine2}
      </p>
      <p className="mt-4 max-w-xs text-sm text-white/80">{SPLASH_TEXT.tagline}</p>
    </motion.div>
  )
}

/** Mode penuh: empat scene cinematic sesuai storyboard. */
function FullStage() {
  const words = SPLASH_TEXT.nameLine1.split(' ')

  return (
    <>
      {/* Scene 1 — The awakening: cahaya emas dari tengah, cincin geometris, kamera zoom */}
      <motion.div className="pointer-events-none absolute inset-0" {...sceneWindow(scene.awaken, scene.world)}>
        <motion.div
          className="absolute left-1/2 top-1/2 h-[560px] w-[560px] -translate-x-1/2 -translate-y-1/2 rounded-full"
          style={{ background: `radial-gradient(circle, ${SPLASH_COLORS.gold}55 0%, transparent 62%)` }}
          initial={{ scale: 0.4, opacity: 0 }}
          animate={{ scale: [0.4, 1.1, 1], opacity: [0, 1, 0.8] }}
          transition={{ duration: 2, ease: SPLASH_EASE }}
        />
        <motion.svg
          className="absolute left-1/2 top-1/2 h-[420px] w-[420px] -translate-x-1/2 -translate-y-1/2"
          viewBox="0 0 420 420"
          aria-hidden="true"
          initial={{ rotate: 0, opacity: 0 }}
          animate={{ rotate: 90, opacity: 0.5 }}
          transition={{ rotate: { duration: 9, ease: 'linear' }, opacity: { duration: 1 } }}
        >
          <circle cx="210" cy="210" r="200" fill="none" stroke={SPLASH_COLORS.glow} strokeOpacity="0.35" strokeDasharray="4 10" />
          <circle cx="210" cy="210" r="150" fill="none" stroke={SPLASH_COLORS.accent} strokeOpacity="0.45" strokeWidth="1.2" />
          <circle cx="210" cy="210" r="98" fill="none" stroke={SPLASH_COLORS.cream} strokeOpacity="0.25" strokeDasharray="1 7" />
        </motion.svg>
      </motion.div>

      {/* Scene 2 — The world of learning: buku 3D terbuka, simbol keluar dari halaman */}
      <motion.div
        className="pointer-events-none absolute inset-0 flex items-center justify-center"
        {...sceneWindow(scene.world, scene.identity)}
      >
        <div className="relative" style={{ perspective: 1400 }}>
          <motion.div
            className="relative h-[190px] w-[290px]"
            style={{ transformStyle: 'preserve-3d' }}
            initial={{ opacity: 0, y: 30, rotateX: 50 }}
            animate={{ opacity: 1, y: 0, rotateX: 0 }}
            transition={{ duration: 0.9, delay: s(scene.world), ease: SPLASH_EASE }}
          >
            {/* Halaman dasar */}
            <div
              className="absolute inset-x-1 bottom-0 h-[92%] rounded-xl"
              style={{ background: 'linear-gradient(#fff9ea, #f1e0b4)', boxShadow: '0 30px 60px rgba(0,0,0,0.45)' }}
            />
            {/* Halaman kiri (tetap) */}
            <div
              className="absolute left-1 top-[4%] h-[92%] w-[calc(50%-4px)] rounded-l-lg p-4"
              style={{ background: '#fffdf6' }}
            >
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="mb-2.5 h-[3px] rounded-full bg-[#1a4d2e]/20" style={{ width: `${85 - i * 8}%` }} />
              ))}
            </div>
            {/* Halaman kanan: penutup yang terbuka ke kiri */}
            <motion.div
              className="absolute right-1 top-[4%] h-[92%] w-[calc(50%-4px)] rounded-r-lg"
              style={{
                transformOrigin: 'left center',
                transformStyle: 'preserve-3d',
                background: `linear-gradient(135deg, ${SPLASH_COLORS.base}, ${SPLASH_COLORS.deep})`,
              }}
              initial={{ rotateY: 0 }}
              animate={{ rotateY: -160 }}
              transition={{ duration: 1.1, delay: s(scene.world) + 0.7, ease: SPLASH_EASE }}
            >
              <div className="flex h-full items-center justify-center">
                <Star size={30} color={SPLASH_COLORS.gold} strokeWidth={1.5} />
              </div>
            </motion.div>
          </motion.div>

          {/* Simbol belajar yang keluar dari buku */}
          {SYMBOLS.map((sym, i) => (
            <motion.div
              key={sym.kind + i}
              className="absolute left-1/2 top-1/2"
              initial={{ x: 0, y: 0, opacity: 0, scale: 0 }}
              animate={{ x: sym.x, y: sym.y, opacity: [0, 1, 0.85], scale: [0, 1.15, 1] }}
              transition={{
                duration: 1.2,
                delay: s(scene.world) + 1.4 + i * 0.07,
                ease: SPLASH_EASE,
              }}
            >
              <div className="-translate-x-1/2 -translate-y-1/2">
                <Symbol kind={sym.kind} />
              </div>
            </motion.div>
          ))}
        </div>
      </motion.div>

      {/* Scene 3 & 4 — Identity + transition: logo reveal 3D, nama bertahap, light sweep */}
      <motion.div
        className="absolute inset-0 flex items-center justify-center"
        {...sceneWindow(scene.identity, SPLASH_TIMINGS.full)}
        animate={{ opacity: [0, 1, 1, 0] }}
        transition={{
          duration: s(SPLASH_TIMINGS.full - scene.identity),
          times: [0, 0.07, 0.9, 1],
          delay: s(scene.identity),
          ease: 'easeInOut',
        }}
      >
        <motion.div
          className="flex flex-col items-center text-center"
          initial={{ scale: 1 }}
          animate={{ scale: [1, 1, 0.96], y: [0, 0, -8] }}
          transition={{ duration: s(SPLASH_TIMINGS.full - scene.sweep), delay: s(scene.sweep), ease: SPLASH_EASE }}
        >
          <motion.div
            style={{ transformStyle: 'preserve-3d' }}
            initial={{ opacity: 0, rotateX: 38, scale: 0.7, filter: 'blur(14px)' }}
            animate={{ opacity: 1, rotateX: 0, scale: 1, filter: 'blur(0px)' }}
            transition={{ duration: 1.1, delay: s(scene.identity) + 0.1, ease: SPLASH_EASE }}
          >
            <Image
              src="/SD3_logo1.png"
              alt="Logo SD Muhammadiyah 3 Samarinda"
              width={284}
              height={406}
              priority
              className="h-[170px] w-auto"
              style={{ filter: `drop-shadow(0 0 28px ${SPLASH_COLORS.glow}88)` }}
            />
          </motion.div>

          <div className="mt-6 flex flex-col items-center">
            <p className="flex gap-3 text-2xl font-extrabold tracking-[0.12em] text-white sm:text-3xl">
              {words.map((w, i) => (
                <motion.span
                  key={w + i}
                  initial={{ opacity: 0, y: 22 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.6, delay: s(scene.identity) + 0.9 + i * 0.12, ease: SPLASH_EASE }}
                >
                  {w}
                </motion.span>
              ))}
            </p>
            <motion.p
              className="mt-1 text-base font-semibold tracking-[0.55em]"
              style={{ color: SPLASH_COLORS.gold }}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: s(scene.identity) + 1.5, ease: SPLASH_EASE }}
            >
              {SPLASH_TEXT.nameLine2}
            </motion.p>
            <motion.p
              className="mt-4 max-w-xs text-sm text-white/80 sm:text-base"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.8, delay: s(scene.identity) + 1.9 }}
            >
              {SPLASH_TEXT.tagline}
            </motion.p>
          </div>
        </motion.div>

        {/* Light sweep hijau melintasi layar */}
        <motion.div
          className="pointer-events-none absolute inset-y-0 w-[45%]"
          style={{
            background: `linear-gradient(90deg, transparent, ${SPLASH_COLORS.glow}40, transparent)`,
            filter: 'blur(6px)',
          }}
          initial={{ x: '-120%' }}
          animate={{ x: '240%' }}
          transition={{ duration: 1.1, delay: s(scene.sweep), ease: 'easeInOut' }}
        />
      </motion.div>
    </>
  )
}

export default function SplashScreen({ mode, onSkip }: SplashScreenProps) {
  const full = mode === 'full'

  return (
    <motion.div
      role="status"
      aria-label={SPLASH_TEXT.label}
      className="fixed inset-0 z-[9999] flex items-center justify-center overflow-hidden"
      style={{
        background: `radial-gradient(ellipse at 50% 40%, #2a6b41 0%, ${SPLASH_COLORS.base} 42%, ${SPLASH_COLORS.deep} 100%)`,
      }}
      exit={{ opacity: 0, scale: 1.03 }}
      transition={{ duration: SPLASH_TIMINGS.fadeOut / 1000, ease: 'easeInOut' }}
    >
      {full && (
        <motion.div
          className="absolute inset-0"
          initial={{ scale: 1.12 }}
          animate={{ scale: 1 }}
          transition={{ duration: s(SPLASH_TIMINGS.full), ease: 'easeOut' }}
        >
          <ParticleField count={40} />
          <FullStage />
        </motion.div>
      )}

      {full ? null : <SimpleIdentity />}

      <motion.button
        type="button"
        onClick={onSkip}
        className="absolute bottom-8 right-6 rounded-full border border-white/25 bg-white/10 px-4 py-2 text-xs font-semibold text-white backdrop-blur-sm"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.4, delay: full ? 0.8 : 0.2 }}
      >
        {SPLASH_TEXT.skip}
      </motion.button>
    </motion.div>
  )
}
