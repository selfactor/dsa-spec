# Selfactor <span class="accent">DSA Spec</span>

An open specification for portable, composable domain-specific agents. An agent package declares its models, prompts, tools, and agents as data. A runtime can inspect and validate a package before it runs any of its code.

The current release is **{latestVersion}**.

- <a href="/dsa/latest/specification/declarations">Read the declaration format</a>
- <a href="/dsa/latest/getting-started/examples">Explore an example package</a>
- <a href="/dsa/latest/getting-started/language-bindings">Use TypeScript, Rust, or Go</a>
- [Credits](/credits)

## A portable package

The canonical form is JSON. A package references executable behavior by a package-relative entrypoint that declares its language. A conforming runtime may be implemented in any language and must support the behavior hosts used by the packages it executes.

## Installer controls

An installer supplies settings and decides whether an agent may change state, contact an external party, or spend resources. A package may declare what it needs and which operations it performs.
