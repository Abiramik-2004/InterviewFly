
const MAX_BYTES = 15 * 1024 * 1024

export type PreparedImage = {
  dataUrl: string
  base64: string
}

/** Downscale to maxWidth and re-encode as JPEG so uploads stay small and fast. */
export async function prepareImage(
  file: Blob,
  maxWidth = 1280,
  quality = 0.8
): Promise<PreparedImage> {
  if (!file.type.startsWith('image/')) {
    throw new Error('That file is not an image.')
  }

  if (file.size > MAX_BYTES) {
    throw new Error('Image is larger than 15 MB.')
  }

  const bitmap = await createImageBitmap(file)

  const scale = Math.min(1, maxWidth / bitmap.width)

  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)

  const ctx = canvas.getContext('2d')!

  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, canvas.width, canvas.height)

  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)

  bitmap.close()

  const dataUrl = canvas.toDataURL('image/jpeg', quality)

  return {
    dataUrl,
    base64: dataUrl.split(',')[1],
  }
}
