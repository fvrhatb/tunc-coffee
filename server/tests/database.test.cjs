const {test} = require('node:test')
const assert = require('node:assert/strict')
const path = require('node:path')
const fs = require('node:fs/promises')
const os = require('node:os')
const {randomBytes,createHash} = require('node:crypto')
const {execFileSync} = require('node:child_process')
const {createApp} = require('../dist/server/app.js')
const {openPool} = require('../dist/server/db.js')
const {istanbulDay} = require('../dist/server/catalog.js')
const root = path.resolve(__dirname,'../..')
const testDb = process.env.TEST_DB_NAME

test('MariaDB/MySQL: durable sessions, menu revision conflicts, date, upload, QR and throttling', {
  skip: !testDb && 'Set TEST_DB_NAME to a disposable database with suffix _test',
}, async t => {
  assert.match(testDb,/^[A-Za-z0-9_]+_test$/)
  process.env.DB_NAME = testDb
  const db = openPool()
  t.after(()=>db.end())
  const schema = await fs.readFile(path.join(root,'database/schema.sql'),'utf8')
  for (const sql of schema.split(';').map(s=>s.trim()).filter(Boolean)) await db.query(sql)
  const password = randomBytes(24).toString('hex')
  const username = 'integration_'+randomBytes(8).toString('hex')
  execFileSync(process.execPath,[path.join(root,'server/dist/server/init.js'),'--demo'],{
    env:{...process.env,ADMIN_USERNAME:username,ADMIN_PASSWORD:password},
  })
  const uploads=await fs.mkdtemp(path.join(os.tmpdir(),'cafe-test-'))
  t.after(()=>fs.rm(uploads,{recursive:true,force:true}))
  const canonical='http://menu.test'
  const serve=async () => {
    const server=createApp(db,canonical,uploads).listen(0,'127.0.0.1')
    await new Promise((ok,fail)=>server.once('listening',ok).once('error',fail))
    t.after(()=>new Promise(ok=>server.close(ok)))
    return 'http://127.0.0.1:'+server.address().port
  }
  const first=await serve()
  const second=await serve()
  const auth=(origin,url,secret) => fetch(url+'/api/admin/login',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify({username,password:secret})})
  assert.equal((await fetch(first+'/api/admin/menu')).status,401)
  assert.equal((await auth('http://other.test',first,password)).status,403)
  const login=await auth(canonical,first,password)
  assert.equal(login.status,204)
  const setCookie=login.headers.get('set-cookie')
  assert.match(setCookie,/HttpOnly/i)
  assert.match(setCookie,/SameSite=Strict/i)
  const headers={Cookie:setCookie.split(';')[0],Origin:canonical,'Content-Type':'application/json'}
  const admin=await fetch(second+'/api/admin/menu',{headers})
  assert.equal(admin.status,200)
  const state=await admin.json()
  const target=await fetch(first+'/api/admin/qr-target',{headers})
  assert.equal((await target.json()).url,canonical+'/')
  assert.ok(state.products.length>=2)
  const publication=structuredClone(state)
  publication.products[0].price=state.products[0].price+1
  publication.products[0].oldPrice=null
  publication.products[1].hidden=true
  const put=(server,menu) => fetch(server+'/api/admin/menu',{method:'PUT',headers,body:JSON.stringify(menu)})
  const competing=await Promise.all([put(first,publication),put(second,publication)])
  assert.deepEqual(competing.map(r=>r.status).sort(),[200,409])
  const updated=await competing.find(r=>r.status===200).json()
  assert.equal(updated.settings.priceDate,istanbulDay())
  const published=await fetch(first+'/api/menu')
  assert.equal(published.headers.get('set-cookie'),null)
  assert.ok(!(await published.json()).products.some(p=>p.id===publication.products[1].id))
  // Restore the demo menu so this check can run repeatedly.
  assert.equal((await put(first,{...state,revision:updated.revision})).status,200)
  const form=new FormData()
  const image=Buffer.from('UklGRiIAAABXRUJQVlA4IBYAAAAwAQCdASoBAAEADsD+JaQAA3AAAAAA','base64')
  form.set('image',new Blob([image],{type:'image/webp'}),'photo.webp')
  const saved=await fetch(second+'/api/admin/upload',{method:'POST',headers:{Cookie:headers.Cookie,Origin:canonical},body:form})
  assert.equal(saved.status,201)
  const img=await fetch(first+(await saved.json()).url)
  assert.equal(img.headers.get('content-type'),'image/webp')
  assert.deepEqual(Buffer.from(await img.arrayBuffer()),image)
  const [user]=await db.execute('INSERT INTO site_users (email,name) VALUES (?,?)',[username+'@example.test','Test Customer'])
  t.after(()=>db.execute('DELETE FROM site_users WHERE id=?',[user.insertId]))
  const token=randomBytes(32).toString('base64url')
  await db.execute('INSERT INTO site_sessions (token_hash,user_id,expires_at) VALUES (?,?,DATE_ADD(UTC_TIMESTAMP(),INTERVAL 1 HOUR))',[createHash('sha256').update(token).digest(),user.insertId])
  const customerHeaders={Cookie:'site_session='+token,Origin:canonical,'Content-Type':'application/json'}
  const issue=()=>fetch(first+'/api/auth/loyalty/scan-code',{method:'POST',headers:customerHeaders})
  const codes=await (await issue()).json()
  assert.match(codes.manualCode,/^\d{6}$/)
  assert.equal(codes.expiresIn,300)
  const lookup=code=>fetch(first+'/api/admin/loyalty/lookup',{method:'POST',headers,body:JSON.stringify({code})})
  assert.equal((await lookup(codes.manualCode)).status,200)
  assert.equal((await lookup(codes.code)).status,200)
  await db.execute("INSERT INTO loyalty_events (user_id,kind) VALUES (?,'reward_earned')",[user.insertId])
  for(const code of [codes.manualCode,codes.code]) {
    const rejected=await fetch(first+'/api/admin/loyalty/transaction',{method:'POST',headers,body:JSON.stringify({code,receipt:'wrong-'+randomBytes(6).toString('hex'),kind:'reward_redeemed'})})
    assert.equal(rejected.status,409)
  }
  const receipt='test-'+randomBytes(8).toString('hex')
  const commit=await fetch(first+'/api/admin/loyalty/transaction',{method:'POST',headers,body:JSON.stringify({code:codes.manualCode,receipt,kind:'stamp'})})
  assert.equal(commit.status,200)
  assert.equal((await lookup(codes.code)).status,404)
  await db.execute("INSERT INTO loyalty_events (user_id,kind) VALUES (?,'reward_earned')",[user.insertId])
  const rewardIssue=await fetch(first+'/api/auth/loyalty/scan-code',{method:'POST',headers:customerHeaders,body:JSON.stringify({purpose:'reward'})})
  const rewardCodes=await rewardIssue.json()
  assert.equal((await (await lookup(rewardCodes.manualCode)).json()).rewardMode,true)
  for(const code of [rewardCodes.manualCode,rewardCodes.code]) {
    const rejected=await fetch(first+'/api/admin/loyalty/transaction',{method:'POST',headers,body:JSON.stringify({code,receipt:'blocked-'+randomBytes(6).toString('hex'),kind:'stamp'})})
    assert.equal(rejected.status,409)
  }
  const redeem=await fetch(first+'/api/admin/loyalty/transaction',{method:'POST',headers,body:JSON.stringify({code:rewardCodes.manualCode,receipt:'reward-'+randomBytes(6).toString('hex'),kind:'reward_redeemed'})})
  assert.equal(redeem.status,200)
  assert.equal((await redeem.json()).stamps,1)
  assert.equal((await lookup(rewardCodes.code)).status,404)
  const next=await (await issue()).json()
  await db.execute('UPDATE loyalty_scan_codes SET expires_at=DATE_SUB(UTC_TIMESTAMP(),INTERVAL 1 SECOND) WHERE user_id=?',[user.insertId])
  assert.equal((await lookup(next.manualCode)).status,404)
  assert.equal((await fetch(first+'/api/admin/logout',{method:'POST',headers})).status,204)
  assert.equal((await fetch(second+'/api/admin/menu',{headers})).status,401)
  for (let i=0;i<10;i++) assert.equal((await auth(canonical,i%2?second:first,'wrong')).status,401)
  assert.equal((await auth(canonical,second,password)).status,429)
  // Only the explicitly selected disposable test DB is used.
  await db.query('DELETE FROM menu_login_limits')
  await db.execute('DELETE FROM menu_admins WHERE username=?',[username])
})
