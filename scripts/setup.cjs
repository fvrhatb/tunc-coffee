const fs = require('node:fs')
const path = require('node:path')
const { execFileSync } = require('node:child_process')

const root = path.resolve(__dirname, '..')
function checkSetupEnvironment(env) {
  for (const key of ['DB_NAME', 'DB_USER', 'DB_PASSWORD', 'ADMIN_USERNAME', 'ADMIN_PASSWORD']) {
    if (!env[key]) throw new Error(`${key} .env dosyasında tanımlanmalı.`)
  }
  if (!/^[A-Za-z0-9_.@-]{1,80}$/.test(env.ADMIN_USERNAME)) throw new Error('ADMIN_USERNAME geçersiz.')
  if (env.ADMIN_PASSWORD.length < 12 || Buffer.byteLength(env.ADMIN_PASSWORD) > 72) throw new Error('ADMIN_PASSWORD en az 12 karakter ve en fazla 72 bayt olmalı.')
}
async function applySchema(db) {
  const schema = fs.readFileSync(path.join(root, 'database/schema.sql'), 'utf8')
  for (const statement of schema.split(';').map(s => s.trim()).filter(Boolean)) await db.query(statement)
}
async function main() {
  const envFile=path.join(root,'.env')
  if (fs.existsSync(envFile)) process.loadEnvFile(envFile)
  checkSetupEnvironment(process.env)
  const {openPool} = require('../server/dist/server/db.js')
  const db=openPool()
  try { await applySchema(db) } finally { await db.end() }
  execFileSync(process.execPath, [path.join(root,'server/dist/server/init.js'), ...process.argv.slice(2)], {stdio:'inherit',env:process.env})
}
if (require.main === module) main().catch(error=>{console.error('Kurulum tamamlanamadı:',error.code || error.message);process.exitCode=1})
module.exports = {applySchema,checkSetupEnvironment}
