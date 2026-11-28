// These are the ingredients explicitly mentioned in the existing source-menu
// descriptions, not verified recipes or complete allergen declarations.
const {openPool,transaction,readMenu,saveMenu}=require('../server/dist/server/db.js')
const {mkdir,writeFile}=require('node:fs/promises')
const path=require('node:path')
const listed={
 'BELÇİKA WAFFLE BOWL':['Belçika usulü waffle, muz, çilek, Antep fıstığı, frambuaz, karamel, sütlü, bitter ve beyaz çikolata sosları, krep kırıkları.','Belgian-style waffle, banana, strawberry, pistachio, raspberry, caramel, milk, dark and white chocolate sauces, crêpe pieces.'],
 'BELÇİKA WAFFLE LOTUS BOWL':['Belçika waffle, beyaz Belçika çikolatası, Lotus kreması, muz, Lotus bisküvisi.','Belgian waffle, white Belgian chocolate, Lotus spread, banana, Lotus biscuits.'],
 'BELÇİKA WAFFLE':['Waffle, Belçika çikolatası.','Waffle, Belgian chocolate.'],
 'BROWNİ':['Browni kek, muz, çilek, dondurma, Belçika çikolatası.','Brownie, banana, strawberry, ice cream, Belgian chocolate.'],
 'MUZPARE':['Muz, özel krema, çilek, Belçika çikolatası.','Banana, special cream, strawberry, Belgian chocolate.'],
 'LOTUSPARE':['Özel pastacı kreması, Belçika çikolatası, Lotus bisküvisi, muz, çilek.','Special pastry cream, Belgian chocolate, Lotus biscuits, banana, strawberry.'],
 'FISTIKPARE':['Şekersiz pastacı kreması, fıstık kreması, özel krema, Belçika çikolatası.','Sugar-free pastry cream, fıstık cream, special cream, Belgian chocolate.'],
 'ÇİLEKPARE':['Şekersiz özel krema, çilek, crumble bisküvisi, Belçika çikolatası.','Sugar-free special cream, strawberry, crumble biscuit, Belgian chocolate.'],
 'ATOMPARE':['Pâte à choux hamuru, karamel sos, özel krema, Belçika çikolatası.','Choux pastry, caramel sauce, special cream, Belgian chocolate.'],
 'SAN SEBASTIAN':['San Sebastian, Belçika çikolatası.','San Sebastian cheesecake, Belgian chocolate.'],
 'KUPARE':['Çilek, krep kırıkları, Belçika çikolatası.','Strawberry, crêpe pieces, Belgian chocolate.'],
 'SUFFLE':['Bitter çikolatalı sufle, muz, çilek, dondurma, Belçika çikolatası.','Dark chocolate soufflé, banana, strawberry, ice cream, Belgian chocolate.'],
 'SPOONFULL':['Browni kek, özel krema, Belçika çikolatası.','Brownie, special cream, Belgian chocolate.'],
 'OREOPARE':['Özel krema, Oreo bisküvisi, muz, Belçika çikolatası.','Special cream, Oreo biscuits, banana, Belgian chocolate.'],
 'ATEŞ PARE':['Çilek, muz, marshmallow, Belçika çikolatası.','Strawberry, banana, marshmallow, Belgian chocolate.'],
 'ÇİLEKLİ MAG':['Çilek, krema.','Strawberry, cream.'],
 'OREOLU MAG':['Oreo bisküvisi, muz, pastacı kreması.','Oreo biscuits, banana, pastry cream.'],
 'ICE BROWNİ':['Browni kek, dondurma, Belçika çikolatası.','Brownie, ice cream, Belgian chocolate.'],
}
async function main(){const db=openPool();try{
 const menu=await transaction(db,c=>readMenu(c));const original=structuredClone(menu);let count=0
 for(const product of menu.products){const entry=listed[product.name.tr];if(!entry || product.ingredients.tr.trim() || product.ingredients.en.trim())continue
  product.ingredients={tr:'Menü açıklamasında belirtilenler: '+entry[0]+' Tam içerik listesi doğrulanmamıştır; ekibimize danışın.',en:'Listed in the menu description: '+entry[1]+' The complete ingredient list has not been verified; please ask our team.'};count++}
 if(!count){console.log('Aktarılacak yeni malzeme açıklaması yok.');return}
 const dir=path.join(__dirname,'../var');await mkdir(dir,{recursive:true});await writeFile(path.join(dir,'menu-before-listed-ingredients-'+Date.now()+'.json'),JSON.stringify(original,null,2),{flag:'wx',mode:0o600})
 await saveMenu(db,menu);console.log(`${count} ürünün kaynakta belirtilen malzemeleri, eksik liste uyarısıyla kaydedildi.`)
 }finally{await db.end()}}
main().catch(e=>{console.error(e.code||e.message);process.exitCode=1})
