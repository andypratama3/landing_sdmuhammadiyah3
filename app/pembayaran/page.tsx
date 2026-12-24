import { PageHeader } from "@/components/page-header"
import ParentPortal from "@/components/parent-portal/ParentPortal"

export default async function PembayaranPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const { tab } = await searchParams
  return (
    <>
      <PageHeader
        title="Portal Orang Tua"
        description="Tagihan, riwayat pembayaran, dan rapot anak. Cukup NISN dan nomor HP orang tua yang terdaftar."
        breadcrumbs={[{ label: "Beranda", href: "/" }, { label: "Portal Orang Tua" }]}
      />
      <div className="container mx-auto px-4 pb-16 sm:px-6 lg:px-8">
        <ParentPortal tab={tab === "rapot" ? "rapot" : "pembayaran"} />
      </div>
    </>
  )
}
