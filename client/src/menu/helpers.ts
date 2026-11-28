import type { allergens, Category, diets, Lang, Localized, Product, Settings } from '../../../shared/model'

export type Allergen = keyof typeof allergens
export type Diet = keyof typeof diets
export type Filters = { category: string; query: string; diets: Diet[]; allergens: Allergen[] }
export const emptyFilters: Filters = { category: '', query: '', diets: [], allergens: [] }
export const local = (value: Localized, lang: Lang) => value[lang]?.trim() || value.tr || value.en
export const locale = (lang: Lang) => lang === 'tr' ? 'tr-TR' : 'en-GB'
export function money(value: number, lang: Lang) {
  return value.toLocaleString(locale(lang), { maximumFractionDigits: 2 }) + ' TL'
}
export function formatDate(date: string, lang: Lang) {
  const [year, month, day] = date.split('-')
  return lang === 'tr' ? [day, month, year].join('.') : [day, month, year].join('/')
}
function normalize(text: string) {
  return text.toLocaleLowerCase('tr-TR').replaceAll('ı', 'i').normalize('NFD').replace(/\p{M}/gu, '')
}
export function inMenuOrder(products: Product[], categories: Category[]) {
  const positions = new Map(categories.map((category, index) => [category.id, index]))
  const position = (product: Product) => positions.get(product.categoryId) ?? categories.length
  return [...products].sort((left, right) => position(left) - position(right))
}
export function findProducts(products: Product[], lang: Lang, f: Filters) {
  const query = normalize(f.query.trim())
  return products.filter(p => !p.hidden && (!f.category || p.categoryId === f.category)
    && f.diets.every(diet => p.diets.includes(diet))
    && (!f.allergens.length || (p.allergensReviewed && f.allergens.every(a => !p.allergens.includes(a))))
    && (!query || normalize(local(p.name, lang) + ' ' + local(p.description, lang)).includes(query)))
}

const clock = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Istanbul', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
export function isOpen(opens: string, closes: string, date: Date) {
  const time = clock.format(date)
  if (opens === closes) return true
  return opens < closes ? time >= opens && time < closes : time >= opens || time < closes
}
function luminance(rgb: number[]) {
  const [r,g,b] = rgb.map(x => (x / 255 <= .04045 ? x / 255 / 12.92 : ((x / 255 + .055) / 1.055) ** 2.4))
  return .2126 * r + .7152 * g + .0722 * b
}
export function readableAccent(accent: string, theme: Settings['theme']) {
  const dark = theme === 'dark'
  const valid = /^#[a-f0-9]{6}$/i.test(accent) ? accent : '#a8223e'
  let rgb = [1,3,5].map(i => parseInt(valid.slice(i,i+2), 16))
  const bg = dark ? .032 : .79
  const contrast = () => (Math.max(bg,luminance(rgb)) + .05) / (Math.min(bg,luminance(rgb)) + .05)
  while (contrast() < 4.6) rgb = rgb.map(c => dark ? Math.ceil(c + (255-c) * .12) : Math.floor(c * .88))
  return '#' + rgb.map(x => x.toString(16).padStart(2, '0')).join('')
}

export function categoryScrollLeft(current: number, viewport: number, tabLeft: number, tabWidth: number) {
  if (tabLeft >= current && tabLeft + tabWidth <= current + viewport) return current
  return Math.max(0, tabLeft + (tabWidth - viewport) / 2)
}
