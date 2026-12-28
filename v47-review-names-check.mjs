import test from 'node:test'
import assert from 'node:assert/strict'
import {extraSites} from './public/relay/review-names.mjs'
import {sites} from './public/relay/field-session.mjs'

test('Indoor references have source pages and no positions, navigation or reward fields', () => {
  const names = new Set(sites.filter(p => !p.source).map(p => p.th))
  assert.equal(extraSites.length, 6)
  for (const p of extraSites) {
    assert.deepEqual(Object.keys(p).sort(), ['en','page','source','th'])
    assert.ok(p.th && p.en && !names.has(p.th))
    names.add(p.th)
    assert.match(p.source, /^https:\/\/smd\.satit\.kku\.ac\.th\/uploads\/[^?#]+\.pdf$/)
    assert.ok(Number.isInteger(p.page) && p.page >= 1)
  }
})
