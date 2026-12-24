/**
 * Escape teks untuk disisipkan ke HTML (innerHTML / document.write / template string).
 * Wajib dipakai untuk data dari API sebelum masuk ke markup mentah.
 */
export function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

/** Hanya terima warna hex (#rgb/#rrggbb); selain itu kembalikan fallback. */
export function safeHexColor(value: string, fallback = '#f3f4f6'): string {
  return /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(value) ? value : fallback
}
