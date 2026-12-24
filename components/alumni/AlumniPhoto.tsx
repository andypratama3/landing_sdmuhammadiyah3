"use client"

import { useState } from "react"
import Image from "next/image"

interface AlumniPhotoProps {
  src: string
  alt: string
  initial: string
}

/** Foto alumni dengan fallback inisial bila gambar gagal dimuat (handler onError harus di client). */
export default function AlumniPhoto({ src, alt, initial }: AlumniPhotoProps) {
  const [failed, setFailed] = useState(false)

  if (failed) {
    return (
      <div className="w-full h-full flex items-center justify-center">
        <span className="text-2xl font-bold text-white" aria-hidden="true">
          {initial}
        </span>
      </div>
    )
  }

  return (
    <Image
      src={src}
      alt={alt}
      fill
      sizes="(max-width: 768px) 128px, 160px"
      className="object-cover object-center"
      priority
      onError={() => setFailed(true)}
    />
  )
}
