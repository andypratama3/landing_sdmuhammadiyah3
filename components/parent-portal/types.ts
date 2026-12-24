export interface PortalCredentials {
  nisn: string
  phone: string
}

export interface PortalPayment {
  id: string
  gross_amount: number
  status: string
  payment_url: string | null
  va_number: string | null
  payment_title: string | null
  paid_at: string | null
  created_at: string | null
}

export interface PortalRapor {
  id: string
  semester_label: string
  academic_year: string
  approved_at: string | null
  verification_code: string | null
}

export interface PortalResult {
  siswa: { name: string; nisn: string }
  payments: PortalPayment[]
  rapors: PortalRapor[]
}
