import { NextResponse } from "next/server"
import { z } from "zod"

/**
 * Portal orang tua tanpa akun. Server Next meneruskan permintaan ke endpoint publik
 * backend /api/v2/portal (NISN + nomor HP terdaftar). Tidak ada session atau cookie.
 */
export const PORTAL_API_BASE = (process.env.NEXT_PUBLIC_API_URL || "https://app.sdmuhammadiyah3smd.com/api/v2").replace(/\/$/, "")

export const NO_STORE_HEADERS: Record<string, string> = {
  "Cache-Control": "no-store, no-cache, must-revalidate",
  "X-Content-Type-Options": "nosniff",
}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export function isValidId(id: string): boolean {
  return UUID_PATTERN.test(id)
}

export const portalCredentialsSchema = z.object({
  nisn: z.string().trim().regex(/^\d{10}$/, "NISN harus 10 digit angka."),
  phone: z
    .string()
    .trim()
    .max(25)
    .regex(/^[0-9+()\-\s]+$/, "Nomor HP hanya boleh berisi angka.")
    .refine((v) => v.replace(/\D/g, "").length >= 8 && v.replace(/\D/g, "").length <= 15, "Nomor HP tidak valid."),
})

export type PortalCredentials = z.infer<typeof portalCredentialsSchema>

const NOT_FOUND_MESSAGE = "Data tidak ditemukan. Pastikan NISN dan nomor HP sesuai dengan yang terdaftar di sekolah."

/** Meneruskan POST JSON ke backend dan mengembalikan envelope {success, message, data} tanpa field lain. */
export async function forwardPortal(path: string, body: unknown, timeoutMs = 10000): Promise<NextResponse> {
  let res: Response
  try {
    res = await fetch(`${PORTAL_API_BASE}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
      signal: AbortSignal.timeout(timeoutMs),
    })
  } catch {
    return NextResponse.json(
      { success: false, message: "Layanan sedang tidak dapat dihubungi. Coba lagi beberapa saat." },
      { status: 503, headers: NO_STORE_HEADERS },
    )
  }

  const raw = (await res.json().catch(() => null)) as
    | { success?: boolean; message?: string; data?: unknown }
    | null

  if (!res.ok) {
    const status = res.status === 404 || res.status === 429 ? res.status : 502
    const message =
      res.status === 404 ? NOT_FOUND_MESSAGE : res.status === 429 ? raw?.message ?? "Terlalu banyak percobaan. Coba lagi nanti." : "Data tidak dapat dimuat saat ini."
    return NextResponse.json({ success: false, message }, { status, headers: NO_STORE_HEADERS })
  }

  return NextResponse.json(
    { success: true, message: raw?.message ?? null, data: raw?.data ?? null },
    { headers: NO_STORE_HEADERS },
  )
}
