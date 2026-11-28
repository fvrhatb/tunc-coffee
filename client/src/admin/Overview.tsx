import { AlertCircle, ArrowRight, BookOpen, CircleCheck, Coffee, ImageOff, QrCode, Sparkles } from 'lucide-react'
import type { MenuState, Product } from '../../../shared/model'

export default function Overview({menu,openProducts,openOutput,editProduct}:{menu:MenuState;openProducts:()=>void;openOutput:()=>void;editProduct:(p:Product)=>void}) {
 const published=menu.products.filter(p=>!p.hidden)
 const sold=published.filter(p=>p.soldOut)
 const incomplete=published.filter(p=>!p.allergensReviewed || !p.ingredients.tr.trim())
 const missingPhoto=published.filter(p=>!p.image)
 const attention=Array.from(new Map([...sold,...missingPhoto].map(p=>[p.id,p])).values())
 return <section className="overview">
  <div className="overview-heading"><div><p className="overview-kicker">TUNÇ COFFEE YÖNETİM</p><h1>Bugün nasıl gidiyor?</h1><p>Menünü güncel tutmak için ihtiyacın olan her şey burada.</p></div>
   <a className="overview-view" href="/" target="_blank" rel="noreferrer">Menüyü görüntüle <ArrowRight size={16}/></a></div>
  <div className="overview-stats">
   <button onClick={openProducts}><span className="overview-stat-icon"><BookOpen size={20}/></span><span className="overview-stat-label">Yayındaki ürünler</span><strong>{published.length}</strong><small>{menu.products.length} üründen</small></button>
   <button onClick={openProducts}><span className="overview-stat-icon rose"><Coffee size={20}/></span><span className="overview-stat-label">Tükenen ürünler</span><strong>{sold.length}</strong><small>{sold.length ? 'Güncellemeyi kontrol et' : 'Tüm ürünler mevcut'}</small></button>
   <button onClick={openProducts}><span className="overview-stat-icon amber"><AlertCircle size={20}/></span><span className="overview-stat-label">Eksik ürün bilgisi</span><strong>{incomplete.length}</strong><small>İçerik veya alerjen</small></button>
   <button onClick={openOutput}><span className="overview-stat-icon plum"><QrCode size={20}/></span><span className="overview-stat-label">Fiyat geçerlilik tarihi</span><strong className="overview-date">{menu.settings.priceDate.split('-').reverse().join('.')}</strong><small>QR ve baskı merkezi</small></button>
  </div>
  <div className="overview-columns">
   <section className="overview-panel"><div className="overview-panel-heading"><div><h2>İlgilenilmesi gerekenler</h2><p>Stok ve görsel durumunu takip et.</p></div><button onClick={openProducts}>Tüm ürünler <ArrowRight size={15}/></button></div>
    {attention.length ? <ul className="overview-attention">{attention.slice(0,6).map(p=><li key={p.id}>
     <span className="overview-attention-icon">{p.soldOut ? <Coffee size={18}/> : <ImageOff size={18}/>}</span>
     <span><strong>{p.name.tr}</strong><small>{[p.soldOut && 'Tükendi',!p.image && 'Görsel eksik'].filter(Boolean).join(' · ')}</small></span>
     <button onClick={()=>editProduct(p)} aria-label={p.name.tr+' ürününü düzenle'}><ArrowRight size={17}/></button>
    </li>)}</ul> : <div className="overview-empty"><CircleCheck size={24}/><strong>Stok ve görseller hazır</strong><span>Tükenmiş veya görseli eksik ürün yok.</span></div>}
   </section>
   <aside className="overview-side"><div className="overview-quick"><span className="overview-stat-icon"><Sparkles size={19}/></span><h2>Hızlı işlemler</h2><button onClick={openProducts}><BookOpen size={18}/> Ürünleri yönet <ArrowRight size={16}/></button><button onClick={openOutput}><QrCode size={18}/> QR ve fiyat listesi <ArrowRight size={16}/></button></div>
    <div className="overview-note"><strong>Basılı fiyat listesi</strong><p>Fiyatları değiştirdiğinde girişteki ve masalardaki listeleri güncellemeyi unutma.</p><button onClick={openOutput}>Baskı merkezine git <ArrowRight size={15}/></button></div>
   </aside>
  </div>
 </section>
}
