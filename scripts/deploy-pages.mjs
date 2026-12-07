import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { productionOrigin, siteOrigin } from '../src/lib/site-config.mjs'

const apiOrigin = 'https://api.cloudflare.com/client/v4/'
const branch = 'main'
const hostname = new URL(productionOrigin).hostname

function cloudflareClient(token) {
  return async (path, { method = 'GET', body, optional = false } = {}) => {
    const response = await fetch(new URL(path, apiOrigin), {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
      signal: AbortSignal.timeout(20000),
    })
    if (optional && response.status === 404) return null
    const data = await response.json()
    if (!response.ok || !data.success) {
      const messages = data.errors?.map(error => error.message).join(', ')
      throw new Error(`Cloudflare ${method} ${path} returned ${response.status}${messages ? `: ${messages}` : ''}`)
    }
    return data.result
  }
}

function matchingCname(records, target) {
  const routed = records.filter(record => ['A', 'AAAA', 'CNAME'].includes(record.type))
  const cname = routed.find(record => record.type === 'CNAME' &&
    record.content.replace(/\.$/, '').toLowerCase() === target.toLowerCase())
  if (routed.length && (routed.length !== 1 || !cname)) {
    throw new Error(`${hostname} already points to a different destination. Its DNS records were preserved.`)
  }
  return cname
}

export async function deployPages({ api, deploy, accountId, projectName }) {
  const zoneName = hostname.slice(hostname.indexOf('.') + 1)
  const query = new URLSearchParams({ name: zoneName, 'account.id': accountId })
  const zones = await api(`zones?${query}`)
  if (zones.length !== 1) throw new Error(`Expected one ${zoneName} zone in the deployment account`)
  const records = `zones/${zones[0].id}/dns_records`
  const listRecords = () => api(`${records}?name=${hostname}`)
  const projects = `accounts/${accountId}/pages/projects`
  const path = `${projects}/${projectName}`
  let project = await api(path, { optional: true })
  if (!project) {
    matchingCname(await listRecords(), `${projectName}.pages.dev`)
    project = await api(projects, { method: 'POST', body: { name: projectName, production_branch: branch } })
  }

  if (project.production_branch !== branch || !project.subdomain?.endsWith('.pages.dev')) {
    throw new Error(`Pages project ${projectName} must use ${branch} as its production branch`)
  }
  matchingCname(await listRecords(), project.subdomain)

  const domains = `${path}/domains`
  const domainPath = `${domains}/${hostname}`
  let domain = await api(domainPath, { optional: true })

  deploy(branch)
  if (!domain) domain = await api(domains, { method: 'POST', body: { name: hostname } })

  // Cloudflare can create the CNAME when it attaches a domain in the same account.
  if (!matchingCname(await listRecords(), project.subdomain)) {
    try {
      await api(records, {
        method: 'POST',
        body: { type: 'CNAME', name: hostname, content: project.subdomain, proxied: true, ttl: 1 },
      })
    } catch (error) {
      // A concurrent Pages attachment can win the DNS creation race.
      if (!matchingCname(await listRecords(), project.subdomain)) throw error
    }
  }
  return { hostname, status: domain.status }
}

async function main() {
  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID
  const token = process.env.CLOUDFLARE_API_TOKEN
  if (!accountId || !token) throw new Error('Set CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN before deployment')
  if (siteOrigin !== productionOrigin) throw new Error(`Production builds must use ${productionOrigin}`)
  const config = readFileSync(new URL('../wrangler.toml', import.meta.url), 'utf8')
  const projectName = /^name\s*=\s*"([a-z0-9-]+)"\s*$/m.exec(config)?.[1]
  if (!projectName) throw new Error('Expected a Pages project name in wrangler.toml')

  const { hostname: domain, status } = await deployPages({
    api: cloudflareClient(token),
    accountId,
    projectName,
    deploy: productionBranch => execFileSync('pnpm', [
      'exec', 'wrangler', 'pages', 'deploy', 'dist', '--project-name', projectName, '--branch', productionBranch,
    ], { stdio: 'inherit' }),
  })
  console.log(`https://${domain}/ — Cloudflare custom domain status: ${status}`)
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(error => {
    console.error(error.message)
    process.exitCode = 1
  })
}
