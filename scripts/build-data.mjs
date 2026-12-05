import { readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

export const root = fileURLToPath(new URL('../', import.meta.url))
const read = (file) => readFile(path.join(root, file), 'utf8')
const csvCell = (value) => {
  let text = value == null ? '' : Array.isArray(value) ? JSON.stringify(value) : String(value)
  if (typeof value === 'string' && /^[\s]*[=+@-]/.test(text)) text = "'" + text
  return '"' + text.replaceAll('"', '""') + '"'
}

const json = await read('data/platforms.json')
const rows = JSON.parse(json)
const schema = JSON.parse(await read('data/schema.json'))
const columns = schema.items.required
const csv = [columns.join(','), ...rows.map(row => columns.map(key => csvCell(row[key])).join(','))].join('\n') + '\n'
for (const [file, contents] of [['data/platforms.csv', csv], ['docs/data/platforms.csv', csv], ['docs/data/platforms.json', json]]) {
  if (process.argv.includes('--check')) {
    if (await read(file) !== contents) throw new Error(`Outdated generated file: ${file}`)
  } else {
    await writeFile(path.join(root, file), contents)
  }
}
