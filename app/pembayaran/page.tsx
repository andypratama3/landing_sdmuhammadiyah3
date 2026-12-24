import { notFound } from "next/navigation"

// Portal orang tua (tagihan dan rapot) sekarang hanya ada di aplikasi.
// Halaman web sengaja tidak dirender; tautan dan redirect sudah dihapus.
export default function PembayaranPage() {
  notFound()
}
