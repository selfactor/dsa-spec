// Checks the built site in dist/. Run `pnpm test`, which builds first.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { execFileSync } from 'node:child_process'
import { runInNewContext } from 'node:vm'
import Ajv2020 from 'ajv/dist/2020.js'
import { parseHTML } from 'linkedom'
import { bindSamplePreference } from '../src/lib/sample-preference.mjs'
import { sampleLanguages } from '../src/lib/sample-languages.mjs'
import { productionOrigin, siteOrigin } from '../src/lib/site-config.mjs'
import { deployPages } from '../scripts/deploy-pages.mjs'

const root = fileURLToPath(new URL('..', import.meta.url))
const dist = join(root, 'dist')
const read = (path) => readFileSync(join(dist, path), 'utf8')

const ORIGIN = siteOrigin
const latest = readdirSync(join(root, 'content/dsa'))
  .filter((name) => /^\d+\.\d+\.\d+$/.test(name))
  .sort((a, b) => b.localeCompare(a, undefined, { numeric: true }))[0]

// Reads the size from a PNG's signature and IHDR chunk.
function pngSize(file) {
  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
  const isPng = file.length >= 24 && file.subarray(0, 8).equals(signature) && file.toString('latin1', 12, 16) === 'IHDR'
  if (!isPng) throw new Error('not a PNG')
  return { width: file.readUInt32BE(16), height: file.readUInt32BE(20) }
}

function walk(dir, out = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) walk(path, out)
    else out.push(path)
  }
  return out
}

test('the homepage states the current version', () => {
  assert.equal(latest, '0.1.0')
  const sentence = `The current release is ${latest}.`
  assert.ok(read('dsa/index.html').replace(/<[^>]+>/g, '').includes(sentence))
  assert.ok(read('dsa/index.md').replaceAll('**', '').includes(sentence))
})

