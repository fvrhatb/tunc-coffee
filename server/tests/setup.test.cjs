const { test } = require('node:test')
const assert = require('node:assert/strict')
const { applySchema, checkSetupEnvironment } = require('../../scripts/setup.cjs')

test('setup requires database and administrator credentials before changing anything', () => {
  assert.throws(() => checkSetupEnvironment({}), /DB_NAME/)
  assert.throws(() => checkSetupEnvironment({DB_NAME:'cafe',DB_USER:'cafe',DB_PASSWORD:'secret'}), /ADMIN_USERNAME/)
  assert.throws(() => checkSetupEnvironment({DB_NAME:'cafe',DB_USER:'cafe',DB_PASSWORD:'secret',ADMIN_USERNAME:'admin',ADMIN_PASSWORD:'short'}), /12/)
})

test('schema setup runs each table creation sequentially', async () => {
  const executed=[]
  await applySchema({query:async sql=>executed.push(sql)})
  assert.ok(executed.length >= 10)
  assert.ok(executed.every(sql=>/CREATE TABLE IF NOT EXISTS/i.test(sql)))
  assert.ok(executed.some(sql=>/loyalty_transactions/i.test(sql)))
})
