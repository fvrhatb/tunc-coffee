const {test} = require('node:test')
const assert = require('node:assert/strict')
const {validateMenu, nextMenu, publicMenu, istanbulDay} = require('../dist/server/catalog.js')
const {seed} = require('../dist/shared/seed.js')

test('A price change on an informational option changes the effective day', () => {
  const before = structuredClone(seed)
  before.settings.priceDate = '2025-01-01'
  before.products[0].options = [{ name: {tr:'Yulaf', en:'Oat'}, price: 25 }]
  const after = structuredClone(before)
  after.products[0].options[0].price = 35
  assert.equal(nextMenu(before,after,'2026-11-27').settings.priceDate,'2026-11-27')
  after.settings.priceDate = '2026-10-02'
  assert.equal(nextMenu(before,after,'2026-11-27').settings.priceDate,'2026-10-02')
})

test('Reordering and stock changes preserve the date and never publish hidden products', () => {
  const before = structuredClone(seed)
  const after = structuredClone(before)
  after.products.reverse()
  after.products[0].hidden = true
  after.products[1].soldOut = true
  const saved = nextMenu(before,after,'2028-01-01')
  assert.equal(saved.settings.priceDate,before.settings.priceDate)
  assert.equal(saved.revision,before.revision+1)
  assert.ok(!publicMenu(saved).products.some(p => p.hidden))
  assert.ok(publicMenu(saved).products.some(p => p.soldOut))
})

test('Menu validation rejects invalid category, duplicate ID and fractional kuruş', () => {
  assert.doesNotThrow(()=>validateMenu(seed))
  for (const change of [
    s => s.products[0].categoryId='missing',
    s => s.products.push(s.products[0]),
    s => s.products[0].price=1.005,
    s => s.settings.priceDate='2026-02-30'
  ]) {
    const menu=structuredClone(seed)
    change(menu)
    assert.throws(()=>validateMenu(menu))
  }
})

test('Istanbul effective date changes at local midnight', () => {
  assert.equal(istanbulDay(new Date('2026-11-26T21:00:00Z')), '2026-11-27')
})
