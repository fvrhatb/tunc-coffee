const fs=require('node:fs/promises')
const path=require('node:path')
async function main(){
 const root=path.resolve(__dirname,'..'),envPath=path.join(root,'.env')
 const original=await fs.readFile(envPath,'utf8')
 const values={DB_HOST:process.env.MIGRATE_DB_HOST,DB_PORT:'3306',DB_NAME:process.env.MIGRATE_DB_NAME,DB_USER:process.env.MIGRATE_DB_USER,DB_PASSWORD:process.env.MIGRATE_DB_PASSWORD,DB_SSL_MODE:'unverified'}
 for(const [key,value] of Object.entries(values))if(!value || /[\r\n]/.test(value))throw Error('Geçersiz yapılandırma: '+key)
 const keep=original.split(/\r?\n/).filter(line=>!/^\s*(?:DB_HOST|DB_PORT|DB_NAME|DB_USER|DB_PASSWORD|DB_SSL_CA|DB_SSL_MODE)\s*=/.test(line))
 const revised=keep.join('\n').replace(/\s*$/,'')+'\n'+Object.entries(values).map(([k,v])=>`${k}=${v}`).join('\n')+'\n'
 const backup=path.join(root,'var','env-before-cpanel-'+Date.now()+'.bak')
 await fs.mkdir(path.dirname(backup),{recursive:true});await fs.writeFile(backup,original,{flag:'wx',mode:0o600})
 const temporary=envPath+'.cpanel-tmp';await fs.writeFile(temporary,revised,{flag:'wx',mode:0o600});await fs.rename(temporary,envPath)
 console.log('Bağlantı cPanel veritabanına yönlendirildi; eski yapılandırma yedeklendi.')
}
main().catch(e=>{console.error(e.message);process.exitCode=1})
