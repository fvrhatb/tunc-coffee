import { z } from 'zod'
import { allergens, badges, diets, type MenuState, type Product, type PriceRow } from '../shared/model'

export class HttpError extends Error {
  constructor(public status: number, message: string) { super(message) }
}

const id = z.string().regex(/^[a-zA-Z0-9_-]{1,80}$/)
const text = (max: number) => z.string().max(max)
const localized = (max: number) => z.strictObject({tr:text(max), en:text(max)})
const name = localized(160).refine(v => v.tr.trim().length > 0, 'Türkçe ad gerekli')
const money = z.number().min(0).max(99999999.99).refine(n => Math.round(n * 100) / 100 === n, 'Kuruş hassasiyeti geçersiz')
const imagePath = text(300).refine(value => !value || /^\/(?:[\w-]+\/)*[\w-]+\.(?:webp|png|jpe?g)$/i.test(value), 'Görsel yolu geçersiz')
const webLink = text(2048).refine(value => {
  if (!value) return true
  try { const url = new URL(value); return url.protocol === 'https:' && !url.username && !url.password }
  catch { return false }
}, 'HTTPS bağlantısı girin')
const time = z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/)
const day = z.iso.date().refine(v => v >= '1000-01-01', 'Geçerli bir tarih girin')
const unique = (values: string[]) => new Set(values).size === values.length
function selection<T extends string>(keys: T[]) {
  return z.array(z.enum(keys as [T,...T[]])).max(keys.length).refine(unique)
}
const priceRow = z.strictObject({name, price:money})
const settings = z.strictObject({
  name: text(100).min(1), logo:imagePath, accent:z.string().regex(/^#[\da-f]{6}$/i),
  theme:z.enum(['light','dark']), defaultLang:z.enum(['tr','en']), announcement:localized(300),
  announcements:z.array(z.strictObject({tr:text(300), en:text(300), image:imagePath.optional()})).max(10).optional(),
  rewardRules:text(600).optional(),
  bundlePromotions:z.array(z.strictObject({id,triggerId:id,rewardId:id,percent:z.number().min(0.01).max(100),enabled:z.boolean()}).refine(p=>p.triggerId!==p.rewardId,'Farklı ürünler seçin')).max(100).optional(),
  opens:time, closes:time, wifiName:text(64), wifiPassword:text(128),
  mapsUrl:webLink, instagramUrl:webLink, controller:text(256), contact:text(512), priceDate:day,
})
const product = z.strictObject({
  id, categoryId:id, name, description:localized(3000), ingredients:localized(5000),
  image:imagePath, price:money, oldPrice:money.nullable(), calories:z.int().min(0).max(99999).nullable(),
  minutes:z.int().min(0).max(9999).nullable(), allergens:selection(Object.keys(allergens) as (keyof typeof allergens)[]),
  allergensReviewed:z.boolean(), diets:selection(Object.keys(diets) as (keyof typeof diets)[]),
  badges:selection(Object.keys(badges) as (keyof typeof badges)[]), alcohol:z.boolean(), pork:z.boolean(),
  soldOut:z.boolean(), hidden:z.boolean(), sizes:z.array(priceRow).max(64), options:z.array(priceRow).max(64),
}).refine(v => v.oldPrice === null || v.oldPrice > v.price, 'Eski fiyat güncel fiyattan yüksek olmalı')
const shape = z.strictObject({
  revision:z.int().min(0).max(Number.MAX_SAFE_INTEGER-1), settings,
  categories:z.array(z.strictObject({id,name})).max(200), products:z.array(product).max(2000),
})
export function validateMenu(input: unknown): MenuState {
  const parsed = shape.safeParse(input)
  if (!parsed.success) {
    const issue = parsed.error.issues[0]
    throw new HttpError(422, 'Geçersiz menü alanı: '+ issue.path.join('.') + ' (' + issue.message + ')')
  }
  const menu = parsed.data
  const categories = new Set(menu.categories.map(c => c.id))
  if (categories.size !== menu.categories.length || !unique(menu.products.map(p => p.id)))
    throw new HttpError(422, 'Kategori ve ürün kimlikleri benzersiz olmalı.')
  if (menu.products.some(p => !categories.has(p.categoryId)))
    throw new HttpError(422, 'Ürünün bağlı olduğu kategori bulunamadı.')
  return menu
}
export function istanbulDay(date = new Date()): string {
  return new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Istanbul',year:'numeric',month:'2-digit',day:'2-digit'}).format(date)
}
function priceList(rows: PriceRow[]) {
  return rows.map(row => JSON.stringify([row.name.tr,row.price])).sort()
}
function prices(p: Product) {
  return JSON.stringify([p.price,p.oldPrice,priceList(p.sizes),priceList(p.options)])
}
export function nextMenu(previous: MenuState, incoming: MenuState, today = istanbulDay()): MenuState {
  if (incoming.revision !== previous.revision) throw new HttpError(409,'Menü başka bir cihazda değişti. Yenileyip tekrar deneyin.')
  const old = new Map(previous.products.map(p => [p.id,prices(p)]))
  const priceChanged = incoming.products.length !== old.size || incoming.products.some(p => prices(p) !== old.get(p.id))
  const manualDate = incoming.settings.priceDate !== previous.settings.priceDate
  const priceDate = priceChanged && !manualDate ? today : incoming.settings.priceDate
  return {...incoming,revision:previous.revision+1,settings:{...incoming.settings,priceDate}}
}
export const publicMenu = (state: MenuState): MenuState => ({...state, products:state.products.filter(p => !p.hidden)})
