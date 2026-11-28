export class RequestError extends Error {
  constructor(public status: number, message: string) { super(message) }
}

export const isDemo = () => /^\/admin\/demo\/?$/.test(window.location.pathname)
export function adminApiPath(path: string) {
  return isDemo() && path.startsWith('/api/admin/') ? path.replace('/api/admin/', '/api/demo/admin/') : path
}

export async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  let response: Response
  try {
    response = await fetch(adminApiPath(path), { ...init, credentials: isDemo() ? 'omit' : 'same-origin', cache: 'no-store' })
  } catch {
    throw new RequestError(0, 'Sunucuya ulaşılamadı. Bağlantınızı kontrol edip yeniden deneyin.')
  }
  if (!response.ok) {
    const problem = await response.json().catch(() => null)
    throw new RequestError(response.status, problem?.error || 'İşlem tamamlanamadı. Yeniden deneyin.')
  }
  if (response.status === 204) return undefined as T
  const body = await response.text()
  return body ? JSON.parse(body) as T : undefined as T
}

export const json = (method: string, body: unknown): RequestInit => ({
  method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
})

export function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'İşlem tamamlanamadı.'
}

/** Resampling happens on the device. Let the browser apply EXIF orientation. */
export async function compressImage(file: File): Promise<Blob> {
  if (!/^image\/(jpeg|png|webp)$/i.test(file.type)) throw new Error('JPG, PNG veya WebP görsel seçin.')
  if (file.size > 16 * 1024 * 1024) throw new Error('16 MB veya daha küçük bir görsel seçin.')
  const src = URL.createObjectURL(file)
  try {
    const image = new Image()
    image.src = src
    await image.decode().catch(() => { throw new Error('Görsel açılamadı. Başka bir dosya deneyin.') })
    const canvas = document.createElement('canvas')
    const context = canvas.getContext('2d')
    if (!context) throw new Error('Tarayıcı görsel işlemeyi desteklemiyor.')
    const longest = Math.max(image.naturalWidth, image.naturalHeight)
    for (const limit of [1200, 960, 720, 480, 320]) {
      const scale = Math.min(1, limit / longest)
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale))
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale))
      context.drawImage(image, 0, 0, canvas.width, canvas.height)
      for (const quality of [.82, .68, .50]) {
        const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/webp', quality))
        if (!blob || blob.type !== 'image/webp') throw new Error('WebP oluşturulamadı. Güncel bir tarayıcı deneyin.')
        if (blob.size < 150_000) return blob
      }
    }
    throw new Error('Görsel küçültülemedi. Daha sade bir görsel deneyin.')
  } finally { URL.revokeObjectURL(src) }
}
