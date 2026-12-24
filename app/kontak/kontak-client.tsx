"use client"
import { useState, type FormEvent } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { SCHOOL } from "@/lib/school-info"
import { MapPin, Phone, Mail, Clock, MessageCircle, Facebook, Instagram, Youtube, BookOpen } from "lucide-react"
import { TikTok } from "@/components/icons/tiktok-icon"
import { WhatsAppIcon } from "@/components/icons/whatsapp-icon"
import PageAnimations from "@/components/PageAnimations"

const contactInfo = [
  {
    icon: MapPin,
    title: "Alamat",
    content: SCHOOL.address.full,
    action: "Buka di Google Maps",
    link: SCHOOL.mapsUrl,
  },
  {
    icon: Phone,
    title: "Telepon",
    content: SCHOOL.phone,
    action: "Hubungi",
    link: `tel:${SCHOOL.phoneTel}`,
  },
  {
    icon: Mail,
    title: "Email",
    content: SCHOOL.email,
    action: "Kirim Email",
    link: `mailto:${SCHOOL.email}`,
  },
  ...(SCHOOL.whatsapp
    ? [
        {
          icon: WhatsAppIcon,
          title: "WhatsApp",
          content: `+62 ${SCHOOL.whatsapp.slice(2, 5)}-${SCHOOL.whatsapp.slice(5, 9)}-${SCHOOL.whatsapp.slice(9)}`,
          action: "Chat WhatsApp",
          link: `https://wa.me/${SCHOOL.whatsapp}?text=${encodeURIComponent(SCHOOL.whatsappMessage)}`,
        },
      ]
    : []),
]

const departments = [
  {
    name: "Kepala TU",
    pic: "Rusmini S.Pd",
    phone: "0852-5044-3151",
    wa: "6285250443151",
  },
  {
    name: "Bagian Keuangan",
    pic: "Admin Keuangan",
    phone: "0822-2524-9993",
    wa: "6282225249993",
  },
  {
    name: "Operator Sekolah",
    pic: "Fadhilaturrahman, S.Pd",
    phone: "0853-9390-2907",
    wa: "6285393902907",
  },
]

const socialMedia = [
  {
    name: "Instagram",
    icon: Instagram,
    handle: "@SekolahKreatifSamarinda",
    link: "https://www.instagram.com/SekolahKreatifSamarinda",
    color: "bg-pink-500",
  },
  {
    name: "Facebook",
    icon: Facebook,
    handle: "Sekolah Kreatif Muhammadiyah Samarinda ",
    link: "https://www.facebook.com/sekolahkreatif.muhammadiyahsamarinda/",
    color: "bg-blue-600",
  },
  {
    name: "YouTube",
    icon: Youtube,
    handle: "Sekolah Kreatif SD Muhammadiyah 3 Samarinda",
    link: "https://www.youtube.com/@sekolahkreatifsdmuhammadiy2812",
    color: "bg-red-600",
  },
  {
    name: "Wikipedia",
    icon: BookOpen,
    handle: "SD Muhammadiyah 3 Samarinda",
    link: "https://id.wikipedia.org/wiki/Sd_Muhammadiyah_3_Samarinda",
    color: "bg-gray-800",
  },
  {
    name: "TikTok",
    icon: TikTok,
    handle: "@sekolahkreatifsamarinda",
    link: "https://www.tiktok.com/@sekolahkreatifsamarinda",
    color: "bg-gray-900",
  },
]

const SUBJECT_LABELS: Record<string, string> = {
  umum: 'Pertanyaan Umum',
  pendaftaran: 'Pendaftaran',
  pembayaran: 'Pembayaran',
  pengaduan: 'Pengaduan',
  lainnya: 'Lainnya',
}

