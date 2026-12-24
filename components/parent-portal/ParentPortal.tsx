"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import { FileText, LogOut, RefreshCw, Wallet } from "lucide-react"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import ParentPaymentsView from "./ParentPaymentsView"
import ParentRaporView from "./ParentRaporView"
import PortalLookupForm from "./PortalLookupForm"
import { formatRupiah, isPaidStatus } from "./format"
import { lookupPortal } from "./portal-client"
import type { PortalCredentials, PortalResult } from "./types"

type Tab = "pembayaran" | "rapot"
type Session = { kind: "guest" } | { kind: "found"; creds: PortalCredentials; result: PortalResult }

// Kedua tab berada di route yang sama (query ?tab=) agar data pencarian tetap ada saat pindah tab.
const TABS: { id: Tab; href: string; label: string; icon: typeof Wallet }[] = [
  { id: "pembayaran", href: "/pembayaran", label: "Tagihan", icon: Wallet },
  { id: "rapot", href: "/pembayaran?tab=rapot", label: "Rapot", icon: FileText },
]

export default function ParentPortal({ tab }: { tab: Tab }) {
  const [session, setSession] = useState<Session>({ kind: "guest" })
  const [refreshing, setRefreshing] = useState(false)
  const [refreshError, setRefreshError] = useState<string | null>(null)

  const refresh = async (creds: PortalCredentials) => {
    setRefreshing(true)
    setRefreshError(null)
    const outcome = await lookupPortal(creds)
    setRefreshing(false)
    if (!outcome.ok) {
      setRefreshError(outcome.message)
      return
    }
    setSession({ kind: "found", creds, result: outcome.result })
  }

  if (session.kind === "guest") {
    return (
      <div className="grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:items-start">
        <section aria-labelledby="portal-guide" className="space-y-8">
          <div className="space-y-3">
            <h2 id="portal-guide" className="text-2xl font-bold tracking-tight sm:text-3xl">
              Lihat tagihan dan rapot anak
            </h2>
            <p className="max-w-prose text-base leading-relaxed text-muted-foreground">
              Gunakan NISN anak dan nomor HP orang tua yang sudah terdaftar di sekolah. Tidak perlu membuat akun
              atau kata sandi.
            </p>
          </div>

          <ol className="space-y-5 border-l-2 border-(--color-forest-600)/20 pl-6">
            <GuideStep n={1} title="Masukkan NISN anak" text="Nomor 10 digit yang tercantum di rapot." />
            <GuideStep n={2} title="Masukkan nomor HP orang tua" text="Nomor yang sudah didaftarkan di sekolah." />
            <GuideStep n={3} title="Lihat tagihan dan rapot" text="Hanya data anak yang nomor HP-nya terdaftar." />
          </ol>

          <p className="text-sm text-muted-foreground">
            Data tidak disimpan di perangkat ini. Belum bisa masuk?{" "}
            <Link href="/kontak" className="font-medium text-foreground underline underline-offset-4">
              Hubungi sekolah
            </Link>
            .
          </p>
        </section>

        <PortalLookupForm onFound={(result, creds) => setSession({ kind: "found", creds, result })} />
      </div>
    )
  }

  const { creds, result } = session
  return (
    <PortalFound
      tab={tab}
      creds={creds}
      result={result}
      refreshing={refreshing}
      refreshError={refreshError}
      onRefresh={() => refresh(creds)}
      onLogout={() => setSession({ kind: "guest" })}
    />
  )
}

function GuideStep({ n, title, text }: { n: number; title: string; text: string }) {
  return (
    <li className="relative">
      <span
        aria-hidden="true"
        className="absolute -left-[37px] flex size-6 items-center justify-center rounded-full bg-(--color-forest-600) text-xs font-bold text-white"
      >
        {n}
      </span>
      <p className="font-semibold">{title}</p>
      <p className="text-sm text-muted-foreground">{text}</p>
    </li>
  )
}

interface PortalFoundProps {
  tab: Tab
  creds: PortalCredentials
  result: PortalResult
  refreshing: boolean
  refreshError: string | null
  onRefresh: () => void
  onLogout: () => void
}

