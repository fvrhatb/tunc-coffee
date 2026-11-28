import { useState } from 'react'
import type { MenuState } from '../../../shared/model'
import { ErrorNotice, Modal } from './ui'

export default function BulkPrices({menu,busy,error,close,save,initialSelected=[]}:{menu:MenuState;busy:boolean;error:string;close:()=>void;save:(next:MenuState)=>void;initialSelected?:string[]}) {
 const [category,setCategory]=useState('')
 const [percent,setPercent]=useState('')
 const [rounding,setRounding]=useState('0.01')
 const [selected,setSelected]=useState<string[]>(initialSelected)
 const products=menu.products.filter(p=>!category || p.categoryId===category)
 const rate=Number(percent)
 const step=Number(rounding)
 const valid=percent.trim()!=='' && Number.isFinite(rate) && rate>=-99 && rate<=1000
 const preview=menu.products.filter(p=>selected.includes(p.id)).map(p=>({product:p,price:Math.round(Math.round((p.price*(1+rate/100))/step)*step*100)/100}))
 const invalid=preview.some(row=>row.price>99999999.99 || (row.product.oldPrice!==null && row.price>=row.product.oldPrice))
 function toggleAll() {
  const visible=new Set(products.map(p=>p.id))
  if(products.every(p=>selected.includes(p.id))) setSelected(selected.filter(id=>!visible.has(id)))
  else setSelected([...new Set([...selected,...visible])])
 }
 return <Modal title="Toplu fiyat güncelle" onClose={close}><div className="adm-form">
  <p>Ürünlerin ana fiyatlarını yüzdeyle değiştir. Porsiyon ve ek seçenek fiyatları ayrı düzenlenir.</p>
  <label>Kategori<select value={category} onChange={e=>setCategory(e.target.value)}><option value="">Tüm kategoriler</option>{menu.categories.map(c=><option key={c.id} value={c.id}>{c.name.tr}</option>)}</select></label>
  <div className="adm-pair"><label>Değişim yüzdesi<input type="number" value={percent} onChange={e=>setPercent(e.target.value)} min="-99" max="1000" step="0.01" placeholder="Örn. 10"/></label>
   <label>Yuvarlama<select value={rounding} onChange={e=>setRounding(e.target.value)}><option value="0.01">Kuruş</option><option value="1">1 TL</option><option value="5">5 TL</option></select></label></div>
  <label className="adm-check"><input type="checkbox" checked={products.length>0 && products.every(p=>selected.includes(p.id))} onChange={toggleAll}/> Bu kategorideki tüm ürünleri seç</label>
  <div className="bulk-list">{products.map(p=><label className="bulk-item" key={p.id}><input type="checkbox" checked={selected.includes(p.id)} onChange={e=>setSelected(e.target.checked?[...selected,p.id]:selected.filter(id=>id!==p.id))}/>
   <span>{p.name.tr}</span><span>{p.price.toLocaleString('tr-TR')} TL</span></label>)}</div>
  {valid && preview.length>0 && <div className="bulk-preview"><strong>Önizleme · {preview.length} ürün</strong>{preview.map(({product,price})=><div key={product.id}><span>{product.name.tr}</span><span>{product.price.toLocaleString('tr-TR')} → <strong>{price.toLocaleString('tr-TR')} TL</strong></span></div>)}</div>}
  {invalid && <p className="adm-error" role="alert">Yeni fiyat bir ürünün eski indirim fiyatına eşit veya yüksek ya da izin verilen sınırın üzerinde. Önce ilgili ürünün indirimini düzenle.</p>}
  <ErrorNotice message={error}/>
  <div className="adm-actions"><button className="adm-secondary" onClick={close} disabled={busy}>Vazgeç</button><button className="adm-primary" disabled={busy || !valid || !preview.length || invalid} onClick={()=>{
   const prices=new Map(preview.map(row=>[row.product.id,row.price]))
   save({...menu,products:menu.products.map(p=>prices.has(p.id)?{...p,price:prices.get(p.id)!}:p)})
  }}>{busy?'Kaydediliyor…':'Fiyatları güncelle'}</button></div>
 </div></Modal>
}
