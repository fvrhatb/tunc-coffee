import express, { type ErrorRequestHandler } from 'express'
import multer from 'multer'
import path from 'node:path'
import { adminAuth } from './auth'
import { HttpError, publicMenu, validateMenu } from './catalog'
import { type Db, readMenu, saveMenu, transaction } from './db'
import { receiveImage, storeWebp } from './upload'
import { userRoutes } from './users'
import { createHash } from 'node:crypto'
import type { RowDataPacket } from 'mysql2/promise'
import { z } from 'zod'
import { discountedMenu, getPromotions, isActive } from './promotions'
import { validLoyaltyCode } from './loyalty-code'
import { demoRouter } from './demo'

export const projectRoot = path.resolve(__dirname,'../../..')
export function parseOrigin(value: string) {
  const url = new URL(value)
  if (!['http:','https:'].includes(url.protocol) || url.pathname !== '/' || url.search || url.hash || url.username || url.password)
    throw new Error('PUBLIC_URL alt alan adının kök adresi olmalı.')
  if (process.env.NODE_ENV === 'production' && url.protocol !== 'https:') throw new Error('Üretimde PUBLIC_URL için HTTPS gerekli.')
  return url.origin
}
export function createApp(db: Db, origin: string, directory = path.resolve(projectRoot,process.env.UPLOAD_DIR || 'var/uploads')) {
  const app = express()
  const client = path.join(projectRoot,'client','dist')
  const {login,logout,requireSession} = adminAuth(db)
  const {router: userRouter} = userRoutes(db, origin)
  app.disable('x-powered-by')
  // Only trust explicitly configured proxy addresses, never client-provided forwarding headers on their own.
  if (process.env.TRUSTED_PROXY) app.set('trust proxy',process.env.TRUSTED_PROXY.split(',').map(v=>v.trim()))
  app.use((_req,res,next) => {
    res.set({
      'X-Content-Type-Options':'nosniff','Referrer-Policy':'strict-origin-when-cross-origin',
      'X-Frame-Options':'DENY',
      'Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; font-src 'self'; connect-src 'self'; frame-ancestors 'none'; object-src 'none'; base-uri 'none'; form-action 'self'",
    })
    next()
  })
  app.use('/api',(_req,res,next)=>{res.set('Cache-Control','no-store');next()})
  app.use('/api/demo/admin',demoRouter(origin))
  app.get('/api/menu',async (_req,res) => res.json(discountedMenu(publicMenu(await transaction(db,conn=>readMenu(conn))),await getPromotions(db))))
  app.get('/api/announcements',async (_req,res)=>{
    const [rows]=await db.query<RowDataPacket[]>('SELECT id,title_tr,title_en,body_tr,body_en,promotion_id FROM site_announcements WHERE enabled=1 ORDER BY id DESC')
    const promotions=await getPromotions(db)
    const now=new Date()
    res.json(rows.filter(row=>row.promotion_id===null || promotions.some(p=>p.id===row.promotion_id && isActive(p,now))).map(row=>({
      id:row.id,title:{tr:row.title_tr,en:row.title_en},body:{tr:row.body_tr,en:row.body_en},promotionId:row.promotion_id,
    })))
  })
  app.use('/api/auth',userRouter)
  app.use('/api/admin',(req,_res,next) => {
    if (!['GET','HEAD','OPTIONS'].includes(req.method) && req.get('origin')!==origin)
      throw new HttpError(403,'İstek kaynağı doğrulanamadı.')
    next()
  })
  app.post('/api/admin/login',express.json({limit:'2kb'}),login)
  app.post('/api/admin/logout',logout)
  app.use('/api/admin',requireSession)
  app.get('/api/admin/announcements',async(_req,res)=>{
    const [rows]=await db.query<RowDataPacket[]>('SELECT id,title_tr,title_en,body_tr,body_en,promotion_id,enabled FROM site_announcements ORDER BY id DESC')
    res.json(rows.map(row=>({id:row.id,title:{tr:row.title_tr,en:row.title_en},body:{tr:row.body_tr,en:row.body_en},promotionId:row.promotion_id,enabled:!!row.enabled})))
  })
  app.post('/api/admin/announcements',express.json({limit:'8kb'}),async(req,res)=>{
    const translation=(max:number)=>z.strictObject({tr:z.string().max(max),en:z.string().max(max)})
    const data=z.strictObject({title:translation(140),body:translation(600),promotionId:z.number().int().positive().nullable()}).safeParse(req.body)
    if(!data.success || !data.data.title.tr.trim())throw new HttpError(422,'Türkçe duyuru başlığı gerekli.')
    const {title,body,promotionId}=data.data
    if(promotionId && !(await getPromotions(db)).some(p=>p.id===promotionId))throw new HttpError(422,'İndirim bulunamadı.')
    await db.execute('INSERT INTO site_announcements (title_tr,title_en,body_tr,body_en,promotion_id) VALUES (?,?,?,?,?)',[title.tr.trim(),title.en.trim(),body.tr.trim(),body.en.trim(),promotionId])
    res.status(201).end()
  })
  app.patch('/api/admin/announcements/:id',express.json({limit:'1kb'}),async(req,res)=>{
    const id=Number(req.params.id)
    if(!Number.isSafeInteger(id)||id<1||typeof req.body?.enabled!=='boolean')throw new HttpError(422,'Geçersiz duyuru.')
    const [result]=await db.execute<any>('UPDATE site_announcements SET enabled=? WHERE id=?',[req.body.enabled,id])
    if(!result.affectedRows)throw new HttpError(404,'Duyuru bulunamadı.')
    res.status(204).end()
  })
  app.delete('/api/admin/announcements/:id',async(req,res)=>{
    const id=Number(req.params.id)
    if(!Number.isSafeInteger(id)||id<1)throw new HttpError(422,'Geçersiz duyuru.')
    const [result]=await db.execute<any>('DELETE FROM site_announcements WHERE id=?',[id])
    if(!result.affectedRows)throw new HttpError(404,'Duyuru bulunamadı.')
    res.status(204).end()
  })
  app.get('/api/admin/promotions',async(_req,res)=>res.json(await getPromotions(db)))
  app.post('/api/admin/promotions',express.json({limit:'32kb'}),async(req,res)=>{
    const promotion=z.strictObject({
      name:z.string().trim().min(1).max(100),
      productIds:z.array(z.string().regex(/^[a-zA-Z0-9_-]{1,80}$/)).min(1).max(2000),
      weekdays:z.array(z.number().int().min(0).max(6)).min(1).max(7),
      startTime:z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/),
      endTime:z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/),
      percent:z.number().min(0.01).max(99.99),
      announce:z.boolean().optional(),
    }).safeParse(req.body)
    if(!promotion.success || promotion.data.startTime===promotion.data.endTime || new Set(promotion.data.productIds).size!==promotion.data.productIds.length || new Set(promotion.data.weekdays).size!==promotion.data.weekdays.length) throw new HttpError(422,'Kampanya bilgilerini kontrol edin.')
    const p=promotion.data
    const menu=await transaction(db,conn=>readMenu(conn))
    if(p.productIds.some(id=>!menu.products.some(product=>product.id===id)))throw new HttpError(422,'Seçili ürün bulunamadı.')
    await transaction(db,async conn=>{
      const [result]=await conn.execute<any>('INSERT INTO menu_promotions (name,product_ids,weekdays,start_time,end_time,percent) VALUES (?,?,?,?,?,?)',[p.name,JSON.stringify(p.productIds),JSON.stringify(p.weekdays),p.startTime,p.endTime,p.percent])
      if(p.announce)await conn.execute('INSERT INTO site_announcements (title_tr,body_tr,promotion_id) VALUES (?,?,?)',[p.name,`Seçili ürünlerde %${p.percent} indirim! ${p.startTime}–${p.endTime} saatleri arasında geçerlidir.`,result.insertId])
    })
    res.status(201).end()
  })
  app.delete('/api/admin/promotions/:id',async(req,res)=>{
    const id=Number(req.params.id)
    if(!Number.isSafeInteger(id) || id<1)throw new HttpError(422,'Geçersiz kampanya.')
    const [result]=await db.execute<any>('DELETE FROM menu_promotions WHERE id=?',[id])
    if(!result.affectedRows)throw new HttpError(404,'Kampanya bulunamadı.')
    res.status(204).end()
  })
  app.get('/api/admin/loyalty/history',async(_req,res)=>{
    const [rows]=await db.query<RowDataPacket[]>('SELECT t.id,t.kind,t.receipt_ref,t.operator_name,t.created_at,u.name FROM loyalty_transactions t JOIN site_users u ON u.id=t.user_id ORDER BY t.id DESC LIMIT 100')
    res.json(rows)
  })
  app.use('/api/admin/loyalty',async (_req,res,next)=>{
    const limitKey=createHash('sha256').update('loyalty:'+res.locals.loyaltyOperator).digest()
    const count=await transaction(db,async conn=>{
      await conn.execute('INSERT INTO menu_login_limits (bucket_hash,attempts,expires_at) VALUES (?,1,DATE_ADD(UTC_TIMESTAMP(),INTERVAL 5 MINUTE)) ON DUPLICATE KEY UPDATE attempts=IF(expires_at<=UTC_TIMESTAMP(),1,attempts+1), expires_at=IF(expires_at<=UTC_TIMESTAMP(),DATE_ADD(UTC_TIMESTAMP(),INTERVAL 5 MINUTE),expires_at)',[limitKey])
      const [limits]=await conn.execute<RowDataPacket[]>('SELECT attempts FROM menu_login_limits WHERE bucket_hash=?',[limitKey])
      return Number(limits[0].attempts)
    })
    if(count>30) throw new HttpError(429,'Çok fazla deneme. Beş dakika sonra tekrar deneyin.')
    res.locals.loyaltyLimitKey=limitKey
    next()
  })
  app.post('/api/admin/loyalty/lookup',express.json({limit:'1kb'}),async(req,res)=>{
    const code=req.body?.code
    if(!validLoyaltyCode(code)) throw new HttpError(422,'Geçerli müşteri kodunu okutun.')
    const [rows]=await db.execute<RowDataPacket[]>('SELECT u.id,u.name,c.stamps,EXISTS(SELECT 1 FROM loyalty_scan_codes m WHERE m.user_id=q.user_id AND m.code_hash=? AND m.expires_at>UTC_TIMESTAMP()) reward_mode FROM loyalty_scan_codes q JOIN site_users u ON u.id=q.user_id JOIN loyalty_cards c ON c.user_id=u.id WHERE q.code_hash=? AND q.expires_at>UTC_TIMESTAMP()',[createHash('sha256').update('reward:'+code).digest(),createHash('sha256').update(code).digest()])
    if(!rows.length) throw new HttpError(404,'Kod geçersiz veya süresi dolmuş. Müşteriden yeni kod isteyin.')
    await db.execute('DELETE FROM menu_login_limits WHERE bucket_hash=?',[res.locals.loyaltyLimitKey])
    const [counts]=await db.execute<RowDataPacket[]>("SELECT COALESCE(SUM(kind='reward_earned'),0) earned, COALESCE(SUM(kind='reward_earned'),0)-COALESCE(SUM(kind='reward_redeemed'),0) available FROM loyalty_events WHERE user_id=?",[rows[0].id])
    const [activity]=await db.execute<RowDataPacket[]>("SELECT kind,created_at FROM loyalty_transactions WHERE user_id=? ORDER BY id DESC LIMIT 100",[rows[0].id])
    const [favorites]=await db.execute<RowDataPacket[]>('SELECT product_id FROM user_favorites WHERE user_id=? ORDER BY created_at DESC LIMIT 30',[rows[0].id])
    const menu=await transaction(db,conn=>readMenu(conn))
    const favoriteIds=new Set(favorites.map(row=>row.product_id))
    res.json({name:rows[0].name,stamps:Number(rows[0].stamps),rewardMode:code.startsWith('reward:') || !!rows[0].reward_mode,availableRewards:Number(counts[0].available),earnedRewards:Number(counts[0].earned),activity:activity.map(row=>({kind:row.kind,createdAt:row.created_at})),favorites:menu.products.filter(p=>favoriteIds.has(p.id)).map(p=>p.name.tr)})
  })
  app.post('/api/admin/loyalty/transaction',express.json({limit:'2kb'}),async(req,res)=>{
    const {code,receipt,kind}=req.body || {}
    if(!validLoyaltyCode(code) || typeof receipt!=='string' || !/^[A-Za-z0-9_-]{1,80}$/.test(receipt) || !['stamp','reward_redeemed'].includes(kind))
      throw new HttpError(422,'Geçerli kod, fiş numarası ve işlem seçin.')
    try {
      const result=await transaction(db,async conn=>{
        const [rows]=await conn.execute<RowDataPacket[]>('SELECT q.user_id,c.stamps FROM loyalty_scan_codes q JOIN loyalty_cards c ON c.user_id=q.user_id WHERE q.code_hash=? AND q.expires_at>UTC_TIMESTAMP() FOR UPDATE',[createHash('sha256').update(code).digest()])
        if(!rows.length) throw new HttpError(409,'Kod kullanılmış veya süresi dolmuş. Müşteriden yeni kod isteyin.')
        const userId=rows[0].user_id
        const [markers]=await conn.execute<RowDataPacket[]>('SELECT user_id FROM loyalty_scan_codes WHERE user_id=? AND code_hash=? AND expires_at>UTC_TIMESTAMP()',[userId,createHash('sha256').update('reward:'+code).digest()])
        const rewardMode=code.startsWith('reward:') || markers.length>0
        if(kind==='stamp' && rewardMode) throw new HttpError(409,'İkram koduyla damga eklenemez.')
        if(kind==='reward_redeemed' && !rewardMode) throw new HttpError(409,'İkram kullanmak için müşterinin ikram kodunu okutun.')
        const [reward]=await conn.execute<RowDataPacket[]>("SELECT COALESCE(SUM(kind='reward_earned'),0)-COALESCE(SUM(kind='reward_redeemed'),0) available FROM loyalty_events WHERE user_id=?",[userId])
        if(kind==='reward_redeemed' && Number(reward[0].available)<1) throw new HttpError(409,'Kullanılabilir ödül bulunmuyor.')
        await conn.execute('INSERT INTO loyalty_transactions (user_id,kind,receipt_ref,operator_name) VALUES (?,?,?,?)',[userId,kind,receipt,res.locals.loyaltyOperator])
        let stamps=Number(rows[0].stamps)
        if(kind==='stamp') {
          stamps++
          await conn.execute("INSERT INTO loyalty_events (user_id,kind) VALUES (?,'stamp')",[userId])
          if(stamps===5) { stamps=0; await conn.execute("INSERT INTO loyalty_events (user_id,kind) VALUES (?,'reward_earned')",[userId]) }
          await conn.execute('UPDATE loyalty_cards SET stamps=? WHERE user_id=?',[stamps,userId])
        } else await conn.execute("INSERT INTO loyalty_events (user_id,kind) VALUES (?,'reward_redeemed')",[userId])
        await conn.execute('DELETE FROM loyalty_scan_codes WHERE user_id=?',[userId])
        return {stamps,rewardEarned:kind==='stamp' && stamps===0}
      })
      await db.execute('DELETE FROM menu_login_limits WHERE bucket_hash=?',[res.locals.loyaltyLimitKey])
      res.json(result)
    } catch(error:any) {if(error.code==='ER_DUP_ENTRY')throw new HttpError(409,'Bu fiş numarası daha önce kullanılmış.');throw error}
  })
  app.get('/api/admin/users',async (req,res) => {
    const rawPage = req.query.page ?? '1', role = req.query.role ?? 'all', search = req.query.search ?? ''
    if (typeof rawPage !== 'string' || !/^[1-9]\d{0,8}$/.test(rawPage) || typeof search !== 'string' || search.length > 100 || !['all','user','admin'].includes(String(role))) throw new HttpError(422,'Geçersiz arama veya sayfa.')
    const filters: string[] = [], params: string[] = []
    if (role !== 'all') { filters.push('u.role=?'); params.push(String(role)) }
    if (search.trim()) { const term = '%' + search.trim().replace(/[!%_]/g, '!$&') + '%'; filters.push("(u.name LIKE ? ESCAPE '!' OR u.email LIKE ? ESCAPE '!')"); params.push(term,term) }
    const where = filters.length ? ' WHERE ' + filters.join(' AND ') : ''
    const [allRows] = await db.query<RowDataPacket[]>('SELECT COUNT(*) AS total FROM site_users')
    const [countRows] = await db.query<RowDataPacket[]>('SELECT COUNT(*) AS total FROM site_users u'+where,params)
    const total = Number(allRows[0].total), filtered = Number(countRows[0].total), pageSize = 9
    const pages = Math.max(1,Math.ceil(filtered/pageSize)), page = Math.min(Number(rawPage),pages)
    const [rows] = await db.query<RowDataPacket[]>('SELECT u.id,u.email,u.name,u.role,u.created_at,p.birth_date,p.gender,p.gender_description FROM site_users u LEFT JOIN user_profiles p ON p.user_id=u.id'+where+' ORDER BY u.id DESC LIMIT ? OFFSET ?', [...params,pageSize,(page-1)*pageSize])
    res.json({users:rows.map(row => ({...row, isSelf: Number(row.id) === res.locals.siteUserId})),total,filtered,page,pages})
  })
  app.get('/api/admin/users/:id/details',async (req,res)=>{
    const id=Number(req.params.id)
    if (!Number.isSafeInteger(id) || id<1) throw new HttpError(422,'Geçersiz kullanıcı.')
    const [users]=await db.execute<RowDataPacket[]>('SELECT u.name,u.email,u.role,COALESCE(c.stamps,0) stamps FROM site_users u LEFT JOIN loyalty_cards c ON c.user_id=u.id WHERE u.id=?',[id])
    if (!users.length) throw new HttpError(404,'Kullanıcı bulunamadı.')
    const [counts]=await db.execute<RowDataPacket[]>("SELECT COALESCE(SUM(kind='reward_earned'),0) earned,COALESCE(SUM(kind='reward_redeemed'),0) redeemed FROM loyalty_events WHERE user_id=?",[id])
    const [activity]=await db.execute<RowDataPacket[]>('SELECT id,kind,receipt_ref,created_at FROM loyalty_transactions WHERE user_id=? ORDER BY id DESC LIMIT 10',[id])
    const [favorites]=await db.execute<RowDataPacket[]>('SELECT p.id,p.details_json FROM user_favorites f JOIN menu_products p ON p.id=f.product_id WHERE f.user_id=? ORDER BY f.created_at DESC,p.id LIMIT 30',[id])
    const earned=Number(counts[0].earned), redeemed=Number(counts[0].redeemed)
    res.json({name:users[0].name,email:users[0].email,role:users[0].role,stamps:Number(users[0].stamps),earned,redeemed,available:earned-redeemed,activity,favorites:favorites.map(row=>{const details=typeof row.details_json==='string'?JSON.parse(row.details_json):row.details_json;return {id:row.id,name:details.name?.tr || 'Ürün'}})})
  })
  app.put('/api/admin/users/:id/role',express.json({limit:'1kb'}),async (req,res)=>{
    const id=Number(req.params.id), role=req.body?.role
    if (!Number.isSafeInteger(id) || id<1 || !['user','admin'].includes(role)) throw new HttpError(422,'Geçersiz kullanıcı veya rol.')
    if (id === res.locals.siteUserId) throw new HttpError(403,'Kendi yetkinizi değiştiremezsiniz.')
    const [result]=await db.execute<any>('UPDATE site_users SET role=? WHERE id=?',[role,id])
    if (!result.affectedRows) throw new HttpError(404,'Kullanıcı bulunamadı.')
    res.status(204).end()
  })
  app.get('/api/admin/menu',async (_req,res) => res.json(await transaction(db,conn=>readMenu(conn))))
  app.put('/api/admin/menu',express.json({limit:'4mb'}),async (req,res) => res.json(await saveMenu(db,validateMenu(req.body))))
  app.get('/api/admin/qr-target',(_req,res) => res.json({url:origin+'/'}))
  app.post('/api/admin/upload',receiveImage,async (req,res)=>res.status(201).json(await storeWebp(req.file,directory)))
  app.use('/api',(_req,_res) => {throw new HttpError(404,'API yolu bulunamadı.')})
  app.use('/uploads',express.static(directory,{index:false,immutable:true,maxAge:'1y',redirect:false}))
  app.use('/uploads',(_req,res)=>res.sendStatus(404))
  app.use('/assets',express.static(path.join(client,'assets'),{index:false,immutable:true,maxAge:'1y'}))
  app.use(express.static(client,{index:false,redirect:false}))
  app.get('/{*path}',(req,res) => {
    if (!req.accepts('html') || path.posix.extname(req.path)) return res.sendStatus(404)
    res.set('Cache-Control','no-cache').sendFile(path.join(client,'index.html'))
  })
  const errorHandler: ErrorRequestHandler = (error,_req,res,next) => {
    if (res.headersSent) return next(error)
    if (error instanceof HttpError) { res.status(error.status).json({error:error.message}); return }
    if (error instanceof multer.MulterError) {
      res.status(error.code==='LIMIT_FILE_SIZE'?413:422).json({error:'Tek bir WebP görseli yükleyin. Dosya 150 KB altında olmalı.'}); return
    }
    if (error.type==='entity.too.large') { res.status(413).json({error:'İstek boyutu çok büyük.'}); return }
    if (error.type==='entity.parse.failed') { res.status(400).json({error:'Geçersiz JSON.'}); return }
    // Query values and credentials are deliberately excluded from application logs.
    console.error('Request failed:',error.code || error.name)
    res.status(500).json({error:'İşlem tamamlanamadı. Lütfen tekrar deneyin.'})
  }
  app.use(errorHandler)
  return app
}
