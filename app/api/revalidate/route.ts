import { NextRequest, NextResponse } from 'next/server'
import { revalidatePath, revalidateTag } from 'next/cache'
import crypto from 'crypto'
import { bumpCacheVersion, GLOBAL_CACHE_PREFIX } from '@/lib/redis-cache'

/**
 * POST /api/revalidate
 * On-demand revalidation webhook dari backend ProductSchool.
 *
 * Body JSON (semua opsional):
 *   { "secret": "xxx", "tags": ["landing"], "paths": ["/alumni"] }
 *
 * Secret diterima via header "Authorization: Bearer <secret>" (utama) atau
 * field body "secret". Query string TIDAK diterima karena akan tercatat di log.
 *
 * - tags berisi "landing" atau tags & paths keduanya kosong → refresh penuh
 *   seluruh halaman landing + invalidasi cache Redis.
 * - paths saja → hanya path tersebut yang direvalidasi (plus cache Redis).
 */
const LANDING_PATHS = [
  '/',
  '/alumni',
  '/berita',
  '/ekstrakurikuler',
  '/fasilitas',
  '/galeri',
  '/guru',
  '/jadwal',
  '/kalender-akademik',
  '/kontak',
  '/pembayaran',
  '/prestasi-siswa',
  '/prestasi-sekolah',
  '/profil',
  '/rapot',
  '/tenaga-pendidikan',
  '/tentang',
]

interface RevalidateBody {
  secret?: unknown
  tags?: unknown
  paths?: unknown
}

function readSecret(req: NextRequest, body: RevalidateBody | null): string | null {
  const bearer = req.headers.get('authorization')
  if (bearer && bearer.startsWith('Bearer ')) return bearer.slice(7).trim()
  if (body && typeof body.secret === 'string') return body.secret.trim()
  return null
}

/** Bandingkan secret dengan waktu konstan (hash dulu agar panjang selalu sama). */
function secretsMatch(provided: string, expected: string): boolean {
  const a = crypto.createHash('sha256').update(provided).digest()
  const b = crypto.createHash('sha256').update(expected).digest()
  return crypto.timingSafeEqual(a, b)
}

// Batas ukuran agar satu request tidak memicu ribuan revalidasi (DoS ringan).
const MAX_REVALIDATE_ITEMS = 50

function toStringArray(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((v): v is string => typeof v === 'string' && v.length > 0).slice(0, MAX_REVALIDATE_ITEMS)
    : []
}

export async function POST(req: NextRequest) {
  const expected = process.env.LANDING_REVALIDATION_SECRET
  if (!expected) {
    return NextResponse.json(
      { success: false, message: 'Revalidation secret not configured' },
      { status: 500 }
    )
  }

  let body: RevalidateBody | null = null
  try {
    body = (await req.json()) as RevalidateBody
  } catch {
    body = null
  }

  const provided = readSecret(req, body)
  if (!provided || !secretsMatch(provided, expected)) {
    return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 })
  }

  const tags = toStringArray(body?.tags)
  const paths = toStringArray(body?.paths)
  const fullRefresh = tags.includes('landing') || (tags.length === 0 && paths.length === 0)

  try {
    if (fullRefresh) {
      revalidateTag('landing', { expire: 0 })
      for (const p of LANDING_PATHS) revalidatePath(p)
    }

    for (const t of tags) {
      if (t === 'landing') continue
      revalidateTag(t, { expire: 0 })
    }
    for (const p of paths) revalidatePath(p)

    // Invalidasi cache Redis (key di-scope dengan versi global)
    await bumpCacheVersion(GLOBAL_CACHE_PREFIX)

    return NextResponse.json({
      success: true,
      revalidated: true,
      full_refresh: fullRefresh,
      tags,
      paths,
    })
  } catch (err: unknown) {
    const errorMessage = err instanceof Error ? err.message : String(err)
    console.error('[revalidate] Gagal:', errorMessage)
    return NextResponse.json(
      { success: false, message: 'Revalidation failed' },
      { status: 500 }
    )
  }
}
