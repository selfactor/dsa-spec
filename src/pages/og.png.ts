import type { APIRoute } from 'astro'
import { getShareImage } from '../lib/share-images'
import { renderShareImage } from '../lib/share-image-render'

export const GET: APIRoute = async () => {
  const image = await getShareImage('/')
  if (!image) throw new Error('Missing default share image')
  const png = await renderShareImage(image)
  return new Response(new Uint8Array(png), {
    status: 200,
    headers: { 'Content-Type': 'image/png' },
  })
}
