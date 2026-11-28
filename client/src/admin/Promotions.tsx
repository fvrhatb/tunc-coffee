import { useEffect, useState } from 'react'
import type { MenuState } from '../../../shared/model'
import { errorMessage, json, request } from './api'
import { ErrorNotice } from './ui'

type Promotion={id:number;name:string;productIds:string[];weekdays:number[];startTime:string;endTime:string;percent:number;enabled:boolean}
const days=['Paz','Pzt','Sal','Çar','Per','Cum','Cmt']
export default function Promotions({menu}:{menu:MenuState}) {
 const [items,setItems]=useState<Promotion[]>([])
 const [loading,setLoading]=useState(true),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('')
 const [name,setName]=useState(''),[products,setProducts]=useState<string[]>([]),[weekdays,setWeekdays]=useState<number[]>([1,2,3,4,5]),[start,setStart]=useState('14:00'),[end,setEnd]=useState('17:00'),[percent,setPercent]=useState('')
 const [removing,setRemoving]=useState<number|null>(null)
 const [announce,setAnnounce]=useState(false)
 const [category,setCategory]=useState('')
 const [search,setSearch]=useState('')
 const normalized=search.trim().toLocaleLowerCase('tr-TR')
 const groups=menu.categories.filter(c=>!category || c.id===category).map(c=>({
  category:c,
  products:menu.products.filter(p=>p.categoryId===c.id && (!normalized || `${p.name.tr} ${p.name.en}`.toLocaleLowerCase('tr-TR').includes(normalized)))
 })).filter(group=>group.products.length>0)
 const visibleIds=groups.flatMap(group=>group.products.map(p=>p.id))
 const allVisibleSelected=visibleIds.length>0 && visibleIds.every(id=>products.includes(id))
 function toggleVisible() {
  const visible=new Set(visibleIds)
  setProducts(current=>allVisibleSelected?current.filter(id=>!visible.has(id)):[...new Set([...current,...visibleIds])])
 }
 const load=async()=>{try{setItems(await request<Promotion[]>('/api/admin/promotions'));setError('')}catch(e){setError(errorMessage(e))}finally{setLoading(false)}}
 useEffect(()=>{void load()},[])
 return <section><div className="adm-section-heading"><div><span className="adm-section-kicker">MENÜ KAMPANYALARI</span><h2>Saatli indirimler</h2><p>İndirimler İstanbul saatine göre uygulanır.</p></div></div>
 <div className="overview-columns"><form className="overview-panel adm-form" onSubmit={async e=>{
  e.preventDefault();if(busy)return
  setBusy(true);setError('');setNotice('')
  try{await request('/api/admin/promotions',json('POST',{name,productIds:products,weekdays,startTime:start,endTime:end,percent:Number(percent),announce}));setName('');setProducts([]);setPercent('');setAnnounce(false);await load();setNotice('İndirim kaydedildi.')}
  catch(err){setError(errorMessage(err))}finally{setBusy(false)}
 }}>
  <h3>Yeni indirim</h3>
  <label>İndirim adı<input value={name} maxLength={100} required onChange={e=>setName(e.target.value)} placeholder="Örn. Öğleden sonra kahvesi"/></label>
  <label>İndirim yüzdesi<input type="number" required min="0.01" max="99.99" step="0.01" value={percent} onChange={e=>setPercent(e.target.value)}/></label>
  <div className="adm-pair"><label>Başlangıç<input type="time" required value={start} onChange={e=>setStart(e.target.value)}/></label><label>Bitiş<input type="time" required value={end} onChange={e=>setEnd(e.target.value)}/></label></div>
  <fieldset><legend>Günler</legend><div className="adm-checks">{days.map((day,i)=><label key={day}><input type="checkbox" checked={weekdays.includes(i)} onChange={e=>setWeekdays(e.target.checked?[...weekdays,i]:weekdays.filter(v=>v!==i))}/> {day}</label>)}</div></fieldset>
  <fieldset className="promotion-picker"><legend>Ürünler</legend>
   <div className="promotion-picker-filters">
    <div><label htmlFor="promotion-search">Ürün ara</label><input id="promotion-search" type="search" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Ürün adı ara"/></div>
    <div><label htmlFor="promotion-category">Kategori</label><select id="promotion-category" value={category} onChange={e=>setCategory(e.target.value)}><option value="">Tüm kategoriler</option>{menu.categories.map(c=><option key={c.id} value={c.id}>{c.name.tr}</option>)}</select></div>
   </div>
   <div className="promotion-picker-summary"><label className="adm-check"><input type="checkbox" checked={allVisibleSelected} disabled={!visibleIds.length} onChange={toggleVisible}/> Görünenleri seç</label><span aria-live="polite">{products.length} ürün seçili</span>{products.length>0 && <button type="button" className="adm-selection-clear" onClick={()=>setProducts([])}>Seçimi temizle</button>}</div>
   {groups.length ? <div className="promotion-groups">{groups.map(group=><section key={group.category.id} className="promotion-group" aria-label={group.category.name.tr}>
    <h4>{group.category.name.tr} <small>{group.products.length} ürün</small></h4>
    {group.products.map(p=><label className="promotion-product" key={p.id}><input type="checkbox" checked={products.includes(p.id)} onChange={e=>{const checked=e.target.checked;setProducts(current=>checked?[...current,p.id]:current.filter(v=>v!==p.id))}}/>
     {p.image && <img src={p.image} alt="" loading="lazy"/>}
     <span className="promotion-product-name"><strong>{p.name.tr}</strong>{p.hidden && <small>Gizli</small>}{p.soldOut && <small>Tükendi</small>}</span><span className="promotion-product-price">{p.price.toLocaleString('tr-TR')} TL</span>
    </label>)}
   </section>)}</div> : <p className="adm-empty">Bu seçimle eşleşen ürün bulunamadı.</p>}
  </fieldset>
  <small>İndirim ana ve boy fiyatlarına uygulanır. Ek seçenekler değişmez. Birden fazla indirim çakışırsa en yüksek oran uygulanır.</small>
  <label className="adm-check"><input type="checkbox" checked={announce} onChange={e=>setAnnounce(e.target.checked)}/> İndirimi giriş duyurusu olarak paylaş</label>
  {announce && <small>Duyuru yalnızca indirim saatlerinde gösterilir.</small>}
  <ErrorNotice message={error}/>{notice && <p role="status">{notice}</p>}
  <button className="adm-primary" disabled={busy || !weekdays.length || !products.length || start===end}>İndirimi kaydet</button>
 </form><section className="overview-panel"><h3>Tanımlı indirimler</h3>
  {loading?<p role="status">Yükleniyor…</p>:items.length===0?<p>Henüz indirim yok.</p>:<ul className="adm-list">{items.map(item=><li key={item.id} className="adm-product"><div><strong>{item.name}</strong><p>%{item.percent} · {item.startTime}–{item.endTime}</p><small>{item.weekdays.map(day=>days[day]).join(', ')} · {item.productIds.length} ürün</small></div>
  {removing===item.id ? <div><p>İndirim silinsin mi?</p><button className="adm-danger" disabled={busy} onClick={async()=>{setBusy(true);try{await request('/api/admin/promotions/'+item.id,{method:'DELETE'});setRemoving(null);await load()}catch(e){setError(errorMessage(e))}finally{setBusy(false)}}}>Sil</button> <button className="adm-secondary" onClick={()=>setRemoving(null)}>Vazgeç</button></div> : <button className="adm-secondary" onClick={()=>setRemoving(item.id)}>Kaldır</button>}</li>)}</ul>}
 </section></div></section>
}
