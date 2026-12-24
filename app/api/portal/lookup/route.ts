import { NextResponse, type NextRequest } from "next/server"
import { NO_STORE_HEADERS, forwardPortal, portalCredentialsSchema } from "@/lib/portal-api"

export async function POST(req: NextRequest) {
  const parsed = portalCredentialsSchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, message: parsed.error.issues[0]?.message ?? "NISN dan nomor HP wajib diisi." },
      { status: 422, headers: NO_STORE_HEADERS },
    )
  }
  return forwardPortal("/portal/lookup", parsed.data)
}
