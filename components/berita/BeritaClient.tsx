'use client';

import { useState, useEffect, useMemo, useRef } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Calendar, Clock, User, Search, ArrowRight, TrendingUp, AlertCircle, RefreshCw, Loader2, Eye, X } from "lucide-react"
import Image from "next/image"
import Link from "next/link"
import { useApi } from "@/hooks/useApi"
import PageAnimations from "@/components/PageAnimations"
import { Skeleton } from "@/components/ui/skeleton"
import { Alert, AlertDescription } from "@/components/ui/alert"
import {
  Berita,
  CategoryCountResponse,
  PopularBeritaResponse,
} from "@/types";

import { useDebounce } from "@/hooks/useDebounce"
import { resolveImageUrl } from "@/lib/image-url"

function timeAgo(dateString: string) {
  const date = new Date(dateString)
  const seconds = Math.floor((Date.now() - date.getTime()) / 1000)

  const rtf = new Intl.RelativeTimeFormat('id-ID', {
    numeric: 'auto',
  })

  if (seconds < 60) {
    return rtf.format(-seconds, 'second')
  }

  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) {
    return rtf.format(-minutes, 'minute')
  }

  const hours = Math.floor(minutes / 60)
  if (hours < 24) {
    return rtf.format(-hours, 'hour')
  }

  const days = Math.floor(hours / 24)
  return rtf.format(-days, 'day')
}

type CategoryCount = {
  category: string
  total: number
}

