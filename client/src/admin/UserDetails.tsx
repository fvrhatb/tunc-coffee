import { useEffect, useState } from 'react'
import { Coffee, Gift, Heart, History } from 'lucide-react'
import { errorMessage, request } from './api'
import { ErrorNotice, Modal } from './ui'

type Details = {
  name:string; email:string; role:'user'|'admin'; stamps:number; earned:number; redeemed:number; available:number
  activity:{id:number;kind:'stamp'|'reward_redeemed';receipt_ref:string;created_at:string}[]
  favorites:{id:string;name:string}[]
}
const date = (value:string) => {
  const parsed = new Date(value.replace(' ','T')+'Z')
  return Number.isNaN(parsed.getTime()) ? value : parsed.toLocaleString('tr-TR',{timeZone:'Europe/Istanbul',dateStyle:'medium',timeStyle:'short'})
}

export default function UserDetails({id, name, close}:{id:number;name:string;close:()=>void}) {
  const [data,setData]=useState<Details|null>(null), [error,setError]=useState(''), [retry,setRetry]=useState(0)
  useEffect(()=>{let active=true;setData(null);setError('');void request<Details>(`/api/admin/users/${id}/details`).then(value=>{if(active)setData(value)}).catch(e=>{if(active)setError(errorMessage(e))});return ()=>{active=false}},[id,retry])
  return <Modal title="Kullanıcı detayı" subtitle={`${name} için sadakat ve favori bilgileri`} onClose={close}>
    {!data && !error && <p role="status">Kullanıcı bilgileri yükleniyor…</p>}
    {error && <><ErrorNotice message={error}/><button type="button" className="adm-secondary" onClick={()=>setRetry(n=>n+1)}>Tekrar dene</button></>}
    {data && <div className="user-detail"><div className="user-detail-person"><div><span>MÜŞTERİ PROFİLİ</span><h3>{data.name}</h3><p>{data.email}</p></div><b>{data.role==='admin'?'Yönetici':'Kullanıcı'}</b></div>
      <div className="loyalty-member-card"><span>TUNÇ COFFEE · KAHVE KARTI</span><strong>{data.name}</strong><div className="loyalty-stamps" aria-label={`${data.stamps} / 5 damga`}>{Array.from({length:5},(_,i)=><span key={i} className={i<data.stamps?'filled':''}><Coffee size={20} aria-hidden="true"/></span>)}</div><div><b>{data.stamps} / 5 damga</b><small>{data.available>0?`${data.available} ikram hakkı hazır`:`İkrama ${Math.max(0,5-data.stamps)} damga kaldı`}</small></div></div>
      <div className="user-detail-stats"><div><span>KULLANILABİLİR</span><strong>{data.available}</strong><small>ikram hakkı</small></div><div><span>KAZANILAN</span><strong>{data.earned}</strong><small>toplam ikram</small></div><div><span>KULLANILAN</span><strong>{data.redeemed}</strong><small>toplam ikram</small></div></div>
      <section className="user-detail-section"><h4><History size={18}/> Son işlemler</h4><p>Son 10 sadakat işlemi</p>{data.activity.length ? <ul className="user-detail-activity">{data.activity.map(item=><li key={item.id}><span className="user-detail-icon">{item.kind==='stamp'?<Coffee size={17}/>:<Gift size={17}/>}</span><div><strong>{item.kind==='stamp'?'Damga eklendi':'İkram kullanıldı'}</strong><small>{date(item.created_at)} · Fiş {item.receipt_ref}</small></div></li>)}</ul> : <div className="user-detail-empty">Henüz sadakat işlemi yok.</div>}</section>
      <section className="user-detail-section"><h4><Heart size={18}/> Favori ürünler</h4><p>Müşterinin işaretlediği ürünlerdir; sipariş geçmişi değildir.</p>{data.favorites.length ? <ul className="user-detail-favorites">{data.favorites.map(item=><li key={item.id}>{item.name}</li>)}</ul> : <div className="user-detail-empty">Henüz favori ürün seçmemiş.</div>}</section>
    </div>}
  </Modal>
}
