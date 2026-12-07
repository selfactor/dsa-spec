import { defineConfig } from 'astro/config'
import react from '@astrojs/react'
import sitemap from '@astrojs/sitemap'
import tailwindcss from '@tailwindcss/vite'
import rehypeWrapTables from './src/lib/rehype-wrap-tables.mjs'
import rehypeInlineDiagrams from './src/lib/rehype-inline-diagrams.mjs'
import rehypeFileViewers from './src/lib/rehype-file-viewers.mjs'
import rehypeSamples from './src/lib/rehype-samples.mjs'
import remarkFauxThreads from './src/lib/remark-faux-threads.mjs'
import latestRedirects from './src/lib/latest-redirects.mjs'
import { siteOrigin } from './src/lib/site-config.mjs'
import { specCatalog, specPath } from './src/lib/spec-catalog.mjs'

const placeholders = new Set(specCatalog.filter(spec => spec.status === 'planned').map(spec => specPath(spec.slug)))

export default defineConfig({
  site: siteOrigin,
  output: 'static',
  prefetch: {
    prefetchAll: true,
    defaultStrategy: 'hover',
  },
  integrations: [
    react(),
    sitemap({
      // The 404 page and the /{version} redirect pages are not content.
      filter: (page) => !placeholders.has(new URL(page).pathname) &&
        !/\/(?:404|\d+\.\d+\.\d+)\/?$/.test(page),
    }),
    latestRedirects(),
  ],
  vite: {
    plugins: [tailwindcss()],
    server: {
      allowedHosts: ['macbookserver.tail13bd39.ts.net'],
    },
    preview: {
      allowedHosts: ['macbookserver.tail13bd39.ts.net'],
    },
  },
  markdown: {
    remarkPlugins: ['remark-gfm', remarkFauxThreads],
    rehypePlugins: [rehypeWrapTables, rehypeInlineDiagrams, rehypeFileViewers, rehypeSamples],
    shikiConfig: {
      themes: {
        light: 'github-light',
        dark: 'night-owl',
      },
      defaultColor: false,
    },
  },
})
