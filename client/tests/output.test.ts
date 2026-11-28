import assert from 'node:assert/strict'
import test from 'node:test'
import { seed } from '../../shared/seed'
import { exportCatalog, priceCsv, printSections } from '../src/output/catalog'

test('print and menu include sold-out items and omit unpublished ones', () => {
  const menu = structuredClone(seed)
  menu.products[0].hidden = true
  menu.products[1].soldOut = true
  const ids = printSections(menu).flatMap(section => section.products.map(p => p.id))
  assert.ok(!ids.includes(menu.products[0].id))
  assert.ok(ids.includes(menu.products[1].id))
})
test('export keeps unpublished products and prices, excluding network credentials', () => {
  const catalog = exportCatalog(seed)
  assert.deepEqual(catalog.products, seed.products)
  assert.ok(!JSON.stringify(catalog).includes(seed.settings.wifiPassword))
})
test('CSV preserves option and size prices, escapes quotes and guards spreadsheet formulas', () => {
  const menu = structuredClone(seed)
  menu.products[0].name.tr = '=SUM("1")'
  const csv = priceCsv(menu)
  assert.ok(csv.startsWith('\uFEFF'))
  assert.ok(csv.includes(`"'=SUM(""1"")"`))
  assert.ok(csv.includes('Yulaf sütü'))
  assert.ok(csv.includes('Büyük · 300 ml'))
})
