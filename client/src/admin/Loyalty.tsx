import { useEffect, useRef, useState } from 'react'
import { BrowserQRCodeReader, type IScannerControls } from '@zxing/browser'
import { Camera, Gift, Coffee, ScanLine, Sparkles, History, ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react'
import { errorMessage, json, request } from './api'
import { ErrorNotice, Modal } from './ui'

type Customer={name:string;stamps:number;rewardMode:boolean;availableRewards:number;earnedRewards:number;activity:{kind:string;createdAt:string}[];favorites:string[]}
const displayDate=(value:string)=>new Date(value.replace(' ','T')+'Z').toLocaleString('tr-TR',{timeZone:'Europe/Istanbul',dateStyle:'medium',timeStyle:'short'})
function relativeDate(value:string,now:number) {
 const seconds=Math.max(0,Math.floor((now-new Date(value.replace(' ','T')+'Z').getTime())/1000))
 if(!Number.isFinite(seconds)) return ''
 if(seconds<60) return 'az önce'
 const units:[number,string][]=[[31536000,'yıl'],[2592000,'ay'],[86400,'gün'],[3600,'saat'],[60,'dakika']]
 const [size,label]=units.find(([size])=>seconds>=size)!
 return `${Math.floor(seconds/size)} ${label} önce`
}
function usualHour(activity:Customer['activity']) {
 if(activity.length<3) return 'Yeterli kayıt yok'
 const counts=new Map<string,number>()
 for(const entry of activity) {const hour=new Intl.DateTimeFormat('tr-TR',{timeZone:'Europe/Istanbul',hour:'2-digit',hourCycle:'h23'}).format(new Date(entry.createdAt.replace(' ','T')+'Z')); counts.set(hour,(counts.get(hour)||0)+1)}
 const [hour,count]=[...counts].sort((a,b)=>b[1]-a[1])[0]
 return count<2 ? 'Belirgin saat yok' : `${hour}:00 – ${String((Number(hour)+1)%24).padStart(2,'0')}:00`
}
type Transaction={id:number;kind:'stamp'|'reward_redeemed';receipt_ref:string;operator_name:string;created_at:string;name:string}
export default function Loyalty({rewardRules}:{rewardRules?:string}) {
 const [scanning,setScanning]=useState(false)
 const [code,setCode]=useState('')
 const [manual,setManual]=useState('')
 const [lookupAttempt,setLookupAttempt]=useState(0)
 const [customer,setCustomer]=useState<Customer|null>(null)
 const [receipt,setReceipt]=useState('')
 const [error,setError]=useState('')
 const [notice,setNotice]=useState('')
 const [busy,setBusy]=useState(false)
 const [confirmKind,setConfirmKind]=useState<'stamp'|'reward_redeemed'|null>(null)
 const [now,setNow]=useState(Date.now())
 useEffect(()=>{const timer=window.setInterval(()=>setNow(Date.now()),60000);return ()=>clearInterval(timer)},[])
 const [history,setHistory]=useState<Transaction[]>([])
 const [historyPage,setHistoryPage]=useState(0)
 const [historyError,setHistoryError]=useState('')
 const [historyLoading,setHistoryLoading]=useState(true)
 const loadHistory=()=>request<Transaction[]>('/api/admin/loyalty/history').then(data=>{setHistory(data);setHistoryError('')}).catch(e=>setHistoryError(errorMessage(e))).finally(()=>setHistoryLoading(false))
 useEffect(()=>{void loadHistory()},[])
 const video=useRef<HTMLVideoElement>(null)
 useEffect(()=>{
  if(!scanning || !video.current)return
  let active=true,controls:IScannerControls|undefined
  const reader=new BrowserQRCodeReader()
  void reader.decodeFromConstraints({audio:false,video:{facingMode:'environment'}},video.current,(result,_error,scan)=>{
   if(!active || !result)return
   const match=/^tunc-coffee:scan:((?:reward:)?[A-Za-z0-9_-]{43})$/.exec(result.getText())
   if(match){active=false;scan.stop();setCode(match[1]);setScanning(false)}
  }).then(value=>{controls=value;if(!active)value.stop()}).catch(()=>{if(active){setError('Kamera açılamadı. HTTPS ve kamera iznini kontrol edin.');setScanning(false)}})
  return ()=>{active=false;controls?.stop()}
 },[scanning])
 useEffect(()=>{
  if(!code)return
  let active=true
  setBusy(true);setError('');setCustomer(null);setNotice('')
  request<Customer>('/api/admin/loyalty/lookup',json('POST',{code})).then(result=>{if(active)setCustomer(result)}).catch(e=>{if(active)setError(errorMessage(e))}).finally(()=>{if(active)setBusy(false)})
  return ()=>{active=false}
 },[code,lookupAttempt])
 async function apply(kind:'stamp'|'reward_redeemed') {
  if(busy)return
  setConfirmKind(null);setBusy(true);setError('')
  try {
   const result=await request<{stamps:number;rewardEarned:boolean}>('/api/admin/loyalty/transaction',json('POST',{code,receipt:receipt.trim(),kind}))
   setNotice(kind==='reward_redeemed'?'Ödül kullanıldı.':result.rewardEarned?'Damga eklendi. Müşteri ücretsiz kahve kazandı.':'Sipariş için bir damga eklendi.')
   setCustomer(null);setCode('');setReceipt('')
   setHistoryPage(0)
   void loadHistory()
  } catch(e){setError(errorMessage(e))} finally {setBusy(false)}
 }
 const pageCount=Math.ceil(history.length/3)
 const page=Math.min(historyPage,Math.max(0,pageCount-1))
 return <section className="adm-loyalty"><div className="loyalty-intro"><div><span className="adm-section-kicker">TUNÇ COFFEE / SADAKAT</span><h2>Her kahvenin bir hikâyesi var.</h2><p>Müşterini tanı, damgalarını takip et ve ikramını paylaş.</p></div><div className="loyalty-rule"><Coffee size={20}/><span><strong>5 damga</strong><small>1 kahve ikram</small></span></div></div>
  <div className="loyalty-layout"><div className="overview-panel loyalty-workspace"><div className="loyalty-panel-title"><span className="loyalty-panel-icon"><ScanLine size={20}/></span><div><h3>Müşteri kartını bul</h3><p>Karekodu okut veya kartın altındaki kodu gir.</p></div></div>
   {!scanning && <button className="adm-primary" onClick={()=>{setScanning(true);setError('');setNotice('')}} disabled={busy}><Camera size={18}/> Kamerayı aç</button>}
   {scanning && <><video ref={video} className="loyalty-video" muted playsInline/><button className="adm-secondary" onClick={()=>setScanning(false)}>Kamerayı kapat</button></>}
   <form className="loyalty-manual" onSubmit={e=>{e.preventDefault();if(/^\d{6}$/.test(manual)){setScanning(false);setCode(manual);setLookupAttempt(n=>n+1)}}}>
    <label htmlFor="loyalty-code">6 haneli müşteri kodu</label>
    <div><input id="loyalty-code" inputMode="numeric" autoComplete="off" pattern="[0-9]{6}" maxLength={6} placeholder="000000" value={manual} onChange={e=>setManual(e.target.value.replace(/\D/g,'').slice(0,6))}/><button className="adm-secondary" disabled={busy || manual.length!==6}>Müşteriyi bul</button></div>
    <small>Kod kartta görünür ve 5 dakikada yenilenir.</small>
   </form>
   {busy && <p role="status">Kontrol ediliyor…</p>}<ErrorNotice message={error}/>{notice && <p role="status" className="loyalty-notice">{notice}</p>}
   {customer && <div className="loyalty-customer"><div className="loyalty-customer-heading"><div><span>MÜŞTERİYE GENEL BAKIŞ</span><h3>{customer.name}</h3></div><Sparkles size={21}/></div><div className={'loyalty-member-card'+(customer.rewardMode?' loyalty-member-reward':'')}><span>{customer.rewardMode?'✦ ÜCRETSİZ KAHVE İKRAMI ✦':'TUNÇ COFFEE · KAHVE KARTI'}</span><strong>{customer.name}</strong><div className="loyalty-stamps" aria-label={`${customer.stamps} / 5 damga`}>{Array.from({length:5},(_,i)=><span key={i} className={i<customer.stamps?'filled':''}><Coffee size={20} aria-hidden="true"/></span>)}</div><div><b>{customer.stamps} / 5 damga</b><small>{customer.availableRewards ? `${customer.availableRewards} ikram hakkı hazır` : `İkrama ${5-customer.stamps} damga kaldı`}</small></div></div>
    <div className="loyalty-insights"><div><span>SON İŞLEM</span><strong>{customer.activity[0]?displayDate(customer.activity[0].createdAt):'Henüz yok'}</strong>{customer.activity[0] && <small>({relativeDate(customer.activity[0].createdAt,now)})</small>}</div><div><span>TOPLAM KAZANILAN</span><strong>{customer.earnedRewards} ikram</strong></div><div><span>SIK İŞLEM SAATİ</span><strong>{usualHour(customer.activity)}</strong></div></div>
    <small>Sık işlem saati son 100 sadakat işleminden hesaplanır; tüm QR okutmalarını göstermez.</small>
    <div className="loyalty-preferences"><strong>Favori ürünleri</strong><p>{customer.favorites.length ? customer.favorites.join(' · ') : 'Henüz favori ürün seçmemiş.'}</p><small>Favoriler müşterinin işaretledikleri; sipariş geçmişi değildir.</small></div>
    <div className="loyalty-preferences"><strong>Müşterinin son işlemleri</strong>{customer.activity.length ? <ul className="loyalty-customer-history">{customer.activity.slice(0,5).map((event,index)=><li key={index}><span>{event.kind==='stamp'?'Damga eklendi':'İkram kullanıldı'}</span><time>{displayDate(event.createdAt)}</time></li>)}</ul> : <p>Henüz sadakat işlemi yok.</p>}</div>
    {!customer.rewardMode && customer.activity[0]?.kind==='stamp' && now-new Date(customer.activity[0].createdAt.replace(' ','T')+'Z').getTime()<600000 && <div className="loyalty-reward-ready" role="alert"><div><strong>Yakın zamanda damga eklenmiş</strong><span>Son 10 dakikada işlem yapılmış. Fişi kontrol ederek devam et.</span></div></div>}
    {customer.rewardMode && <div className="loyalty-reward-ready"><Gift size={22}/><div><strong>Ücretsiz kahve kodu</strong><span>Bu işlemde damga verilmez. Kahveyi verdikten sonra bir ikram hakkını kullan.</span></div></div>}
    {customer.rewardMode && <p><strong>İkram koşulları: </strong>{rewardRules?.trim() || 'Henüz belirlenmemiş; işletme yöneticisine danışın.'}</p>}
    {!customer.rewardMode && customer.availableRewards>0 && <div className="loyalty-reward-ready"><Gift size={22}/><div><strong>İkramı hazır</strong><span>{customer.availableRewards} ücretsiz kahve hakkı var. Kullanmak için müşteriden “İkramını kullan” kodunu açmasını iste.</span></div></div>}
    <div className="loyalty-action-title"><span>İŞLEM YAP</span><strong>Sıradaki kahvesine bir adım daha.</strong></div><label>Fiş veya sipariş numarası<input value={receipt} onChange={e=>setReceipt(e.target.value)} maxLength={80} placeholder="Örn. 20261127-001" autoComplete="off"/></label>
    <small>Her işlem için benzersiz fiş numarası girin. Aynı fiş tekrar kullanılamaz.</small>
    <div className="adm-heading-actions">{customer.rewardMode ? <button className="adm-primary" disabled={busy || !customer.availableRewards || !/^[A-Za-z0-9_-]{1,80}$/.test(receipt.trim())} onClick={()=>setConfirmKind('reward_redeemed')}><Gift size={16}/> 1 ikramı kullan</button> :
     <button className="adm-primary" disabled={busy || !/^[A-Za-z0-9_-]{1,80}$/.test(receipt.trim())} onClick={()=>setConfirmKind('stamp')}><Coffee size={16}/> 1 damga ekle</button>}</div>
   </div>}
  </div><div className="overview-panel loyalty-history"><div className="loyalty-panel-title"><span className="loyalty-panel-icon"><History size={20}/></span><div><h3>Son hareketler</h3><p>Son 100 sadakat işlemi</p></div></div>{historyLoading?<p role="status">İşlemler yükleniyor…</p>:historyError?<ErrorNotice message={historyError}/>:history.length===0?<p>Henüz işlem yok.</p>:<><ul className="loyalty-timeline">{history.slice(page*3,page*3+3).map(item=><li key={item.id}><span className="loyalty-event-icon">{item.kind==='stamp'?<Coffee size={17}/>:<Gift size={17}/>}</span><div><strong>{item.name}</strong><p>{item.kind==='stamp'?'Damga eklendi':'Ödül kullanıldı'} <span>· Fiş {item.receipt_ref}</span></p><small>{displayDate(item.created_at)} · {relativeDate(item.created_at,now)}</small></div><ArrowRight size={15} aria-hidden="true"/></li>)}</ul>{pageCount>1 && <nav className="loyalty-pagination" aria-label="Sadakat hareketleri sayfaları"><span aria-live="polite">{page+1} / {pageCount}</span><div><button type="button" className="adm-icon" aria-label="Önceki hareketler" disabled={page===0} onClick={()=>setHistoryPage(page-1)}><ChevronLeft size={18}/></button><button type="button" className="adm-icon" aria-label="Sonraki hareketler" disabled={page>=pageCount-1} onClick={()=>setHistoryPage(page+1)}><ChevronRight size={18}/></button></div></nav>}</>}</div></div>{confirmKind && customer && <Modal title="İşlemi onayla" onClose={()=>setConfirmKind(null)}><p><strong>{customer.name}</strong> için {confirmKind==='stamp'?'1 damga eklenecek':'1 ikram hakkı kullanılacak'}.</p><p>Fiş numarası: <strong>{receipt.trim()}</strong></p><div className="adm-heading-actions"><button className="adm-secondary" type="button" onClick={()=>setConfirmKind(null)}>Vazgeç</button><button className="adm-primary" type="button" disabled={busy} onClick={()=>void apply(confirmKind)}>İşlemi onayla</button></div></Modal>}</section>
}
