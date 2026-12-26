// The course block `image` (ADR 0065): a picture to study, served by the site with its credit.

export type PictureSpec = {
  asset: string
  alt: string
  caption?: string
  credit?: string
  width?: number
  height?: number
}

const SITE_PICTURE = /^images\/(?:[a-z0-9-]+\/)*[a-z0-9-]+\.webp$/

/**
 * The address of a picture on the site, or null for anything else. An asset is only ever a file of
 * the site, never an outside address: the browser of a minor must not call a third party.
 */
export function pictureUrl(asset: unknown): string | null {
  return typeof asset === 'string' && SITE_PICTURE.test(asset) ? `/${asset}` : null
}

/** Width and height of a lossy WebP file, or null when the bytes are not one. */
export function webpSize(bytes: Uint8Array): { width: number; height: number } | null {
  const ascii = (from: number, to: number) => String.fromCharCode(...bytes.slice(from, to))
  if (bytes.length < 30 || ascii(0, 4) !== 'RIFF' || ascii(8, 16) !== 'WEBPVP8 ') return null
  const uint14 = (at: number) => (bytes[at] | (bytes[at + 1] << 8)) & 0x3fff
  return { width: uint14(26), height: uint14(28) }
}

/** Above this a picture is slow to open on a phone. */
export const MAX_PICTURE_BYTES = 300_000

/** Checks a picture of the catalogue; `file` is its content, null when it does not exist. */
export function checkPicture(
  block: Partial<Record<keyof PictureSpec, unknown>>,
  file: Uint8Array | null
): { path: string; message: string }[] {
  if (pictureUrl(block.asset) === null) {
    return [{ path: 'asset', message: 'Une image est un fichier « images/….webp » du site.' }]
  }
  if (!file) return [{ path: 'asset', message: 'Ce fichier n’existe pas dans web/public.' }]
  const issues: { path: string; message: string }[] = []
  if (typeof block.credit !== 'string' || block.credit.trim() === '') {
    issues.push({ path: 'credit', message: 'Indique l’auteur, la source et la licence.' })
  }
  if (file.length > MAX_PICTURE_BYTES) {
    issues.push({ path: 'asset', message: 'L’image dépasse 300 ko : réduis-la.' })
  }
  const size = webpSize(file)
  if (!size) {
    issues.push({ path: 'asset', message: 'Ce fichier n’est pas une image WebP avec perte.' })
  } else if (size.width !== block.width || size.height !== block.height) {
    issues.push({
      path: 'width',
      message: `Dimensions du fichier : ${size.width} × ${size.height}.`,
    })
  }
  return issues
}
