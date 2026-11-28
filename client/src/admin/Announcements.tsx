import { useEffect, useState } from 'react'
import { errorMessage, json, request } from './api'
import { ErrorNotice } from './ui'
type Announcement={id:number;title:{tr:string;en:string};body:{tr:string;en:string};promotionId:number|null;enabled:boolean}
type Promotion={id:number;name:string}
export default function Announcements() {
 const [items,setItems]=useState<Announcement[]>([]),[promotions,setPromotions]=useState<Promotion[]>([])
 const [loading,setLoading]=useState(true),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('')
 const [title,setTitle]=useState(''),[titleEn,setTitleEn]=useState(''),[body,setBody]=useState(''),[bodyEn,setBodyEn]=useState(''),[promotion,setPromotion]=useState('')
 const [removing,setRemoving]=useState<number|null>(null)
 const load=async()=>{try{const [announcements,discounts]=await Promise.all([request<Announcement[]>('/api/admin/announcements'),request<Promotion[]>('/api/admin/promotions')]);setItems(announcements);setPromotions(discounts);setError('')}catch(e){setError(errorMessage(e))}finally{setLoading(false)}}
 useEffect(()=>{void load()},[])
 return <section><div className="adm-section-heading"><div><span className="adm-section-kicker">MİSAFİR DENEYİMİ</span><h2>Duyurular</h2><p>Misafirlerin menüyü açtığında göreceği duyuruları yönet.</p></div></div>
  <div className="overview-columns"><form className="overview-panel adm-form" onSubmit={async e=>{
   e.preventDefault();if(busy)return
   setBusy(true);setError('');setNotice('')
   try{await request('/api/admin/announcements',json('POST',{title:{tr:title,en:titleEn},body:{tr:body,en:bodyEn},promotionId:promotion?Number(promotion):null}));setTitle('');setTitleEn('');setBody('');setBodyEn('');setPromotion('');await load();setNotice('Duyuru yayınlandı.')}
   catch(err){setError(errorMessage(err))}finally{setBusy(false)}
  }}>
   <h3>Yeni duyuru</h3>
   <label>Başlık<input required maxLength={140} value={title} onChange={e=>setTitle(e.target.value)} placeholder="Örn. Günün sürprizi"/></label>
   <label>Açıklama<textarea maxLength={600} rows={3} value={body} onChange={e=>setBody(e.target.value)}/></label>
   <label>İngilizce başlık <small>İsteğe bağlı</small><input maxLength={140} value={titleEn} onChange={e=>setTitleEn(e.target.value)}/></label>
   <label>İngilizce açıklama <small>İsteğe bağlı</small><textarea maxLength={600} rows={3} value={bodyEn} onChange={e=>setBodyEn(e.target.value)}/></label>
   <label>İndirime bağla <small>İsteğe bağlı</small><select value={promotion} onChange={e=>setPromotion(e.target.value)}><option value="">Bağımsız duyuru</option>{promotions.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
   <small>İndirime bağlı duyuru yalnızca indirim geçerliyken gösterilir. İngilizce boş bırakılırsa Türkçe metin kullanılır.</small>
   <ErrorNotice message={error}/>{notice && <p role="status">{notice}</p>}
   <button className="adm-primary" disabled={busy}>Duyuruyu yayınla</button>
  </form><section className="overview-panel"><h3>Yayınlanan duyurular</h3>
   {loading?<p role="status">Yükleniyor…</p>:items.length===0?<p>Henüz duyuru yok.</p>:<ul className="adm-list">{items.map(item=><li key={item.id} className="adm-product"><div><strong>{item.title.tr}</strong><p>{item.body.tr}</p><small>{item.promotionId ? 'İndirime bağlı · ' : ''}{item.enabled?'Yayında':'Kapalı'}</small></div>
    <div className="adm-heading-actions"><button className="adm-secondary" disabled={busy} onClick={async()=>{setBusy(true);try{await request('/api/admin/announcements/'+item.id,json('PATCH',{enabled:!item.enabled}));await load()}catch(e){setError(errorMessage(e))}finally{setBusy(false)}}}>{item.enabled?'Kapat':'Yayınla'}</button>
    {removing===item.id ? <><button className="adm-danger" disabled={busy} onClick={async()=>{setBusy(true);try{await request('/api/admin/announcements/'+item.id,{method:'DELETE'});setRemoving(null);await load()}catch(e){setError(errorMessage(e))}finally{setBusy(false)}}}>Silmeyi onayla</button><button className="adm-secondary" onClick={()=>setRemoving(null)}>Vazgeç</button></> : <button className="adm-secondary" onClick={()=>setRemoving(item.id)}>Sil</button>}</div></li>)}</ul>}
  </section></div></section>
}
