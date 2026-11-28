import type { MenuState } from '../../../shared/model'

export function printSections(menu: MenuState) {
  return menu.categories.map(category => ({
    category,
    products: menu.products.filter(product => !product.hidden && product.categoryId === category.id),
  })).filter(section => section.products.length > 0)
}

export function exportCatalog({ revision, settings, categories, products }: MenuState) {
  return { revision, cafe: settings.name, priceDate: settings.priceDate, currency: 'TRY', categories, products }
}

function csvCell(value: string | number | null) {
  const text = String(value ?? '')
  const safe = typeof value === 'string' && /^\s*[=+@-]|^[\t\r\n]/.test(text) ? "'" + text : text
  return '"' + safe.replaceAll('"', '""') + '"'
}

export function priceCsv(menu: MenuState) {
  const rows: (string | number | null)[][] = [[
    'Kategori', 'Ürün ID', 'Ürün', 'İngilizce ad', 'Satır türü', 'Porsiyon veya seçenek', 'TL', 'Önceki TL',
    'Uygulama tarihi', 'Yayın durumu', 'Bulunabilirlik',
  ]]
  for (const product of menu.products) {
    const prefix = [menu.categories.find(c => c.id === product.categoryId)?.name.tr ?? '', product.id, product.name.tr, product.name.en]
    const suffix = [menu.settings.priceDate, product.hidden ? 'Gizli' : 'Yayında', product.soldOut ? 'Tükendi' : 'Mevcut']
    rows.push([...prefix, 'Ürün', '', product.price, product.oldPrice, ...suffix])
    for (const size of product.sizes) rows.push([...prefix, 'Porsiyon', size.name.tr, size.price, null, ...suffix])
    for (const option of product.options) rows.push([...prefix, 'İlave', option.name.tr, option.price, null, ...suffix])
  }
  return '\uFEFF' + rows.map(row => row.map(csvCell).join(';')).join('\r\n')
}
