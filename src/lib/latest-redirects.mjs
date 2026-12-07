import { appendFile, readdir } from 'node:fs/promises'

// Links to DSA pages from outside a version use /dsa/latest/. Pages built
// by this site resolve them at build time. This integration adds Cloudflare Pages
// redirects, so a /dsa/latest/ URL linked from elsewhere works too.
export default function latestRedirects() {
  return {
    name: 'latest-redirects',
    hooks: {
      'astro:build:done': async ({ dir }) => {
        const names = await readdir(new URL('../../content/dsa/', import.meta.url))
        const versions = names
          .filter((name) => /^\d+\.\d+\.\d+$/.test(name))
          .sort((a, b) => b.localeCompare(a, undefined, { numeric: true }))
        const [latest] = versions
        if (!latest) throw new Error('No version folder found in content/dsa/')
        const rules = [
          '/dsa/latest /dsa/ 302',
          `/dsa/latest/* /dsa/${latest}/:splat 302`,
          '/latest /dsa/ 302',
          `/latest/* /dsa/${latest}/:splat 302`,
          ...versions.flatMap(version => [
            `/${version} /dsa/${version}/ 301`,
            `/${version}/* /dsa/${version}/:splat 301`,
          ]),
        ]
        await appendFile(new URL('_redirects', dir), `\n${rules.join('\n')}\n`)
      },
    },
  }
}
