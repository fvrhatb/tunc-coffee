const {openPool,transaction,readMenu,saveMenu}=require('../server/dist/server/db.js')
const {mkdir,writeFile}=require('node:fs/promises')
const path=require('node:path')
async function main(){
 const db=openPool()
 try {
  const menu=await transaction(db,conn=>readMenu(conn))
  const original=structuredClone(menu)
  const slides=menu.settings.announcements ?? (menu.settings.announcement.tr || menu.settings.announcement.en ? [menu.settings.announcement] : [])
  const existing=slides.filter(slide=>slide.image!=='/images/loyalty-hero.png')
  if(existing.length>=10)throw Error('Duyuru sınırı dolu; mevcut duyurular korunmak üzere işlem durduruldu.')
  menu.settings.announcements=[{tr:'Sadakat kartı: 5 kahveye 1 kahve bizden',en:'Coffee rewards: Buy 5 coffees, get 1 free',image:'/images/loyalty-hero.png'},...existing]
  const dir=path.join(__dirname,'../var')
  await mkdir(dir,{recursive:true})
  await writeFile(path.join(dir,'menu-before-loyalty-hero-'+Date.now()+'.json'),JSON.stringify(original,null,2),{flag:'wx'})
  await saveMenu(db,menu)
  console.log('Sadakat duyurusu ilk sıraya eklendi. Önceki duyurular korundu: '+existing.length)
 } finally {await db.end()}
}
main().catch(error=>{console.error(error.message);process.exitCode=1})
