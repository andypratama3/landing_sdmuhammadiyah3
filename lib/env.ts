const HEX_PATTERN = /^[0-9a-fA-F]+$/
const PUBLIC_URL_KEYS = ["NEXT_PUBLIC_API_URL", "NEXT_PUBLIC_SITE_URL", "NEXT_PUBLIC_STORAGE_URL"] as const

function isUrl(value: string): boolean {
  try {
    const url = new URL(value)
    return url.protocol === "https:" || url.protocol === "http:"
  } catch {
    return false
  }
}

/** Mengembalikan daftar masalah konfigurasi. Kosong berarti aman. */
export function collectEnvIssues(env: NodeJS.ProcessEnv = process.env): string[] {
  const issues: string[] = []

  const secret = env.API_SECRET_KEY
  if (!secret) {
    issues.push("API_SECRET_KEY belum diisi (dibutuhkan /api/token).")
  } else if (!HEX_PATTERN.test(secret) || secret.length % 2 !== 0) {
    issues.push("API_SECRET_KEY harus string hex dengan panjang genap.")
  }

  if (!env.LANDING_REVALIDATION_SECRET) {
    issues.push("LANDING_REVALIDATION_SECRET belum diisi (dibutuhkan /api/revalidate).")
  }

  for (const key of PUBLIC_URL_KEYS) {
    const value = env[key]
    if (value && !isUrl(value)) issues.push(`${key} bukan URL http(s) yang valid.`)
  }

  return issues
}

/**
 * Dipanggil sekali saat server Node.js start (lihat instrumentation.ts).
 * Hanya mencatat ke log: server tidak dihentikan agar kesalahan kecil tidak mematikan situs.
 */
export function reportEnvIssues(): void {
  const issues = collectEnvIssues()
  if (issues.length === 0) return

  const message = `[env] ${issues.length} masalah konfigurasi:\n - ${issues.join("\n - ")}`
  if (process.env.NODE_ENV === "production") console.error(message)
  else console.warn(message)
}
