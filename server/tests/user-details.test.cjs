const {test} = require('node:test')
const assert = require('node:assert/strict')
const {createApp} = require('../dist/server/app.js')

test('admin customer details return actual loyalty, recent activity and favorites', async t=>{
  const db = {
    async execute(sql, args) {
      if(sql.includes('FROM site_sessions')) return [[{id:1,role:'admin'}]]
      if(sql.includes('FROM site_users u LEFT JOIN loyalty_cards')) return [args[0]===7 ? [{name:'Test',email:'test@example.test',role:'user',stamps:3}] : []]
      if(sql.includes('FROM loyalty_events')) return [[{earned:4,redeemed:2}]]
      if(sql.includes('FROM loyalty_transactions')) return [[{id:5,kind:'stamp',receipt_ref:'ABC',created_at:'2026-11-28 10:00:00'}]]
      if(sql.includes('FROM user_favorites')) return [[{id:'p1',details_json:JSON.stringify({name:{tr:'Latte'}})}]]
      throw new Error(sql)
    },
  }
  const server=createApp(db,'http://menu.test').listen(0,'127.0.0.1')
  await new Promise(resolve=>server.once('listening',resolve))
  t.after(()=>new Promise(resolve=>server.close(resolve)))
  const base=`http://127.0.0.1:${server.address().port}/api/admin/users`
  const headers={Cookie:'site_session='+'a'.repeat(43)}
  assert.equal((await fetch(base+'/7/details')).status,401)
  assert.equal((await fetch(base+'/bad/details',{headers})).status,422)
  assert.equal((await fetch(base+'/8/details',{headers})).status,404)
  const response=await fetch(base+'/7/details',{headers})
  assert.equal(response.status,200)
  const result=await response.json()
  assert.deepEqual([result.stamps,result.earned,result.redeemed,result.available],[3,4,2,2])
  assert.equal(result.activity[0].receipt_ref,'ABC')
  assert.deepEqual(result.favorites,[{id:'p1',name:'Latte'}])
})
