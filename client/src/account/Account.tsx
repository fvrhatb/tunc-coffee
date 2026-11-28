import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { ArrowLeft, ArrowRight, ChevronLeft, ChevronRight, Coffee, Eye, EyeOff, Gift, Heart, History, LockKeyhole, Mail, QrCode, Settings, LogOut, UserRound } from 'lucide-react'
import type { MenuState, Product } from '../../../shared/model'
import Header from '../menu/Header'
import { readableAccent } from '../menu/helpers'
import '../menu/index.css'
import { request, json, errorMessage, RequestError } from '../admin/api'
import { Modal } from '../admin/ui'
import '../admin/admin.css'
import './account.css'

type User = { id:number; name:string; email:string; role:'admin'|'user' }
function AccountHeader() {
 const [menu,setMenu]=useState<MenuState|null>(null)
 useEffect(()=>{
  const controller=new AbortController()
  fetch('/api/menu',{signal:controller.signal,credentials:'omit'}).then(r=>{if(!r.ok)throw Error();return r.json()}).then(setMenu).catch(()=>{})
  return ()=>controller.abort()
 },[])
 if (!menu) return null
 const {settings}=menu
 return <div className="mola-theme" data-theme={settings.theme} style={{'--ma':readableAccent(settings.accent,settings.theme)} as React.CSSProperties}>
  <Header settings={settings} lang={settings.defaultLang}/>
 </div>
}
type Loyalty = { cardToken:string; stamps:number; availableRewards:number; events:{id:number;kind:'stamp'|'reward_earned'|'reward_redeemed';created_at:string}[] }
function AuthSkeleton({register}:{register:boolean}) {
 return <div className="auth-page"><AccountHeader/><main className="auth-main"><div className="auth-layout" role="status" aria-label="Hesap sayfası yükleniyor"><span className="account-skeleton-sr">Hesap sayfası yükleniyor…</span>
  <div className="auth-editorial auth-sk-editorial" aria-hidden="true"><i className="account-shimmer auth-sk-eyebrow"/><div className="auth-sk-copy"><i className="account-shimmer auth-sk-headline"/><i className="account-shimmer auth-sk-headline short"/><i className="account-shimmer auth-sk-caption"/><i className="account-shimmer auth-sk-caption short"/></div><i className="account-shimmer auth-sk-perk"/></div>
  <div className="auth-panel auth-sk-panel" aria-hidden="true"><i className="account-shimmer auth-sk-back"/><i className="account-shimmer auth-sk-eyebrow"/><i className="account-shimmer auth-sk-title"/><i className="account-shimmer auth-sk-caption"/><i className="account-shimmer auth-sk-tabs"/>{Array.from({length:register?3:2},(_,index)=><div className="auth-sk-field" key={index}><i className="account-shimmer auth-sk-label"/><i className="account-shimmer auth-sk-input"/></div>)}<i className="account-shimmer auth-sk-button"/><i className="account-shimmer auth-sk-divider"/><i className="account-shimmer auth-sk-button"/><i className="account-shimmer auth-sk-footer"/></div>
 </div></main></div>
}
function AccountSkeleton({intro=false}:{intro?:boolean}) {
 return <div className="account-skeleton" role="status" aria-label="Hesap bilgileri yükleniyor">
  <span className="account-skeleton-sr">Hesap bilgileri yükleniyor…</span>
  <div aria-hidden="true">{intro && <div className="account-skeleton-intro"><i className="account-shimmer account-sk-kicker"/><i className="account-shimmer account-sk-title"/><i className="account-shimmer account-sk-subtitle"/></div>}
   <div className="account-card account-sk-card"><i className="account-shimmer account-sk-kicker"/><i className="account-shimmer account-sk-card-title"/><i className="account-shimmer account-sk-subtitle"/><div className="account-sk-stamps">{[1,2,3,4,5].map(n=><i key={n} className="account-shimmer"/>)}</div><div className="account-sk-bottom"><i className="account-shimmer account-sk-line"/><i className="account-shimmer account-sk-pill"/></div></div>
   <div className="account-main-grid">{[1,2].map(n=><div className="account-section account-sk-section" key={n}><i className="account-shimmer account-sk-kicker"/><i className="account-shimmer account-sk-line"/><i className="account-shimmer account-sk-subtitle"/><i className="account-shimmer account-sk-link"/></div>)}</div>
   <div className="account-section account-favorites account-sk-section"><i className="account-shimmer account-sk-kicker"/><i className="account-shimmer account-sk-line"/><i className="account-shimmer account-sk-subtitle"/></div>
  </div>
 </div>
}
type Profile = { name:string; email:string; birthDate:string|null; gender:string|null; genderDescription:string }
function ageFromDate(date:string) {
 const [year,month,day]=date.split('-').map(Number)
 const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Istanbul',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date())
 const [currentYear,currentMonth,currentDay]=today.split('-').map(Number)
 return currentYear-year-(currentMonth<month || (currentMonth===month && currentDay<day) ? 1 : 0)
}
function ProfileEditor({saved}:{saved:(name:string)=>void}) {
 const [profile,setProfile]=useState<Profile|null>(null)
 const [error,setError]=useState('')
 const [notice,setNotice]=useState('')
 const [busy,setBusy]=useState(false)
 useEffect(()=>{
  let active=true
  request<Profile>('/api/auth/profile').then(data=>{if(active)setProfile(data)}).catch(e=>{if(active)setError(errorMessage(e))})
  return ()=>{active=false}
 },[])
 if (!profile) return error ? <p role="alert">{error}</p> : <p role="status">Hesap bilgileri yükleniyor…</p>
 const update=(value:Partial<Profile>)=>{setProfile({...profile,...value});setNotice('')}
 return <form className="adm-form account-profile-form" onSubmit={async e=>{
  e.preventDefault()
  if(busy)return
  setBusy(true);setError('');setNotice('')
  try {
   const result=await request<Profile>('/api/auth/profile',json('PUT',{name:profile.name,birthDate:profile.birthDate || null,gender:profile.gender || null,genderDescription:profile.genderDescription}))
   setProfile(result);saved(result.name);setNotice('Hesap bilgilerin güncellendi.')
  } catch(err){setError(errorMessage(err))} finally {setBusy(false)}
 }}>
  <p className="account-profile-intro">Seni daha iyi tanımamız için bilgilerini paylaşabilirsin. Bu bilgiler işletme yöneticileri tarafından görüntülenebilir.</p>
  <label>Adın<input required maxLength={100} autoComplete="name" value={profile.name} onChange={e=>update({name:e.target.value})}/></label>
  <label>E-posta<input type="email" value={profile.email} readOnly aria-describedby="account-email-info"/></label>
  <small id="account-email-info">E-posta adresin giriş yapmak için kullanılır.</small>
  <label>Doğum tarihin <span className="account-optional">İsteğe bağlı</span><input type="date" autoComplete="bday" min="1900-01-01" value={profile.birthDate || ''} onChange={e=>update({birthDate:e.target.value || null})}/></label>
  {profile.birthDate && ageFromDate(profile.birthDate)>=0 && <small>{ageFromDate(profile.birthDate)} yaşındasın.</small>}
  <label>Cinsiyetin <span className="account-optional">İsteğe bağlı</span><select value={profile.gender || ''} onChange={e=>update({gender:e.target.value || null,genderDescription:''})}>
   <option value="">Seçiniz</option><option value="woman">Kadın</option><option value="man">Erkek</option><option value="nonbinary">Non-binary</option><option value="self_described">Kendim belirtmek istiyorum</option><option value="undisclosed">Belirtmek istemiyorum</option>
  </select></label>
  {profile.gender==='self_described' && <label>Nasıl tanımlıyorsun?<input required maxLength={100} value={profile.genderDescription} onChange={e=>update({genderDescription:e.target.value})}/></label>}
  {error && <p className="adm-error" role="alert">{error}</p>}
  {notice && <p className="account-profile-notice" role="status">{notice}</p>}
  <button className="adm-primary" disabled={busy}>{busy?'Kaydediliyor…':'Değişiklikleri kaydet'}</button>
 </form>
}
function Dashboard({user,onLogout,onNameChange}:{user:User;onLogout:()=>Promise<void>;onNameChange:(name:string)=>void}) {
 const [loyalty,setLoyalty]=useState<Loyalty|null>(null)
 const [favorites,setFavorites]=useState<Product[]>([])
 const [favoritePage,setFavoritePage]=useState(0)
 const [historyPage,setHistoryPage]=useState(0)
 const [qr,setQr]=useState('')
 const [manualCode,setManualCode]=useState('')
 const [qrAttempt,setQrAttempt]=useState(0)
 const [qrError,setQrError]=useState('')
 const [panel,setPanel]=useState<'card'|'rewards'|'history'|'settings'|null>(null)
 const [cardForReward,setCardForReward]=useState(false)
 const [rewardRules,setRewardRules]=useState('')
 const [celebration,setCelebration]=useState(false)
 const [error,setError]=useState('')
 const [loading,setLoading]=useState(true)
 useEffect(()=>{
  Promise.all([request<Loyalty>('/api/auth/loyalty'),request<Product[]>('/api/auth/favorites')])
   .then(([card,products])=>{setLoyalty(card);setFavorites(products)})
   .catch(e=>setError(errorMessage(e))).finally(()=>setLoading(false))
 },[])
 useEffect(()=>{fetch('/api/menu',{credentials:'omit'}).then(r=>r.ok?r.json():null).then((menu:MenuState|null)=>setRewardRules(menu?.settings.rewardRules || '')).catch(()=>{})},[])
 useEffect(()=>{
  if(!loyalty || panel!==null || !loyalty.availableRewards)return
  const event=loyalty.events.find(item=>item.kind==='reward_earned')
  if(!event)return
  try {const key=`tunc-reward-seen-${user.id}`;if(localStorage.getItem(key)!==String(event.id)){localStorage.setItem(key,String(event.id));setCelebration(true)}} catch { /* Erişilemeyen depolama kutlamayı engellemez. */ }
 },[loyalty,panel,user.id])
 useEffect(()=>{
  if(panel!=='card') return
  let active=true
  let timer:number|undefined
  const refresh=async()=>{
   setQr('');setManualCode('')
   try {
    setQrError('')
    const result=await request<{code:string;manualCode:string;expiresIn:number}>('/api/auth/loyalty/scan-code',json('POST',{purpose:cardForReward?'reward':'stamp'}))
    const image=await QRCode.toDataURL('tunc-coffee:scan:'+result.code,{width:320,margin:4})
    if(active){setQr(image);setManualCode(result.manualCode);timer=window.setTimeout(()=>void refresh(),Math.max(1000,(result.expiresIn-5)*1000))}
   } catch {if(active){setQr('');setQrError('Karekod oluşturulamadı. Tekrar dene.')}}
  }
  void refresh()
  return ()=>{active=false;clearTimeout(timer);setQr('');setManualCode('')}
 },[panel,qrAttempt,cardForReward])
 useEffect(()=>{
  if(panel!==null)return
  request<Loyalty>('/api/auth/loyalty').then(setLoyalty).catch(()=>{})
 },[panel])
 const labels={stamp:'Damga eklendi',reward_earned:'Ücretsiz kahve kazanıldı',reward_redeemed:'Ödül kullanıldı'}
 const favoritePageCount=Math.ceil(favorites.length/6)
 const currentFavoritePage=Math.min(favoritePage,Math.max(0,favoritePageCount-1))
 const historyPageCount=Math.ceil((loyalty?.events.length || 0)/5)
 const currentHistoryPage=Math.min(historyPage,Math.max(0,historyPageCount-1))
 return <div className="account-page"><AccountHeader/><main className="account-content">
  <div className="account-intro"><span>HESABIM</span><h1>Merhaba, {user.name}<span className="account-wave"> ☕</span></h1><p>Her kahve, bir sonraki molana biraz daha yakın.</p></div>
  {loading ? <AccountSkeleton/> : error ? <div className="account-loading" role="alert">{error} <button onClick={()=>location.reload()}>Tekrar dene</button></div> : loyalty && <>
  <section className="account-card" aria-label="Sadakat kartı">
   <div className="account-card-top"><div><span>TUNÇ COFFEE</span><h2>Kahve kartım</h2></div><Coffee size={30}/></div>
   <p>5 kahveye 1 kahve ikramımız.</p>
   <div className="account-stamps" aria-label={loyalty.stamps+' / 5 damga'}>{Array.from({length:5},(_,i)=><span className={i<loyalty.stamps?'is-filled':''} key={i}><Coffee size={22} aria-hidden/></span>)}</div>
   <div className="account-card-bottom"><div><strong>{loyalty.stamps} / 5</strong><span>{loyalty.availableRewards>0?'Ücretsiz kahven hazır!':`İkramına ${5-loyalty.stamps} kahve kaldı.`}</span></div><button onClick={()=>{setCardForReward(false);setPanel('card')}}><QrCode size={18}/> Kartımı göster</button></div>
  </section>
  <div className="account-main-grid">
   <section className="account-section"><div className="account-section-head"><div><span className="account-eyebrow">SENİN İÇİN</span><h2>Ödüllerim</h2></div><Gift size={22}/></div>
    {loyalty.availableRewards ? <div className="account-reward"><Gift size={22}/><div><strong>Ücretsiz kahven hazır</strong><p>{loyalty.availableRewards} ikram hakkın var.</p></div></div> : <p className="account-muted">Beşinci damganda bir kahve bizden.</p>}
    {loyalty.availableRewards>0 && <button className="account-reward-button" onClick={()=>{setCardForReward(true);setPanel('card')}}><Gift size={17}/> İkramını kullan <ArrowRight size={16}/></button>}
    <button className="account-text-button" onClick={()=>setPanel('rewards')}>Ödülleri gör <ArrowRight size={16}/></button>
   </section>
   <section className="account-section"><div className="account-section-head"><div><span className="account-eyebrow">SON İŞLEMLER</span><h2>Damga geçmişim</h2></div><History size={22}/></div>
    {loyalty.events.length ? <p className="account-muted">{labels[loyalty.events[0].kind]} · {new Date(loyalty.events[0].created_at).toLocaleDateString('tr-TR')}</p> : <p className="account-muted">Henüz bir işlem yok. İlk kahvende kartını göstermeyi unutma.</p>}
    <button className="account-text-button" onClick={()=>setPanel('history')}>Geçmişi gör <ArrowRight size={16}/></button>
   </section>
  </div>
  <section className="account-section account-favorites"><div className="account-section-head"><div><span className="account-eyebrow">KÜÇÜK MUTLULUKLAR</span><h2>Favorilerim</h2></div><Heart size={22}/></div>
   {favorites.length ? <><div className="account-favorite-grid">{favorites.slice(currentFavoritePage*6,currentFavoritePage*6+6).map(p=><a href={'/?product='+encodeURIComponent(p.id)} key={p.id} className="account-favorite">{p.image && <img src={p.image} alt="" loading="lazy"/>}<div><strong>{p.name.tr}</strong><span>{p.price.toLocaleString('tr-TR')} TL{p.soldOut?' · Tükendi':''}</span></div></a>)}</div>{favoritePageCount>1 && <nav className="account-favorite-pagination" aria-label="Favori ürün sayfaları"><span aria-live="polite">{currentFavoritePage+1} / {favoritePageCount} · {favorites.length} favori</span><div><button type="button" aria-label="Önceki favoriler" disabled={currentFavoritePage===0} onClick={()=>setFavoritePage(currentFavoritePage-1)}><ChevronLeft size={18}/></button><button type="button" aria-label="Sonraki favoriler" disabled={currentFavoritePage>=favoritePageCount-1} onClick={()=>setFavoritePage(currentFavoritePage+1)}><ChevronRight size={18}/></button></div></nav>}</> : <p className="account-muted">Henüz favorin yok. Menüde sevdiğin ürünleri kalpleyerek buraya ekleyebilirsin.</p>}
   <a className="account-text-button" href="/">Menüyü keşfet <ArrowRight size={16}/></a>
  </section>
  </>}
  <div className="account-actions"><button onClick={()=>setPanel('settings')}><Settings size={18}/> Hesap ayarları <ArrowRight size={16}/></button>{user.role==='admin' && <a href="/admin">Yönetim paneli <ArrowRight size={16}/></a>}<button onClick={()=>void onLogout().catch(e=>setError(errorMessage(e)))}><LogOut size={18}/> Çıkış yap</button></div>
 </main>{panel && <Modal title={{card:'Kartımı göster',rewards:'Ödüllerim',history:'Damga geçmişim',settings:'Hesap ayarları'}[panel]} onClose={()=>setPanel(null)}>
  {panel==='card' && <div className={'account-qr'+(cardForReward?' account-qr-reward':'')}>{cardForReward && <div className="account-reward-heading"><Gift size={19}/> Ücretsiz kahve ikramı</div>}{qr ? <><img src={qr} width="260" height="260" alt="Tek kullanımlık sadakat karekodu"/><div className="account-manual-code"><span>VEYA BU KODU SÖYLE</span><strong aria-label={`Müşteri kodu ${manualCode.split('').join(' ')}`}>{manualCode}</strong></div></> : qrError ? <p role="alert">{qrError}</p> : <p role="status">Karekod hazırlanıyor…</p>}<p>{cardForReward?'Kahveni almak için bu kodu ekibimize göster. Bu ikram için damga kazanılmaz.':'Her siparişte karekodu göster veya 6 haneli kodu söyle.'} Kod 5 dakikada yenilenir ve bir kez kullanılır.</p><strong>{user.name}</strong><br/><button className="account-text-button" onClick={()=>setQrAttempt(n=>n+1)}>Yeni kod oluştur</button></div>}
  {panel==='rewards' && <div><p>{loyalty?.availableRewards ? `${loyalty.availableRewards} ücretsiz kahve hakkın var. Kartını ekibimize gösterebilirsin.`:'Henüz kullanabileceğin bir ödül yok. Beş kahvede bir kahve bizden.'}</p><p><strong>İkram koşulları:</strong> {rewardRules.trim() || 'Koşulları ekibimizden öğrenebilirsin.'}</p>{!!loyalty?.availableRewards && <button className="account-reward-button" onClick={()=>{setCardForReward(true);setPanel('card')}}><Gift size={17}/> İkramını kullan <ArrowRight size={16}/></button>}<button className="account-text-button" onClick={()=>setPanel('history')}>Ödül geçmişini gör <ArrowRight size={16}/></button></div>}
  {panel==='history' && <div>{loyalty?.events.length ? <><ul className="account-history">{loyalty.events.slice(currentHistoryPage*5,currentHistoryPage*5+5).map(event=><li key={event.id}><span>{labels[event.kind]}</span><time>{new Date(event.created_at).toLocaleDateString('tr-TR')}</time></li>)}</ul>{historyPageCount>1 && <nav className="account-favorite-pagination" aria-label="Damga geçmişi sayfaları"><span aria-live="polite">{currentHistoryPage+1} / {historyPageCount}</span><div><button type="button" aria-label="Önceki işlemler" disabled={currentHistoryPage===0} onClick={()=>setHistoryPage(currentHistoryPage-1)}><ChevronLeft size={18}/></button><button type="button" aria-label="Sonraki işlemler" disabled={currentHistoryPage>=historyPageCount-1} onClick={()=>setHistoryPage(currentHistoryPage+1)}><ChevronRight size={18}/></button></div></nav>}</> : <p>Henüz bir damga veya ödül işlemi yok.</p>}</div>}
  {panel==='settings' && <ProfileEditor saved={onNameChange}/>}
 </Modal>}{celebration && !panel && <Modal title="Kahven bizden!" onClose={()=>setCelebration(false)}><div className="account-celebration"><Gift size={36}/><p>Beşinci damganı tamamladın. Ücretsiz kahve hakkın hazır!</p><button className="account-reward-button" onClick={()=>{setCelebration(false);setCardForReward(true);setPanel('card')}}>İkramını kullan <ArrowRight size={16}/></button><button className="account-text-button" onClick={()=>setCelebration(false)}>Daha sonra</button></div></Modal>}</div>
}
export default function Account() {
  const [user,setUser]=useState<User|null>(null)
  const [phase,setPhase]=useState<'loading'|'login'|'register'|'ready'>('loading')
  const [error,setError]=useState('')
  const [busy,setBusy]=useState(false)
  const [showPassword,setShowPassword]=useState(false)
  const load=async()=>{try{setUser(await request<User>('/api/auth/me'));setPhase('ready')}catch(e){if(e instanceof RequestError && e.status===401)setPhase(new URLSearchParams(location.search).get('mode')==='register'?'register':'login');else{setError(errorMessage(e));setPhase('login')}}}
  useEffect(()=>{document.title='Hesabım · Tunç Coffee';void load()},[])
  if (phase==='loading') return <AuthSkeleton register={new URLSearchParams(location.search).get('mode')==='register'}/>
  if (phase==='ready' && user) return <Dashboard user={user} onNameChange={name=>setUser({...user,name})} onLogout={async()=>{await request('/api/auth/logout',{method:'POST'});setUser(null);setPhase('login')}}/>
  const register=phase==='register'
  return <div className="auth-page"><AccountHeader/><main className="auth-main"><div className="auth-layout">
   <aside className="auth-editorial"><span className="auth-editorial-eyebrow">TUNÇ COFFEE / KAHVE KARTI</span><div><h1>Kahve güzel.<br/><em>Birlikte daha güzel.</em></h1><p>Favorilerini kaydet, kahve kartını takip et ve küçük ikramların keyfini çıkar.</p></div><div className="auth-editorial-perk"><span className="auth-editorial-icon"><Gift size={21}/></span><div><strong>5 damga, 1 kahve</strong><small>Her siparişte kartını göstermeyi unutma.</small></div></div><span className="auth-editorial-number" aria-hidden="true">TC / 01</span></aside>
   <section className="auth-panel" aria-labelledby="auth-title"><a className="auth-back" href="/"><ArrowLeft size={16}/> Menüye dön</a>
    <div className="auth-heading"><span>HESABIN</span><h2 id="auth-title">{register?'Hesap oluştur':'Giriş yap'}</h2><p>{register?'Kahve kartını kullanmak için bilgilerini gir.':'Kahve kartın ve favorilerin için hesabına gir.'}</p></div>
    <div className="auth-tabs" aria-label="Hesap işlemi"><button type="button" className={!register?'is-active':''} aria-current={!register?'page':undefined} onClick={()=>{setError('');setShowPassword(false);setPhase('login')}}>Giriş yap</button><button type="button" className={register?'is-active':''} aria-current={register?'page':undefined} onClick={()=>{setError('');setShowPassword(false);setPhase('register')}}>Kayıt ol</button></div>
    <form className="auth-form" onSubmit={async e=>{
      e.preventDefault();if(busy)return
      const f=new FormData(e.currentTarget);setBusy(true);setError('')
      try {await request('/api/auth/'+(register?'register':'login'),json('POST',{name:f.get('name'),email:f.get('email'),password:f.get('password')}));await load()}
      catch(err){setError(errorMessage(err))}finally{setBusy(false)}
    }}>
      {register && <label>Adın <span className="auth-input"><UserRound size={18}/><input name="name" required maxLength={100} autoComplete="name" placeholder="Adın ve soyadın"/></span></label>}
      <label>E-posta <span className="auth-input"><Mail size={18}/><input name="email" type="email" required autoComplete="email" placeholder="ornek@email.com"/></span></label>
      <label>Parola <span className="auth-input"><LockKeyhole size={18}/><input name="password" type={showPassword?'text':'password'} required minLength={12} autoComplete={register?'new-password':'current-password'} placeholder={register?'En az 12 karakter':'Parolanı gir'}/><button type="button" className="auth-password-toggle" aria-label={showPassword?'Parolayı gizle':'Parolayı göster'} aria-pressed={showPassword} onClick={()=>setShowPassword(v=>!v)}>{showPassword?<EyeOff size={18}/>:<Eye size={18}/>}</button></span></label>
      {register && <small className="auth-password-hint">Güvenliğin için en az 12 karakter kullan.</small>}
      {error && <p className="adm-error" role="alert">{error}</p>}
      <button className="auth-submit" disabled={busy}>{busy?'Bekleyin…':register?'Hesabımı oluştur':'Giriş yap'} <ArrowRight size={18}/></button>
    </form>
    <div className="auth-divider"><span>veya</span></div><a className="auth-google" href="/api/auth/google"><span className="auth-google-icon" aria-hidden="true">G</span> Google ile devam et</a>
    <p className="auth-switch">{register?'Zaten hesabın var mı?':'Henüz hesabın yok mu?'} <button type="button" onClick={()=>{setError('');setShowPassword(false);setPhase(register?'login':'register')}}>{register?'Giriş yap':'Kayıt ol'}</button></p>
   </section></div></main></div>
}
