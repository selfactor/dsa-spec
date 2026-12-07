import type { APIRoute } from 'astro'
import { suiteAsset, suiteAssets } from '../../lib/suite-assets.mjs'

export const getStaticPaths = () => Object.keys(suiteAssets).map(asset => ({ params: { asset } }))

export const GET: APIRoute = async ({ params }) => {
  const asset = params.asset!
  return new Response(await suiteAsset(asset), {
    headers: { 'Content-Type': suiteAssets[asset] },
  })
}
