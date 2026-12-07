# Selfactor Specifications

The site catalog is at `/`. The Domain Specific Agent Spec is at `/dsa/` and its current release is 0.1.0. `/role/` reserves a separate route for the forthcoming Role specification. DSA source is in `content/dsa/`. The upstream snapshots under `content/0.1.0/` and `content/0.2.0/` are preserved for provenance.

| Command | Purpose |
| --- | --- |
| `pnpm install --frozen-lockfile` | Install pinned dependencies |
| `pnpm dev` | Start Astro development server |
| `pnpm test` | Build and check the generated site |
| `pnpm preview` | Preview the static build |
| `pnpm deploy` | Build and publish the production site through Cloudflare Pages |

Production builds consume the published suite assets at `design.selfactor.io/theme/`. Set `DSA_SPEC_SITE` in the build environment to override the site origin. The default is `https://specs.selfactor.io`.

## Production deploy

Set `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN` in the deployment environment. Grant the token Pages Write for that account and Zone Read and DNS Write for the `selfactor.io` zone. `pnpm deploy` builds the production site, publishes the `main` Pages branch, attaches `specs.selfactor.io`, and ensures it has a CNAME to the Pages project. It preserves conflicting DNS and reports the custom domain status. Cloudflare handles certificate issuance after attachment. [Cloudflare Pages custom domains](https://developers.cloudflare.com/pages/configuration/custom-domains/)

## Authoring

Add DSA versioned content in `content/dsa/<version>/` and keep its JSON schemas under `public/dsa/<version>/schema/`. Add an unreleased specification to `src/lib/spec-catalog.mjs` to give it a placeholder route. Adjacent TypeScript, Rust, and Go fences form a sample group and can be followed by a JSON fence. Use the `schema=<kind>` fence metadata for canonical examples so tests validate them against the published schema.

See [DESIGN.md](DESIGN.md) for the suite resource layout, [Credits](src/data/credits.md) for attribution, and [NOTICE](NOTICE) for the upstream license record.
