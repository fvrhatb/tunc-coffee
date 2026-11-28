import { createHash, randomBytes } from 'node:crypto'
import { compare, hash } from 'bcryptjs'
import { OAuth2Client } from 'google-auth-library'
import express, { type Request, type Response, type NextFunction } from 'express'
import type { RowDataPacket } from 'mysql2/promise'
import { type Db, transaction, readMenu } from './db'
import { HttpError } from './catalog'
import { z } from 'zod'
import { makeManualCode } from './loyalty-code'

const digest = (value: string) => createHash('sha256').update(value).digest()
const random = () => randomBytes(32).toString('base64url')
const cookieOptions = { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax' as const, path: '/' }
const cookie = (req: Request, name: string) => req.headers.cookie?.split(';').map(s => s.trim()).find(s => s.startsWith(name + '='))?.slice(name.length + 1)
const emailValid = (s: unknown): s is string => typeof s === 'string' && s.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)
const passwordValid = (s: unknown): s is string => typeof s === 'string' && s.length >= 12 && Buffer.byteLength(s) <= 72

export function userRoutes(db: Db, origin: string) {
  const router = express.Router()
  const redirectUri = origin + '/api/auth/google/callback'
  const google = () => new OAuth2Client(process.env.GOOGLE_CLIENT_ID, process.env.GOOGLE_CLIENT_SECRET, redirectUri)
  async function current(req: Request) {
    const token = cookie(req, 'site_session')
    if (!token || !/^[A-Za-z0-9_-]{43}$/.test(token)) return null
    const [rows] = await db.execute<RowDataPacket[]>('SELECT u.id,u.email,u.name,u.role FROM site_sessions s JOIN site_users u ON u.id=s.user_id WHERE s.token_hash=? AND s.expires_at>UTC_TIMESTAMP()', [digest(token)])
    return rows[0] || null
  }
  async function session(res: Response, id: number) {
    const token = random()
    await db.execute('INSERT INTO site_sessions (token_hash,user_id,expires_at) VALUES (?,?,DATE_ADD(UTC_TIMESTAMP(),INTERVAL 8 HOUR))',[digest(token),id])
    res.cookie('site_session',token,{...cookieOptions,maxAge:8*3600*1000})
  }
  async function throttle(req: Request, prefix: string) {
    const key = digest(prefix + ':' + (req.ip || req.socket.remoteAddress || 'unknown'))
    const count = await transaction(db, async conn => {
      await conn.execute('INSERT INTO menu_login_limits (bucket_hash,attempts,expires_at) VALUES (?,1,DATE_ADD(UTC_TIMESTAMP(),INTERVAL 15 MINUTE)) ON DUPLICATE KEY UPDATE attempts=IF(expires_at<=UTC_TIMESTAMP(),1,attempts+1), expires_at=IF(expires_at<=UTC_TIMESTAMP(),DATE_ADD(UTC_TIMESTAMP(),INTERVAL 15 MINUTE),expires_at)',[key])
      const [rows] = await conn.execute<RowDataPacket[]>('SELECT attempts FROM menu_login_limits WHERE bucket_hash=?',[key])
      return Number(rows[0].attempts)
    })
    if (count > 20) throw new HttpError(429,'Çok fazla deneme. Daha sonra tekrar deneyin.')
  }
  router.use((req,_res,next) => {
    if (!['GET','HEAD'].includes(req.method) && req.get('origin') !== origin) throw new HttpError(403,'İstek kaynağı doğrulanamadı.')
    next()
  })
  router.use(express.json({limit:'4kb'}))
  router.get('/me',async(req,res)=>{ const user=await current(req); if (!user) throw new HttpError(401,'Giriş gerekli.'); res.json(user) })
  router.get('/profile',async(req,res)=>{
    const user=await current(req)
    if (!user) throw new HttpError(401,'Giriş gerekli.')
    const [rows]=await db.execute<RowDataPacket[]>('SELECT birth_date,gender,gender_description FROM user_profiles WHERE user_id=?',[user.id])
    res.json({name:user.name,email:user.email,birthDate:rows[0]?.birth_date ?? null,gender:rows[0]?.gender ?? null,genderDescription:rows[0]?.gender_description ?? ''})
  })
  router.put('/profile',async(req,res)=>{
    const user=await current(req)
    if (!user) throw new HttpError(401,'Giriş gerekli.')
    const schema=z.strictObject({
      name:z.string().trim().min(1).max(100),
      birthDate:z.iso.date().nullable(),
      gender:z.enum(['woman','man','nonbinary','self_described','undisclosed']).nullable(),
      genderDescription:z.string().trim().max(100),
    })
    const result=schema.safeParse(req.body)
    if (!result.success) throw new HttpError(422,'Hesap bilgilerini kontrol edin.')
    const {name,birthDate,gender,genderDescription}=result.data
    const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Istanbul',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date())
    if (birthDate && (birthDate>today || birthDate<'1900-01-01')) throw new HttpError(422,'Geçerli bir doğum tarihi girin.')
    if (gender==='self_described' && !genderDescription) throw new HttpError(422,'Cinsiyet açıklamasını girin.')
    await transaction(db,async conn=>{
      await conn.execute('UPDATE site_users SET name=? WHERE id=?',[name,user.id])
      await conn.execute('INSERT INTO user_profiles (user_id,birth_date,gender,gender_description) VALUES (?,?,?,?) ON DUPLICATE KEY UPDATE birth_date=VALUES(birth_date),gender=VALUES(gender),gender_description=VALUES(gender_description)',[user.id,birthDate,gender,gender==='self_described'?genderDescription:null])
    })
    res.json({name,email:user.email,birthDate,gender,genderDescription:gender==='self_described'?genderDescription:''})
  })
  router.get('/loyalty',async(req,res)=>{
    const user=await current(req)
    if (!user) throw new HttpError(401,'Giriş gerekli.')
    await db.execute('INSERT IGNORE INTO loyalty_cards (user_id,card_token) VALUES (?,?)',[user.id,randomBytes(32).toString('hex')])
    const [cards]=await db.execute<RowDataPacket[]>('SELECT card_token,stamps FROM loyalty_cards WHERE user_id=?',[user.id])
    const [events]=await db.execute<RowDataPacket[]>('SELECT id,kind,created_at FROM loyalty_events WHERE user_id=? ORDER BY id DESC LIMIT 100',[user.id])
    const [counts]=await db.execute<RowDataPacket[]>("SELECT COALESCE(SUM(kind='reward_earned'),0) earned,COALESCE(SUM(kind='reward_redeemed'),0) redeemed FROM loyalty_events WHERE user_id=?",[user.id])
    res.json({cardToken:cards[0].card_token,stamps:Number(cards[0].stamps),availableRewards:Number(counts[0].earned)-Number(counts[0].redeemed),events})
  })
  router.post('/loyalty/scan-code',async(req,res)=>{
    const user=await current(req)
    if (!user) throw new HttpError(401,'Giriş gerekli.')
    const rewardMode=req.body?.purpose==='reward'
    const code=(rewardMode?'reward:':'')+random()
    await db.execute('INSERT IGNORE INTO loyalty_cards (user_id,card_token) VALUES (?,?)',[user.id,randomBytes(32).toString('hex')])
    for (let attempt=0; attempt<10; attempt++) {
      const manualCode=makeManualCode()
      try {
        await transaction(db,async conn=>{
          await conn.execute('SELECT user_id FROM loyalty_cards WHERE user_id=? FOR UPDATE',[user.id])
          await conn.execute('DELETE FROM loyalty_scan_codes WHERE user_id=? OR expires_at<=UTC_TIMESTAMP()',[user.id])
          await conn.execute('INSERT INTO loyalty_scan_codes (code_hash,user_id,expires_at) VALUES (?,?,DATE_ADD(UTC_TIMESTAMP(),INTERVAL 5 MINUTE)),(?,?,DATE_ADD(UTC_TIMESTAMP(),INTERVAL 5 MINUTE))',[digest(code),user.id,digest(manualCode),user.id])
          if(rewardMode) await conn.execute('INSERT INTO loyalty_scan_codes (code_hash,user_id,expires_at) VALUES (?,?,DATE_ADD(UTC_TIMESTAMP(),INTERVAL 5 MINUTE))',[digest('reward:'+manualCode),user.id])
        })
        res.json({code,manualCode,expiresIn:300})
        return
      } catch(error:any) { if(error.code!=='ER_DUP_ENTRY' || attempt===9) throw error }
    }
  })
  router.get('/favorites',async(req,res)=>{
    const user=await current(req)
    if (!user) throw new HttpError(401,'Giriş gerekli.')
    const [rows]=await db.execute<RowDataPacket[]>('SELECT product_id FROM user_favorites WHERE user_id=? ORDER BY created_at DESC',[user.id])
    const ids=new Set(rows.map(row=>row.product_id))
    const menu=await transaction(db,conn=>readMenu(conn))
    res.json(menu.products.filter(product=>ids.has(product.id) && !product.hidden))
  })
  router.put('/favorites/:id',async(req,res)=>{
    const user=await current(req)
    if (!user) throw new HttpError(401,'Giriş gerekli.')
    const id=req.params.id
    if (!/^[a-zA-Z0-9_-]{1,80}$/.test(id)) throw new HttpError(422,'Geçersiz ürün.')
    const menu=await transaction(db,conn=>readMenu(conn))
    if (!menu.products.some(p=>p.id===id && !p.hidden)) throw new HttpError(404,'Ürün bulunamadı.')
    await db.execute('INSERT IGNORE INTO user_favorites (user_id,product_id) VALUES (?,?)',[user.id,id])
    res.status(204).end()
  })
  router.delete('/favorites/:id',async(req,res)=>{
    const user=await current(req)
    if (!user) throw new HttpError(401,'Giriş gerekli.')
    await db.execute('DELETE FROM user_favorites WHERE user_id=? AND product_id=?',[user.id,req.params.id])
    res.status(204).end()
  })
  router.post('/register',async(req,res)=>{
    await throttle(req,'register')
    const {email,password,name}=req.body || {}
    if (!emailValid(email) || !passwordValid(password) || typeof name !== 'string' || !name.trim() || name.trim().length>100)
      throw new HttpError(422,'Geçerli ad, e-posta ve en az 12 karakterlik parola girin.')
    try {
      const [result]=await db.execute<any>('INSERT INTO site_users (email,name,password_hash) VALUES (?,?,?)',[email.trim().toLowerCase(),name.trim(),await hash(password,12)])
      await session(res,result.insertId); res.status(201).json({role:'user'})
    } catch (error: any) { if (error.code==='ER_DUP_ENTRY') throw new HttpError(409,'Bu e-posta zaten kayıtlı.'); throw error }
  })
  router.post('/login',async(req,res)=>{
    await throttle(req,'login')
    const {email,password}=req.body || {}
    if (!emailValid(email) || typeof password !== 'string' || Buffer.byteLength(password)>72) throw new HttpError(401,'E-posta veya parola yanlış.')
    const [rows]=await db.execute<RowDataPacket[]>('SELECT id,password_hash FROM site_users WHERE email=?',[email.trim().toLowerCase()])
    const user=rows[0]
    const valid=await compare(password,user?.password_hash || '$2b$12$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36/YtSIc84P8SXqDjUmmTgO')
    if (!valid || !user?.password_hash) throw new HttpError(401,'E-posta veya parola yanlış.')
    await session(res,user.id); res.status(204).end()
  })
  router.post('/logout',async(req,res)=>{
    const token=cookie(req,'site_session')
    if (token) await db.execute('DELETE FROM site_sessions WHERE token_hash=?',[digest(token)])
    res.clearCookie('site_session',cookieOptions).status(204).end()
  })
  router.get('/google',async(req,res)=>{
    if (!process.env.GOOGLE_CLIENT_ID || !process.env.GOOGLE_CLIENT_SECRET) throw new HttpError(503,'Google girişi yapılandırılmadı.')
    await throttle(req,'google')
    const state=random(), verifier=random(), nonce=random()
    await db.query('DELETE FROM site_oauth_states WHERE expires_at<=UTC_TIMESTAMP()')
    await db.execute('INSERT INTO site_oauth_states VALUES (?,?,?,DATE_ADD(UTC_TIMESTAMP(),INTERVAL 10 MINUTE))',[digest(state),verifier,nonce])
    res.cookie('oauth_state',state,{...cookieOptions,maxAge:600000})
    res.redirect(google().generateAuthUrl({access_type:'online',scope:['openid','email','profile'],state,nonce,code_challenge:createHash('sha256').update(verifier).digest('base64url'),code_challenge_method:'S256' as any}))
  })
  router.get('/google/callback',async(req,res)=>{
    const state=req.query.state, code=req.query.code
    if (typeof state!=='string' || typeof code!=='string' || state!==cookie(req,'oauth_state') || !/^[A-Za-z0-9_-]{43}$/.test(state)) throw new HttpError(400,'Google giriş isteği geçersiz.')
    const data=await transaction(db,async conn=>{
      const [rows]=await conn.execute<RowDataPacket[]>('SELECT verifier,nonce FROM site_oauth_states WHERE state_hash=? AND expires_at>UTC_TIMESTAMP() FOR UPDATE',[digest(state)])
      await conn.execute('DELETE FROM site_oauth_states WHERE state_hash=?',[digest(state)])
      return rows[0]
    })
    res.clearCookie('oauth_state',cookieOptions)
    if (!data) throw new HttpError(400,'Google giriş isteğinin süresi doldu.')
    const client=google()
    const {tokens}=await client.getToken({code,codeVerifier:data.verifier,redirect_uri:redirectUri})
    if (!tokens.id_token) throw new HttpError(401,'Google kimliği doğrulanamadı.')
    const ticket=await client.verifyIdToken({idToken:tokens.id_token,audience:process.env.GOOGLE_CLIENT_ID})
    const payload=ticket.getPayload()
    if (!payload?.sub || !payload.email_verified || !emailValid(payload.email) || payload.nonce!==data.nonce) throw new HttpError(401,'Google kimliği doğrulanamadı.')
    const [rows]=await db.execute<RowDataPacket[]>('SELECT id FROM site_users WHERE google_sub=?',[payload.sub])
    let id=rows[0]?.id
    if (!id) {
      // Existing password accounts must not be silently linked based on email.
      try { const [result]=await db.execute<any>('INSERT INTO site_users (email,name,google_sub) VALUES (?,?,?)',[payload.email.toLowerCase(),(payload.name || payload.email).slice(0,100),payload.sub]); id=result.insertId }
      catch (error: any) { if (error.code==='ER_DUP_ENTRY') throw new HttpError(409,'Bu e-posta başka bir hesapla kullanılıyor.'); throw error }
    }
    await session(res,id); res.redirect('/account')
  })
  async function requireAdmin(req: Request,_res: Response,next: NextFunction) {
    const user=await current(req)
    if (!user || user.role!=='admin') throw new HttpError(403,'Yönetici yetkisi gerekli.')
    next()
  }
  return {router,current,requireAdmin}
}
