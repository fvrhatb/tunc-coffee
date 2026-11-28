export type Lang = 'tr' | 'en'
export type Localized = Record<Lang, string>
export type HeroAnnouncement = Localized & { image?: string }
export type BundlePromotion = {id:string; triggerId:string; rewardId:string; percent:number; enabled:boolean}
export const allergens = {
  gluten: ['Gluten içeren tahıllar', 'Cereals containing gluten'],
  crustaceans: ['Kabuklular', 'Crustaceans'], eggs: ['Yumurta', 'Eggs'],
  fish: ['Balık', 'Fish'], peanuts: ['Yer fıstığı', 'Peanuts'], soy: ['Soya', 'Soy'],
  milk: ['Süt', 'Milk'], nuts: ['Sert kabuklu meyveler', 'Tree nuts'],
  celery: ['Kereviz', 'Celery'], mustard: ['Hardal', 'Mustard'], sesame: ['Susam', 'Sesame'],
  sulphites: ['Kükürt dioksit ve sülfitler', 'Sulphur dioxide and sulphites'],
  lupin: ['Acı bakla', 'Lupin'], molluscs: ['Yumuşakçalar', 'Molluscs'],
} as const
export const diets = { vegan: ['Vegan','Vegan'], glutenFree: ['Glutensiz','Gluten-free'],
  sugarFree: ['Şekersiz','Sugar-free'], altMilk: ['Süt alternatifli','Milk alternatives'] } as const
export const badges = { chef: ['Şefin seçimi', "Chef’s pick"], new: ['Yeni','New'], seasonal: ['Mevsimlik','Seasonal'] } as const
export interface Settings {
  name: string
  logo: string
  accent: string
  theme: 'light' | 'dark'
  defaultLang: Lang
  announcement: Localized
  announcements?: HeroAnnouncement[]
  rewardRules?: string
  bundlePromotions?: BundlePromotion[]
  opens: string
  closes: string
  wifiName: string
  wifiPassword: string
  mapsUrl: string
  instagramUrl: string
  controller: string
  contact: string
  priceDate: string
}
export interface Category { id: string; name: Localized }
export interface PriceRow { name: Localized; price: number }
export interface Product {
  id: string
  categoryId: string
  name: Localized
  description: Localized
  ingredients: Localized
  image: string
  price: number
  oldPrice: number | null
  calories: number | null
  minutes: number | null
  allergens: (keyof typeof allergens)[]
  allergensReviewed: boolean
  diets: (keyof typeof diets)[]
  badges: (keyof typeof badges)[]
  alcohol: boolean
  pork: boolean
  soldOut: boolean
  hidden: boolean
  sizes: PriceRow[]
  options: PriceRow[]
}
// Array order is the display order. Money is expressed in TL, up to two decimals.
export interface MenuState { revision: number; settings: Settings; categories: Category[]; products: Product[] }
