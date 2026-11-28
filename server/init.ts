import {hash} from 'bcryptjs'
import {type RowDataPacket} from 'mysql2/promise'
import {seed} from '../shared/seed'
import {istanbulDay,validateMenu} from './catalog'
import {validUsername} from './auth'
import {openPool,required,transaction,writeCatalog} from './db'

async function init() {
  const username=required('ADMIN_USERNAME'), password=required('ADMIN_PASSWORD')
  if (!validUsername(username) || password.length<12 || Buffer.byteLength(password)>72)
    throw new Error('Kullanıcı adı için 1–80 ASCII karakter, parola için en az 12 karakter ve en fazla 72 bayt kullanın.')
  const passwordHash=await hash(password,12)
  const db=openPool()
  try {
    const state=structuredClone(seed)
    state.revision=1
    state.settings.priceDate=istanbulDay()
    if (!process.argv.includes('--demo')) {
      state.categories=[]
      state.products=[]
      Object.assign(state.settings,{announcement:{tr:'',en:''},wifiName:'',wifiPassword:'',
        instagramUrl:'',mapsUrl:'',controller:'',contact:''})
    }
    validateMenu(state)
    await transaction(db,async conn => {
      const [headers]=await conn.query<RowDataPacket[]>('SELECT singleton_id FROM menu_settings WHERE singleton_id=1 FOR UPDATE')
      if (!headers.length) {
        await conn.execute('INSERT INTO menu_settings (singleton_id,revision,price_effective_date,settings_json) VALUES (1,?,?,?)',
          [state.revision,state.settings.priceDate,'{}'])
        await writeCatalog(conn,state)
      }
      const [admins]=await conn.execute<RowDataPacket[]>('SELECT id FROM menu_admins WHERE username=? FOR UPDATE',[username])
      if (!admins.length) await conn.execute('INSERT INTO menu_admins (username,password_hash) VALUES (?,?)',[username,passwordHash])
      else if (process.argv.includes('--reset-password')) {
        await conn.execute('UPDATE menu_admins SET password_hash=? WHERE id=?',[passwordHash,admins[0].id])
        await conn.execute('DELETE FROM menu_sessions WHERE admin_id=?',[admins[0].id])
      }
    })
    console.log('Menü ve yönetici hesabı hazır.')
  } finally {await db.end()}
}
init().catch(error=>{console.error('Kurulum tamamlanamadı:',error.code || error.message); process.exitCode=1})
