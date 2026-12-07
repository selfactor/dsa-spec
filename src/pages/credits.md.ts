import type { APIRoute } from 'astro'
import { rawContent } from '../data/credits.md'

export const GET: APIRoute = () => new Response(rawContent(), {
  headers: { 'Content-Type': 'text/markdown; charset=utf-8' },
})
