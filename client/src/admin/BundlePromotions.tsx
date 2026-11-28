import { useState } from 'react'
import type { MenuState } from '../../../shared/model'

export default function BundlePromotions({menu,busy,save}:{menu:MenuState;busy:boolean;save:(menu:MenuState)=>void}) {
 const [trigger,setTrigger]=useState(''),[reward,setReward]=useState(''),[percent,setPercent]=useState('30')
 const campaigns=menu.settings.bundlePromotions ?? []
 const persist=(next:typeof campaigns)=>save({...menu,settings:{...menu.settings,bundlePromotions:next}})
 const name=(id:string)=>menu.products.find(p=>p.id===id)?.name.tr || 'Silinmiş ürün'
 const options=menu.categories.map(category=><optgroup key={category.id} label={category.name.tr}>{menu.products.filter(p=>p.categoryId===category.id).map(product=><option value={product.id} key={product.id}>{product.name.tr}{product.hidden?' · Gizli':''}{product.soldOut?' · Tükendi':''}</option>)}</optgroup>)
 return <section className="bundle-admin"><div className="adm-section-heading"><div><span className="adm-section-kicker">BİRLİKTE ALIM</span><h2>Ürün kampanyaları</h2><p>Bir ürün alındığında başka bir ürün için indirim veya ikram sun.</p></div></div><div className="overview-columns">
  <form className="overview-panel adm-form" onSubmit={e=>{e.preventDefault();const value=Number(percent);if(busy || !trigger || !reward || trigger===reward || !Number.isFinite(value) || value<=0 || value>100)return;persist([...campaigns,{id:crypto.randomUUID(),triggerId:trigger,rewardId:reward,percent:value,enabled:true}]);setTrigger('');setReward('');setPercent('30')}}>
   <h3>Yeni ürün kampanyası</h3><label>Alınan ürün<select required value={trigger} onChange={e=>setTrigger(e.target.value)}><option value="">Ürün seç</option>{options}</select></label>
   <label>İndirimli veya ücretsiz ürün<select required value={reward} onChange={e=>setReward(e.target.value)}><option value="">Ürün seç</option>{options}</select></label>
   <label>İndirim oranı (%)<input required type="number" min="0.01" max="100" step="0.01" value={percent} onChange={e=>setPercent(e.target.value)}/></label>
   {trigger && reward && <p className="bundle-preview"><strong>{name(trigger)}</strong> alana <strong>{name(reward)}</strong> {Number(percent)===100?'ücretsiz':`%${percent} indirimli`}.</p>}
   {trigger && reward && trigger===reward && <p role="alert" className="adm-error">İki farklı ürün seçin.</p>}
   <small>Kampanya koşulludur; menüdeki normal fiyatlar değişmez. Barista koşulları ve indirimi kasada uygular.</small><button className="adm-primary" disabled={busy || !trigger || !reward || trigger===reward || campaigns.length>=100}>Kampanyayı kaydet</button>
  </form><section className="overview-panel"><h3>Ürün kampanyaları</h3>{campaigns.length===0?<p>Henüz ürün kampanyası yok.</p>:<ul className="adm-list">{campaigns.map(item=><li className="adm-product bundle-item" key={item.id}><div><strong>{name(item.triggerId)} alana {name(item.rewardId)}</strong><p>{item.percent===100?'Ücretsiz':`%${item.percent} indirimli`} · {item.enabled?'Yayında':'Kapalı'}</p></div><div className="adm-heading-actions"><button type="button" className="adm-secondary" disabled={busy} onClick={()=>persist(campaigns.map(p=>p.id===item.id?{...p,enabled:!p.enabled}:p))}>{item.enabled?'Kapat':'Yayınla'}</button><button type="button" className="adm-secondary" disabled={busy} onClick={()=>{if(window.confirm('Bu ürün kampanyası silinsin mi?'))persist(campaigns.filter(p=>p.id!==item.id))}}>Sil</button></div></li>)}</ul>}</section>
 </div></section>
}
