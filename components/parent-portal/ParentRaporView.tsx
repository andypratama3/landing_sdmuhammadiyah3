"use client"

import { useState } from "react"
import { Download, FileText } from "lucide-react"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { formatDateId } from "./format"
import { fetchRaporPdf } from "./portal-client"
import type { PortalCredentials, PortalRapor } from "./types"

export default function ParentRaporView({ rapors, creds }: { rapors: PortalRapor[]; creds: PortalCredentials }) {
  const [busyId, setBusyId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  if (rapors.length === 0) {
    return (
      <Empty className="rounded-2xl border border-dashed py-12">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <FileText aria-hidden="true" />
          </EmptyMedia>
          <EmptyTitle>Belum ada rapot</EmptyTitle>
          <EmptyDescription>Rapot akan tampil di sini setelah disetujui oleh sekolah.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    )
  }

  const openPdf = async (id: string) => {
    setError(null)
    setBusyId(id)
    // Tab dibuka dulu dari klik pengguna agar tidak diblokir pop-up blocker, lalu diarahkan ke PDF.
    const win = window.open("about:blank", "_blank")
    if (win) win.opener = null
    try {
      const blob = await fetchRaporPdf(id, creds)
      const url = URL.createObjectURL(blob)
      if (win) win.location.href = url
      else window.open(url, "_blank", "noopener,noreferrer")
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000)
    } catch (err) {
      win?.close()
      setError(err instanceof Error ? err.message : "File rapot tidak tersedia.")
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="space-y-4">
      {error && (
        <Alert variant="destructive" role="alert">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      <ul aria-label="Daftar rapot" className="divide-y overflow-hidden rounded-2xl border bg-card">
        {rapors.map((r) => {
          const busy = busyId === r.id
          return (
            <li key={r.id} className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
              <div className="min-w-0">
                <p className="font-semibold">{r.semester_label}</p>
                <p className="text-sm text-muted-foreground">Tahun ajaran {r.academic_year}</p>
                <p className="text-xs text-muted-foreground">Disetujui {formatDateId(r.approved_at)}</p>
                {r.verification_code && (
                  <p className="mt-2 text-xs text-muted-foreground">
                    Kode verifikasi <span className="font-medium tabular-nums text-foreground">{r.verification_code}</span>
                  </p>
                )}
              </div>
              <Button
                variant="outline"
                onClick={() => openPdf(r.id)}
                disabled={busyId !== null}
                aria-busy={busy}
                className="w-full gap-2 font-semibold sm:w-auto"
              >
                <Download className="size-4" aria-hidden="true" />
                {busy ? "Membuka PDF..." : "Buka PDF"}
                <span className="sr-only">(membuka halaman baru)</span>
              </Button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
