// Copy a consistent MySQL snapshot into an EMPTY cPanel database. Never modifies source.
const mysql=require('mysql2/promise')
const fs=require('node:fs')
const fsp=require('node:fs/promises')
const path=require('node:path')
const crypto=require('node:crypto')
const {createApp}=require('../server/dist/server/app.js')
const {readMenu}=require('../server/dist/server/db.js')

const common={charset:'utf8mb4',dateStrings:true,supportBigNumbers:true,bigNumberStrings:true,timezone:'Z',typeCast:(field,next)=>field.type==='JSON'?field.string('utf8'):next()}
const sourceOptions={...common,host:process.env.DB_HOST,port:Number(process.env.DB_PORT),database:process.env.DB_NAME,user:process.env.DB_USER,password:process.env.DB_PASSWORD,ssl:{ca:fs.readFileSync(process.env.DB_SSL_CA),rejectUnauthorized:true}}
const targetOptions={...common,host:process.env.MIGRATE_DB_HOST,port:3306,database:process.env.MIGRATE_DB_NAME,user:process.env.MIGRATE_DB_USER,password:process.env.MIGRATE_DB_PASSWORD,ssl:{rejectUnauthorized:false}}
function canonical(value){if(Buffer.isBuffer(value))return {$binary:value.toString('base64')};if(Array.isArray(value))return value.map(canonical);if(value && typeof value==='object')return Object.fromEntries(Object.keys(value).sort().map(k=>[k,canonical(value[k])]));return value}
function hashRows(rows,jsonColumns){const values=rows.map(row=>{const copy={...row};for(const col of jsonColumns)if(typeof copy[col]==='string')copy[col]=JSON.parse(copy[col]);return JSON.stringify(canonical(copy))}).sort();return crypto.createHash('sha256').update(JSON.stringify(values)).digest('hex')}
async function tableList(c){const [rows]=await c.query('SHOW FULL TABLES');return rows.map(row=>({name:Object.values(row)[0],type:Object.values(row)[1]}))}
async function columns(c,db,table){const [rows]=await c.execute('SELECT COLUMN_NAME,DATA_TYPE FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=? AND TABLE_NAME=? ORDER BY ORDINAL_POSITION',[db,table]);return rows.map(r=>({name:r.COLUMN_NAME,type:r.DATA_TYPE}))}
async function main(){
 let source,target,pool
 try {
  source=await mysql.createConnection(sourceOptions);target=await mysql.createConnection(targetOptions)
  const tables=await tableList(source)
  if(tables.some(t=>t.type!=='BASE TABLE'))throw Error('Kaynakta ek inceleme gerektiren tablo dışı nesneler var.')
  if((await tableList(target)).length)throw Error('Hedef boş değil; hiçbir şey değiştirilmedi.')
  await source.query('SET TRANSACTION ISOLATION LEVEL REPEATABLE READ')
  await source.query('START TRANSACTION WITH CONSISTENT SNAPSHOT')
  const snapshot=[]
  for(const {name} of tables){const cols=await columns(source,sourceOptions.database,name);const [rows]=await source.query('SELECT * FROM ??',[name]);snapshot.push({name,columns:cols,rows})}
  const backup=path.join(__dirname,'../var','aiven-full-snapshot-'+new Date().toISOString().replace(/[:.]/g,'-')+'.json')
  await fsp.mkdir(path.dirname(backup),{recursive:true});await fsp.writeFile(backup,JSON.stringify({createdAt:new Date().toISOString(),sourceDatabase:sourceOptions.database,tables:snapshot},null,2),{flag:'wx',mode:0o600})
  console.log('Kaynak yedeği kaydedildi: '+path.basename(backup))
  const schema=await fsp.readFile(path.join(__dirname,'../database/schema.sql'),'utf8')
  for(const statement of schema.split(';').map(s=>s.trim()).filter(Boolean))await target.query(statement)
  const targetTables=await tableList(target)
  if(JSON.stringify(targetTables.map(t=>t.name).sort())!==JSON.stringify(tables.map(t=>t.name).sort()))throw Error('Şema tabloları kaynakla uyuşmuyor; aktarım durduruldu.')
  for(const table of snapshot){const cols=await columns(target,targetOptions.database,table.name);if(JSON.stringify(cols.map(c=>c.name))!==JSON.stringify(table.columns.map(c=>c.name)))throw Error('Sütunlar uyuşmuyor: '+table.name)}
  await target.beginTransaction();await target.query('SET FOREIGN_KEY_CHECKS=0')
  try {
   for(const table of snapshot)for(const row of table.rows){const names=table.columns.map(c=>c.name);await target.query('INSERT INTO ?? ('+names.map(()=> '??').join(',')+') VALUES ('+names.map(()=>'?').join(',')+')',[table.name,...names,...names.map(k=>row[k])])}
   await target.query('SET FOREIGN_KEY_CHECKS=1');await target.commit()
  }catch(error){await target.rollback();throw error}
  for(const table of snapshot){const [destRows]=await target.query('SELECT * FROM ??',[table.name]);const json=table.columns.filter(c=>c.type==='json').map(c=>c.name);if(hashRows(table.rows,json)!==hashRows(destRows,json))throw Error('İçerik doğrulaması başarısız: '+table.name);console.log(`${table.name}: ${destRows.length} kayıt doğrulandı`)}
  await source.commit()
  for(const table of snapshot){const [current]=await source.query('SELECT * FROM ??',[table.name]);const json=table.columns.filter(c=>c.type==='json').map(c=>c.name);if(hashRows(table.rows,json)!==hashRows(current,json))throw Error('Kaynak aktarım sırasında değişti: '+table.name)}
  pool=mysql.createPool({...targetOptions,connectionLimit:2})
  const conn=await pool.getConnection();try{await readMenu(conn)}finally{conn.release()}
  const server=createApp(pool,'http://localhost:3000').listen(0,'127.0.0.1')
  try{await new Promise((resolve,reject)=>server.once('listening',resolve).once('error',reject));const response=await fetch(`http://127.0.0.1:${server.address().port}/api/menu`);if(!response.ok)throw Error('Hedef menü API yanıtı: '+response.status);const menu=await response.json();if(!menu.settings || !Array.isArray(menu.products))throw Error('Hedef menü API verisi geçersiz.');console.log(`Hedef uygulama testi: ${menu.products.length} yayınlanan ürün.`)}finally{await new Promise(resolve=>server.close(resolve))}
  console.log('Tüm tablolar ve kaynak tutarlılığı doğrulandı.')
 } finally {await source?.end();await target?.end();await pool?.end()}
}
main().catch(e=>{console.error('Aktarım durduruldu:',e.code||e.message);process.exitCode=1})
