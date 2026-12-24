import { NextResponse, type NextRequest } from "next/server"
import { NO_STORE_HEADERS, PORTAL_API_BASE, isValidId, portalCredentialsSchema } from "@/lib/portal-api"

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!isValidId(id)) {
    return NextResponse.json({ success: false, message: "File rapot tidak ditemukan." }, { status: 404, headers: NO_STORE_HEADERS })
  }

  const parsed = portalCredentialsSchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) {
    return NextResponse.json({ success: false, message: "NISN dan nomor HP wajib diisi." }, { status: 422, headers: NO_STORE_HEADERS })
  }

  let res: Response
  try {
    res = await fetch(`${PORTAL_API_BASE}/portal/rapor/${encodeURIComponent(id)}/pdf`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/pdf, application/json" },
      body: JSON.stringify(parsed.data),
      cache: "no-store",
      signal: AbortSignal.timeout(20000),
    })
  } catch {
    return NextResponse.json({ success: false, message: "File rapot tidak dapat dimuat saat ini." }, { status: 503, headers: NO_STORE_HEADERS })
  }

  const contentType = res.headers.get("content-type") ?? ""
  if (!res.ok || !contentType.includes("application/pdf")) {
    const status = res.status === 404 || res.status === 429 ? res.status : 404
    return NextResponse.json({ success: false, message: "File rapot tidak tersedia." }, { status, headers: NO_STORE_HEADERS })
  }

  return new NextResponse(res.body, {
    status: 200,
    headers: {
      ...NO_STORE_HEADERS,
      "Content-Type": "application/pdf",
      "Content-Disposition": 'inline; filename="rapor.pdf"',
      "Cache-Control": "private, no-store",
    },
  })
}
