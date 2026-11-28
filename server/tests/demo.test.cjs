const {test} = require('node:test')
const assert = require('node:assert/strict')
const {createApp} = require('../dist/server/app.js')

test('demo serves only sample data and never writes or queries the database', async t => {
  const db = new Proxy({}, {get(){ throw new Error('Demo accessed the real database') }})
  const server=createApp(db,'http://menu.test').listen(0,'127.0.0.1')
  await new Promise(resolve=>server.once('listening',resolve))
  t.after(()=>new Promise(resolve=>server.close(resolve)))
  const base=`http://127.0.0.1:${server.address().port}/api/demo/admin`
  for (const route of ['/menu','/announcements','/promotions','/loyalty/history','/users','/users/1/details','/qr-target']) {
    const response=await fetch(base+route)
    assert.equal(response.status,200,route)
  }
  const menu=await (await fetch(base+'/menu')).json()
  assert.ok(menu.products.length)
  assert.notEqual(menu.settings.wifiPassword,'kahvemolasi')
  for (const [route,method] of [['/menu','PUT'],['/promotions','POST'],['/users/1/role','PUT'],['/upload','POST'],['/loyalty/transaction','POST'],['/announcements/1','DELETE']]) {
    const response=await fetch(base+route,{method})
    assert.equal(response.status,403,`${method} ${route}`)
  }
  const lookup=await fetch(base+'/loyalty/lookup',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({code:'123456'})})
  assert.equal(lookup.status,200)
  assert.equal((await lookup.json()).name,'Deniz Yılmaz')
  assert.equal((await fetch(base+'/users/999/details')).status,404)
})
