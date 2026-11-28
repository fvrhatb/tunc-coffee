const { test } = require('node:test')
const assert = require('node:assert/strict')
const { createApp } = require('../dist/server/app.js')

test('users cannot change their own role, including when both sessions are present', async t => {
  const writes = []
  const db = {
    async execute(sql, args) {
      if (sql.includes('FROM site_sessions')) return [[{ id: 7, role: 'admin' }]]
      if (sql.includes('FROM menu_sessions')) return [[{ admin_id: 1 }]]
      if (sql.startsWith('UPDATE site_users')) { writes.push(args); return [{ affectedRows: 1 }] }
      throw new Error('Unexpected query: ' + sql)
    },
    async query(sql) {
      if (sql.includes('COUNT(*)')) return [[{ total: 2 }]]
      if (sql.includes('FROM site_users u LEFT JOIN')) return [[{ id: 7, name: 'Me', role: 'admin' }, { id: 8, name: 'Other', role: 'user' }]]
      throw new Error('Unexpected query: ' + sql)
    },
  }
  const origin = 'http://menu.test'
  const server = createApp(db, origin).listen(0, '127.0.0.1')
  await new Promise(resolve => server.once('listening', resolve))
  t.after(() => new Promise(resolve => server.close(resolve)))
  const base = `http://127.0.0.1:${server.address().port}`
  const siteCookie = 'site_session=' + 'a'.repeat(43)
  for (const cookie of [siteCookie, siteCookie + '; qr_admin=' + 'a'.repeat(64)]) {
    const before = writes.length
    const headers = { Cookie: cookie, Origin: origin, 'Content-Type': 'application/json' }
    const list = await (await fetch(base + '/api/admin/users', { headers })).json()
    assert.equal(list.users[0].isSelf, true)
    assert.equal(list.users[1].isSelf, false)
    for (const role of ['user', 'admin']) {
      const res = await fetch(base + '/api/admin/users/7/role', { method: 'PUT', headers, body: JSON.stringify({ role }) })
      assert.equal(res.status, 403)
    }
    assert.equal(writes.length, before)
    const res = await fetch(base + '/api/admin/users/8/role', { method: 'PUT', headers, body: JSON.stringify({ role: 'admin' }) })
    assert.equal(res.status, 204)
  }
  assert.equal(writes.length, 2)
  const unauth = await fetch(base + '/api/admin/users/8/role', { method: 'PUT', headers: { Origin: origin, 'Content-Type': 'application/json' }, body: JSON.stringify({ role: 'admin' }) })
  assert.equal(unauth.status, 401)
})
