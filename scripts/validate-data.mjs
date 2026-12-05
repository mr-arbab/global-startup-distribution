import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { safeUrl } from '../docs/app.js'

const load = async (file) => JSON.parse(await readFile(new URL('../data/' + file, import.meta.url), 'utf8'))
const [schema, rows] = await Promise.all(['schema.json', 'platforms.json'].map(load))

function validate(rule, value, at) {
  const type = value === null ? 'null' : Array.isArray(value) ? 'array' : typeof value
  if (rule.type) assert([rule.type].flat().includes(type), `${at}: invalid type`)
  if (rule.enum) assert(rule.enum.includes(value), `${at}: value outside enum`)
  if (rule.const !== undefined) assert.equal(value, rule.const, at)
  if (type === 'string') {
    if (rule.minLength) assert(value.length >= rule.minLength, at)
    if (rule.pattern) assert(new RegExp(rule.pattern).test(value), at)
    if (rule.format === 'uri') assert(safeUrl(value), at)
    if (rule.format === 'date') assert.equal(new Date(value).toISOString().slice(0, 10), value, at)
  }
  if (type === 'number' && rule.minimum !== undefined) assert(value >= rule.minimum, at)
  if (type === 'array') {
    if (rule.minItems) assert(value.length >= rule.minItems, at)
    if (rule.uniqueItems) assert.equal(new Set(value.map(item => JSON.stringify(item))).size, value.length, at)
    value.forEach((item, index) => validate(rule.items, item, at + '[' + index + ']'))
  }
  if (type === 'object') {
    for (const key of rule.required ?? []) assert(Object.hasOwn(value, key), at + '.' + key)
    for (const [key, item] of Object.entries(value)) {
      assert(Object.hasOwn(rule.properties, key) || rule.additionalProperties !== false, at + '.' + key)
      if (rule.properties[key]) validate(rule.properties[key], item, at + '.' + key)
    }
  }
}

validate(schema, rows, 'platforms')
for (const field of ['id', 'name', 'website']) {
  assert.equal(new Set(rows.map(row => row[field].toLowerCase().replace(/\/$/, ''))).size, rows.length, `Duplicate ${field}`)
}
for (const row of rows) {
  if (row.free_submission === true) assert.equal(row.price_usd, 0, row.id)
  if (row.free_submission === null) assert.equal(row.price_usd, null, row.id)
  if (row.submission_model === 'paid') assert.equal(row.free_submission, false, row.id)
  if (row.submission_model === 'unknown') assert.equal(row.free_submission, null, row.id)
  if (row.original_price !== null) assert(row.original_currency, row.id)
  assert(row.last_checked <= new Date().toISOString().slice(0, 10), row.id)
}
console.log(`${rows.length} records · ${rows.filter(row => row.verification_status === 'verified').length} verified · ${new Set(rows.map(row => row.category)).size} categories`)
