import { useState } from 'react'
import { Plus, X } from 'lucide-react'
import { allergens, badges, diets, type MenuState, type PriceRow, type Product } from '../../../shared/model'
import { ErrorNotice, FileField, LocalFields, Modal } from './ui'

const blankText = () => ({ tr: '', en: '' })

export function blankProduct(categoryId: string): Product {
  return { id: crypto.randomUUID(), categoryId, name: blankText(), description: blankText(), ingredients: blankText(), image: '',
    price: 0, oldPrice: null, calories: null, minutes: null, allergens: [], allergensReviewed: false,
    diets: [], badges: [], alcohol: false, pork: false, soldOut: false, hidden: false, sizes: [], options: [] }
}

function PriceRows({ title, value, change, extra = false }: { title: string; value: PriceRow[]; change: (v: PriceRow[]) => void; extra?: boolean }) {
  function edit(index: number, patch: Partial<PriceRow>) { change(value.map((row, i) => i === index ? { ...row, ...patch } : row)) }
  return <fieldset><legend>{title}</legend>{value.map((row, i) => <div className="adm-option" key={i}>
    <LocalFields label="Seçenek adı" value={row.name} change={name => edit(i, { name })} required/>
    <div className="adm-inline"><label>{extra ? 'Fiyat farkı' : 'Porsiyon fiyatı'} (TL)<input required type="number" min="0" step="0.01"
      value={Number.isFinite(row.price) ? row.price : ''} onChange={e => edit(i, { price: e.target.valueAsNumber })}/></label>
      <button type="button" className="adm-icon" aria-label={`${i + 1}. seçeneği kaldır`} onClick={() => change(value.filter((_, index) => index !== i))}><X size={18}/></button></div>
  </div>)}<button type="button" className="adm-secondary" onClick={() => change([...value, { name: blankText(), price: 0 }])}><Plus size={16}/> Seçenek ekle</button></fieldset>
}

function Checks<K extends string>({ title, list, selected, change }: { title: string; list: Record<K, readonly [string,string]>; selected: K[]; change: (keys: K[]) => void }) {
  return <fieldset><legend>{title}</legend><div className="adm-checks">{(Object.keys(list) as K[]).map(key =>
    <label key={key}><input type="checkbox" checked={selected.includes(key)}
      onChange={e => change(e.target.checked ? [...selected, key] : selected.filter(item => item !== key))}/>{list[key][0]}</label>)}
  </div></fieldset>
}

export default function ProductEditor({ product, categories, onClose, save, busy, error, isNew }: {
  product: Product; categories: MenuState['categories']; onClose: () => void; save: (p: Product) => void; busy: boolean; error: string; isNew: boolean
}) {
  const [p, setProduct] = useState(product)
  const [uploading, setUploading] = useState(false)
  const [localError, setLocalError] = useState('')
  const update = <K extends keyof Product>(key: K, value: Product[K]) => setProduct(current => {
    const confirmAgain = ['ingredients', 'allergens', 'options', 'sizes', 'alcohol', 'pork'].includes(key)
    return { ...current, [key]: value, ...(confirmAgain ? { allergensReviewed: false } : {}) }
  })
  const blocked = busy || uploading
  return <Modal title={isNew ? 'Ürün ekle' : 'Ürünü düzenle'} onClose={() => { if (!blocked) onClose() }}>
    <form className="adm-form" onSubmit={e => { e.preventDefault(); if (blocked) return
      if (p.oldPrice !== null && p.oldPrice <= p.price) { setLocalError('İndirim öncesi fiyat güncel fiyattan yüksek olmalı.'); return }
      setLocalError(''); save(p) }}>
      <fieldset disabled={busy} className="adm-flat">
        <LocalFields label="Ürün adı" required value={p.name} change={v => update('name', v)}/>
        <label>Kategori<select aria-label="Kategori" value={p.categoryId} required onChange={e => update('categoryId', e.target.value)}>{categories.map(c => <option key={c.id} value={c.id}>{c.name.tr}</option>)}</select></label>
        <div className="adm-pair"><label>Güncel fiyat (TL)<input type="number" required min="0" step="0.01" value={Number.isFinite(p.price) ? p.price : ''} onChange={e => update('price', e.target.valueAsNumber)}/></label>
          <label>İndirim öncesi fiyat (TL)<input type="number" min="0" step="0.01" value={p.oldPrice ?? ''} onChange={e => update('oldPrice', e.target.value ? e.target.valueAsNumber : null)}/></label></div>
        <FileField label="Ürün fotoğrafı" value={p.image} change={v => update('image', v)} busy={setUploading}/>
        <LocalFields multiline label="Açıklama" value={p.description} change={v => update('description', v)}/>
        <LocalFields multiline label="İçindekiler" value={p.ingredients} change={v => update('ingredients', v)}/>
        <div className="adm-pair"><label>Enerji (kcal / porsiyon)<input type="number" min="0" step="1" value={p.calories ?? ''} onChange={e => update('calories', e.target.value ? e.target.valueAsNumber : null)}/></label>
        <label>Hazırlama süresi (dk)<input type="number" min="0" step="1" value={p.minutes ?? ''} onChange={e => update('minutes', e.target.value ? e.target.valueAsNumber : null)}/></label></div>
        <Checks title="Alerjenler" list={allergens} selected={p.allergens} change={v => update('allergens', v)}/>
        <div className="adm-checks"><label><input type="checkbox" checked={p.alcohol} onChange={e => update('alcohol', e.target.checked)}/>Alkol içerir</label>
          <label><input type="checkbox" checked={p.pork} onChange={e => update('pork', e.target.checked)}/>Domuz kaynaklı bileşen içerir</label></div>
        <Checks title="Beslenme tercihleri" list={diets} selected={p.diets} change={v => update('diets', v)}/>
        <Checks title="Ürün rozetleri" list={badges} selected={p.badges} change={v => update('badges', v)}/>
        <PriceRows title="Porsiyonlar ve boyutlar" value={p.sizes} change={v => update('sizes', v)}/>
        <PriceRows title="Baristaya iletilebilecek ek seçenekler" value={p.options} change={v => update('options', v)} extra/>
        <label className="adm-check"><input type="checkbox" checked={p.allergensReviewed} onChange={e => update('allergensReviewed', e.target.checked)}/>Alerjen listesini reçeteye göre kontrol ettim.</label>
        <fieldset><legend>Görünürlük</legend><div className="adm-checks"><label><input type="checkbox" checked={p.soldOut} onChange={e => update('soldOut', e.target.checked)}/>Tükendi</label>
          <label><input type="checkbox" checked={p.hidden} onChange={e => update('hidden', e.target.checked)}/>Menüden gizle</label></div></fieldset>
      </fieldset>
      <div className="adm-sticky-actions"><ErrorNotice message={localError || error}/><div className="adm-actions"><button type="button" className="adm-secondary" onClick={onClose} disabled={blocked}>Vazgeç</button>
        <button className="adm-primary" disabled={blocked}>{uploading ? 'Görsel yükleniyor…' : busy ? 'Kaydediliyor…' : 'Ürünü kaydet'}</button></div></div>
    </form>
  </Modal>
}
