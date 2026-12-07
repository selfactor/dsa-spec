const suiteOrigin = 'https://design.selfactor.io'

export const suiteAssets = {
  'suite.css': 'text/css',
  'suite-controls.css': 'text/css',
  'suite-launcher.js': 'text/javascript',
  'preference.js': 'text/javascript',
  'mark.svg': 'image/svg+xml',
  'lockup-on-dark.svg': 'image/svg+xml',
  'lockup-on-light.svg': 'image/svg+xml',
  'fonts/inter-latin.woff2': 'font/woff2',
  'fonts/jetbrains-mono-latin-400.woff': 'font/woff',
  'fonts/jetbrains-mono-latin-500.woff': 'font/woff',
  'fonts/selfactor-Regular.woff2': 'font/woff2',
}

const pending = new Map()
export function suiteAsset(asset) {
  if (!Object.hasOwn(suiteAssets, asset)) throw new Error(`Unknown suite asset ${asset}`)
  if (!pending.has(asset)) pending.set(asset, download(asset).catch(error => {
    pending.delete(asset)
    throw error
  }))
  return pending.get(asset)
}

async function download(asset) {
  const response = await fetch(new URL(`/theme/${asset}`, suiteOrigin), {
    redirect: 'error', signal: AbortSignal.timeout(20000),
  })
  if (!response.ok || !response.headers.get('content-type')?.startsWith(suiteAssets[asset])) {
    throw new Error(`Could not load shared suite asset ${asset} (${response.status})`)
  }
  return new Uint8Array(await response.arrayBuffer())
}
