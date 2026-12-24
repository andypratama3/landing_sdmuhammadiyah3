const idr = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 })

export function formatRupiah(amount: number): string {
  return idr.format(Number.isFinite(amount) ? amount : 0)
}

export function formatDateId(iso: string | null | undefined): string {
  if (!iso) return '-'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '-'
  return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })
}

const STATUS_LABEL: Record<string, string> = {
  paid: 'Lunas',
  settlement: 'Lunas',
  capture: 'Lunas',
  pending: 'Belum dibayar',
  unpaid: 'Belum dibayar',
  overdue: 'Jatuh tempo',
  expired: 'Kedaluwarsa',
  failed: 'Gagal',
  cancelled: 'Dibatalkan',
  canceled: 'Dibatalkan',
}

export function statusLabel(status: string): string {
  return STATUS_LABEL[status.toLowerCase()] ?? status
}

export function isPaidStatus(status: string): boolean {
  return ['paid', 'settlement', 'capture'].includes(status.toLowerCase())
}
