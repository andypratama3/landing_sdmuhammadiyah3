"use client"

import { useId, useState, type FormEvent } from "react"
import { AlertCircle, Hash, Phone, Search } from "lucide-react"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { lookupPortal } from "./portal-client"
import type { PortalCredentials, PortalResult } from "./types"

interface PortalLookupFormProps {
  onFound: (result: PortalResult, creds: PortalCredentials) => void
}

export default function PortalLookupForm({ onFound }: PortalLookupFormProps) {
  const nisnId = useId()
  const phoneId = useId()
  const hintId = useId()
  const [nisn, setNisn] = useState("")
  const [phone, setPhone] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const creds = { nisn: nisn.trim(), phone: phone.trim() }
    if (!/^\d{10}$/.test(creds.nisn)) {
      setError("NISN harus 10 digit angka.")
      return
    }
    setError(null)
    setBusy(true)
    const outcome = await lookupPortal(creds)
    setBusy(false)
    if (!outcome.ok) {
      setError(outcome.message)
      return
    }
    onFound(outcome.result, creds)
  }

  return (
    <Card className="rounded-2xl border shadow-sm">
      <CardContent className="p-6 sm:p-8">
        <form onSubmit={handleSubmit} aria-busy={busy} className="space-y-6" noValidate>
          <div>
            <h2 className="text-xl font-bold tracking-tight">Masuk dengan data anak</h2>
            <p id={hintId} className="mt-2 text-sm text-muted-foreground">
              Tidak perlu kata sandi. Data tidak disimpan di perangkat ini dan hilang saat Anda keluar.
            </p>
          </div>

          {error && (
            <Alert variant="destructive" role="alert">
              <AlertCircle className="size-4" aria-hidden="true" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <div className="space-y-2">
            <Label htmlFor={nisnId} className="flex items-center gap-2 font-semibold">
              <Hash className="size-4 text-(--color-forest-600)" aria-hidden="true" />
              NISN anak
            </Label>
            <Input
              id={nisnId}
              name="nisn"
              inputMode="numeric"
              autoComplete="off"
              maxLength={10}
              required
              placeholder="10 digit"
              value={nisn}
              onChange={(e) => setNisn(e.target.value.replace(/\D/g, ""))}
              aria-invalid={error ? true : undefined}
              aria-describedby={hintId}
              className="h-12 text-base tabular-nums tracking-widest"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor={phoneId} className="flex items-center gap-2 font-semibold">
              <Phone className="size-4 text-(--color-forest-600)" aria-hidden="true" />
              Nomor HP orang tua
            </Label>
            <Input
              id={phoneId}
              name="phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              placeholder="Contoh: 0812-3456-7890"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              aria-invalid={error ? true : undefined}
              aria-describedby={hintId}
              className="h-12 text-base"
            />
            <p className="text-xs text-muted-foreground">Gunakan nomor yang sudah terdaftar di sekolah.</p>
          </div>

          <Button
            type="submit"
            size="lg"
            className="h-12 w-full gap-2 text-base font-bold"
            disabled={busy}
          >
            <Search className="size-4" aria-hidden="true" />
            {busy ? "Mencari data..." : "Cari data anak"}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}
