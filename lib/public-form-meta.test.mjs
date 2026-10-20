import assert from 'node:assert/strict'
import test from 'node:test'
import { personalizeFormShareHtml } from './public-form-meta.mjs'

const html = '<html><head><title>Original</title><meta property="og:image" content="/original.png"></head><body></body></html>'

test('form share metadata uses the configured public origin', () => {
  const output = personalizeFormShareHtml(html, 'djs', 'https://preview.verdant.example:8443/panel')

  assert.match(output, /<link rel="canonical" href="https:\/\/preview\.verdant\.example:8443\/lista\/djs"/)
  assert.match(output, /property="og:image" content="https:\/\/preview\.verdant\.example:8443\/images\/form-icons\/djs\.webp"/)
})

test('form share metadata defaults to the official Verdant origin and ignores unknown forms', () => {
  const output = personalizeFormShareHtml(html, 'lover')
  const invalidOriginOutput = personalizeFormShareHtml(html, 'djs', 'not a valid URL')

  assert.match(output, /href="https:\/\/www\.verdantcwb\.com\/lovers"/)
  assert.match(output, /property="og:url" content="https:\/\/www\.verdantcwb\.com\/lovers"/)
  assert.match(personalizeFormShareHtml(html, 'lovers'), /href="https:\/\/www\.verdantcwb\.com\/lovers"/)
  assert.match(invalidOriginOutput, /href="https:\/\/www\.verdantcwb\.com\/lista\/djs"/)
  assert.equal(personalizeFormShareHtml(html, 'unknown'), html)
})