export default function BeritaPage({
  initialNews = [],
  initialCategories = [],
  initialPopular = [],
}: {
  initialNews?: Berita[];
  initialCategories?: CategoryCount[];
  initialPopular?: Berita[];
}) {
  const [searchInput, setSearchInput] = useState("")
  const [selectedCategory, setSelectedCategory] = useState("semua")
  const [currentPage, setCurrentPage] = useState(1)

  // Ref untuk scroll target
  const contentRef = useRef<HTMLDivElement>(null)

  // Debounce search query with 500ms delay
  const debouncedSearchQuery = useDebounce(searchInput, 500)

  // Track if user is typing
  const isTyping = searchInput !== debouncedSearchQuery

  // Build query string with pagination, category, and search
  const queryString = useMemo(() => {
    const params = new URLSearchParams()
    params.set('page', currentPage.toString())

    if (selectedCategory !== "semua") {
      params.set('category', selectedCategory)
    }

    if (debouncedSearchQuery.trim()) {
      params.set('search', debouncedSearchQuery.trim())
    }

    return params.toString()
  }, [currentPage, selectedCategory, debouncedSearchQuery])

  const {
    data: newsData,
    meta: paginationMeta,
    links: paginationLinks,
    loading: newsLoading,
    error: newsError,
    refetch: refetchNews,
    response: newsResponse
  } = useApi<Berita[]>(`/berita?${queryString}`, {
    cache: true,
    cacheTTL: 300000,
    immediate: true
  })

  // Fetch category counts
  const {
    data: categoryData,
    loading: categoryLoading
  } = useApi<CategoryCount[]>('/berita-count-data', {
    cache: true,
    cacheTTL: 600000,
    immediate: true
  })

  // Process categories
  const categories = useMemo(() => {
    const cats = [{ name: "Semua", count: 0, value: "semua" }]
    const seen = new Set<string>(["semua"])

    if (categoryData && Array.isArray(categoryData)) {
      const totalCount = categoryData.reduce((sum, cat) => sum + (cat.total || 0), 0)
      cats[0].count = totalCount

      categoryData.forEach(cat => {
        const category = cat.category ?? ''
        const value = category.toLowerCase()
        if (!category || seen.has(value)) return
        seen.add(value)
        cats.push({
          name: category.charAt(0).toUpperCase() + category.slice(1),
          count: cat.total || 0,
          value
        })
      })
    }

    return cats
  }, [categoryData])

  // Get popular posts
  const {
    data: popularData,
    loading: popularPostsLoading
  } = useApi<Berita[]>(`/berita-popular`, {
    cache: true,
    cacheTTL: 300000,
    immediate: true
  })

  const popularPosts = useMemo<Berita[]>(() => {
    if (!popularData) return []
    return Array.isArray(popularData) ? popularData.slice(0, 10) : []
  }, [popularData])

  // Featured news - ALWAYS from original data (first page, no filter only)
  const featuredNews = useMemo(() => {
    if (!newsData || newsData.length === 0) return null
    return newsData[0]
  }, [newsData])

  // Regular news for list (skip featured only on page 1, no filters)
  const regularNews = useMemo(() => {
    if (!newsData || newsData.length === 0) return []

    // Only skip featured on first page when no filter
    if (currentPage === 1 && selectedCategory === "semua" && !debouncedSearchQuery.trim()) {
      return newsData.slice(1)
    }

    return newsData
  }, [newsData, currentPage, selectedCategory, debouncedSearchQuery])

  // Reset ke halaman 1 saat filter berubah (adjust state during render, tanpa effect)
  const filterKey = [debouncedSearchQuery, selectedCategory].join("|")
  const [prevFilterKey, setPrevFilterKey] = useState(filterKey)
  if (prevFilterKey !== filterKey) {
    setPrevFilterKey(filterKey)
    setCurrentPage(1)
  }

  // ✅ AUTO SCROLL saat currentPage berubah
  useEffect(() => {
    if (contentRef.current) {
      // Alternative: scroll ke top page
      window.scrollTo({
        top: 0,
        behavior: 'smooth'
      })
    }
  }, [currentPage])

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

  const stripHtml = (html: string, maxLength = 150) => {
    if (!html) return ""
    const text = html.replace(/<[^>]*>/g, '')
    return text.length > maxLength ? text.substring(0, maxLength) + '...' : text
  }

  // ✅ Handler untuk pagination dengan scroll
  const handlePageChange = (page: number) => {
    setCurrentPage(page)
  }

  // Generate page numbers array
  const pageNumbers = useMemo(() => {
    if (!paginationMeta) return []

    const pages: (number | string)[] = []
    const maxVisible = 5
    let startPage = Math.max(1, paginationMeta.current_page - 2)
    const endPage = Math.min(paginationMeta.last_page, startPage + maxVisible - 1)

    if (endPage - startPage < maxVisible - 1) {
      startPage = Math.max(1, endPage - maxVisible + 1)
    }

    if (startPage > 1) {
      pages.push(1)
      if (startPage > 2) {
        pages.push('...')
      }
    }

    for (let i = startPage; i <= endPage; i++) {
      pages.push(i)
    }

    if (endPage < paginationMeta.last_page) {
      if (endPage < paginationMeta.last_page - 1) {
        pages.push('...')
      }
      pages.push(paginationMeta.last_page)
    }

    return pages
  }, [paginationMeta])

  const isSearching = isTyping || newsLoading

  return (
    <>
      <div className="min-h-screen pt-24 pb-16 bg-(--color-paper-50) dark:bg-gray-950 transition-colors duration-500 overflow-hidden relative">
        <PageAnimations />
        {/* Animated Background Blobs */}
        <div className="absolute top-20 left-10 w-64 h-64 bg-(--color-forest-450)/5 rounded-full blur-[100px] animate-blob pointer-events-none" />
        <div className="absolute top-40 right-20 w-80 h-80 bg-(--color-sun-500)/5 rounded-full blur-[120px] animate-blob animation-delay-2000 pointer-events-none" />
        <div className="absolute bottom-40 left-1/3 w-96 h-96 bg-(--color-teal-400)/5 rounded-full blur-[150px] animate-blob animation-delay-4000 pointer-events-none" />

        {/* Editoral Bento Grid Hero Section */}
        <section className="w-full py-12 lg:py-20 bg-(--color-cloud-100)/50 dark:bg-gray-950/50">
          <div className="container px-4 mx-auto max-w-7xl">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

              {/* Main Headline & Search (Spans 8 cols) */}
              <div className="lg:col-span-8 bg-(--color-forest-450) dark:bg-(--color-forest-900) rounded-[2.5rem] p-8 md:p-12 lg:p-14 relative overflow-hidden flex flex-col justify-between min-h-[400px] lg:min-h-[480px] shadow-xl">
                {/* Background Pattern */}
                <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-10 pointer-events-none" />
                <div className="absolute -bottom-24 -right-24 w-96 h-96 bg-white/20 rounded-full blur-3xl pointer-events-none" />

                <div className="relative z-10">
                  <Badge className="bg-white text-(--color-forest-450) hover:bg-white border-0 px-4 py-1.5 mb-8 md:mb-10 text-xs sm:text-sm font-black uppercase tracking-widest shadow-md inline-flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse"></span>
                    Portal Berita Resmi
                  </Badge>
                  <h1 className="text-4xl md:text-5xl lg:text-5xl xl:text-6xl font-black text-white leading-[1.1] mb-6 tracking-tight drop-shadow-sm">
                    Informasi Terkini <br /> SD Muhammadiyah 3
                  </h1>
                  <p className="text-white/95 text-lg md:text-xl font-medium max-w-xl mb-10 leading-relaxed drop-shadow-sm">
                    Lebih dekat dengan kegiatan edukatif, capaian prestasi siswa, dan momen tak terlupakan di Sekolah Kreatif.
                  </p>
                </div>

                {/* Search Bar - Structural & Clean */}
                <div className="relative w-full max-w-xl z-10">
                  <div className="flex items-center bg-white/95 dark:bg-gray-900 border border-white/20 shadow-2xl rounded-2xl p-2 focus-within:ring-4 focus-within:ring-white/30 transition-all">
                    <div className="pl-4 pr-3 text-gray-400">
                      {isTyping ? <Loader2 className="w-6 h-6 animate-spin text-(--color-forest-450)" /> : <Search className="w-6 h-6" />}
                    </div>
                    <Input
                      type="text"
                      placeholder="Cari agenda atau berita..."
                      className="flex-1 bg-transparent border-none shadow-none text-lg font-bold text-gray-900 dark:text-white placeholder:text-gray-400 dark:placeholder:text-gray-500 focus-visible:ring-0 px-2 h-14 outline-none"
                      value={searchInput}
                      onChange={(e) => setSearchInput(e.target.value)}
                    />
                    {searchInput && (
                      <button
                        onClick={() => setSearchInput("")}
                        aria-label="Hapus pencarian"
                        className="min-w-[44px] min-h-[44px] flex items-center justify-center text-gray-400 dark:text-gray-500 hover:text-gray-600 transition-colors"
                      >
                        <X className="w-5 h-5" />
                      </button>
                    )}
                    <Button className="bg-(--color-sun-500) hover:bg-(--color-sun-400) text-gray-900 rounded-xl px-6 sm:px-8 h-12 font-black uppercase tracking-widest text-sm shadow-md transition-transform hover:scale-105 hidden sm:flex">
                      Cari
                    </Button>
                  </div>
                </div>
              </div>

              {/* Side Stats/Info (Spans 4 cols) */}
              <div className="lg:col-span-4 flex flex-col gap-6">

                {/* Info Card 1 */}
                <div className="flex-1 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-[2.5rem] p-8 flex flex-col justify-center relative overflow-hidden group hover:border-(--color-sun-500) transition-colors shadow-sm hover:shadow-xl">
                  <div className="absolute top-[-20%] right-[-20%] w-48 h-48 bg-(--color-sun-500)/10 rounded-full blur-[40px] pointer-events-none transition-all group-hover:bg-(--color-sun-500)/20" />
                  <div className="relative z-10">
                    <div className="w-14 h-14 bg-gray-50 dark:bg-gray-800 shadow-sm border border-gray-100 dark:border-gray-700 rounded-2xl flex items-center justify-center mb-6 text-(--color-sun-500) group-hover:scale-110 transition-transform">
                      <TrendingUp className="w-7 h-7" />
                    </div>
                    <h3 className="text-xl md:text-2xl font-bold text-gray-900 dark:text-white mb-2 tracking-tight">Selalu Update</h3>
                    <p className="text-gray-500 dark:text-gray-400 font-medium text-sm md:text-base leading-relaxed">
                      Dapatkan informasi paling cepat tentang kegiatan dan event terbaru dari siswa dan guru.
                    </p>
                  </div>
                </div>

                {/* Info Card 2 */}
                <div className="flex-1 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-[2.5rem] p-8 flex flex-col justify-center relative overflow-hidden group hover:border-(--color-forest-450) transition-colors shadow-sm hover:shadow-xl">
                  <div className="absolute bottom-[-20%] left-[-20%] w-48 h-48 bg-(--color-forest-450)/10 rounded-full blur-[40px] pointer-events-none transition-all group-hover:bg-(--color-forest-450)/20" />
                  <div className="relative z-10">
                    <div className="w-14 h-14 bg-gray-50 dark:bg-gray-800 shadow-sm border border-gray-100 dark:border-gray-700 rounded-2xl flex items-center justify-center mb-6 text-(--color-forest-450) group-hover:scale-110 transition-transform">
                      <Calendar className="w-7 h-7" />
                    </div>
                    <h3 className="text-xl md:text-2xl font-bold text-gray-900 dark:text-white mb-2 tracking-tight">Jadwal & Agenda</h3>
                    <p className="text-gray-500 dark:text-gray-400 font-medium text-sm md:text-base leading-relaxed">
                      Pantau terus jadwal penting dan agenda sekolah agar Anda tidak tertinggal informasi akademis.
                    </p>
                  </div>
                </div>

              </div>
            </div>

            {/* Quick Links / Trending Tags */}
            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-3 mt-8">
              <span className="text-sm font-bold tracking-widest uppercase text-gray-700 dark:text-white px-2 lg:mr-2">Topik Populer:</span>
              {["Prestasi", "PPDB", "Kreatif", "Ekskul", "Lomba"].map((tag) => (
                 <button
                  key={tag}
                  onClick={() => setSearchInput(tag)}
                  className="px-5 py-2 rounded-xl text-xs sm:text-sm font-bold uppercase tracking-widest bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 hover:bg-(--color-forest-450) hover:text-white dark:hover:bg-(--color-forest-450) text-gray-600 dark:text-white transition-all shadow-sm hover:shadow-md hover:-translate-y-0.5"
                >
                  {tag}
                </button>
              ))}
            </div>

          </div>
        </section>

        {/* Error Alert */}
        {newsError && (
          <div className="container px-4 mx-auto mt-8">
            <Alert variant="destructive">
              <AlertCircle className="w-4 h-4" />
              <AlertDescription className="flex items-center justify-between">
                <span>Terjadi kesalahan saat memuat data.</span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => refetchNews()}
                  className="ml-4"
                >
                  <RefreshCw className="w-4 h-4 mr-2" />
                  Coba Lagi
                </Button>
              </AlertDescription>
            </Alert>
          </div>
        )}

        {/* Featured News */}
        {newsLoading && currentPage === 1 && selectedCategory === "semua" && !debouncedSearchQuery.trim() ? (
          <section className="py-16 bg-(--color-paper-50) dark:bg-gray-950">
            <div className="container px-4 mx-auto">
              <Card className="overflow-hidden">
                <div className="grid gap-0 md:grid-cols-2">
                  <Skeleton className="h-64 md:h-auto" />
                  <div className="p-8 space-y-4">
                    <Skeleton className="w-24 h-6" />
                    <Skeleton className="w-full h-8" />
                    <Skeleton className="w-full h-4" />
                    <Skeleton className="w-full h-4" />
                    <Skeleton className="w-32 h-10" />
                  </div>
                </div>
              </Card>
            </div>
          </section>
        ) : (currentPage === 1 && selectedCategory === "semua" && !debouncedSearchQuery.trim()) && featuredNews ? (
          <section className="py-16 bg-(--color-paper-50) dark:bg-gray-950 overflow-hidden relative">
            <div className="container relative z-10 px-4 mx-auto">
              <Link href={`/berita/${featuredNews.slug}`}>
              <Card className="overflow-hidden card-premium dark:bg-gray-900/40 dark:backdrop-blur-xl border-0 shadow-2xl rounded-[2.5rem] group">
                <div className="grid gap-0 md:grid-cols-2">
                  <div className="relative h-64 md:h-auto overflow-hidden">
                    <Image
                      src={resolveImageUrl(featuredNews.foto, "img/berita")}
                      alt={featuredNews.judul}
                      fill
                      sizes="(max-width: 768px) 100vw, 50vw"
                      className="object-cover object-center transition-transform duration-700 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-linear-to-t from-black/60 to-transparent" />
                  </div>
                  <div className="flex flex-col justify-center p-10 md:p-16">
                    <Badge className="mb-6 w-fit bg-(--color-forest-450) text-white border-0 px-4 py-1 font-black uppercase tracking-widest text-[10px]">
                      {featuredNews.category}
                    </Badge>
                    <h3 className="mb-4 text-2xl font-black text-gray-900 dark:text-white leading-tight line-clamp-2 group-hover:text-(--color-forest-450) transition-colors uppercase tracking-tight">
                      {featuredNews.judul}
                    </h3>
                    <p className="mb-8 text-lg font-medium text-gray-600 dark:text-gray-400 leading-relaxed">
                      {stripHtml(featuredNews.desc, 200)}
                    </p>
                    <div className="flex flex-wrap items-center gap-6 mb-10 text-xs font-bold uppercase tracking-widest text-gray-500 dark:text-gray-400">
                      <div className="flex items-center gap-2">
                        <Calendar className="w-4 h-4 text-(--color-forest-450)" />
                        <span>{formatDate(featuredNews.created_at)}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <User className="w-4 h-4 text-(--color-forest-450)" />
                        <span>Admin SDMuh3</span>
                      </div>
                    </div>
                    <Button size="lg" className="w-fit bg-(--color-forest-450) hover:bg-(--color-forest-500) text-white rounded-full px-10 py-7 text-lg font-black shadow-xl hover:scale-105 transition-all group">
                        Baca Selengkapnya
                        <ArrowRight className="w-5 h-5 ml-2 group-hover:translate-x-1 transition-transform" />
                    </Button>
                  </div>
                </div>
              </Card>
              </Link>
            </div>
          </section>
        ) : null}

        <section ref={contentRef} className="py-24 bg-(--color-cloud-100)/30 dark:bg-black/20 transition-colors duration-500 relative">
          <div className="container relative z-10 px-4 mx-auto">
            <div className="grid gap-8 lg:grid-cols-3">
              {/* News List */}
              <div className="lg:col-span-2">
                <Tabs
                  value={selectedCategory}
                  onValueChange={setSelectedCategory}
                  className="w-full"
                >
                  <TabsList className="grid w-full h-auto p-2 mb-8 bg-white dark:bg-gray-950/40 dark:backdrop-blur-xl dark:border-white/10 rounded-2xl" style={{
                    gridTemplateColumns: `repeat(${Math.min(categories.length, 4)}, minmax(0, 1fr))`
                  }}>
                    {categories.map((category) => (
                      <TabsTrigger
                        key={category.value}
                        value={category.value}
                        disabled={categoryLoading}
                        className="rounded-xl data-[state=active]:bg-(--color-forest-450) data-[state=active]:text-white dark:data-[state=active]:bg-(--color-forest-450)"
                      >
                        {category.name}
                      </TabsTrigger>
                    ))}
                  </TabsList>

                  <TabsContent value={selectedCategory}>
                    {/* Loading State */}
                    {isSearching ? (
                      <div className="grid gap-6 sm:grid-cols-2">
                        {isTyping && (
                          <div className="flex items-center justify-center py-4 sm:col-span-2">
                            <Loader2 className="w-6 h-6 mr-2 animate-spin text-(--color-forest-450)" />
                            <span className="text-sm text-gray-600 dark:text-gray-400">Mencari...</span>
                          </div>
                        )}
                        {Array.from({ length: 4 }).map((_, i) => (
                          <Card key={i} className="overflow-hidden py-0">
                            <Skeleton className="h-[220px] w-full" />
                            <div className="p-5 space-y-3">
                              <Skeleton className="w-full h-5" />
                              <Skeleton className="w-3/4 h-5" />
                              <Skeleton className="w-28 h-4" />
                            </div>
                          </Card>
                        ))}
                      </div>
                    ) : regularNews.length > 0 ? (
                      <div className="gap-6 grid sm:grid-cols-2">
                        {regularNews.map((item) => (
                          <NewsCard
                            key={item.slug}
                            news={item}
                            formatDate={formatDate}
                            stripHtml={stripHtml}
                          />
                        ))}
                      </div>
                    ) : (
                      <Card className="p-12 text-center">
                        <AlertCircle className="w-12 h-12 mx-auto mb-4 text-gray-400 dark:text-gray-500" />
                        <h3 className="mb-2 text-lg font-semibold text-gray-900 dark:text-white">Tidak ada berita</h3>
                        <p className="text-gray-500 dark:text-gray-400">
                          {debouncedSearchQuery
                            ? `Tidak ditemukan berita dengan kata kunci "${debouncedSearchQuery}"`
                            : 'Belum ada berita untuk kategori ini'}
                        </p>
                      </Card>
                    )}
                  </TabsContent>
                </Tabs>


                {!isSearching && regularNews.length > 0 && paginationMeta && paginationMeta.last_page > 1 && (
                  <div className="flex flex-wrap items-center justify-center gap-2 mt-8">
                    <Button
                      variant="outline"
                      onClick={() => handlePageChange(paginationMeta.current_page - 1)}
                      disabled={paginationMeta.current_page === 1}
                    >
                      Previous
                    </Button>

                    {pageNumbers.map((page, idx) => (
                      page === '...' ? (
                        <span key={`dots-${idx}`} className="px-2 py-2">...</span>
                      ) : (
                        <Button
                          key={page}
                          variant={currentPage === page ? "default" : "outline"}
                          onClick={() => handlePageChange(page as number)}
                          disabled={currentPage === page}
                        >
                          {page}
                        </Button>
                      )
                    ))}

                    <Button
                      variant="outline"
                      onClick={() => handlePageChange(paginationMeta.current_page + 1)}
                      disabled={paginationMeta.current_page === paginationMeta.last_page}
                    >
                      Next
                    </Button>
                  </div>
                )}

                {/* Pagination Info */}
                {!isSearching && paginationMeta && paginationMeta.total > 0 && (
                  <div className="mt-4 text-sm text-center text-gray-600 dark:text-gray-400">
                    Menampilkan {paginationMeta.from} - {paginationMeta.to} dari {paginationMeta.total} berita
                  </div>
                )}
              </div>

              {/* Sidebar */}
              <div className="space-y-6">
                {/* Popular Posts */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <TrendingUp className="w-5 h-5" />
                      Berita Populer
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {popularPostsLoading ? (
                      <div className="space-y-4">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <div key={i} className="flex gap-3">
                            <Skeleton className="w-8 h-8 rounded-full shrink-0" />
                            <div className="flex-1 space-y-2">
                              <Skeleton className="w-full h-4" />
                              <Skeleton className="w-16 h-3" />
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : popularPosts.length > 0 ? (
                      <ul className="space-y-4">
                        {popularPosts.map((post, index) => (
                          <li key={post.slug}>
                            <Link
                              href={`/berita/${post.slug}`}
                              className="flex items-start gap-3 transition-colors group hover:text-(--color-forest-450)"
                            >
                              <span className="flex items-center justify-center flex-shrink-0 w-8 h-8 text-sm font-semibold rounded-full bg-(--color-forest-450)/10 text-(--color-forest-450)">
                                {index + 1}
                              </span>
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium transition-colors group-hover:text-(--color-forest-450) line-clamp-2">
                                  {post.judul}
                                </p>
                                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                                  {post.views || 0} views
                                </p>
                              </div>
                            </Link>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-sm text-center text-gray-500 dark:text-gray-400">
                        Belum ada berita populer
                      </p>
                    )}
                  </CardContent>
                </Card>

                {/* Categories */}
                <Card>
                  <CardHeader>
                    <CardTitle>Kategori</CardTitle>
                  </CardHeader>
                  <CardContent>
                    {categoryLoading ? (
                      <div className="space-y-2">
                        {Array.from({ length: 4 }).map((_, i) => (
                          <Skeleton key={i} className="w-full h-10" />
                        ))}
                      </div>
                    ) : (
                      <ul className="space-y-2">
                        {categories.map((category) => (
                          <li key={category.value}>
                            <button
                              onClick={() => {
                                setSelectedCategory(category.value);

                              }}
                              className={`flex items-center justify-between px-3 py-2.5 min-h-[44px] transition-colors rounded-lg hover:bg-(--color-cloud-100) dark:hover:bg-gray-800 group w-full text-left ${selectedCategory === category.value ? 'bg-(--color-cloud-100) dark:bg-gray-800' : ''
                                }`}
                            >
                              <span className="text-sm font-medium transition-colors group-hover:text-(--color-forest-450)">
                                {category.name}
                              </span>
                              <Badge variant="secondary">{category.count}</Badge>
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </CardContent>
                </Card>
              </div>
            </div>
          </div>
        </section>
      </div>
    </>
  )
}

function NewsCard({
  news,
  formatDate,
  stripHtml
}: {
  news: Berita
  formatDate: (date: string) => string
  stripHtml: (html: string, maxLength?: number) => string
}) {
  return (
    <Link href={`/berita/${news.slug}`} className="block">
      <Card className="py-0 overflow-hidden transition-all duration-500 cursor-pointer hover:shadow-2xl hover:-translate-y-2 group dark:bg-gray-900/40 border-0 shadow-xl rounded-[1rem] sm:rounded-[1.25rem] card-premium glass h-full flex flex-col">
        {/* Gambar gaya galeri: tinggi tetap, zoom hover, overlay gradient, tombol reveal */}
        <div className="relative w-full h-[200px] sm:h-[230px] overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-(--color-forest-700)/10 to-(--color-sun-500)/10 z-10 pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
          <Image
            src={resolveImageUrl(news.foto, "img/berita")}
            alt={news.judul}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            className="object-cover object-center transition-transform duration-1000 group-hover:scale-110"
            onError={(e) => {
              const target = e.target as HTMLImageElement
              target.src = "/placeholder.svg"
            }}
          />
          <div className="absolute inset-0 bg-linear-to-t from-black/70 via-black/30 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 z-20" />

          {/* Tombol reveal saat hover (pola "Lihat Galeri") */}
          <div className="absolute bottom-3 sm:bottom-4 left-3 sm:left-4 right-3 sm:right-4 translate-y-4 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-500 z-30">
            <span className="flex items-center justify-center gap-2 w-full bg-white text-(--color-forest-700) hover:bg-white/90 rounded-lg sm:rounded-xl font-black uppercase tracking-widest text-[9px] sm:text-[10px] h-9 sm:h-10 shadow-2xl">
              BACA SELENGKAPNYA
              <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </div>

          {/* Pill kategori (pola pill jumlah foto di galeri) */}
          <div className="absolute top-3 sm:top-4 left-3 sm:left-4 z-20">
            <Badge className="bg-white/95 dark:bg-gray-900/95 backdrop-blur-xl text-(--color-forest-700) dark:text-white border-0 rounded-full shadow-lg font-black uppercase tracking-widest text-[8px] sm:text-[9px] px-2.5 sm:px-3 py-1 sm:py-1.5">
              {news.category || 'Berita'}
            </Badge>
          </div>

          {/* Pill views */}
          <div className="absolute top-3 sm:top-4 right-3 sm:right-4 z-20">
            <div className="px-2.5 sm:px-3 py-1 sm:py-1.5 bg-white/95 dark:bg-gray-900/95 backdrop-blur-xl rounded-full shadow-lg">
              <div className="flex items-center gap-1 sm:gap-1.5">
                <Eye className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-(--color-forest-700)" />
                <span className="text-[8px] sm:text-[9px] font-black uppercase tracking-widest text-(--color-forest-700)">{news.views}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-col flex-1 p-4 sm:p-6 bg-white dark:bg-gray-900/60">
          <h3 className="mb-2 sm:mb-3 text-sm sm:text-lg font-black text-gray-900 dark:text-white line-clamp-2 uppercase tracking-tight group-hover:text-(--color-forest-450) transition-colors leading-tight">
            {news.judul}
          </h3>

          <p className="mb-3 sm:mb-4 text-xs sm:text-sm font-medium text-gray-600 dark:text-gray-400 line-clamp-2 leading-relaxed">
            {stripHtml(news.desc, 120)}
          </p>

          <div className="mt-auto flex items-center gap-2 sm:gap-3 text-[9px] sm:text-[10px] font-black uppercase tracking-widest text-gray-500 dark:text-gray-400">
            <Calendar className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-(--color-forest-450)" />
            {formatDate(news.created_at)}
          </div>
        </div>
      </Card>
    </Link>
  )
}