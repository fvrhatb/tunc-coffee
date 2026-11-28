const { test } = require('node:test')
const assert = require('node:assert/strict')
const { createApp } = require('../dist/server/app.js')

test('user pages are limited on the server and filters apply before paging', async t => {
  const calls = []
  const db = {
    async execute(sql) { if (sql.includes('FROM site_sessions')) return [[{id: 1, role: 'admin'}]]; throw new Error(sql) },
    async query(sql, params = []) {
      calls.push({sql, params})
      if (sql === 'SELECT COUNT(*) AS total FROM site_users') return [[{total: 25}]]
      if (sql.includes('COUNT(*)')) return [[{total: params.length ? 11 : 25}]]
      if (sql.includes('LEFT JOIN user_profiles')) {
        const [limit,offset] = params.slice(-2)
        return [Array.from({length: Math.min(limit, (params.length > 2 ? 11 : 25) - offset)}, (_,i)=>({id:offset+i+1}))]
      }
      throw new Error(sql)
    },
  }
  const server = createApp(db, 'http://menu.test').listen(0, '127.0.0.1')
  await new Promise(resolve => server.once('listening', resolve))
  t.after(() => new Promise(resolve => server.close(resolve)))
  const base = `http://127.0.0.1:${server.address().port}/api/admin/users`
  const headers = {Cookie:'site_session='+'a'.repeat(43)}
  const page2 = await (await fetch(base+'?page=2', {headers})).json()
  assert.equal(page2.total,25); assert.equal(page2.pages,3); assert.equal(page2.users.length,9)
  assert.deepEqual(calls.at(-1).params,[9,9])
  const filtered = await (await fetch(base+'?page=2&role=user&search=coffee', {headers})).json()
  assert.equal(filtered.total,25); assert.equal(filtered.filtered,11); assert.equal(filtered.users.length,2)
  assert.deepEqual(calls.at(-1).params,['user','%coffee%','%coffee%',9,9])
  const last = await (await fetch(base+'?page=999', {headers})).json()
  assert.equal(last.page,3); assert.equal(last.users.length,7)
  assert.equal((await fetch(base+'?page=0',{headers})).status,422)
  assert.equal((await fetch(base+'?role=other',{headers})).status,422)
})