function PortalFound({ tab, creds, result, refreshing, refreshError, onRefresh, onLogout }: PortalFoundProps) {
  const unpaid = useMemo(() => result.payments.filter((p) => !isPaidStatus(p.status)), [result.payments])
  const unpaidTotal = useMemo(() => unpaid.reduce((sum, p) => sum + (p.gross_amount || 0), 0), [unpaid])

  return (
    <div className="space-y-8">
      <section aria-label="Ringkasan siswa" className="rounded-2xl border bg-card shadow-sm">
        <div className="flex flex-col gap-6 p-6 md:flex-row md:items-center md:justify-between">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">Siswa</p>
            <h2 className="mt-1 truncate text-2xl font-bold tracking-tight">{result.siswa.name}</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              NISN <span className="font-medium tabular-nums text-foreground">{result.siswa.nisn}</span>
            </p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={onRefresh} disabled={refreshing} aria-busy={refreshing} className="gap-2">
              <RefreshCw className={`size-4 ${refreshing ? "animate-spin" : ""}`} aria-hidden="true" />
              {refreshing ? "Memperbarui" : "Perbarui"}
            </Button>
            <Button variant="ghost" onClick={onLogout} className="gap-2">
              <LogOut className="size-4" aria-hidden="true" />
              Keluar
            </Button>
          </div>
        </div>

        <dl className="grid grid-cols-2 border-t sm:grid-cols-3 sm:divide-x">
          <Fact
            label="Belum dibayar"
            value={unpaid.length === 0 ? "Tidak ada" : formatRupiah(unpaidTotal)}
            note={unpaid.length === 0 ? "Semua tagihan lunas" : `${unpaid.length} tagihan`}
            highlight={unpaid.length > 0}
            className="col-span-2 sm:col-span-1"
          />
          <Fact label="Tagihan" value={String(result.payments.length)} note="Seluruh tagihan" />
          <Fact label="Rapot" value={String(result.rapors.length)} note="Sudah disetujui sekolah" />
        </dl>
      </section>

      {refreshError && (
        <Alert variant="destructive" role="alert">
          <AlertDescription>{refreshError}</AlertDescription>
        </Alert>
      )}

      <nav aria-label="Menu portal orang tua" className="border-b">
        <ul className="-mb-px flex gap-6">
          {TABS.map((t) => {
            const active = t.id === tab
            const Icon = t.icon
            return (
              <li key={t.id}>
                <Link
                  href={t.href}
                  scroll={false}
                  aria-current={active ? "page" : undefined}
                  className={`flex min-h-11 items-center gap-2 border-b-2 px-1 text-sm font-semibold transition-colors ${
                    active
                      ? "border-(--color-forest-600) text-foreground"
                      : "border-transparent text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <Icon className="size-4" aria-hidden="true" />
                  {t.label}
                </Link>
              </li>
            )
          })}
        </ul>
      </nav>

      {refreshing ? (
        <div className="space-y-3" role="status" aria-live="polite">
          <span className="sr-only">Memperbarui data</span>
          <Skeleton className="h-20 w-full rounded-xl" />
          <Skeleton className="h-20 w-full rounded-xl" />
        </div>
      ) : tab === "pembayaran" ? (
        <ParentPaymentsView payments={result.payments} />
      ) : (
        <ParentRaporView rapors={result.rapors} creds={creds} />
      )}
    </div>
  )
}

function Fact({
  label,
  value,
  note,
  highlight = false,
  className = "",
}: {
  label: string
  value: string
  note: string
  highlight?: boolean
  className?: string
}) {
  return (
    <div className={`border-t p-4 first:border-t-0 sm:border-t-0 sm:p-5 ${className}`}>
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className={`mt-1 text-lg font-bold tabular-nums sm:text-xl ${highlight ? "text-amber-700 dark:text-amber-400" : ""}`}>{value}</dd>
      <p className="mt-0.5 text-xs text-muted-foreground">{note}</p>
    </div>
  )
}
