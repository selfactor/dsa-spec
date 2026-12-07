# Selfactor DSA Spec

The Domain Specific Agent Spec defines portable packages, agent composition, thread behavior, and installer controls. The current release is 0.1.0. The versioned DSA source is in `content/dsa/`. The upstream snapshots under `content/0.1.0/` and `content/0.2.0/` are preserved for provenance.

| Command | Purpose |
| --- | --- |
| `pnpm install --frozen-lockfile` | Install pinned dependencies |
| `pnpm dev` | Start Astro development server |
| `pnpm test` | Build and check the generated site |
| `pnpm preview` | Preview the static build |
| `pnpm deploy` | Deploy an existing `dist/` build to the fork’s Cloudflare Pages project |

Production builds consume the published suite assets at `design.selfactor.io/theme/`. Set `DSA_SPEC_SITE` in the build environment to override the site origin. The default is `https://dsa.selfactor.io`.

## Authoring

Add versioned content in `content/dsa/<version>/`. Keep the normative JSON schemas under `public/<version>/schema/`. Adjacent TypeScript, Rust, and Go fences form a sample group and can be followed by a JSON fence. Use the `schema=<kind>` fence metadata for canonical examples so tests validate them against the published schema.

See [DESIGN.md](DESIGN.md) for the suite resource layout, [Credits](src/data/credits.md) for attribution, and [NOTICE](NOTICE) for the upstream license record.