test('the catalog links the released DSA spec and an unreleased Role placeholder', () => {
  const { document } = parseHTML(read('index.html'))
  assert.deepEqual([...document.querySelectorAll('main li > a')].map(link => link.getAttribute('href')), ['/dsa/', '/role/'])
  const role = read('role/index.html')
  assert.match(role, /<h1>Role<\/h1>/)
  assert.match(role, /A specification for Selfactor roles is forthcoming/)
  assert.match(role, /content="noindex"/)
  assert.doesNotMatch(role, /v0\.1\.0|application\/ld\+json|schema\.json/)
  assert.ok(read(`dsa/${latest}/specification/tools/index.html`).includes('Tools'))
  assert.match(read(`dsa/${latest}/specification/tools.md`), /^# Tools$/m)
  assert.equal(JSON.parse(read(`dsa/${latest}/schema/tool.schema.json`)).$id,
    `${productionOrigin}/dsa/${latest}/schema/tool.schema.json`)
})

test('no current page shows a 1.0.0 version', () => {
  const pages = walk(join(dist, 'dsa')).concat(join(dist, 'index.html'))
  const offenders = pages.filter((path) => /\.(html|md)$/.test(path) && readFileSync(path, 'utf8').includes('1.0.0'))
  assert.deepEqual(offenders, [])
})

test('the credits preserve attribution and active pages use Selfactor branding', () => {
  assert.match(read('credits.md'), /Standard Agent Specification v0\.2\.0/)
  assert.match(read('credits.md'), /d6c0325b03a1351d99e7ff06ac28b3757bdc6e15/)
  for (const file of walk(dist).filter(path => path.endsWith('.html'))) {
    const html = readFileSync(file, 'utf8')
    if (!html.includes('og:site_name')) continue
    assert.match(html, /property="og:site_name" content="Selfactor Specifications"/, file)
    assert.match(html, /<footer[^>]*>[\s\S]*?<a href="\/credits"/, file)
    assert.doesNotMatch(html, /Standard Agents Builder|standardagents\.ai|discord\.gg/, file)
  }
})

test('llms.txt links to the canonical domain', () => {
  const urls = read('llms.txt').match(/https?:\/\/\S+/g)
  assert.ok(urls.length > 10)
  assert.deepEqual(urls.filter((url) => !url.startsWith(`${ORIGIN}/`)), [])
})

test('llms-full.txt holds every page that llms.txt lists', () => {
  const full = read('llms-full.txt')
  const sources = [...full.matchAll(/^Source: (\S+)$/gm)].map((match) => match[1])
  const listed = [...read('llms.txt').matchAll(/^\s*- [^:]+: (\S+)\.md$/gm)]
    .map((match) => match[1].replace(/\/index$/, '/'))
  assert.deepEqual(sources, listed)
  assert.ok(read('llms.txt').includes(`${ORIGIN}/llms-full.txt`))
})

test('a 404 page exists and is kept out of search', () => {
  // Cloudflare Pages serves a top-level 404.html with status 404 for unknown
  // URLs. Without it, Pages serves the homepage with status 200.
  const html = read('404.html')
  assert.match(html, /Page not found/)
  assert.match(html, /<meta name="robots" content="noindex"/)
  assert.doesNotMatch(html, /rel="canonical"/)
})

test('robots.txt allows crawling and names the sitemap', () => {
  const robots = read('robots.txt')
  assert.match(robots, /^User-agent: \*$/m)
  assert.match(robots, /^Allow: \/$/m)
  assert.ok(robots.includes(`Sitemap: ${ORIGIN}/sitemap-index.xml`))
})

test('/sitemap.xml serves the generated index without a redirect', () => {
  assert.ok(read('_redirects').split('\n').includes('/sitemap.xml /sitemap-index.xml 200'))
})

test('the sitemap lists real pages only', () => {
  assert.ok(read('sitemap-index.xml').includes(`${ORIGIN}/sitemap-0.xml`))
  const urls = [...read('sitemap-0.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1])
  assert.ok(urls.includes(`${ORIGIN}/`))
  assert.ok(urls.includes(`${ORIGIN}/dsa/`))
  assert.ok(!urls.includes(`${ORIGIN}/role/`))
  assert.ok(urls.includes(`${ORIGIN}/dsa/${latest}/specification/agents/`))
  // The 404 page and the /{version} redirect pages are not content.
  assert.deepEqual(urls.filter((url) => /\/404\/?$|\/\d+\.\d+\.\d+\/?$/.test(url)), [])
})

// Each content page names its own share image, and the 404 page names the default.
const shareImages = {
  'index.html': '/og/index.png',
  'dsa/index.html': '/og/dsa.png',
  'community/index.html': '/og/community.png',
  'runtimes/index.html': '/og/runtimes.png',
  'models/index.html': '/og/models.png',
  [`dsa/${latest}/specification/agents/index.html`]: `/og/dsa/${latest}/specification/agents.png`,
  [`dsa/${latest}/specification/threads/messages/index.html`]: `/og/dsa/${latest}/specification/threads/messages.png`,
  [`dsa/${latest}/specification/tools/index.html`]: `/og/dsa/${latest}/specification/tools.png`,
  '404.html': '/og.png',
}

test('pages carry share tags', () => {
  for (const [page, path] of Object.entries(shareImages)) {
    const html = read(page)
    const properties = ['og:title', 'og:description', 'og:type', 'og:site_name', 'og:image']
    // A page that is not content, such as the 404 page, has no canonical URL.
    if (page !== '404.html') properties.push('og:url')
    for (const property of properties) {
      assert.match(html, new RegExp(`<meta property="${property}" content="[^"]+"`), `${page} ${property}`)
    }
    for (const name of ['twitter:card', 'twitter:title', 'twitter:description', 'twitter:image']) {
      assert.match(html, new RegExp(`<meta name="${name}" content="[^"]+"`), `${page} ${name}`)
    }
    const image = html.match(/<meta property="og:image" content="([^"]+)"/)[1]
    assert.equal(image, `${ORIGIN}${path}`, page)
    assert.match(html, /<meta property="og:image:alt" content="[^"]+"/, `${page} og:image:alt`)
    assert.equal(html.match(/<meta name="twitter:image" content="([^"]+)"/)[1], image)
    // The image is a PNG of the size the tags declare.
    const { width, height } = pngSize(readFileSync(join(dist, new URL(image).pathname)))
    assert.equal(html.match(/<meta property="og:image:width" content="(\d+)"/)[1], String(width))
    assert.equal(html.match(/<meta property="og:image:height" content="(\d+)"/)[1], String(height))
    assert.deepEqual({ width, height }, { width: 1200, height: 630 })
  }
})

test('every content page has its own share image', () => {
  const pages = []
  const walk = (dir) => {
    for (const entry of readdirSync(join(dist, dir), { withFileTypes: true })) {
      const path = join(dir, entry.name)
      if (entry.isDirectory() && path !== 'og') walk(path)
      else if (entry.name === 'index.html') pages.push(path)
    }
  }
  walk('')
  for (const page of pages) {
    const html = read(page)
    // The /{version} pages redirect and carry no tags.
    if (!html.includes('og:image') || html.includes('content="noindex"')) continue
    const image = html.match(/<meta property="og:image" content="([^"]+)"/)[1]
    assert.notEqual(image, `${ORIGIN}/og.png`, page)
    const { width, height } = pngSize(readFileSync(join(dist, new URL(image).pathname)))
    assert.deepEqual({ width, height }, { width: 1200, height: 630 }, page)
  }
})

test('the share image check rejects a file that is not a PNG', () => {
  assert.throws(() => pngSize(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>')), /not a PNG/)
})

test('/latest/ redirects to the latest version', () => {
  const redirects = read('_redirects').split('\n')
  assert.ok(redirects.includes(`/dsa/latest/* /dsa/${latest}/:splat 302`))
  assert.ok(redirects.includes('/dsa/latest /dsa/ 302'))
  assert.ok(redirects.includes(`/latest/* /dsa/${latest}/:splat 302`))
  assert.ok(redirects.includes(`/${latest}/* /dsa/${latest}/:splat 301`))
  // The rules from public/_redirects are kept.
  assert.ok(redirects.includes(`/dsa/${latest}/getting-started/overview /dsa/ 301`))
})

test('pages tell Cloudflare to leave email addresses alone', () => {
  const html = read(`dsa/${latest}/specification/effects/index.html`)
  const open = html.indexOf('<!--email_off-->')
  const close = html.indexOf('<!--/email_off-->')
  const email = html.replace(/<[^>]+>/g, '').includes('user@example.com')
  assert.ok(email, 'the sample email is in the page')
  assert.ok(open !== -1 && open < html.indexOf('<main'))
  assert.ok(close > html.lastIndexOf('example.com'))
})

test('canonical declarations validate against the published 2020-12 schemas', () => {
  const ajv = new Ajv2020({ strictRequired: false })
  const schemaPath = join('dsa', latest, 'schema')
  const schemaIds = new Map()
  for (const name of readdirSync(join(dist, schemaPath))) {
    const schema = JSON.parse(read(join(schemaPath, name)))
    schemaIds.set(name.replace('.schema.json', ''), schema.$id)
    ajv.addSchema(schema)
  }
  const declarations = new Map()
  for (const file of walk(join(dist, 'dsa', latest)).filter(path => path.endsWith('.md'))) {
    const source = readFileSync(file, 'utf8')
    for (const [, kind, payload] of source.matchAll(/^```json schema=([a-z-]+)\n([\s\S]*?)^\x60\x60\x60$/gm)) {
      const declaration = JSON.parse(payload)
      const validate = ajv.getSchema(schemaIds.get(kind))
      assert.ok(validate, `${file} references the published ${kind} schema`)
      assert.ok(validate(declaration), `${file}: ${ajv.errorsText(validate.errors)}`)
      assert.equal(validate({ ...declaration, undeclared: true }), false, `${kind} rejects unknown fields`)
      const page = read(file.slice(dist.length + 1, -3) + '/index.html')
      const { document } = parseHTML(page)
      assert.ok(document.querySelector(`a[href="/dsa/${latest}/schema/${kind}.schema.json"]`), `${file} links its schema`)
      const groups = [...document.querySelectorAll('[data-sample-group]')]
      assert.ok(groups.some(group => {
        const panels = [...group.querySelectorAll('[data-sample-panel]')]
        return panels.map(panel => panel.dataset.samplePanel).join(' ') === sampleLanguages.map(lang => lang.id).join(' ') &&
          panels.every(panel => !panel.hidden)
      }), `${file} has all language variants without JavaScript`)
      declarations.set(kind, declaration)
    }
  }

  assert.deepEqual([...declarations.keys()].sort(), [
    'agent', 'effect', 'handler', 'hook', 'model', 'package', 'prompt', 'settings', 'subagent', 'tool',
  ])
  const tool = declarations.get('tool')
  const validTool = ajv.getSchema(schemaIds.get('tool'))
  const { effect, ...withoutEffect } = tool
  assert.equal(validTool(withoutEffect), false)
  assert.equal(validTool({ ...tool, effect: 'network' }), false)
  assert.equal(validTool({ ...tool, extensions: {}, annotations: {} }), false)
  assert.equal(validTool({ ...tool, annotations: { selfactor: { label: 'Count' } } }), true)
  assert.equal(validTool({ ...tool, entrypoint: { ...tool.entrypoint, path: '../count.ts' } }), false)
  assert.equal(validTool({ ...tool, entrypoint: { ...tool.entrypoint, path: 'tools/../count.ts' } }), false)
  assert.equal(validTool({ ...tool, extensions: { 'Unowned key': true } }), false)

  const { fields } = declarations.get('settings')
  const layer = ajv.compile({
    type: 'object', additionalProperties: false,
    properties: Object.fromEntries(Object.entries(fields).map(([key, value]) => [
      key, { type: value.type, ...value.constraints },
    ])),
  })
  assert.equal(layer({ max_items: 20 }), true)
  assert.equal(layer({ max_items: 0 }), false)
  assert.equal(layer({ api_key: 'undeclared' }), false)

  const examples = read(`dsa/${latest}/getting-started/examples.md`)
  const files = [...examples.matchAll(/^```jsonc schema=([a-z-]+)\n\/\/ (\S+)\n([\s\S]*?)^\x60\x60\x60$/gm)]
  assert.ok(files.length > 0)
  for (const [, kind, path, payload] of files) {
    const validate = ajv.getSchema(schemaIds.get(kind))
    assert.ok(validate?.(JSON.parse(payload)), `${path}: ${ajv.errorsText(validate?.errors)}`)
  }
})

test('installer control requirements describe effect and settings enforcement', () => {
  const approvals = read(`dsa/${latest}/specification/installer-approvals.md`)
  const settings = read(`dsa/${latest}/specification/settings.md`)
  for (const term of ['read', 'write', 'external', 'spend', 'allow', 'ask', 'deny', 'would', 'Decisions', 'actor', 'package identity and version']) {
    assert.ok(approvals.includes(term), term)
  }
  for (const term of ['declared order', 'unknown field and slot keys', 'type: "secret"', 'major version', 'minor version', 'MUST refuse', 'MUST ask']) {
    assert.ok(settings.includes(term), term)
  }
})

test('the language preference persists, synchronizes code panels and survives a page swap', () => {
  const html = read(`dsa/${latest}/specification/tools/index.html`)
  const { document, window } = parseHTML(html)
  const saved = new Map()
  const browser = {
    CustomEvent: window.CustomEvent,
    localStorage: { getItem: key => saved.get(key), setItem: (key, value) => saved.set(key, value) },
  }
  const select = document.querySelector('[data-sample-select]')
  Object.defineProperty(select, 'value', { value: '', writable: true })
  const visible = () => [...document.querySelectorAll('[data-sample-panel]:not([hidden])')]
    .map(panel => panel.dataset.samplePanel)
  bindSamplePreference(document, browser)
  assert.deepEqual(visible(), ['typescript', 'typescript'])
  const chooseGo = document.querySelector('button[data-sample-language="go"]')
  chooseGo.dispatchEvent(new window.Event('click', { bubbles: true }))
  assert.deepEqual(visible(), ['go', 'go'])
  assert.equal(select.value, 'go')
  assert.equal(saved.get('selfactor-dsa-sample-language'), 'go')
  const replacement = parseHTML(html).document
  const swap = new window.Event('astro:before-swap')
  swap.newDocument = replacement
  document.dispatchEvent(swap)
  assert.equal(replacement.documentElement.dataset.sampleLanguage, 'go')
  const restored = parseHTML(html).document
  Object.defineProperty(restored.querySelector('[data-sample-select]'), 'value', { value: '', writable: true })
  bindSamplePreference(restored, browser)
  assert.equal(restored.documentElement.dataset.sampleLanguage, 'go')
  const restricted = parseHTML(html).document
  Object.defineProperty(restricted.querySelector('[data-sample-select]'), 'value', { value: '', writable: true })
  bindSamplePreference(restricted, { ...browser, get localStorage() { throw new Error('storage unavailable') } })
  assert.equal(restricted.documentElement.dataset.sampleLanguage, 'typescript')
})

test('suite resource rail, file variants, and standalone deployment are present', () => {
  for (const path of ['index.html', 'dsa/index.html', 'role/index.html', 'community/index.html', 'runtimes/index.html', 'models/index.html', 'credits/index.html', '404.html', `dsa/${latest}/specification/tools/index.html`]) {
    const { document } = parseHTML(read(path))
    assert.deepEqual([...document.querySelector('.spec-rail').children].map(node => node.className),
      ['spec-rail-product', 'spec-rail-search', 'spec-rail-suite'], path)
    for (const asset of ['suite.css', 'suite-controls.css', 'suite-launcher.js', 'preference.js', 'mark.svg']) {
      assert.ok(read(path).includes(`/theme/${asset}`), `${path} uses ${asset}`)
      assert.ok(read(`theme/${asset}`).length)
    }
  }
  const { scripts } = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))
  assert.equal(scripts.deploy, 'pnpm build && node scripts/deploy-pages.mjs')
  assert.equal(execFileSync('git', ['diff', '--name-only', 'd6c0325b03a1351d99e7ff06ac28b3757bdc6e15', '--', 'content/0.1.0', 'content/0.2.0'], { cwd: root, encoding: 'utf8' }), '')
})

test('the file viewer selects corresponding files on a site-wide language change', () => {
  const { document, window } = parseHTML(read(`dsa/${latest}/getting-started/language-bindings/index.html`))
  const viewer = document.querySelector('.fv')
  Object.defineProperty(viewer.querySelector('.fv-select'), 'value', { value: '', writable: true })
  const client = readFileSync(join(root, 'src/lib/file-viewer-client.js'), 'utf8')
  runInNewContext(client, {
    window, document, location: { hash: '' }, history: { state: {} },
    addEventListener: window.addEventListener.bind(window),
  })
  window.fileViewer(viewer)
  for (const language of sampleLanguages.filter(lang => lang.id !== 'json')) {
    const panel = viewer.querySelector(`.fv-panel[data-fv-language="${language.id}"]`)
    assert.ok(panel, language.id)
    assert.ok(document.querySelector(`a[href="#${panel.id}"]`))
    document.documentElement.dataset.sampleLanguage = language.id
    document.dispatchEvent(new window.CustomEvent('dsa:sample-language'))
    assert.equal(viewer.querySelector('.fv-panel.is-open'), panel)
  }
})

function cloudflareFixture({ attached, dns = [], projectExists = true }) {
  const calls = []
  const projectName = 'selfactor-dsa-spec'
  const project = { name: projectName, subdomain: `${projectName}.pages.dev`, production_branch: 'main' }
  const projectPath = `accounts/account/pages/projects/${projectName}`
  const domains = `${projectPath}/domains`
  const records = 'zones/zone/dns_records'
  const liveDns = [...dns]
  const api = async (path, { method = 'GET', body } = {}) => {
    calls.push({ path, method, body })
    if (path.startsWith('zones?')) return [{ id: 'zone' }]
    if (path === projectPath) return projectExists ? project : null
    if (path === 'accounts/account/pages/projects' && method === 'POST') return project
    if (path === `${domains}/specs.selfactor.io`) return attached ? { status: 'active' } : null
    if (path === domains && method === 'POST') return { status: 'pending' }
    if (path === `${records}?name=specs.selfactor.io`) return [...liveDns]
    if (path === records && method === 'POST') return liveDns.push(body)
    assert.fail(`Unexpected Cloudflare call ${method} ${path}`)
  }
  return {
    calls, domains, records,
    options: { api, accountId: 'account', projectName, deploy: branch => calls.push({ deploy: branch }) },
  }
}

test('production deploy reuses the existing Pages domain and matching DNS', async () => {
  const fixture = cloudflareFixture({
    attached: true, dns: [{ type: 'CNAME', content: 'selfactor-dsa-spec.pages.dev.' }],
  })
  assert.deepEqual(await deployPages(fixture.options), { hostname: 'specs.selfactor.io', status: 'active' })
  assert.deepEqual(fixture.calls.filter(call => call.method === 'POST'), [])
  assert.deepEqual(fixture.calls.filter(call => call.deploy), [{ deploy: 'main' }])
})

test('production deploy creates the Pages project, domain, and CNAME when absent', async () => {
  const fixture = cloudflareFixture({ attached: false, projectExists: false })
  assert.deepEqual(await deployPages(fixture.options), { hostname: 'specs.selfactor.io', status: 'pending' })
  assert.deepEqual(fixture.calls.filter(call => call.method === 'POST'), [
    { method: 'POST', path: 'accounts/account/pages/projects', body: { name: 'selfactor-dsa-spec', production_branch: 'main' } },
    { method: 'POST', path: fixture.domains, body: { name: 'specs.selfactor.io' } },
    { method: 'POST', path: fixture.records, body: { type: 'CNAME', name: 'specs.selfactor.io', content: 'selfactor-dsa-spec.pages.dev', proxied: true, ttl: 1 } },
  ])
  assert.ok(fixture.calls.findIndex(call => call.deploy) < fixture.calls.findIndex(call => call.path === fixture.domains))
})

test('conflicting DNS stops production deployment before any publishing or DNS mutation', async () => {
  const fixture = cloudflareFixture({ attached: false, dns: [{ type: 'A', content: '192.0.2.1' }] })
  await assert.rejects(deployPages(fixture.options), /already points to a different destination/)
  assert.ok(fixture.calls.every(call => call.method === 'GET'))
})

// The model scout's gateway (agent.standardagentbuilder.com,
// gateway/model-scout-policy.ts) accepts proposals for exactly these
// categories, in this order. Change both together.
const MODEL_CATEGORIES = [
  'frontier',
  'workhorse',
  'open_workhorse',
  'code_review',
  'orchestrator',
  'ui',
  'ultra_cheap',
  'decision',
  'image',
  'vision',
]

function modelsGuide() {
  const markdown = read('models.md')
  const block = /```json\n([\s\S]*?)\n```/.exec(markdown.slice(markdown.indexOf('\n## Data')))
  assert.ok(block, 'models.md has a json block under "## Data"')
  return { markdown, data: JSON.parse(block[1]) }
}

test('the models guide carries the recommendation data', () => {
  const { markdown, data } = modelsGuide()
  assert.match(data.updated, /^\d{4}-\d{2}-\d{2}$/)
  assert.deepEqual(data.categories.map((category) => category.id), MODEL_CATEGORIES)
  const prose = markdown.slice(0, markdown.indexOf('\n## Data'))
  const seen = new Set()
  for (const pick of data.recommendations) {
    assert.ok(MODEL_CATEGORIES.includes(pick.category), `${pick.category} is a known category`)
    assert.ok(!seen.has(pick.category), `${pick.category} has one recommendation`)
    seen.add(pick.category)
    for (const field of ['name', 'provider', 'model', 'price', 'why']) {
      assert.ok(pick[field], `${pick.category} has ${field}`)
    }
    assert.ok(pick.modalities.input.length > 0 && pick.modalities.output.length > 0)
    assert.equal(typeof pick.openWeights, 'boolean')
    // The table a coding agent reads must name every recommended model.
    assert.ok(prose.includes(pick.model), `the guide's table names ${pick.model}`)
  }
  assert.ok(data.models.length > 0)
})

test('the Recommended Models page shows every category and pick', () => {
  const { data } = modelsGuide()
  const page = read('models/index.html')
  for (const category of data.categories) {
    assert.ok(page.includes(`data-model-category="${category.id}"`), `${category.id} has a card`)
  }
  for (const pick of data.recommendations) {
    assert.ok(page.includes(pick.model), `the page shows ${pick.model}`)
  }
  const open = data.categories.length - data.recommendations.length
  assert.equal(page.split('No pick yet.').length - 1, open)
  assert.ok(read('sitemap-0.xml').includes(`${ORIGIN}/models/`))
})
