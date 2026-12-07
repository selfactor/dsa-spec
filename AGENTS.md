# Selfactor Specifications

Astro 5 renders the specifications catalog and the Domain Specific Agent Spec as a static Cloudflare Pages site. TypeScript, Tailwind 4 and the Astro client router implement the documentation. `pnpm test` builds the site and checks `dist/`. `pnpm deploy` builds the production site, deploys Pages and attaches its custom domain.

## Source layout

- `content/dsa/<version>/` holds active and archived DSA releases. The Astro collection, latest redirects, and navigation derive the release from these folder names. Published versions are immutable. Update the current draft or create the next version.
- `content/0.1.0/` and `content/0.2.0/` are preserved upstream sources outside the DSA collection. Do not edit them.
- Pages use the first H1 as the title and group slugs in `src/lib/content.ts` for navigation. Document changes on the affected specification pages. Do not add per-version changelog pages.
- The catalog is at `/`. The DSA overview is at `/dsa/`, releases live under `/dsa/<version>/`, and stable links use `/dsa/latest/`. The Role placeholder lives at `/role/`. Raw Markdown endpoints and `llms-full.txt` retain labeled code fences.
- DSA JSON Schemas live in `public/dsa/<version>/schema/`. Use draft 2020-12. Tag canonical sample fences with `schema=<kind>` and link the schema on its page. Keep the spec runtime-neutral and preserve portability without private RPCs, runtime bindings, source execution during discovery, or undocumented events.
- When subagent behavior changes, check agents, subagents, handlers, threads, and runtime together.
- Models use the JSON block under Data in `src/data/models.md`. Keep the displayed recommendations and the raw table in sync with that block. Keep the category IDs and order in sync with the model scout gateway if the external integration is active.
- The runtimes list is factual and alphabetical. Keep a visible submission route and the open card last.

## Examples and navigation

- Keep the supported language list in `src/lib/sample-languages.mjs`. Use adjacent language fences for grouped examples. TypeScript, Rust, and Go illustrate authoring, and JSON is canonical. Keep all labeled markup available without JavaScript.
- A file viewer fence starts with a path comment. Links and diagrams may target only files and definitions present in the same viewer. Use `data-file` and `data-mark` on linked diagram nodes. Keep viewer scripts small and free of dependencies.
- A diagram is a `figure` with `data-diagram` and an accessible description. Its source is in `src/diagrams/`. Use flat `.dg-*` selectors for elements under SVG `use`.
- Faux threads show conversation behavior in the format documented in `src/lib/remark-faux-threads.mjs`. Child threads are their own views. Keep tool arguments and results in native disclosures.
- The Astro client router handles page and hash navigation. Use `onPage(key, setup)` for work that must run on every page view and clean up document or window listeners. Keep preference state across swaps.
- Read [DESIGN.md](DESIGN.md) for the suite frame. Consume the shared assets and preferences rather than committing copies.

## Built output

Build canonical URLs from Astro's configured site origin. The default is `https://specs.selfactor.io`. Keep the sitemap, redirects, the actual 404 output, the OG image metadata and JSON-LD consistent. The OG images are 1200 by 630. Keep email obfuscation disabled around rendered code samples. Verify using the production build and `pnpm test`.
