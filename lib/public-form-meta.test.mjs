import assert from 'node:assert/strict'
import test from 'node:test'
import { personalizeFormShareHtml } from './public-form-meta.mjs'

const html = '<html><head><title>Original</title><meta property="og:image" content="/original.png"></head><body></body></html>'

test('form share metadata uses the configured public origin', () => {
  const output = personalizeFormShareHtml(html, 'djs', 'https://preview.verdant.example:8443/panel')

  assert.match(output, /<link rel="canonical" href="https:\/\/preview\.verdant\.example:8443\/lista\/djs"/)
  assert.match(output, /property="og:image" content="https:\/\/preview\.verdant\.example:8443\/images\/form-icons\/djs\.webp"/)
})

test('form share metadata defaults to the Central Verdant origin and ignores unknown forms', () => {
  const output = personalizeFormShareHtml(html, 'lover')

  assert.match(output, /href="https:\/\/central\.verdantcwb\.com\/lovers"/)
  assert.match(personalizeFormShareHtml(html, 'lovers'), /href="https:\/\/central\.verdantcwb\.com\/lovers"/)
  assert.equal(personalizeFormShareHtml(html, 'unknown'), html)
})
