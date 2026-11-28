import assert from 'node:assert/strict'
import test from 'node:test'
import * as menu from './helpers.ts'
const { findProducts, isOpen, readableAccent } = menu

const base = { id:'kahve', categoryId:'c', name:{tr:'Ilık Çikolata',en:'Warm chocolate'}, description:{tr:'Kakao',en:'Cocoa'}, diets:['vegan'], allergens:['soy'], allergensReviewed:true, hidden:false }
const filters = { category:'', query:'', diets:[], allergens:[] }

test('allergen exclusion omits products with unknown or matching allergen declarations', () => {
  const products = [base,{...base,id:'milk',allergens:['milk']},{...base,id:'unknown',allergensReviewed:false}]
  assert.deepEqual(findProducts(products,'tr',{...filters,allergens:['milk']}).map(p=>p.id), ['kahve'])
})
test('combines dietary and category filters with accent-insensitive Turkish search', () => {
  const products = [base,{...base,id:'hidden',hidden:true},{...base,id:'other',categoryId:'b'}]
  assert.deepEqual(findProducts(products,'tr',{...filters,category:'c',query:'ilik cikolata',diets:['vegan']}).map(p=>p.id), ['kahve'])
})
test('overnight cafe hours use Istanbul local time even on another device timezone', () => {
  assert.equal(isOpen('20:00','03:00',new Date('2026-01-02T22:00:00Z')), true)
  assert.equal(isOpen('20:00','03:00',new Date('2026-01-03T00:00:00Z')), false)
})
test('brand color is darkened or lightened to preserve contrast', () => {
  assert.notEqual(readableAccent('#ffffff','light'),'#ffffff')
  assert.notEqual(readableAccent('#000000','dark'),'#000000')
})
test('All follows current category order while preserving product order within each category', () => {
  const items = [{...base,id:'1',categoryId:'b'}, {...base,id:'2',categoryId:'a'}, {...base,id:'3',categoryId:'b'}]
  const changed = [{id:'a'}, {id:'b'}]
  assert.deepEqual(menu.inMenuOrder(items,changed).map(p=>p.id), ['2','1','3'])
  assert.deepEqual(items.map(p=>p.id), ['1','2','3'])
})
test('category positioning centers a clipped tab and leaves a fully visible tab in place', () => {
  assert.equal(menu.categoryScrollLeft(20, 280, 270, 90), 175)
  assert.equal(menu.categoryScrollLeft(145, 280, 185, 90), 145)
  assert.equal(menu.categoryScrollLeft(145, 280, 15, 90), 0)
})
