import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import { recommend, safeUrl } from '../docs/app.js'

const rows = JSON.parse(await readFile(new URL('../data/platforms.json', import.meta.url)))
const scenarios = [
  ['pre-launch founder with zero budget', { stage: 'pre-launch', budget: 'free', objective: 'feedback', type: 'saas' }, 'r-startups', false],
  ['live SaaS', { stage: 'live', type: 'saas', objective: 'discovery' }, 'product-hunt', true],
  ['AI tool', { type: 'ai', stage: 'live', budget: 'paid', objective: 'discovery' }, 'topai-tools', true],
  ['open-source developer tool', { type: 'open source', stage: 'live', budget: 'free', objective: 'discovery' }, 'github-releases', false],
  ['beta testers', { stage: 'beta', type: 'mobile app', objective: 'beta testers' }, 'testflight', false],
  ['editorial exposure', { stage: 'live', type: 'saas', objective: 'editorial exposure' }, 'techcrunch-tips', false],
]
for (const [name, filters, id, strong] of scenarios) {
  test(name, () => {
    const matches = recommend(rows, filters)
    assert.equal(matches.find(result => result.record.id === id)?.strong, strong)
    for (const { record } of matches) {
      assert(record.eligible_product_stages.includes(filters.stage))
      assert(record.supported_product_types.includes(filters.type))
      assert(record.objectives.includes(filters.objective))
      if (filters.budget === 'free') assert.equal(record.free_submission, true)
    }
    assert.deepEqual(matches, recommend([...rows].reverse(), filters))
  })
}
test('search, category, no results and unknown prices', () => {
  assert.equal(recommend(rows, { q: 'FUTURE tools' })[0].record.id, 'future-tools')
  assert.deepEqual(recommend(rows, { q: 'future tools', budget: 'free' }), [])
  assert.deepEqual(recommend(rows, { q: 'toolify', stage: 'idea' }), [])
  assert.deepEqual(recommend(rows, { q: 'no-such-channel' }), [])
  assert(recommend(rows, { category: 'AI Product Directories' }).every(({ record }) => record.category === 'AI Product Directories'))
})
test('only credential-free HTTPS URLs are accepted', () => {
  for (const url of ['javascript:alert(1)', 'data:text/html,test', '//example.org', 'http://example.org', 'https://u:p@example.org', null]) {
    assert.equal(safeUrl(url), null)
  }
  assert.equal(safeUrl('https://example.org'), 'https://example.org/')
})
