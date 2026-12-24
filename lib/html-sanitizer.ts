import DOMPurify from 'isomorphic-dompurify'

/**
 * Bersihkan konten rich text dari Quill/Laravel WYSIWYG lalu sanitasi:
 * - Hapus inline style color/background-color hasil editor dark mode
 *   (teks jadi tampak berlatar gelap di light mode).
 * - Hapus sisa span ql-cursor (berisi karakter BOM tak terlihat).
 * - Sanitasi DOMPurify (berjalan di server & client lewat isomorphic-dompurify),
 *   sehingga <script>, handler on*, dan URL javascript: selalu dibuang.
 *
 * Dipakai di server component maupun client component.
 */
export function cleanRichText(html: string): string {
  if (!html) return ''

  let result = html

  // Hapus span kursor Quill yang menyisakan karakter BOM (\uFEFF)
  result = result.replace(/<span class="ql-cursor">\uFEFF?<\/span>/gi, '')
  // BOM telanjang di luar span
  result = result.replace(/\uFEFF/g, '')

  // Hapus deklarasi color & background-color dari setiap style attribute
  result = result.replace(/style="([^"]*)"/gi, (_match, styles: string) => {
    const kept = styles
      .split(';')
      .map((s) => s.trim())
      .filter((s) => {
        const prop = s.split(':')[0].trim().toLowerCase()
        return s && prop !== 'color' && prop !== 'background-color'
      })
    return kept.length > 0 ? `style="${kept.join('; ')}"` : ''
  })

  // Rapikan tag yang style-nya habis dibersihkan (mis. <span > -> <span>)
  result = result.replace(/(<[a-zA-Z][a-zA-Z0-9-]*)\s+>/g, '$1>')

  return DOMPurify.sanitize(result, {
    ALLOWED_TAGS: [
      'p', 'br', 'strong', 'em', 'u', 's', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
      'ul', 'ol', 'li', 'a', 'img', 'blockquote', 'code', 'pre', 'hr',
      'div', 'span', 'table', 'thead', 'tbody', 'tfoot', 'tr', 'td', 'th',
      'figure', 'figcaption', 'iframe',
    ],
    ALLOWED_ATTR: [
      'href', 'target', 'rel', 'src', 'alt', 'width', 'height', 'title',
      'class', 'style', 'colspan', 'rowspan', 'allow', 'allowfullscreen', 'frameborder',
    ],
    ALLOW_UNKNOWN_PROTOCOLS: false,
  })
}
