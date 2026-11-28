import { createHash, randomBytes } from 'node:crypto'
import { compare } from 'bcryptjs'
import type { Request, Response, NextFunction } from 'express'
import type { PoolConnection, RowDataPacket } from 'mysql2/promise'
import { type Db, transaction } from './db'
import { HttpError } from './catalog'

const COOKIE = 'qr_admin'
const cookieOptions = {httpOnly:true, secure:process.env.NODE_ENV === 'production', sameSite:'strict' as const, path:'/api/admin'}
const digest = (text: string) => createHash('sha256').update(text).digest()
export const validUsername = (value: unknown): value is string => typeof value === 'string' && /^[a-zA-Z0-9._@-]{1,80}$/.test(value)
const invalid = () => new HttpError(401,'Kullanıcı adı veya parola yanlış.')
const digestCookie = (req: Request) => {
  const raw = req.headers.cookie?.split(';').map(v => v.trim()).find(v => v.startsWith(COOKIE+'='))?.slice(COOKIE.length+1)
  return raw && /^[0-9a-f]{64}$/.test(raw) ? digest(raw) : null
}

// An atomic database increment shares the window across Passenger processes.
async function countAttempt(conn: PoolConnection, key: Buffer) {
  await conn.execute(`INSERT INTO menu_login_limits (bucket_hash,attempts,expires_at)
      VALUES (?,1,DATE_ADD(UTC_TIMESTAMP(), INTERVAL 15 MINUTE))
      ON DUPLICATE KEY UPDATE attempts=IF(expires_at <= UTC_TIMESTAMP(),1,attempts+1),
      expires_at=IF(expires_at <= UTC_TIMESTAMP(),DATE_ADD(UTC_TIMESTAMP(), INTERVAL 15 MINUTE),expires_at)`, [key])
  const [counts] = await conn.execute<RowDataPacket[]>('SELECT attempts FROM menu_login_limits WHERE bucket_hash=?',[key])
  return Number(counts[0].attempts)
}

export function adminAuth(db: Db) {
  async function login(req: Request,res: Response) {
    const {username,password} = req.body || {}
    if (!validUsername(username) || typeof password !== 'string' || !password || Buffer.byteLength(password)>72) throw invalid()
    const source = digest('source:'+ (req.ip || req.socket.remoteAddress || 'local'))
    const userKey = digest('account:'+username)
    const [admins] = await db.execute<RowDataPacket[]>('SELECT id,password_hash FROM menu_admins WHERE username=?',[username])
    const admin = admins[0]
    await db.query('DELETE FROM menu_login_limits WHERE expires_at <= UTC_TIMESTAMP() LIMIT 100')
    const limited = await transaction(db,async conn => {
      const sourceCount = await countAttempt(conn,source)
      // Stop after the source threshold so a throttled source cannot keep an account locked.
      if (sourceCount > 10) return true
      return !!admin && await countAttempt(conn,userKey) > 30
    })
    if (limited) { res.set('Retry-After','900'); throw new HttpError(429,'Çok fazla giriş denemesi. 15 dakika sonra tekrar deneyin.') }
    const fallback = '$2b$12$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36/YtSIc84P8SXqDjUmmTgO'
    if (!await compare(password, admin?.password_hash ?? fallback) || !admin) throw invalid()
    const token = randomBytes(32).toString('hex')
    await transaction(db,async conn => {
      await conn.execute('DELETE FROM menu_login_limits WHERE bucket_hash IN (?,?)',[source,userKey])
      await conn.query('DELETE FROM menu_sessions WHERE expires_at <= UTC_TIMESTAMP() LIMIT 100')
      const previous = digestCookie(req)
      if (previous) await conn.execute('DELETE FROM menu_sessions WHERE token_hash=?',[previous])
      await conn.execute('INSERT INTO menu_sessions (token_hash,admin_id,expires_at) VALUES (?,?,DATE_ADD(UTC_TIMESTAMP(),INTERVAL 8 HOUR))',[digest(token),admin.id])
    })
    res.cookie(COOKIE,token,{...cookieOptions,maxAge:8*3600*1000}).status(204).end()
  }
  async function requireSession(req: Request,res: Response,next: NextFunction) {
    const userToken = req.headers.cookie?.split(';').map(v => v.trim()).find(v => v.startsWith('site_session='))?.slice('site_session='.length)
    let siteUser: RowDataPacket | undefined
    if (userToken && /^[A-Za-z0-9_-]{43}$/.test(userToken)) {
      const [rows] = await db.execute<RowDataPacket[]>('SELECT u.id,u.role FROM site_sessions s JOIN site_users u ON u.id=s.user_id WHERE s.token_hash=? AND s.expires_at>UTC_TIMESTAMP()',[digest(userToken)])
      siteUser = rows[0]
      if (siteUser) res.locals.siteUserId = Number(siteUser.id)
    }
    const token = digestCookie(req)
    if (token) {
      const [rows] = await db.execute<RowDataPacket[]>('SELECT admin_id FROM menu_sessions WHERE token_hash=? AND expires_at > UTC_TIMESTAMP()',[token])
      if (rows.length) {res.locals.loyaltyOperator='admin:'+rows[0].admin_id; return next()}
    }
    if (siteUser?.role === 'admin') {res.locals.loyaltyOperator='user:'+siteUser.id; return next()}
    throw new HttpError(401,'Yönetici girişi gerekli.')
  }
  async function logout(req: Request,res: Response) {
    const token = digestCookie(req)
    if (token) await db.execute('DELETE FROM menu_sessions WHERE token_hash=?',[token])
    res.clearCookie(COOKIE,cookieOptions).status(204).end()
  }
  return {login,logout,requireSession}
}
