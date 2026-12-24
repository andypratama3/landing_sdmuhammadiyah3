"use client"

import { useState } from "react"
import { Check, Copy, Receipt } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { formatDateId, formatRupiah, isPaidStatus, statusLabel } from "./format"
import type { PortalPayment } from "./types"

export default function ParentPaymentsView({ payments }: { payments: PortalPayment[] }) {
  if (payments.length === 0) {
    return (
      <Empty className="rounded-2xl border border-dashed py-12">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <Receipt aria-hidden="true" />
          </EmptyMedia>
          <EmptyTitle>Belum ada tagihan</EmptyTitle>
          <EmptyDescription>Tagihan akan tampil di sini setelah diterbitkan sekolah.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    )
  }

  // Tagihan yang belum dibayar ditampilkan lebih dulu.
  const sorted = [...payments].sort((a, b) => Number(isPaidStatus(a.status)) - Number(isPaidStatus(b.status)))

  return (
    <div className="space-y-3">
      <div className="hidden grid-cols-[minmax(0,1fr)_9rem_8rem_auto] gap-6 px-5 text-xs font-semibold uppercase tracking-wider text-muted-foreground sm:grid">
        <span>Tagihan</span>
        <span>Status</span>
        <span className="text-right">Nominal</span>
        <span className="sr-only">Aksi</span>
      </div>
      <ul aria-label="Daftar tagihan" className="divide-y overflow-hidden rounded-2xl border bg-card">
        {sorted.map((p) => (
          <li key={p.id}>
            <PaymentRow payment={p} />
          </li>
        ))}
      </ul>
    </div>
  )
}

function PaymentRow({ payment: p }: { payment: PortalPayment }) {
  const paid = isPaidStatus(p.status)
  const dateLabel = paid ? "Dibayar" : "Diterbitkan"
  const dateValue = formatDateId(paid ? p.paid_at : p.created_at)

  return (
    <div className="flex flex-col gap-4 p-5 sm:grid sm:grid-cols-[minmax(0,1fr)_9rem_8rem_auto] sm:items-center sm:gap-6">
      <div className="min-w-0">
        <p className="font-semibold">{p.payment_title ?? "Tagihan sekolah"}</p>
        <p className="text-sm text-muted-foreground">
          {dateLabel} {dateValue}
        </p>
        {p.va_number && !paid && <VaNumber value={p.va_number} />}
      </div>

      <div>
        <Badge
          variant="outline"
          className={
            paid
              ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
              : "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-300"
          }
        >
          {statusLabel(p.status)}
        </Badge>
      </div>

      <div className="flex items-center justify-between sm:block sm:text-right">
        <span className="text-sm text-muted-foreground sm:hidden">Nominal</span>
        <span className="text-lg font-bold tabular-nums">{formatRupiah(p.gross_amount)}</span>
      </div>

      <div>
        {!paid && p.payment_url ? (
          <Button asChild className="w-full font-semibold sm:w-auto">
            <a href={p.payment_url} target="_blank" rel="noopener noreferrer">
              Bayar
              <span className="sr-only"> tagihan {p.payment_title ?? ""} (membuka halaman baru)</span>
            </a>
          </Button>
        ) : null}
      </div>
    </div>
  )
}

function VaNumber({ value }: { value: string }) {
  const [copied, setCopied] = useState(false)

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div className="mt-2 flex items-center gap-2 text-sm">
      <span className="text-muted-foreground">No. VA</span>
      <span className="font-medium tabular-nums">{value}</span>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={copy}
        className="h-7 gap-1 px-2 text-xs"
        aria-label={copied ? "Nomor VA tersalin" : "Salin nomor VA"}
      >
        {copied ? <Check className="size-3.5" aria-hidden="true" /> : <Copy className="size-3.5" aria-hidden="true" />}
        {copied ? "Tersalin" : "Salin"}
      </Button>
    </div>
  )
}
