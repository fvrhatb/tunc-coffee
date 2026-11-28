const {test} = require('node:test')
const assert = require('node:assert/strict')
const {checkWebp} = require('../dist/server/upload.js')
const still = Buffer.from('UklGRiIAAABXRUJQVlA4IBYAAAAwAQCdASoBAAEADsD+JaQAA3AAAAAA','base64')

test('Browser-compatible still WebP is accepted; invalid dimensions/containers are refused', () => {
  assert.doesNotThrow(()=>checkWebp(still))
  for (const invalid of [Buffer.alloc(0),Buffer.alloc(150000),still.subarray(0,28),Buffer.concat([still,Buffer.from('tail')])]) {
    assert.throws(()=>checkWebp(invalid))
  }
  const oversized = Buffer.from(still)
  oversized.writeUInt16LE(4097,26)
  assert.throws(()=>checkWebp(oversized))
})