export default function KontakClient() {
  const [subject, setSubject] = useState('')

  // Tidak ada endpoint kontak di backend: isi form diteruskan ke WhatsApp sekolah
  // dalam bentuk pesan terisi. Tanpa handler, submit native mengirim data ke URL.
  const handleContactSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = e.currentTarget
    const field = (id: string) =>
      (form.querySelector<HTMLInputElement | HTMLTextAreaElement>(`#${id}`)?.value ?? '').trim()
    const text = [
      `Halo, saya ${field('name')}.`,
      `Email: ${field('email')}`,
      `No. HP: ${field('phone')}`,
      `Subjek: ${SUBJECT_LABELS[subject] ?? 'Pertanyaan Umum'}`,
      '',
      field('message'),
    ].join('\n')
    window.open(
      `https://wa.me/${SCHOOL.whatsapp}?text=${encodeURIComponent(text)}`,
      '_blank',
      'noopener,noreferrer'
    )
  }

  return (
    <div className="min-h-screen pt-16 bg-(--color-paper-50) dark:bg-gray-950 transition-colors duration-500 overflow-hidden relative">
      <PageAnimations />
      {/* Animated Background Blobs */}
      <div className="absolute top-24 left-10 w-64 h-64 bg-(--color-forest-450)/5 rounded-full blur-[100px] animate-blob pointer-events-none" />
      <div className="absolute top-48 right-16 w-80 h-80 bg-(--color-sun-500)/5 rounded-full blur-[120px] animate-blob animation-delay-2000 pointer-events-none" />
      <div className="absolute bottom-40 left-1/3 w-96 h-96 bg-(--color-teal-400)/5 rounded-full blur-[150px] animate-blob animation-delay-4000 pointer-events-none" />

      {/* Editorial Bento Grid Hero Section */}
      <section className="w-full py-12 lg:py-20 bg-(--color-cloud-100)/50 dark:bg-gray-950/50 mt-4 border-b border-gray-200 dark:border-gray-800">
        <div className="container px-4 mx-auto max-w-7xl">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            
            {/* Main Typographic Card (Spans 8 cols) */}
            <div className="lg:col-span-8 bg-(--color-forest-450) dark:bg-(--color-forest-900) rounded-[2.5rem] p-8 md:p-12 relative overflow-hidden flex flex-col justify-center min-h-[400px] shadow-xl">
              <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-10 pointer-events-none" />
              <div className="absolute -bottom-24 -right-24 w-96 h-96 bg-white/20 rounded-full blur-3xl pointer-events-none" />

              <div className="relative z-10">
                <Badge className="page-hero-badge bg-white text-(--color-forest-600) hover:bg-white border-0 px-4 py-1.5 mb-8 text-xs sm:text-sm font-black uppercase tracking-widest shadow-md inline-flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-(--color-sun-500) animate-pulse"></span>
                  Contact Information
                </Badge>
                <h1 className="page-hero-title text-4xl md:text-5xl lg:text-6xl font-black text-white leading-[1.1] mb-6 tracking-tight drop-shadow-sm uppercase">
                  Kontak SD Muhammadiyah 3 <br /> <span className="text-(--color-sun-200)">Jl. Dato Iba Samarinda</span>
                </h1>
                <p className="page-hero-description text-white/95 text-xl font-medium max-w-2xl mb-10 leading-relaxed drop-shadow-sm">
                  Tim kami siap membantu informasi pendaftaran SPMB, jadwal, dan biaya sekolah. Lokasi strategis di Samarinda Seberang.
                </p>
                {SCHOOL.whatsapp && (
                <div className="flex flex-wrap gap-4">
                  <Button asChild className="page-button bg-white text-(--color-forest-450) hover:bg-white/90 rounded-full px-8 h-12 font-black uppercase tracking-widest text-xs shadow-xl">
                    <a href={`https://wa.me/${SCHOOL.whatsapp}?text=${encodeURIComponent(SCHOOL.whatsappMessage)}`} target="_blank" rel="noopener noreferrer">Chat via WhatsApp</a>
                  </Button>
                </div>
                )}
              </div>
            </div>

            {/* Side Highlights (Spans 4 cols) */}
            <div className="lg:col-span-4 flex flex-col gap-6">
              <div className="page-card page-tilt-card bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-[2.5rem] p-8 shadow-sm flex flex-col justify-center flex-1 transition-colors relative overflow-hidden group hover:border-(--color-forest-450)">
                 <div className="w-14 h-14 bg-(--color-forest-450)/10 dark:bg-(--color-forest-450)/30 rounded-2xl flex items-center justify-center mb-6 text-(--color-forest-450) group-hover:scale-110 transition-transform">
                    <MessageCircle className="w-8 h-8" />
                  </div>
                <h3 className="text-2xl font-black text-gray-900 dark:text-white leading-tight uppercase tracking-tight">Hubungi</h3>
                <p className="text-sm font-medium text-gray-500 dark:text-gray-400 mt-2">Respon Cepat & Ramah</p>
              </div>
              
              <div className="page-card bg-(--color-sun-500) dark:bg-(--color-sun-400) rounded-[2.5rem] p-8 shadow-md flex flex-col justify-center flex-1 transition-transform relative overflow-hidden group hover:scale-[1.02]">
                <div className="w-14 h-14 bg-white/20 rounded-2xl flex items-center justify-center mb-6 text-gray-900 group-hover:rotate-12 transition-transform">
                    <MapPin className="w-8 h-8" />
                  </div>
                <h3 className="text-2xl font-black text-gray-900 leading-tight uppercase tracking-tight">Kunjungi</h3>
                <p className="text-sm font-medium text-gray-800 mt-2">Lokasi Strategis & Nyaman</p>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* Contact Information Cards */}
      <section className="relative py-24 bg-(--color-paper-50)/50 dark:bg-gray-950/50 backdrop-blur-md transition-colors duration-500">
        <div className="container relative z-10 px-4 mx-auto">
          <div className="page-cards-container grid max-w-6xl grid-cols-1 gap-8 mx-auto md:grid-cols-2 lg:grid-cols-4">
            {contactInfo.map((info, index) => {
              const Icon = info.icon
              return (
                <Card key={index} className="page-card page-tilt-card card-premium p-8 text-center glass dark:bg-gray-900/40 border-0 group transition-all hover:scale-[1.05]">
                  <div className="flex flex-col h-full">
                    <div className="flex items-center justify-center w-20 h-20 mx-auto mb-8 rounded-3xl bg-white/50 dark:bg-(--color-forest-450)/20 group-hover:bg-(--color-forest-450) transition-all duration-500 shadow-xl">
                      <Icon className="w-10 h-10 text-(--color-forest-450) group-hover:text-white transition-colors" />
                    </div>
                    <h3 className="mb-4 text-xl font-black text-gray-900 dark:text-white uppercase tracking-tight">{info.title}</h3>
                    <p className="mb-8 text-sm font-medium text-gray-600 dark:text-gray-400 leading-relaxed flex-grow">{info.content}</p>
                    <Button variant="outline-brand" size="lg" className="w-full rounded-2xl font-bold transition-all shadow-sm" asChild>
                      <a href={info.link} target="_blank" rel="noopener noreferrer">
                        {info.action}
                      </a>
                    </Button>
                  </div>
                </Card>
              )
            })}
          </div>

          {/* Office Hours */}
          <Card className="max-w-2xl mx-auto mt-8 dark:bg-gray-900 dark:border-gray-800">
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="flex items-center justify-center w-12 h-12 rounded-full bg-primary/10">
                  <Clock className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <CardTitle className="text-gray-900 dark:text-white">Jam Operasional</CardTitle>
                  <CardDescription className=" dark:text-gray-300">Waktu layanan kantor sekolah</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="flex items-center justify-between p-3 rounded-lg bg-(--color-forest-450)/10 dark:bg-gray-800">
                  <span className="font-medium text-gray-900 dark:text-white">Senin - Jumat</span>
                  <span className="font-semibold text-gray-700 dark:text-white">07:00 - 15:00 WITA</span>
                </div>
                <div className="flex items-center justify-between p-3 rounded-lg bg-(--color-forest-450)/10 dark:bg-gray-800">
                  <span className="font-medium text-gray-900 dark:text-white">Sabtu</span>
                  <span className="font-semibold text-gray-700 dark:text-white">07:00 - 12:00 WITA</span>
                </div>
                <div className="flex items-center justify-between p-3 rounded-lg bg-red-50 dark:bg-gray-800">
                  <span className="font-medium text-gray-900 dark:text-white">Minggu & Hari Libur</span>
                  <span className="font-semibold text-red-600 dark:text-white">Tutup</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Google Maps */}
      <section className="py-16 bg-muted/30 dark:bg-gray-900/30">
        <div className="container px-4 mx-auto">
          <div className="max-w-6xl mx-auto">
            <div className="mb-8 text-center">
              <h2 className="mb-4 text-3xl font-bold md:text-4xl text-gray-900 dark:text-white">Lokasi Sekolah</h2>
              <p className="text-gray-600 dark:text-gray-400">Temukan kami di Google Maps</p>
            </div>

            <div className="rounded-lg overflow-hidden shadow-lg h-[400px] md:h-[500px]">
              <iframe
                src={SCHOOL.mapsEmbed}
                loading="lazy"
                width="100%"
                height="100%"
                style={{ border: 0 }}
                allowFullScreen
                title="Lokasi SD Muhammadiyah 3 Samarinda di Google Maps"
                aria-label="Peta lokasi SD Muhammadiyah 3 Samarinda"
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>

            <div className="mt-6 text-center">
              <Button size="lg" asChild>
                <a href="https://maps.app.goo.gl/NAi8mFKdwBbPFgV87" target="_blank" rel="noopener noreferrer">
                  <MapPin className="w-5 h-5 mr-2" />
                  Buka di Google Maps
                </a>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Contact Form */}
      {/* <section className="py-16 bg-background dark:bg-gray-950">
        <div className="container px-4 mx-auto">
          <div className="max-w-3xl mx-auto">
            <div className="mb-12 text-center">
              <h2 className="mb-4 text-3xl font-bold md:text-4xl">Kirim Pesan</h2>
              <p className="text-muted-foreground">
                Isi formulir di bawah ini dan kami akan segera menghubungi Anda kembali
              </p>
            </div>

            <Card>
              <CardContent className="pt-6">
                <form className="space-y-6" onSubmit={handleContactSubmit}>
                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="name">
                        Nama Lengkap <span className="text-red-500">*</span>
                      </Label>
                      <div className="relative">
                        <User className="absolute w-4 h-4 transform -translate-y-1/2 left-3 top-1/2 text-muted-foreground" />
                        <Input id="name" placeholder="Nama Anda" className="pl-10" required />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="email">
                        Email <span className="text-red-500">*</span>
                      </Label>
                      <div className="relative">
                        <Mail className="absolute w-4 h-4 transform -translate-y-1/2 left-3 top-1/2 text-muted-foreground" />
                        <Input id="email" type="email" placeholder="email@contoh.com" className="pl-10" required />
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="phone">
                      No. Telepon <span className="text-red-500">*</span>
                    </Label>
                    <div className="relative">
                      <Phone className="absolute w-4 h-4 transform -translate-y-1/2 left-3 top-1/2 text-muted-foreground" />
                      <Input id="phone" type="tel" placeholder="08xxxxxxxxxx" className="pl-10" required />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="subject">
                      Subjek <span className="text-red-500">*</span>
                    </Label>
                    <Select required value={subject} onValueChange={setSubject}>
                      <SelectTrigger id="subject">
                        <SelectValue placeholder="Pilih subjek pesan" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="umum">Pertanyaan Umum</SelectItem>
                        <SelectItem value="pendaftaran">Pendaftaran</SelectItem>
                        <SelectItem value="pembayaran">Pembayaran</SelectItem>
                        <SelectItem value="pengaduan">Pengaduan</SelectItem>
                        <SelectItem value="lainnya">Lainnya</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="message">
                      Pesan <span className="text-red-500">*</span>
                    </Label>
                    <div className="relative">
                      <MessageSquare className="absolute w-4 h-4 left-3 top-3 text-muted-foreground" />
                      <Textarea
                        id="message"
                        placeholder="Tulis pesan Anda di sini..."
                        className="pl-10 min-h-[150px]"
                        maxLength={500}
                        required
                      />
                    </div>
                    <p className="text-xs text-right text-muted-foreground">Maksimal 500 karakter</p>
                  </div>

                  <Button size="lg" className="w-full" type="submit">
                    <Send className="w-5 h-5 mr-2" />
                    Kirim Pesan
                  </Button>

                  <p className="text-xs text-center text-muted-foreground">
                    Dengan mengirim pesan, Anda menyetujui kebijakan privasi kami
                  </p>
                </form>
              </CardContent>
            </Card>
          </div>
        </div>
      </section> */}

      {/* Department Contacts */}
      <section className="py-16 bg-muted/30 dark:bg-gray-900/30">
        <div className="container px-4 mx-auto">
          <div className="max-w-5xl mx-auto">
            <div className="mb-12 text-center">
              <h2 className="mb-4 text-3xl font-bold md:text-4xl text-gray-900 dark:text-white">Kontak Admin</h2>
              <p className="text-gray-600 dark:text-gray-400">Hubungi admin terkait untuk keperluan spesifik</p>
            </div>

            <div className="grid gap-6 md:grid-cols-3">
              {departments.map((dept, index) => (
                <Card key={index} className="card-premium p-6 transition-all hover:scale-[1.02] dark:bg-gray-900/60 border-0 glass">
                  <div className="flex flex-col items-center text-center">
                    <div className="w-16 h-16 bg-(--color-forest-450)/10 dark:bg-(--color-forest-450)/30 rounded-2xl flex items-center justify-center mb-6 shadow-inner">
                      <Phone className="w-8 h-8 text-(--color-forest-450)" />
                    </div>
                    <h3 className="text-xl font-black text-gray-900 dark:text-white uppercase tracking-tight mb-2">{dept.name}</h3>
                    <p className="text-sm font-bold text-gray-500 dark:text-gray-400 mb-6 uppercase tracking-widest text-[10px]">PIC: {dept.pic}</p>
                    <Button
                      asChild
                      size="lg"
                      className="w-full rounded-2xl font-black bg-(--color-forest-450) hover:bg-(--color-forest-500) text-white shadow-xl hover:scale-[1.05] transition-all uppercase tracking-widest text-xs h-12"
                    >
                      <a
                        href={`https://wa.me/${dept.wa}`}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Hubungi: {dept.phone}
                      </a>
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Social Media */}
      <section className="py-16 transition-colors duration-300 bg-background dark:bg-gray-950">
        <div className="container px-4 mx-auto">
          <div className="max-w-4xl mx-auto">
            <div className="mb-12 text-center">
              <h2 className="mb-4 text-3xl font-bold md:text-4xl text-gray-900 dark:text-white">Ikuti Media Sosial Kami</h2>
              <p className="text-gray-600 dark:text-gray-400">Dapatkan update terkini tentang kegiatan sekolah</p>
            </div>

            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {socialMedia.map((social, index) => {
                const Icon = social.icon
                return (
                  <Card
                    key={index}
                    className="card-premium p-8 text-center transition-all hover:scale-[1.05] group dark:bg-gray-900/60 border-0 glass overflow-hidden relative"
                  >
                    <div className="flex flex-col h-full items-center">
                      <div
                        className={`w-20 h-20 rounded-3xl ${social.color} flex items-center justify-center mb-6 transition-all duration-500 shadow-xl brightness-110 filter drop-shadow-[0_10px_15px_rgba(0,0,0,0.1)] group-hover:rotate-12`}
                      >
                        <Icon className="w-10 h-10 text-white brightness-125" />
                      </div>
                      <h3 className="text-2xl font-black text-gray-900 dark:text-white uppercase tracking-tight mb-2">{social.name}</h3>
                      <p className="mb-8 text-xs font-bold text-gray-600 dark:text-gray-400 uppercase tracking-widest">{social.handle}</p>
                      <Button
                        asChild
                        variant="outline-brand"
                        size="lg"
                        className="mt-auto w-full rounded-2xl font-black transition-all uppercase tracking-widest text-[10px] h-11"
                      >
                        <a href={social.link} target="_blank" rel="noopener noreferrer">
                          Kunjungi Profile
                        </a>
                      </Button>
                    </div>
                  </Card>
                )
              })}
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
