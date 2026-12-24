import type { Metadata } from 'next'
import { pageMetadata } from '@/lib/metadata-helpers'

export const metadata: Metadata = pageMetadata({
  title: 'Sistem Pembayaran SPP SD Muhammadiyah 3 Samarinda',
  description:
    'Tagihan dan riwayat pembayaran SPP SD Muhammadiyah 3 Samarinda. Masukkan NISN dan nomor HP orang tua yang terdaftar di sekolah.',
  path: '/pembayaran',
  keywords: ['pembayaran spp', 'tagihan sekolah', 'spp sd samarinda'],
  noindex: true, // data pribadi siswa, tidak untuk mesin pencari
})

export default function PembayaranLayout({ children }: { children: React.ReactNode }) {
  return children
}
