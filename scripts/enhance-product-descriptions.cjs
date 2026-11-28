// Menu presentation copy based on the existing product name and description.
// These texts do not certify a recipe, allergens, nutritional values or dietary claims.
const {openPool,transaction,readMenu,saveMenu}=require('../server/dist/server/db.js')
const {mkdir,writeFile}=require('node:fs/promises')
const path=require('node:path')
const copy={
 'Lotus Milkshake':['Lotus aromalı, soğuk servis edilen milkshake. Tatlı bir kahve molasına eşlik etmek için.','A cold Lotus-flavoured milkshake for a sweet break.'],
 'Redbull Çilek':['Çilek aromalı Red Bull içeceği, soğuk bir seçenek.','A strawberry-flavoured Red Bull drink served cold.'],
 'Çilekli Milkshake':['Çilek aromalı, soğuk servis edilen milkshake. Meyveli bir alternatif arayanlara.','A cold strawberry-flavoured milkshake for a fruity treat.'],
 'ICE FISTIK LATTE':['Fıstık aromalı soğuk latte; kahve molasına farklı bir dokunuş.','An iced pistachio-flavoured latte for a different kind of coffee break.'],
 'Redbull yeşil elma':['Yeşil elma aromalı Red Bull içeceği, soğuk bir seçenek.','A green apple-flavoured Red Bull drink served cold.'],
 'Muz Milkshake':['Muz aromalı, soğuk servis edilen milkshake. Meyveli ve tatlı bir seçenek.','A cold banana-flavoured milkshake with a fruity, sweet character.'],
 'Çikolatalı Milkshake':['Çikolata aromalı, soğuk servis edilen milkshake. Çikolata sevenlere.','A cold chocolate-flavoured milkshake for chocolate lovers.'],
 'Ice filtre':['Soğuk servis edilen filtre kahve. Serin bir kahve molası için.','Filter coffee served cold for a refreshing coffee break.'],
 'BELÇİKA WAFFLE BOWL':['Belçika usulü waffle parçaları; muz, çilek, Antep fıstığı ve krep kırıklarıyla. Frambuaz, karamel, sütlü, bitter ve beyaz çikolata sosları eşliğinde.','Belgian-style waffle pieces with banana, strawberry, pistachio and crêpe pieces, accompanied by raspberry, caramel, milk, dark and white chocolate sauces.'],
 'Redbull passıonfruit':['Çarkıfelek meyvesi aromalı Red Bull içeceği, soğuk bir seçenek.','A passion fruit-flavoured Red Bull drink served cold.'],
 'Ice Americano':['Soğuk servis edilen americano. Kahvenin tadını serin bir biçimde tercih edenlere.','Americano served cold for those who enjoy a refreshing coffee.'],
 'BELÇİKA WAFFLE LOTUS BOWL':['Belçika waffle parçaları; beyaz Belçika çikolatası, Lotus kreması, muz ve Lotus bisküvisiyle.','Belgian waffle pieces with white Belgian chocolate, Lotus spread, banana and Lotus biscuits.'],
 'Ice Latte':['Soğuk servis edilen latte. Sütlü kahve sevenler için serin bir alternatif.','Latte served cold, a refreshing choice for lovers of milky coffee.'],
 'Ice Mocha':['Çikolata aromalı soğuk mocha. Kahve ve çikolata sevenlere.','A cold chocolate-flavoured mocha for coffee and chocolate lovers.'],
 'Ice latte karamel':['Karamel aromalı soğuk latte. Tatlı bir kahve molası için.','An iced caramel-flavoured latte for a sweet coffee break.'],
 'BELÇİKA WAFFLE':['Belçika usulü pişirilmiş çıtır waffle, Belçika çikolatasının lezzetiyle buluşuyor.','Crisp Belgian-style waffle paired with Belgian chocolate.'],
 'Ice White Mocha':['Beyaz çikolata aromalı soğuk mocha. Tatlı kahve sevenlere.','A cold white chocolate-flavoured mocha for those who enjoy sweet coffee.'],
 'Çay':['Sıcak servis edilen çay. Kahve molasına klasik bir alternatif.','Hot tea, a classic alternative to coffee.'],
 'BROWNİ':['Browni kek; muz, çilek, dondurma ve üzerine dökülen eritilmiş Belçika çikolatasıyla.','Brownie served with banana, strawberry, ice cream and melted Belgian chocolate.'],
 'Fincan Çay':['Fincanda servis edilen sıcak çay. Sade ve klasik bir mola.','Hot tea served in a cup for a classic break.'],
 'MUZPARE':['Muz ve özel krema, çilek parçaları ve eritilmiş Belçika çikolatası eşliğinde.','Banana and our special cream with strawberry pieces and melted Belgian chocolate.'],
 'Bitki Çayları':['Elma-tarçın, ıhlamur, kış çayı ve yaseminli yeşil çay seçenekleri. Tercihinizi ekibimize iletebilirsiniz.','Choose from apple and cinnamon, linden, winter tea or jasmine green tea. Please tell our team your preference.'],
 'Türk Kahvesi':['Geleneksel Türk kahvesi; klasik ve sıcak bir kahve molası.','Traditional Turkish coffee, served hot.'],
 'Double Türk Kahvesi':['Geleneksel Türk kahvesinin double porsiyonu.','A double serving of traditional Turkish coffee.'],
 'Dibek Kahvesi':['Dibek kahvesi; geleneksel bir kahve seçeneği.','Dibek coffee, a traditional coffee choice.'],
 'Double Dibek Kahvesi':['Dibek kahvesinin double porsiyonu.','A double serving of dibek coffee.'],
 'Caramel Macchıato':['Karamel aromalı macchiato; tatlı dokunuşlu sıcak bir kahve.','A caramel-flavoured macchiato served hot.'],
 'Double Espresso':['Double porsiyon espresso. Kahvenin yoğun tadını tercih edenlere.','A double espresso for those who enjoy an intense coffee flavour.'],
 'Amerıcano':['Espresso bazlı sıcak kahve. Sade bir kahve tercih edenlere.','A hot espresso-based coffee for those who enjoy a simple cup.'],
 'Flat Whıte':['Espresso bazlı sütlü kahve. Sütlü kahve sevenler için sıcak bir seçenek.','A hot espresso-based coffee with milk.'],
 'LOTUSPARE':['Özel pastacı kreması ve eritilmiş Belçika çikolatası; Lotus bisküvisi, muz ve çilek eşliğinde.','Special pastry cream and melted Belgian chocolate with Lotus biscuits, banana and strawberry.'],
 'Cappuccıno':['Espresso bazlı sütlü kahve. Klasik bir cappuccino molası.','An espresso-based coffee with milk, served as a classic cappuccino.'],
 'Cortado':['Espresso bazlı sütlü kahve. Küçük bir kahve molası için.','An espresso-based coffee with milk for a short coffee break.'],
 'FISTIKPARE':['Şekersiz pastacı kremasıyla yapılan fıstık kreması, özel krema ve Belçika çikolatası.','Pistachio cream made with sugar-free pastry cream, special cream and Belgian chocolate.'],
 'Filtre Kahve':['Sıcak servis edilen filtre kahve. Günün her saatine uygun klasik bir seçenek.','Hot filter coffee, a classic choice for any time of day.'],
 'ÇİLEKPARE':['Şekersiz özel krema, çilek parçaları ve crumble bisküvisi; eritilmiş Belçika çikolatasıyla.','Sugar-free special cream, strawberry pieces and crumble biscuit with melted Belgian chocolate.'],
 'Mocha':['Çikolata aromalı sıcak kahve. Kahve ve çikolata sevenlere.','Hot chocolate-flavoured coffee for coffee and chocolate lovers.'],
 "Cafe' Latte":['Espresso bazlı, sıcak sütlü kahve. Sütlü kahve tercih edenler için.','A hot espresso-based coffee with milk.'],
 'ATOMPARE':['Pâte à choux hamuru, karamel sos ve özel krema; eritilmiş Belçika çikolatası eşliğinde.','Choux pastry, caramel sauce and special cream with melted Belgian chocolate.'],
 'SAN SEBASTIAN':['Özel reçeteli San Sebastian, üzerine dökülen eritilmiş Belçika çikolatasıyla.','San Sebastian cheesecake made to a special recipe, topped with melted Belgian chocolate.'],
 'Whıte Chocolate Mocha':['Beyaz çikolata aromalı sıcak mocha. Tatlı bir kahve seçeneği.','A hot white chocolate-flavoured mocha.'],
 'KUPARE':['Çilek ve krep kırıkları, Belçika çikolatasıyla bir arada.','Strawberries and crêpe pieces paired with Belgian chocolate.'],
 'SUFFLE':['Akışkan bitter çikolatalı sufle; muz, çilek, dondurma ve Belçika çikolatası eşliğinde.','Soft-centred dark chocolate soufflé served with banana, strawberry, ice cream and Belgian chocolate.'],
 'SPOONFULL':['Browni kek parçaları, özel krema ve eritilmiş Belçika çikolatasıyla.','Brownie pieces with special cream and melted Belgian chocolate.'],
 'OREOPARE':['Özel krema, Oreo bisküvisi ve muz; eritilmiş Belçika çikolatasıyla.','Special cream, Oreo biscuits and banana with melted Belgian chocolate.'],
 'ATEŞ PARE':['Çilek, muz ve kızarmış marshmallow; eritilmiş Belçika çikolatasıyla.','Strawberry, banana and toasted marshmallow with melted Belgian chocolate.'],
 'Cool lıme':['Cool lime; soğuk bir içecek seçeneği.','Cool lime, a cold drink option.'],
 'limonata sade':['El yapımı sade limonata. Serin bir içecek arayanlara.','Classic homemade lemonade for a refreshing break.'],
 'ÇİLEKLİ MAG':['Çilek ve kremayla hazırlanan, meyveli bir tatlı.','A fruity dessert made with strawberries and cream.'],
 'Karadut Limonata':['Karadut limonata. Menüde orman meyvesi, çarkıfelek meyvesi, kivi ve şeftali aromaları da belirtilmektedir.','Black mulberry lemonade. Forest fruit, passion fruit, kiwi and peach flavours are also listed on the menu.'],
 'OREOLU MAG':['Oreo bisküvisi, muz ve pastacı kremasıyla hazırlanan tatlı.','A dessert made with Oreo biscuits, banana and pastry cream.'],
 'Passionfruit Limonata':['Çarkıfelek meyvesi aromalı limonata. Meyveli ve soğuk bir seçenek.','Passion fruit-flavoured lemonade, a fruity cold drink.'],
 'LOTUS MAG':['Lotus aromalı tatlı. Lotus sevenler için tatlı bir seçenek.','A Lotus-flavoured dessert for Lotus lovers.'],
 'ICE BROWNİ':['Browni kek, dondurma ve Belçika çikolatasıyla sunulan tatlı.','Brownie with ice cream and Belgian chocolate.'],
 'Yeşil elmalı Limonata':['El yapımı limonata ve elmayla hazırlanan yeşil elmalı seçenek.','Homemade lemonade with apple.'],
 'Passion Fruit Frozen':['Çarkıfelek meyvesi aromalı frozen içecek. Soğuk ve meyveli bir seçenek.','A cold, passion fruit-flavoured frozen drink.'],
 'Karpuz Limonata':['Karpuz aromalı limonata. Serin bir meyveli içecek seçeneği.','Watermelon-flavoured lemonade, served as a refreshing fruity drink.'],
 'Çilekli Frozen':['Çilek aromalı frozen içecek. Serin ve meyveli bir seçenek.','A cold, strawberry-flavoured frozen drink.'],
 'Mango Limonata':['Mango aromalı limonata. Meyveli bir limonata alternatifi.','Mango-flavoured lemonade, a fruity alternative.'],
 'Kiwili Frozen':['Kivi aromalı frozen içecek. Serin ve meyveli bir seçenek.','A cold, kiwi-flavoured frozen drink.'],
 'Mangolu Frozen':['Mango aromalı frozen içecek. Serin ve meyveli bir seçenek.','A cold, mango-flavoured frozen drink.'],
 'Su':['İçme suyu.','Drinking water.'],
 'Churchill':['Churchill; soğuk bir içecek seçeneği.','Churchill, a cold drink option.'],
 'Soda':['Sade soda.','Plain soda water.'],
 'Sıcak Sütlü Çikolata':['Sıcak çikolata; beyaz ve bitter seçenekleriyle sunulur. Tercihinizi sipariş verirken ekibimize iletebilirsiniz.','Hot chocolate is available in white and dark chocolate. Please tell our team your preference.'],
 'Şeftali Frozen':['Şeftali aromalı frozen içecek. Serin ve meyveli bir seçenek.','A cold, peach-flavoured frozen drink.'],
 'Coca Cola  330 ml':['330 ml Coca-Cola.','330 ml Coca-Cola.'],
 'Salep':['Sıcak servis edilen salep. Klasik bir sıcak içecek seçeneği.','Salep served hot, a classic warm drink.'],
}
async function main(){const db=openPool();try{
 const menu=await transaction(db,c=>readMenu(c));const missing=menu.products.filter(p=>!copy[p.name.tr]).map(p=>p.name.tr);if(missing.length)throw Error('Önce gözden geçirilecek ürünler: '+missing.join(', '))
 const original=structuredClone(menu);let count=0
 for(const p of menu.products){const [tr,en]=copy[p.name.tr];if(p.description.tr!==tr || p.description.en!==en){p.description={tr,en};count++}}
 if(!count){console.log('Güncellenecek açıklama yok.');return}
 const dir=path.join(__dirname,'../var');await mkdir(dir,{recursive:true});await writeFile(path.join(dir,'menu-before-product-details-'+Date.now()+'.json'),JSON.stringify(original,null,2),{flag:'wx',mode:0o600})
 await saveMenu(db,menu);console.log(`${count} ürünün Türkçe ve İngilizce açıklamaları güncellendi.`)
 }finally{await db.end()}}
main().catch(e=>{console.error(e.code||e.message);process.exitCode=1})
