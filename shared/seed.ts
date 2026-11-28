import type { Localized, MenuState, Product } from './model'

const t = (tr: string, en: string): Localized => ({ tr, en })
function item(id: string, categoryId: string, name: Localized, price: number, description: Localized,
  ingredients: Localized, details: Partial<Product> = {}): Product {
  return {
    id, categoryId, name, price, description, ingredients, image: '/images/' + id + '.webp',
    oldPrice: null, calories: null, minutes: null, allergens: [], allergensReviewed: false,
    diets: [], badges: [], alcohol: false, pork: false, hidden: false, soldOut: false,
    sizes: [], options: [], ...details,
  }
}
const milkOptions = [
  { name: t('Yulaf sütü', 'Oat milk'), price: 25 },
  { name: t('Ekstra espresso', 'Extra espresso shot'), price: 30 },
]
export const seed: MenuState = {
  revision: 1,
  settings: {
    name: 'Tunç Coffee', logo: '/images/tunc-coffee-icon.png', accent: '#a8223e', theme: 'light', defaultLang: 'tr',
    announcement: t('Bugünün çekirdeği: Etiyopya Yirgacheffe', 'Today’s bean: Ethiopia Yirgacheffe'),
    opens: '08:30', closes: '22:00', wifiName: 'Mola Misafir', wifiPassword: 'kahvemolasi',
    mapsUrl: '', instagramUrl: '', controller: '', contact: '', priceDate: '2026-11-27',
  },
  categories: [
    { id: 'kahveler', name: t('Kahveler', 'Coffee') }, { id: 'soguklar', name: t('Soğuk içecekler', 'Cold drinks') },
    { id: 'firin', name: t('Fırından', 'Bakery') }, { id: 'caylar', name: t('Çaylar', 'Tea') },
  ],
  products: [
    item('flat-white','kahveler',t('Flat White','Flat White'),145,
      t('Çift ristretto ve ince süt köpüğü. Dengeli, ipeksi bir fincan.', 'Double ristretto folded into silky steamed milk.'),
      t('Espresso, pastörize inek sütü.', 'Espresso, pasteurised cow’s milk.'),
      { badges: ['chef'], diets: ['altMilk'], allergens: ['milk'], allergensReviewed: true, minutes: 4, options: milkOptions }),
    item('cortado','kahveler',t('Cortado','Cortado'),135,
      t('Eşit ölçüde espresso ve sıcak süt, kısa ve yoğun bir kahve.', 'Equal parts espresso and warm milk, short and full-bodied.'),
      t('Espresso, pastörize inek sütü.', 'Espresso, pasteurised cow’s milk.'), { allergens: ['milk'], allergensReviewed: true, minutes: 3 }),
    item('cappuccino','kahveler',t('Cappuccino','Cappuccino'),150,
      t('Yoğun espresso, kadifemsi süt köpüğü ve bir tutam kakao.', 'Rich espresso, velvety milk foam and a dusting of cocoa.'),
      t('Espresso, inek sütü, kakao.', 'Espresso, cow’s milk, cocoa.'), { allergens: ['milk'], allergensReviewed: true, diets: ['altMilk'], options: milkOptions,
        sizes: [{ name: t('Küçük · 180 ml','Small · 180 ml'), price: 150 }, { name: t('Büyük · 300 ml','Large · 300 ml'), price: 175 }] }),
    item('v60','kahveler',t('V60 Filtre Kahve','V60 Pour-over'),160,
      t('Tek kökenli çekirdeklerden elde demlenir. Çiçeksi kokulu, narenciye bitişli.', 'A hand-brewed single origin with floral aromas and a citrus finish.'),
      t('Kahve, filtrelenmiş su.', 'Coffee, filtered water.'), { diets: ['vegan','glutenFree','sugarFree'], allergensReviewed: true, minutes: 5 }),
    item('cold-brew','soguklar',t('Cold Brew','Cold Brew'),150,
      t('Soğuk demlenmiş kahve, iri buz ve yumuşak bir bitiş.', 'Slow-steeped coffee over ice with a smooth finish.'),
      t('Kahve, su, buz.', 'Coffee, water, ice.'), { diets: ['vegan','glutenFree','sugarFree'], allergensReviewed: true }),
    item('matcha','soguklar',t('Buzlu Matcha Latte','Iced Matcha Latte'),175,
      t('Matcha ve soğuk süt, buz üzerinde kat kat.', 'Whisked matcha and cold milk layered over ice.'),
      t('Matcha, inek sütü, su, buz.', 'Matcha, cow’s milk, water, ice.'), { badges: ['new'], allergens: ['milk'], allergensReviewed: true }),
    item('croissant','firin',t('Tereyağlı Kruvasan','Butter Croissant'),120,
      t('Dışı çıtır, içi kat kat. Fırından tereyağı kokusuyla çıkar.', 'Crisp on the outside, buttery and flaky within.'),
      t('Buğday unu, tereyağı, süt, su, yumurta, şeker, maya, tuz.', 'Wheat flour, butter, milk, water, egg, sugar, yeast, salt.'),
      { allergens: ['gluten','milk','eggs'], allergensReviewed: true }),
    item('cheesecake','firin',t('San Sebastian','Basque Cheesecake'),210,
      t('Karamelize yüzeyi ve yumuşak peynir dolgusuyla bir dilim.', 'A slice of creamy cheesecake with a caramelised top.'),
      t('Krem peynir, krema, yumurta, şeker, buğday unu.', 'Cream cheese, cream, eggs, sugar, wheat flour.'),
      { allergens: ['gluten','milk','eggs'], allergensReviewed: true, oldPrice: 235 }),
    item('tea','caylar',t('Demleme Çay','Turkish Tea'),55,
      t('İnce belli bardakta taze demlenmiş siyah çay.', 'Freshly brewed black tea in a traditional tulip glass.'),
      t('Siyah çay, su.', 'Black tea, water.'), { diets: ['vegan','glutenFree','sugarFree'], allergensReviewed: true }),
  ],
}
