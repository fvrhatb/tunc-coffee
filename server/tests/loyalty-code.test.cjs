const { test } = require('node:test')
const assert = require('node:assert/strict')
const { validLoyaltyCode, makeManualCode } = require('../dist/server/loyalty-code.js')

test('manual codes preserve leading zeros and QR tokens remain accepted', () => {
  assert.equal(makeManualCode(() => 42), '000042')
  assert.equal(validLoyaltyCode('000042'), true)
  assert.equal(validLoyaltyCode('x'.repeat(43)), true)
  assert.equal(validLoyaltyCode('reward:'+'x'.repeat(43)), true)
  for (const code of ['12345', '1234567', '12 456', 'abcdef', '']) assert.equal(validLoyaltyCode(code), false)
})
