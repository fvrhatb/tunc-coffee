import mysql, {type PoolConnection, type RowDataPacket} from 'mysql2/promise'
import {readFileSync} from 'node:fs'
import type {MenuState, Settings, Product} from '../shared/model'
import {HttpError, nextMenu} from './catalog'

export function required(key: string): string {
  const value = process.env[key]
  if (!value) throw new Error(key+' ortam değişkeni gerekli.')
  return value
}
export function openPool() {
  const port = Number(process.env.DB_PORT || 3306)
  if (!Number.isInteger(port) || port <= 0 || port > 65535) throw new Error('DB_PORT geçersiz.')
  const caPath = process.env.DB_SSL_CA
  const sslMode = process.env.DB_SSL_MODE || ''
  if (sslMode && sslMode !== 'unverified') throw new Error('DB_SSL_MODE geçersiz.')
  if (caPath && sslMode) throw new Error('DB_SSL_CA ve DB_SSL_MODE birlikte kullanılamaz.')
  const ssl = caPath ? {ca: readFileSync(caPath, 'utf8'), rejectUnauthorized: true} : sslMode === 'unverified' ? {rejectUnauthorized: false} : undefined
  return mysql.createPool({
    host:process.env.DB_HOST || 'localhost', port, database:required('DB_NAME'), user:required('DB_USER'),
    password:required('DB_PASSWORD'), charset:'utf8mb4', dateStrings:true, decimalNumbers:true,
    connectionLimit:4, queueLimit:64, timezone:'Z', multipleStatements:false, ssl,
  })
}
export type Db = ReturnType<typeof openPool>
export async function transaction<T>(db: Db, work: (conn: PoolConnection) => Promise<T>): Promise<T> {
  const conn = await db.getConnection()
  try {
    await conn.beginTransaction()
    const value = await work(conn)
    await conn.commit()
    return value
  } catch (error) {
    await conn.rollback()
    throw error
  } finally { conn.release() }
}
// mysql2 returns native JSON from MySQL and JSON text from MariaDB.
function jsonField<T>(value: unknown): T {
  return typeof value === 'string' ? JSON.parse(value) : value as T
}
export async function readMenu(conn: PoolConnection, writeLock = false): Promise<MenuState> {
  const [headers] = await conn.query<RowDataPacket[]>('SELECT * FROM menu_settings WHERE singleton_id = 1 '+
    (writeLock ? 'FOR UPDATE' : 'LOCK IN SHARE MODE'))
  const header = headers[0]
  if (!header) throw new HttpError(503, 'Menü henüz kurulmadı.')
  const [categories] = await conn.query<RowDataPacket[]>('SELECT * FROM menu_categories ORDER BY sort_order')
  const [products] = await conn.query<RowDataPacket[]>('SELECT * FROM menu_products ORDER BY sort_order')
  return {
    revision: Number(header.revision), settings:{...jsonField<Settings>(header.settings_json), priceDate:header.price_effective_date},
    categories:categories.map(row => ({id:row.id, name:jsonField(row.names_json)})),
    products:products.map(row => ({
      ...jsonField<Product>(row.details_json), id:row.id, categoryId:row.category_id,
      price:row.price_tl, oldPrice:row.old_price_tl, soldOut:!!row.sold_out, hidden:!!row.hidden,
      calories:row.calories_kcal, ingredients:jsonField(row.ingredients_json), allergens:jsonField(row.allergens_json),
      sizes:jsonField(row.sizes_json), options:jsonField(row.options_json),
    })),
  }
}
async function insertRows(conn: PoolConnection, prefix: string, rows: (string|number|boolean|null)[][]) {
  for (let i = 0; i < rows.length; i += 50) {
    const batch = rows.slice(i,i+50)
    const placeholders = batch.map(row => '(' + row.map(() => '?').join(',') + ')').join(',')
    await conn.execute(prefix + ' VALUES ' + placeholders, batch.flat())
  }
}
export async function writeCatalog(conn: PoolConnection, state: MenuState) {
  const {priceDate,...settings} = state.settings
  await conn.execute('UPDATE menu_settings SET revision=?, price_effective_date=?, settings_json=? WHERE singleton_id=1',
    [state.revision,priceDate,JSON.stringify(settings)])
  // Keep the complete revision atomic, including category moves and display order.
  await conn.query('DELETE FROM menu_products')
  await conn.query('DELETE FROM menu_categories')
  await insertRows(conn,'INSERT INTO menu_categories (id,sort_order,names_json)',
    state.categories.map((category,index) => [category.id,index,JSON.stringify(category.name)]))
  const columns = 'id,category_id,sort_order,price_tl,old_price_tl,sold_out,hidden,calories_kcal,ingredients_json,allergens_json,sizes_json,options_json,details_json'
  const rows = state.products.map((p,index) => {
    const {id,categoryId,price,oldPrice,soldOut,hidden,calories,ingredients,allergens,sizes,options,...details} = p
    return [id,categoryId,index,price,oldPrice,soldOut,hidden,calories,...[ingredients,allergens,sizes,options,details].map(v => JSON.stringify(v))]
  })
  await insertRows(conn,'INSERT INTO menu_products ('+columns+')',rows)
}
export async function saveMenu(db: Db, attempted: MenuState): Promise<MenuState> {
  return transaction(db,async conn => {
    const next = nextMenu(await readMenu(conn,true),attempted)
    await writeCatalog(conn,next)
    return next
  })
}
