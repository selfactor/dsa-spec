// Checks the homepage call to action in the built site in dist/.
// Run `pnpm build` first.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const read = (path) => readFileSync(fileURLToPath(new URL(`../dist/${path}`, import.meta.url)), 'utf8')

// The homepage takes readers to the language and package contracts.
for (const page of ['dsa/index.html', 'dsa/index.md']) {
  test(`${page} offers no skill install`, () => {
    const content = read(page)
    assert.doesNotMatch(content, /skills add/)
    assert.doesNotMatch(content, /skills@spec/)
    assert.doesNotMatch(content, /Install the (Standard Agent Specification )?skill/i)
  })

  test(`${page} points readers to the declarations and language bindings`, () => {
    const content = read(page)
    assert.match(content, /\/specification\/declarations/)
    assert.match(content, /\/getting-started\/language-bindings/)
  })

  test(`${page} gives no instruction to paste into a coding agent`, () => {
    assert.doesNotMatch(read(page), /Give the specification to your coding agent/)
  })
}

test('the homepage links to the fork attribution', () => {
  assert.match(read('index.html'), /<a href="\/credits">Credits<\/a>/)
})
