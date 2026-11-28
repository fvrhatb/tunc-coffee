const {openPool,transaction,readMenu,saveMenu}=require('../server/dist/server/db.js')
const {mkdir,writeFile}=require('node:fs/promises')
const path=require('node:path')

// Turkish name: [English name, English translation of the current Turkish description].
const translations={
 'Lotus Milkshake':['Lotus Milkshake','A cold, Lotus-flavoured milkshake.'],
 'Redbull Çilek':['Strawberry Red Bull',''],
 'Çilekli Milkshake':['Strawberry Milkshake','A cold, strawberry-flavoured milkshake.'],
 'ICE FISTIK LATTE':['Iced Pistachio Latte','A cold pistachio-flavoured latte.'],
 'Redbull yeşil elma':['Green Apple Red Bull',''],
 'Muz Milkshake':['Banana Milkshake','A cold, banana-flavoured milkshake.'],
 'Çikolatalı Milkshake':['Chocolate Milkshake','A cold, chocolate-flavoured milkshake.'],
 'Ice filtre':['Iced Filter Coffee','Filter coffee served cold.'],
 'BELÇİKA WAFFLE BOWL':['Belgian Waffle Bowl','Belgian-style waffle pieces with banana, strawberry, pistachio chocolate sauce, raspberry chocolate sauce, caramel sauce, milk, dark and white chocolate sauces, and crêpe pieces.'],
 'Redbull passıonfruit':['Passion Fruit Red Bull',''],
 'Ice Americano':['Iced Americano','Americano served cold.'],
 'BELÇİKA WAFFLE LOTUS BOWL':['Belgian Lotus Waffle Bowl','Belgian waffle, white Belgian chocolate, Lotus spread, banana and Lotus biscuits.'],
 'Ice Latte':['Iced Latte','Latte served cold.'],
 'Ice Mocha':['Iced Mocha','A cold chocolate-flavoured mocha.'],
 'Ice latte karamel':['Iced Caramel Latte','A cold caramel-flavoured latte.'],
 'BELÇİKA WAFFLE':['Belgian Waffle','A crispy Belgian-style waffle with the distinctive taste of Belgian chocolate.'],
 'Ice White Mocha':['Iced White Mocha','A cold white chocolate-flavoured mocha.'],
 'Çay':['Tea','Tea served hot.'],
 'BROWNİ':['Brownie','Brownie made with our special recipe, served with banana, strawberry, ice cream and melted Belgian chocolate.'],
 'Fincan Çay':['Cup of Tea','Hot tea served in a cup.'],
 'MUZPARE':['Muzpare','Banana and our special cream with strawberry pieces and melted Belgian chocolate.'],
 'Bitki Çayları':['Herbal Teas','Apple and cinnamon tea, linden tea, winter tea and jasmine green tea.'],
 'Türk Kahvesi':['Turkish Coffee','Traditional Turkish coffee.'],
 'Double Türk Kahvesi':['Double Turkish Coffee','A double serving of Turkish coffee.'],
 'Dibek Kahvesi':['Dibek Coffee','Traditional dibek coffee.'],
 'Double Dibek Kahvesi':['Double Dibek Coffee','A double serving of dibek coffee.'],
 'Caramel Macchıato':['Caramel Macchiato','Caramel-flavoured macchiato.'],
 'Double Espresso':['Double Espresso','A double serving of espresso.'],
 'Amerıcano':['Americano','A hot espresso-based coffee.'],
 'Flat Whıte':['Flat White','An espresso-based coffee with milk.'],
 'LOTUSPARE':['Lotuspare','Melted Belgian chocolate and our special pastry cream, served with Lotus biscuits, banana and strawberry.'],
 'Cappuccıno':['Cappuccino','An espresso-based coffee with milk.'],
 'Cortado':['Cortado','An espresso-based coffee with milk.'],
 'FISTIKPARE':['Fistikpare','Pistachio cream made with sugar-free pastry cream, our special cream and Belgian chocolate.'],
 'Filtre Kahve':['Filter Coffee','Filter coffee served hot.'],
 'ÇİLEKPARE':['Cilekpare','Our sugar-free special cream, strawberry pieces and crumbled biscuits with melted Belgian chocolate.'],
 'Mocha':['Mocha','A hot chocolate-flavoured coffee.'],
 "Cafe' Latte":['Café Latte','A hot espresso-based coffee with milk.'],
 'ATOMPARE':['Atompare','Melted Belgian chocolate with choux pastry, caramel sauce and our special cream.'],
 'SAN SEBASTIAN':['San Sebastian Cheesecake','Our own San Sebastian cheesecake recipe topped with melted Belgian chocolate.'],
 'Whıte Chocolate Mocha':['White Chocolate Mocha','A hot white chocolate-flavoured mocha.'],
 'KUPARE':['Kupare','Strawberries, crêpe pieces and authentic Belgian chocolate.'],
 'SUFFLE':['Chocolate Soufflé','A soft-centred dark chocolate soufflé with banana, strawberry, ice cream and Belgian chocolate.'],
 'SPOONFULL':['Spoonfull','Brownie pieces, our special cream and melted Belgian chocolate.'],
 'OREOPARE':['Oreopare','Our special cream, Oreo biscuits, banana and melted Belgian chocolate.'],
 'ATEŞ PARE':['Ates Pare','Strawberry, banana, toasted marshmallow and melted Belgian chocolate.'],
 'Cool lıme':['Cool Lime',''],
 'limonata sade':['Classic Lemonade','Classic homemade lemonade.'],
 'ÇİLEKLİ MAG':['Strawberry Mag','A dessert made with strawberries and cream.'],
 'Karadut Limonata':['Black Mulberry Lemonade','Flavour options: forest fruits, passion fruit, kiwi and peach.'],
 'OREOLU MAG':['Oreo Mag','A dessert made with Oreo biscuits, banana and pastry cream.'],
 'Passionfruit Limonata':['Passion Fruit Lemonade','Passion fruit-flavoured lemonade.'],
 'LOTUS MAG':['Lotus Mag','A Lotus-flavoured dessert.'],
 'ICE BROWNİ':['Ice Brownie','Brownie with ice cream and Belgian chocolate.'],
 'Yeşil elmalı Limonata':['Green Apple Lemonade','Homemade lemonade with apple.'],
 'Passion Fruit Frozen':['Passion Fruit Frozen','A passion fruit-flavoured frozen drink.'],
 'Karpuz Limonata':['Watermelon Lemonade','Watermelon-flavoured lemonade.'],
 'Çilekli Frozen':['Strawberry Frozen','A strawberry-flavoured frozen drink.'],
 'Mango Limonata':['Mango Lemonade','Mango-flavoured lemonade.'],
 'Kiwili Frozen':['Kiwi Frozen','A kiwi-flavoured frozen drink.'],
 'Mangolu Frozen':['Mango Frozen','A mango-flavoured frozen drink.'],
 'Su':['Water','Drinking water.'],
 'Churchill':['Churchill','A Churchill drink.'],
 'Soda':['Mineral Water','Mineral water.'],
 'Sıcak Sütlü Çikolata':['Hot Milk Chocolate','Available in white and dark chocolate. Please tell our staff your preference when ordering.'],
 'Şeftali Frozen':['Peach Frozen','A peach-flavoured frozen drink.'],
 'Coca Cola  330 ml':['Coca-Cola 330 ml','330 ml Coca-Cola.'],
 'Salep':['Salep','Salep served hot.'],
}
const categories={'Tatlı':'Desserts','Çaylar':'Teas','Sıcak Çikolata & Salep':'Hot Chocolate & Salep','Sıcak Kahveler':'Hot Coffee','Soğuk Kahveler':'Iced Coffee','Milkshake':'Milkshakes','Limonata':'Lemonade','Frozen':'Frozen Drinks','Meşrubat':'Soft Drinks','Kokteyl':'Cocktails'}
async function main(){
 const db=openPool()
 try {
  const menu=await transaction(db,c=>readMenu(c))
  const missing=menu.products.filter(p=>!translations[p.name.tr]).map(p=>p.name.tr)
  const missingCategories=menu.categories.filter(c=>!categories[c.name.tr]).map(c=>c.name.tr)
  const extra=menu.products.filter(p=>p.ingredients.tr || p.sizes.some(s=>s.name.tr) || p.options.some(o=>o.name.tr)).map(p=>p.name.tr)
  if(missing.length || missingCategories.length || extra.length)throw Error('Manuel çeviri gerekli: '+JSON.stringify({missing,missingCategories,extra}))
  const original=structuredClone(menu)
  let count=0,descriptions=0
  for(const p of menu.products){const [name,description]=translations[p.name.tr];if(!p.name.en.trim()){p.name.en=name;count++}if(p.description.tr.trim() && !p.description.en.trim()){if(!description)throw Error('Açıklama çevirisi yok: '+p.name.tr);p.description.en=description;descriptions++}}
  let categoryCount=0
  for(const c of menu.categories)if(!c.name.en.trim()){c.name.en=categories[c.name.tr];categoryCount++}
  if(!count && !descriptions && !categoryCount){console.log('Çevrilecek boş alan yok.');return}
  const dir=path.join(__dirname,'../var');await mkdir(dir,{recursive:true});await writeFile(path.join(dir,'menu-before-english-'+Date.now()+'.json'),JSON.stringify(original,null,2),{flag:'wx'})
  await saveMenu(db,menu)
  console.log(`Çevrildi: ${count} ürün adı, ${descriptions} açıklama, ${categoryCount} kategori.`)
 }finally{await db.end()}
}
main().catch(error=>{console.error(error.message);process.exitCode=1})
