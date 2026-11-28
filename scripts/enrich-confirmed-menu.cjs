// Short descriptions are paraphrased from the same venue's published menu.
// Source: https://www.yemeksepeti.com/en/restaurant/aw6g/cikolatapare-aw6g
// Product compositions and allergens require verification by the actual venue.
const {openPool,transaction,readMenu,saveMenu}=require('../server/dist/server/db.js')
const {writeFile,mkdir}=require('node:fs/promises')
const path=require('node:path')
// Generic menu copy derived from product names, not recipe or allergen declarations.
const descriptions={
  'ÇİLEKLİ MAG':'Çilek ve krema ile hazırlanan tatlı.',
  'OREOLU MAG':'Oreo bisküvisi, muz ve pastacı kremasıyla hazırlanan tatlı.',
  'LOTUS MILKSHAKE':'Lotus aromalı, soğuk milkshake.',
  'ÇİLEKLİ MILKSHAKE':'Çilek aromalı, soğuk milkshake.',
  'ICE FISTIK LATTE':'Fıstık aromalı soğuk latte.',
  'MUZ MILKSHAKE':'Muz aromalı, soğuk milkshake.',
  'ÇİKOLATALI MILKSHAKE':'Çikolata aromalı, soğuk milkshake.',
  'ICE FİLTRE':'Soğuk servis edilen filtre kahve.',
  'ICE AMERICANO':'Soğuk servis edilen americano.',
  'ICE LATTE':'Soğuk servis edilen latte.',
  'ICE MOCHA':'Çikolata aromalı soğuk mocha.',
  'ICE LATTE KARAMEL':'Karamel aromalı soğuk latte.',
  'ICE WHITE MOCHA':'Beyaz çikolata aromalı soğuk mocha.',
  'ÇAY':'Sıcak servis edilen çay.',
  'FİNCAN ÇAY':'Fincanda servis edilen sıcak çay.',
  'TÜRK KAHVESİ':'Geleneksel Türk kahvesi.',
  'DOUBLE TÜRK KAHVESİ':'Double porsiyon Türk kahvesi.',
  'DİBEK KAHVESİ':'Dibek kahvesi.',
  'DOUBLE DİBEK KAHVESİ':'Double porsiyon dibek kahvesi.',
  'CARAMEL MACCHIATO':'Karamel aromalı macchiato.',
  'DOUBLE ESPRESSO':'Double porsiyon espresso.',
  'AMERICANO':'Espresso bazlı sıcak kahve.',
  'FLAT WHITE':'Espresso bazlı, sütlü kahve.',
  'CAPPUCCINO':'Espresso bazlı, sütlü kahve.',
  'CORTADO':'Espresso bazlı, sütlü kahve.',
  'FİLTRE KAHVE':'Sıcak servis edilen filtre kahve.',
  'MOCHA':'Çikolata aromalı sıcak kahve.',
  "CAFE' LATTE":'Espresso bazlı, sütlü sıcak kahve.',
  'WHITE CHOCOLATE MOCHA':'Beyaz çikolata aromalı sıcak mocha.',
  'PASSIONFRUIT LİMONATA':'Çarkıfelek meyvesi aromalı limonata.',
  'LOTUS MAG':'Lotus aromalı tatlı.',
  'PASSION FRUIT FROZEN':'Çarkıfelek meyvesi aromalı frozen içecek.',
  'KARPUZ LİMONATA':'Karpuz aromalı limonata.',
  'ÇİLEKLİ FROZEN':'Çilek aromalı frozen içecek.',
  'MANGO LİMONATA':'Mango aromalı limonata.',
  'KIWILI FROZEN':'Kivi aromalı frozen içecek.',
  'MANGOLU FROZEN':'Mango aromalı frozen içecek.',
  'SU':'İçme suyu.',
  'CHURCHILL':'Churchill içeceği.',
  'SODA':'Soda.',
  'ŞEFTALİ FROZEN':'Şeftali aromalı frozen içecek.',
  'COCA COLA  330 ML':'330 ml Coca-Cola.',
  'SALEP':'Sıcak servis edilen salep.',
}
async function main(){
 const db=openPool()
 try {
  const menu=await transaction(db,conn=>readMenu(conn))
  const changes=[]
  const normalize=value=>value.toLocaleLowerCase('tr-TR').replace(/ı/g,'i').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\s+/g,' ').trim()
  const indexed=new Map(Object.entries(descriptions).map(([name,description])=>[normalize(name),description]))
  for(const product of menu.products) {
   const description=indexed.get(normalize(product.name.tr))
   if(description && !product.description.tr.trim()){product.description.tr=description;changes.push(product.name.tr)}
  }
  if(!changes.length){console.log('Güncellenecek eşleşen boş açıklama yok.');return}
  // Keep an unmodified copy before the atomic revision-checked write.
  const original=await transaction(db,conn=>readMenu(conn))
  if(original.revision!==menu.revision)throw Error('Menü değişti; güncelleme iptal edildi.')
  await mkdir(path.join(__dirname,'../var'),{recursive:true})
  await writeFile(path.join(__dirname,'../var/menu-enrichment-backup-'+Date.now()+'.json'),JSON.stringify(original,null,2),{flag:'wx'})
  await saveMenu(db,menu)
  console.log('Güncellenen açıklamalar: '+changes.join(', '))
 } finally {await db.end()}
}
main().catch(e=>{console.error('Güncelleme başarısız:',e.message);process.exitCode=1})
