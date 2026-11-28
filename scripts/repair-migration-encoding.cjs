// Repair only strings that exactly match the known UTF-8-as-Latin-1 migration error.
// Unmatched target values are preserved, including edits made after migration.
const mysql=require('mysql2/promise')
const fs=require('node:fs')
const fsp=require('node:fs/promises')
const path=require('node:path')
const {parseEnv}=require('node:util')
const sourceEnv=parseEnv(fs.readFileSync(path.join(__dirname,'../var/env-before-cpanel-1795823510469.bak'),'utf8'))
const sourceConfig={host:sourceEnv.DB_HOST,port:Number(sourceEnv.DB_PORT),user:sourceEnv.DB_USER,password:sourceEnv.DB_PASSWORD,database:sourceEnv.DB_NAME,charset:'utf8mb4',ssl:{ca:fs.readFileSync(sourceEnv.DB_SSL_CA),rejectUnauthorized:true},typeCast:(field,next)=>field.type==='JSON'?field.string('utf8'):next()}
const targetConfig={host:process.env.DB_HOST,port:Number(process.env.DB_PORT),user:process.env.DB_USER,password:process.env.DB_PASSWORD,database:process.env.DB_NAME,charset:'utf8mb4',ssl:{rejectUnauthorized:false}}
const parse=value=>typeof value==='string'?JSON.parse(value):value
function repair(source,target,stats){
 if(typeof source==='string' && typeof target==='string'){
  const broken=Buffer.from(source,'utf8').toString('latin1')
  if(source!==broken && target===broken){stats.strings++;return source}
  return target
 }
 if(Array.isArray(source) && Array.isArray(target))return target.map((value,index)=>index<source.length?repair(source[index],value,stats):value)
 if(source && target && typeof source==='object' && typeof target==='object' && !Array.isArray(source) && !Array.isArray(target))return Object.fromEntries(Object.entries(target).map(([key,value])=>[key,Object.prototype.hasOwnProperty.call(source,key)?repair(source[key],value,stats):value]))
 return target
}
async function main(){
 const apply=process.argv.includes('--apply');let source,target
 try {
  source=await mysql.createConnection(sourceConfig);target=await mysql.createConnection(targetConfig)
  const [columns]=await source.execute("SELECT TABLE_NAME,COLUMN_NAME FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=? AND DATA_TYPE='json' ORDER BY TABLE_NAME,ORDINAL_POSITION",[sourceConfig.database])
  const tables=new Map();for(const row of columns){if(!tables.has(row.TABLE_NAME))tables.set(row.TABLE_NAME,[]);tables.get(row.TABLE_NAME).push(row.COLUMN_NAME)}
  const changes=[],stats={strings:0},backup=[]
  if(apply)await target.beginTransaction()
  for(const [table,jsonColumns] of tables){
   const [keys]=await source.execute("SELECT COLUMN_NAME FROM information_schema.KEY_COLUMN_USAGE WHERE TABLE_SCHEMA=? AND TABLE_NAME=? AND CONSTRAINT_NAME='PRIMARY' ORDER BY ORDINAL_POSITION",[sourceConfig.database,table])
   const pk=keys.map(row=>row.COLUMN_NAME);if(!pk.length)throw Error('Birincil anahtar eksik: '+table)
   const names=[...pk,...jsonColumns],select='SELECT '+names.map(()=> '??').join(',')+' FROM ??'
   const [originals]=await source.query(select,[...names,table]);const [currents]=await target.query(select+(apply?' FOR UPDATE':''),[...names,table])
   const id=row=>JSON.stringify(pk.map(key=>row[key]))
   const indexed=new Map(originals.map(row=>[id(row),row]))
   let rowCount=0
   for(const current of currents){const original=indexed.get(id(current));if(!original)continue;const changed={};for(const col of jsonColumns){const before=stats.strings;const value=repair(parse(original[col]),parse(current[col]),stats);if(stats.strings>before)changed[col]=JSON.stringify(value)}
    if(Object.keys(changed).length){rowCount++;backup.push({table,pk:Object.fromEntries(pk.map(key=>[key,current[key]])),columns:Object.fromEntries(jsonColumns.map(key=>[key,current[key]]))});changes.push({table,pk,current,changed})}
   }
   if(rowCount)console.log(`${table}: ${rowCount} kayıt`)
  }
  console.log(`Toplam: ${changes.length} kayıt, ${stats.strings} metin alanı; mod: ${apply?'uygula':'önizleme'}`)
  if(apply && changes.length){
   const file=path.join(__dirname,'../var','cpanel-before-encoding-repair-'+Date.now()+'.json');await fsp.writeFile(file,JSON.stringify(backup,null,2),{flag:'wx',mode:0o600})
   for(const item of changes){const fields=Object.keys(item.changed);await target.query('UPDATE ?? SET '+fields.map(()=> '??=?').join(',')+' WHERE '+item.pk.map(()=> '??=?').join(' AND '),[item.table,...fields.flatMap(key=>[key,item.changed[key]]),...item.pk.flatMap(key=>[key,item.current[key]])])}
   await target.query('UPDATE menu_settings SET revision=revision+1 WHERE singleton_id=1')
   await target.commit();console.log('Yedek alındı ve düzeltme tamamlandı: '+path.basename(file))
  }else if(apply)await target.rollback()
 }catch(error){if(target && apply)await target.rollback();throw error}finally{await source?.end();await target?.end()}
}
main().catch(error=>{console.error('Düzeltme durduruldu:',error.code||error.message);process.exitCode=1})
