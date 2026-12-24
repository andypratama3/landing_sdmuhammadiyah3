'use client'

import { useMemo, useState, useEffect } from "react"
import { useParams } from "next/navigation"
import Image from "next/image"
import Link from "next/link"

import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { Skeleton } from "@/components/ui/skeleton"
import { Alert, AlertDescription } from "@/components/ui/alert"
import {
  Calendar,
  ImageIcon,
  ArrowLeft,
  Share2,
  Facebook,
  Twitter,
  Linkedin,
  AlertCircle,
  RefreshCw,
  ExternalLink,
  Eye,
  ChevronLeft,
  ChevronRight,
} from "lucide-react"

import { useApi } from "@/hooks/useApi"
import { Gallery } from "@/types/gallery.types"
import { PageHeader } from "@/components/page-header"
import { resolveImageUrl } from "@/lib/image-url"
import { getGalleryPhotos } from "@/lib/gallery-photos"

export default function GaleriDetailPage() {
  const params = useParams()
  const slug = (params?.slug as string) || ''
  const [selectedImage, setSelectedImage] = useState<number>(0)
  const [touchStart, setTouchStart] = useState<number | null>(null)
  const [touchEnd, setTouchEnd] = useState<number | null>(null)
  const touchThreshold = 50

  // ✅ Fetch gallery detail
  const {
    data: galleryResponse,
    loading: galleryLoading,
    error: galleryError,
    refetch: refetchGallery
  } = useApi<{ data: Gallery }>(`/gallery/${encodeURIComponent(slug)}`, {
    cache: true,
    cacheTTL: 300000,
    immediate: !!slug
  })

  // Extract gallery from nested response
  const gallery = useMemo(() => {
    if (!galleryResponse) return null
    if (galleryResponse.data) {
      return galleryResponse.data
    }
    return galleryResponse as unknown as Gallery
  }, [galleryResponse])

  // Parse gallery photos (photos array or legacy comma-separated foto)
  const images = useMemo(() => {
    return getGalleryPhotos(gallery)
  }, [gallery])

  // Use cover as first image if available dengan tracking path
  const allImages = useMemo(() => {
    if (!gallery) return []
    const imgs: Array<{ src: string; isCover: boolean }> = []

    if (gallery.cover) {
      imgs.push({ src: gallery.cover, isCover: true })
    }

    images.forEach(img => {
      imgs.push({ src: img, isCover: false })
    })

    return imgs
  }, [gallery, images])

  // Helper untuk mendapatkan path image yang benar
  const getImagePath = (img: { src: string; isCover: boolean }) => {
    if (img.isCover) {
      return resolveImageUrl(img.src, "img/gallery/cover")
    } else {
      return resolveImageUrl(img.src, "img/gallery")
    }
  }

  // Helper to convert video URLs to embeddable format
  const getEmbedUrl = (url: string): { embedUrl: string; type: string } => {
    if (!url) return { embedUrl: '', type: '' }

    // YouTube - support berbagai format
    // Format 1: https://www.youtube.com/embed/QV39EM-jFX0?si=tow2G9oUeqoee9sr
    // Format 2: https://www.youtube.com/watch?v=QV39EM-jFX0
    // Format 3: https://youtu.be/QV39EM-jFX0
    const youtubeMatch = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/)|youtu\.be\/)([a-zA-Z0-9_-]+)/)


    if (youtubeMatch) {
      const videoId = youtubeMatch[1]
      return {
        embedUrl: `https://www.youtube.com/embed/${videoId}?modestbranding=1&rel=0&showinfo=0&fs=1&widgetid=1`,
        type: 'youtube'
      }
    }

    // TikTok
    if (url.includes('tiktok.com')) {
      return {
        embedUrl: url,
        type: 'tiktok'
      }
    }

    // Vimeo
    const vimeoMatch = url.match(/vimeo\.com\/(\d+)/)
    if (vimeoMatch) {
      return {
        embedUrl: `https://player.vimeo.com/video/${vimeoMatch[1]}`,
        type: 'vimeo'
      }
    }

    // Already an embed URL or other iframe-compatible source
    if (url.includes('embed') || url.includes('player')) {
      return {
        embedUrl: url,
        type: 'other'
      }
    }

    return {
      embedUrl: url,
      type: 'unknown'
    }
  }

  const videoEmbed = useMemo(() => {
    return gallery?.link ? getEmbedUrl(gallery.link) : null
  }, [gallery?.link])

  // ✅ Build query string untuk related galleries (same category)
  const relatedQueryString = useMemo(() => {
    if (!gallery?.gallery_kategori || gallery.gallery_kategori.length === 0) return ''
    const categoryName = gallery.gallery_kategori[0].name
    return `category=${encodeURIComponent(categoryName.toLowerCase())}`
  }, [gallery?.gallery_kategori])

  // ✅ Fetch related galleries
  const {
    data: relatedResponse,
    loading: relatedLoading
  } = useApi<Gallery[]>(
    `/gallery${relatedQueryString ? `?${relatedQueryString}` : ''}`,
    {
      cache: true,
      cacheTTL: 300000,
      immediate: !!relatedQueryString && relatedQueryString !== ''
    }
  )

  // Format date
  const formatDate = (dateString: string) => {
    try {
      const date = new Date(dateString)
      return date.toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'long',
        year: 'numeric'
      })
    } catch {
      return dateString
    }
  }

  // Navigation handlers
  const goToPrevious = () => {
    setSelectedImage((prev) =>
      prev === 0 ? allImages.length - 1 : prev - 1
    )
  }

  const goToNext = () => {
    setSelectedImage((prev) =>
      prev === allImages.length - 1 ? 0 : prev + 1
    )
  }

  // Touch handlers untuk swipe
  const handleTouchStart = (e: React.TouchEvent) => {
    setTouchStart(e.targetTouches[0].clientX)
  }

  const handleTouchMove = (e: React.TouchEvent) => {
    setTouchEnd(e.targetTouches[0].clientX)
  }

  const handleTouchEnd = () => {
    if (!touchStart || !touchEnd) return

    const distance = touchStart - touchEnd
    const isLeftSwipe = distance > touchThreshold
    const isRightSwipe = distance < -touchThreshold

    if (isLeftSwipe) {
      goToNext()
    } else if (isRightSwipe) {
      goToPrevious()
    }
  }

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') {
        goToPrevious()
      } else if (e.key === 'ArrowRight') {
        goToNext()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [allImages.length])

  // Get first image for preview
  const getFirstImage = (foto: string | null, cover: string | null) => {
    if (cover) return cover
    if (!foto) return null
    const images = foto.split(',')
    return images[0]?.trim() || null
  }

  // Meta info
  const pageTitle = gallery
    ? `${gallery.name} - Gallery SD Muhammadiyah 3 Samarinda`
    : "Gallery - SD Muhammadiyah 3 Samarinda"

  const pageDescription = gallery
    ? `Dokumentasi kegiatan ${gallery.name} di SD Muhammadiyah 3 Samarinda`
    : ""

  // Share handlers
  const handleShare = (platform: 'facebook' | 'twitter' | 'linkedin' | 'native') => {
    if (typeof window === 'undefined') return

    const url = encodeURIComponent(window.location.href)
    const title = encodeURIComponent(gallery?.name || '')

    const shareUrls = {
      facebook: `https://www.facebook.com/sharer/sharer.php?u=${url}`,
      twitter: `https://twitter.com/intent/tweet?url=${url}&text=${title}`,
      linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${url}`,
    }

    if (platform === 'native') {
      if (navigator.share) {
        navigator.share({
          title: gallery?.name || '',
          text: pageDescription,
          url: window.location.href,
        }).catch(() => { })
      } else {
        navigator.clipboard.writeText(window.location.href)
          .then(() => alert('Link berhasil disalin!'))
          .catch(() => alert('Gagal menyalin link'))
      }
    } else {
      window.open(shareUrls[platform], '_blank', 'noopener,noreferrer')
    }
  }

  // Loading state
  if (galleryLoading) {
    return (
      <>
        <div className="min-h-screen bg-background">
          {/* Header */}
          <section className="relative py-12 text-white bg-linear-to-br from-(--color-forest-700) via-(--color-forest-500) to-(--color-forest-600)">
            <div className="container px-4 mx-auto">
              <Skeleton className="w-40 h-10 bg-white/20" />
            </div>
          </section>

          {/* Main Content */}
          <section className="py-12">
            <div className="container px-4 mx-auto">
              <div className="grid gap-8 lg:grid-cols-3">
                <div className="lg:col-span-2">
                  <Skeleton className="w-24 h-6 mb-4" />
                  <Skeleton className="w-full h-12 mb-4" />
                  <div className="flex gap-4 mb-6">
                    <Skeleton className="w-32 h-4" />
                    <Skeleton className="w-24 h-4" />
                  </div>
                  <Skeleton className="w-full h-[400px] mb-8 rounded-lg" />
                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
                    {Array.from({ length: 4 }).map((_, i) => (
                      <Skeleton key={i} className="w-full aspect-square" />
                    ))}
                  </div>
                </div>
                <div className="space-y-6">
                  <Card>
                    <CardHeader>
                      <Skeleton className="w-full h-32" />
                    </CardHeader>
                  </Card>
                </div>
              </div>
            </div>
          </section>
        </div>
      </>
    )
  }

  // Error state
  if (galleryError || !gallery) {
    return (
      <>
        <div className="min-h-screen bg-background">
          <section className="relative py-12 text-white bg-linear-to-br from-(--color-forest-700) via-(--color-forest-500) to-(--color-forest-600)">
            <div className="container px-4 mx-auto">
              <Link href="/galeri">
                <Button variant="ghost" className="text-white hover:bg-white/20">
                  <ArrowLeft className="w-4 h-4 mr-2" />
                  Kembali ke Gallery
                </Button>
              </Link>
            </div>
          </section>

          <section className="py-12">
            <div className="container px-4 mx-auto">
              <Alert variant="destructive" className="max-w-2xl mx-auto">
                <AlertCircle className="w-4 h-4" />
                <AlertDescription className="flex items-center justify-between">
                  <span>
                    {galleryError
                      ? "Terjadi kesalahan saat memuat gallery."
                      : "Gallery tidak ditemukan."}
                  </span>
                  {galleryError && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => refetchGallery()}
                      className="ml-4"
                    >
                      <RefreshCw className="w-4 h-4 mr-2" />
                      Coba Lagi
                    </Button>
                  )}
                </AlertDescription>
              </Alert>
            </div>
          </section>
        </div>
      </>
    )
  }

  return (
    <>
      <div className="min-h-screen bg-white dark:bg-gray-950 transition-colors duration-500 overflow-hidden relative">
        {/* Animated Background Blobs */}
        <div className="absolute top-20 left-10 w-64 h-64 bg-(--color-forest-700)/5 rounded-full blur-[100px] animate-blob pointer-events-none" />
        <div className="absolute top-40 right-20 w-80 h-80 bg-(--color-sun-500)/5 rounded-full blur-[120px] animate-blob animation-delay-2000 pointer-events-none" />
        <div className="absolute bottom-40 left-1/3 w-96 h-96 bg-(--color-teal-400)/5 rounded-full blur-[150px] animate-blob animation-delay-4000 pointer-events-none" />

        <PageHeader
          title={gallery.name}
          description="Galeri Aktivitas Sekolah Kreatif SD Muhammadiyah 3 Samarinda"
          breadcrumbs={[{ label: "Beranda", href: "/" }, { label: "Galeri", href: "/galeri" }, { label: gallery.name }]}
        />

        {/* Main Content */}
        <section className="container px-4 py-8 mx-auto sm:px-6 sm:py-10 lg:px-8">
          <div className="container px-4 mx-auto">
            <div className="grid gap-8 grid-cols-1 lg:grid-cols-3">
              {/* Gallery Content */}
              <div className="lg:col-span-2 min-w-0">
                <article className="bg-white dark:bg-gray-900/40 rounded-[1.5rem] p-8 md:p-12 shadow-2xl border border-gray-100 dark:border-white/5 card-premium glass">
                  {/* Gallery Header */}
                  <div className="mb-8">
                    {gallery.gallery_kategori && gallery.gallery_kategori.length > 0 && (
                      <div className="flex flex-wrap gap-2 mb-4">
                        {gallery.gallery_kategori.map((cat) => (
                          <Badge key={cat.id} className="bg-(--color-forest-700)/10 text-(--color-forest-700) border-(--color-forest-700)/10 px-4 py-1.5 font-black uppercase tracking-widest text-[10px] rounded-full">
                            {cat.name}
                          </Badge>
                        ))}
                      </div>
                    )}
                    <div className="flex flex-wrap items-center gap-4 mb-6 text-[10px] font-black uppercase tracking-widest text-gray-500 dark:text-gray-400 pb-6 border-b border-gray-100 dark:border-white/5">
                      <div className="flex items-center gap-2 px-4 py-2 bg-gray-50 dark:bg-gray-800/50 rounded-xl">
                        <Calendar className="w-4 h-4 text-(--color-forest-700)" />
                        <span>{formatDate(gallery.created_at)}</span>
                      </div>
                      <div className="flex items-center gap-2 px-4 py-2 bg-gray-50 dark:bg-gray-800/50 rounded-xl">
                        <ImageIcon className="w-4 h-4 text-(--color-forest-700)" />
                        <span>{allImages.length} Foto</span>
                      </div>
                    </div>
                  </div>

                  {/* Main Image */}
                  {allImages.length > 0 ? (
                    <div className="relative w-full mb-12 overflow-hidden bg-gray-100 dark:bg-gray-900 shadow-2xl rounded-[1.5rem] group h-[400px] sm:h-[500px] lg:h-[600px] border border-gray-100 dark:border-white/5">
                      <div className="absolute inset-0 bg-gradient-to-br from-(--color-forest-700)/5 to-(--color-sun-500)/5 z-10 pointer-events-none"></div>
                      {/* Image Container */}
                      <div
                        className="relative w-full h-full cursor-grab active:cursor-grabbing"
                        onTouchStart={handleTouchStart}
                        onTouchMove={handleTouchMove}
                        onTouchEnd={handleTouchEnd}
                      >
                        <Image
                          src={getImagePath(allImages[selectedImage])}
                          alt={gallery.name}
                          fill
                          sizes="(max-width: 1024px) 100vw, 800px"
                          className="object-contain p-4 sm:p-8 transition-transform duration-700"
                          priority
                          onError={(e) => {
                            const target = e.target as HTMLImageElement
                            target.src = "/placeholder.svg"
                          }}
                        />
                      </div>

                      {/* Navigation Buttons - Show on hover */}
                      {allImages.length > 1 && (
                        <>
                          <button
                            onClick={goToPrevious}
                            className="absolute p-4 text-white transition-all -translate-y-1/2 rounded-full opacity-0 left-6 top-1/2 bg-black/40 backdrop-blur-md hover:bg-(--color-forest-700) group-hover:opacity-100 shadow-xl z-20"
                            aria-label="Previous image"
                          >
                            <ChevronLeft className="w-8 h-8" />
                          </button>
                          <button
                            onClick={goToNext}
                            className="absolute p-4 text-white transition-all -translate-y-1/2 rounded-full opacity-0 right-6 top-1/2 bg-black/40 backdrop-blur-md hover:bg-(--color-forest-700) group-hover:opacity-100 shadow-xl z-20"
                            aria-label="Next image"
                          >
                            <ChevronRight className="w-8 h-8" />
                          </button>
                        </>
                      )}

                      {/* Image Counter */}
                      {allImages.length > 1 && (
                        <div className="absolute px-6 py-2 text-xs font-black uppercase tracking-widest text-white rounded-full bg-black/40 backdrop-blur-md top-6 right-6 border border-white/10 z-20">
                          {selectedImage + 1} / {allImages.length}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="flex items-center justify-center w-full mb-12 bg-gray-100 dark:bg-gray-900 rounded-[1.5rem] aspect-video border border-dashed border-gray-300 dark:border-white/10">
                      <ImageIcon className="w-20 h-20 text-gray-300 dark:text-gray-700" />
                    </div>
                  )}

                  {/* Thumbnails */}
                  {allImages.length > 1 && (
                    <div className="mb-8">
                      <h3 className="mb-4 text-lg font-black uppercase tracking-tight text-gray-900 dark:text-white">Foto Lainnya</h3>
                      <div className="grid gap-3 sm:grid-cols-4 md:grid-cols-5">
                        {allImages.map((img, index) => (
                          <button
                            key={index}
                            onClick={() => setSelectedImage(index)}
                            className={`relative overflow-hidden rounded-xl aspect-square group transition-all duration-300 ${selectedImage === index
                                ? 'ring-2 ring-(--color-forest-700) ring-offset-2 ring-offset-white dark:ring-offset-gray-900 scale-105 shadow-xl'
                                : 'hover:scale-105'
                              }`}
                          >
                            <Image
                              src={getImagePath(img)}
                              alt={`${gallery.name} - ${index + 1}`}
                              fill
                              sizes="(max-width: 640px) 100vw, (max-width: 768px) 25vw, 150px"
                              className="object-cover object-center transition-transform duration-300 group-hover:scale-110"
                              onError={(e) => {
                                const target = e.target as HTMLImageElement
                                target.src = "/placeholder.svg"
                              }}
                            />
                            {selectedImage === index && (
                              <div className="absolute inset-0 flex items-center justify-center bg-black/40 rounded-xl">
                                <Eye className="w-6 h-6 text-white" />
                              </div>
                            )}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Embedded Video */}
                  {videoEmbed && videoEmbed.embedUrl && (
                    <div className="mb-8">
                      <h3 className="mb-4 text-lg font-black uppercase tracking-tight text-gray-900 dark:text-white">Video Kegiatan</h3>
                      <div className="overflow-hidden bg-black rounded-2xl aspect-video shadow-2xl">
                        {videoEmbed.type === 'tiktok' ? (
                          <div className="flex items-center justify-center w-full h-full bg-black">
                            <iframe
                              src={`https://www.tiktok.com/embed/v2/${extractTikTokId(videoEmbed.embedUrl)}`}
                              width="100%"
                              height="100%"
                              frameBorder="0"
                              allow="autoplay"
                              allowFullScreen
                              title={`Video ${gallery.name}`}
                            />
                          </div>
                        ) : videoEmbed.type === 'youtube' ? (
                          <iframe
                            src={videoEmbed.embedUrl}
                            className="w-full h-full"
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                            title={`Video ${gallery.name}`}
                            referrerPolicy="strict-origin-when-cross-origin"
                            loading="lazy"
                            allowFullScreen={true}
                          />
                        ) : (
                          <iframe
                            src={videoEmbed.embedUrl}
                            className="w-full h-full"
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                            allowFullScreen
                            title={`Video ${gallery.name}`}
                          />
                        )}
                      </div>
                    </div>
                  )}

                  <Separator className="my-8" />

                  {/* Share Buttons */}
                  <div className="bg-gray-50 dark:bg-gray-800/50 rounded-2xl p-6">
                    <p className="text-sm font-bold text-gray-500 dark:text-gray-400 mb-4 uppercase tracking-widest">Bagikan Galeri</p>
                    <div className="flex gap-2">
                      <Button
                        size="icon"
                        variant="outline"
                        className="rounded-xl border-gray-200 dark:border-gray-800 hover:bg-[#1877F2] hover:text-white hover:border-[#1877F2] transition-all"
                        onClick={() => handleShare('facebook')}
                      >
                        <Facebook className="w-4 h-4" />
                      </Button>
                      <Button
                        size="icon"
                        variant="outline"
                        className="rounded-xl border-gray-200 dark:border-gray-800 hover:bg-[#1DA1F2] hover:text-white hover:border-[#1DA1F2] transition-all"
                        onClick={() => handleShare('twitter')}
                      >
                        <Twitter className="w-4 h-4" />
                      </Button>
                      <Button
                        size="icon"
                        variant="outline"
                        className="rounded-xl border-gray-200 dark:border-gray-800 hover:bg-[#0A66C2] hover:text-white hover:border-[#0A66C2] transition-all"
                        onClick={() => handleShare('linkedin')}
                      >
                        <Linkedin className="w-4 h-4" />
                      </Button>
                      <Button
                        size="icon"
                        variant="outline"
                        className="rounded-xl border-gray-200 dark:border-gray-800 hover:bg-(--color-forest-700) hover:text-white hover:border-(--color-forest-700) transition-all"
                        onClick={() => handleShare('native')}
                      >
                        <Share2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </article>
              </div>

              {/* Sidebar */}
              <div className="space-y-6">
                {/* Info Card */}
                <Card className="border-0 shadow-2xl rounded-[1.5rem] bg-white dark:bg-gray-900/40 card-premium glass overflow-hidden">
                  <div className="bg-(--color-forest-700) p-8 text-white relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -translate-y-1/2 translate-x-1/2 blur-2xl" />
                    <h3 className="text-xl font-black uppercase tracking-tight relative z-10 transition-colors">
                      Informasi Detail
                    </h3>
                  </div>
                  <CardContent className="p-8 space-y-8">
                    <div className="flex items-center gap-4 group">
                      <div className="w-12 h-12 rounded-2xl bg-(--color-forest-700)/10 dark:bg-(--color-forest-700)/20 flex items-center justify-center border border-(--color-forest-700)/10 transition-transform group-hover:rotate-12">
                        <Calendar className="w-6 h-6 text-(--color-forest-700)" />
                      </div>
                      <div>
                        <p className="text-[10px] font-black uppercase tracking-widest text-(--color-forest-700) mb-1">Tanggal</p>
                        <p className="text-base font-bold text-gray-900 dark:text-white uppercase tracking-tight">{formatDate(gallery.created_at)}</p>
                      </div>
                    </div>

                    <Separator className="bg-gray-100 dark:bg-white/5" />

                    <div className="flex items-center gap-4 group">
                      <div className="w-12 h-12 rounded-2xl bg-(--color-forest-700)/10 dark:bg-(--color-forest-700)/20 flex items-center justify-center border border-(--color-forest-700)/10 transition-transform group-hover:rotate-12">
                        <ImageIcon className="w-6 h-6 text-(--color-forest-700)" />
                      </div>
                      <div>
                        <p className="text-[10px] font-black uppercase tracking-widest text-(--color-forest-700) mb-1">Dokumentasi</p>
                        <p className="text-base font-bold text-gray-900 dark:text-white uppercase tracking-tight">{allImages.length} Foto</p>
                      </div>
                    </div>

                    {videoEmbed && videoEmbed.embedUrl && (
                      <>
                        <Separator className="bg-gray-100 dark:bg-white/5" />
                        <div className="flex items-center gap-4 group">
                          <div className="w-12 h-12 rounded-2xl bg-(--color-forest-700)/10 dark:bg-(--color-forest-700)/20 flex items-center justify-center border border-(--color-forest-700)/10 transition-transform group-hover:rotate-12">
                            <ExternalLink className="w-6 h-6 text-(--color-forest-700)" />
                          </div>
                          <div>
                            <p className="text-[10px] font-black uppercase tracking-widest text-(--color-forest-700) mb-1">Media</p>
                            <p className="text-base font-bold text-gray-900 dark:text-white uppercase tracking-tight">Video Tersedia</p>
                          </div>
                        </div>
                      </>
                    )}

                    {gallery.gallery_kategori && gallery.gallery_kategori.length > 0 && (
                      <>
                        <Separator className="bg-gray-100 dark:bg-white/5" />
                        <div>
                          <p className="mb-4 text-[10px] font-black uppercase tracking-widest text-(--color-forest-700)">Kategori</p>
                          <div className="flex flex-wrap gap-2">
                            {gallery.gallery_kategori.map((cat) => (
                              <Badge key={cat.id} className="bg-(--color-forest-700)/10 text-(--color-forest-700) border-(--color-forest-700)/10 px-4 py-1.5 font-black uppercase tracking-widest text-[9px] rounded-lg">
                                {cat.name}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      </>
                    )}
                  </CardContent>
                </Card>

                {/* Related Galleries */}
                {relatedResponse && relatedResponse.length > 0 && (
                  <Card className="border-0 shadow-2xl rounded-[1.5rem] bg-white dark:bg-gray-900/40 card-premium glass overflow-hidden">
                    <div className="bg-(--color-sun-500) p-8 text-gray-900 relative overflow-hidden">
                      <div className="absolute top-0 right-0 w-32 h-32 bg-white/20 rounded-full -translate-y-1/2 translate-x-1/2 blur-2xl" />
                      <h3 className="text-xl font-black uppercase tracking-tight relative z-10">Galeri Terkait</h3>
                    </div>
                    <CardContent className="p-8 space-y-4">
                      {relatedResponse.slice(0, 3).map((item: Gallery) => {
                        const firstFoto = getGalleryPhotos(item)[0]
                        const relatedMainImage = item.cover
                          ? resolveImageUrl(item.cover, "img/gallery/cover")
                          : firstFoto
                            ? resolveImageUrl(firstFoto, "img/gallery")
                            : "/placeholder.svg"

                        return (
                          <Link key={item.id} href={`/galeri/${item.slug}`} className="block group">
                            <div className="flex gap-4 p-4 rounded-2xl bg-gray-50 dark:bg-gray-800/50 hover:bg-(--color-forest-700)/5 dark:hover:bg-(--color-forest-700)/10 transition-all duration-300">
                              <div className="relative flex-shrink-0 w-20 h-20 overflow-hidden rounded-xl shadow-lg">
                                <Image
                                  src={relatedMainImage}
                                  alt={item.name}
                                  fill
                                  sizes="80px"
                                  className="object-cover object-center transition-transform duration-500 group-hover:scale-110"
                                  onError={(e) => {
                                    const target = e.target as HTMLImageElement
                                    target.src = "/placeholder.svg"
                                  }}
                                />
                              </div>
                              <div className="flex-1 min-w-0 flex flex-col justify-center">
                                <h4 className="text-sm font-black text-gray-900 dark:text-white transition-colors line-clamp-2 group-hover:text-(--color-forest-700) leading-tight">
                                  {item.name}
                                </h4>
                                <p className="mt-2 text-[10px] font-black uppercase tracking-widest text-gray-500 dark:text-gray-400">
                                  {formatDate(item.created_at)}
                                </p>
                              </div>
                            </div>
                          </Link>
                        )
                      })}
                    </CardContent>
                  </Card>
                )}
              </div>
            </div>
          </div>
        </section>
      </div>
    </>
  )
}

// Helper function to extract TikTok video ID
function extractTikTokId(url: string): string {
  const match = url.match(/(?:tiktok\.com\/@[^/]+\/video\/|video\/)(\d+)/)
  return match ? match[1] : ''
}