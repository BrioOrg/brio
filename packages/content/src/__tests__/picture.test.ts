import { describe, expect, it } from 'vitest'

import { checkPicture, MAX_PICTURE_BYTES, pictureUrl } from '../picture'

function webp(width: number, height: number, length = 30) {
  const bytes = new Uint8Array(length)
  bytes.set(new TextEncoder().encode('RIFF'), 0)
  bytes.set(new TextEncoder().encode('WEBPVP8 '), 8)
  bytes.set([width & 255, width >> 8, height & 255, height >> 8], 26)
  return bytes
}

describe('pictureUrl', () => {
  it('serves a picture of the site', () =>
    expect(pictureUrl('images/chapitre/vague-1.webp')).toBe('/images/chapitre/vague-1.webp'))
  it.each([
    'https://ailleurs.fr/images/a.webp',
    '//ailleurs.fr/a.webp',
    'images/../secret.webp',
    'images/a.svg',
    'a.png',
    undefined,
  ])('refuses %j', (asset) => expect(pictureUrl(asset)).toBeNull())
})

describe('checkPicture', () => {
  const block = {
    asset: 'images/a.webp',
    alt: 'Une vague',
    credit: 'Moi',
    width: 1400,
    height: 941,
  }
  const paths = (b: object, file: Uint8Array | null) => checkPicture(b, file).map((i) => i.path)

  it('accepts a credited picture of the right size', () =>
    expect(paths(block, webp(1400, 941))).toEqual([]))
  it('reports a missing file', () => expect(paths(block, null)).toEqual(['asset']))
  it('reports a missing credit and wrong dimensions', () =>
    expect(paths({ ...block, credit: ' ' }, webp(1400, 900))).toEqual(['credit', 'width']))
  it('reports a heavy file', () =>
    expect(paths(block, webp(1400, 941, MAX_PICTURE_BYTES + 1))).toEqual(['asset']))
  it('reports a file that is not a WebP picture', () =>
    expect(paths(block, new Uint8Array(40))).toEqual(['asset']))
})
