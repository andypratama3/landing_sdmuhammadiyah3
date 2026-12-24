import type { PortalCredentials, PortalResult } from "./types"

export type LookupOutcome = { ok: true; result: PortalResult } | { ok: false; message: string }

export async function lookupPortal(creds: PortalCredentials): Promise<LookupOutcome> {
  try {
    const res = await fetch("/api/portal/lookup", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(creds),
      cache: "no-store",
    })
    const body = (await res.json().catch(() => null)) as { success?: boolean; message?: string; data?: PortalResult } | null
    if (!res.ok || !body?.success || !body.data) {
      return { ok: false, message: body?.message ?? "Data tidak dapat dimuat. Coba lagi." }
    }
    return { ok: true, result: body.data }
  } catch {
    return { ok: false, message: "Tidak dapat terhubung. Periksa koneksi internet Anda." }
  }
}

/** Mengambil PDF rapot sebagai Blob. Gagal bila NISN/nomor HP tidak cocok dengan siswa pemilik rapot. */
export async function fetchRaporPdf(id: string, creds: PortalCredentials): Promise<Blob> {
  const res = await fetch(`/api/portal/rapor/${encodeURIComponent(id)}/pdf`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/pdf" },
    body: JSON.stringify(creds),
    cache: "no-store",
  })
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { message?: string } | null
    throw new Error(body?.message ?? "File rapot tidak tersedia.")
  }
  return res.blob()
}
