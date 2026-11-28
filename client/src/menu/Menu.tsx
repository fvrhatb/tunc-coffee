import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type MouseEvent } from 'react'
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from 'motion/react'
import { ArrowDown, Bean, BookOpen, Check, ChevronDown, ChevronLeft, ChevronRight, Coffee, Croissant, CupSoda, Globe2, Instagram, LayoutGrid, Leaf, MapPin, Search, SlidersHorizontal, Utensils, Wifi, X, Heart, Gift } from 'lucide-react'
import type { HeroAnnouncement, Lang, Localized, MenuState, Product } from '../../../shared/model'
import { categoryScrollLeft, emptyFilters, findProducts, formatDate, inMenuOrder, local, readableAccent, type Filters } from './helpers'
import { messages } from './labels'
import { categorySpring, feedbackVariants } from './motion'
import ProductCard from './ProductCard'
import Header from './Header'
import WelcomeAnnouncements from './WelcomeAnnouncements'
import { Details, FilterContent, Sheet } from './Sheets'
import './index.css'

function urlLang(): Lang | null {
 const value = new URLSearchParams(window.location.search).get('lang')
 return value==='tr'||value==='en' ? value : null
}
function catIcon(label:string) {
 const word = label.toLocaleLowerCase('tr')
 if (/soğuk|buzlu|cold|iced/.test(word)) return CupSoda
 if (/kahve|coffee|espresso/.test(word)) return Coffee
 if (/fırın|tatlı|past|bakery|dessert/.test(word)) return Croissant
 if (/çay|tea|bitki/.test(word)) return Leaf
 return Utensils
}
function LoadView({failed,retry,lang}:{failed:boolean;retry:()=>void;lang:Lang}) {
 const t=messages[lang]
 return <main className="mola mola-theme mola-loading" data-theme="light" lang={lang}>
  {failed ? <section className="mola-empty" role="alert"><Coffee/><h1>{t.failed}</h1><button className="mola-primary" onClick={retry}>{t.retry}</button></section> :
   <div role="status"><span className="mola-sr">{t.loading}</span><div aria-hidden="true">
    <div className="mola-loading-header"><div className="mola-wrap mola-loading-nav"><div className="mola-loading-brand"><span className="mola-skeleton sk-logo"/><span className="mola-skeleton sk-brand"/></div><span className="mola-skeleton sk-account"/></div></div>
    <div className="mola-wrap"><div className="mola-skeleton sk-hero"><div className="sk-hero-content"><span className="mola-skeleton sk-hero-label"/><span className="mola-skeleton sk-hero-title"/><span className="mola-skeleton sk-hero-button"/></div></div>
     <div className="sk-menu-heading"><span className="mola-skeleton sk-heading"/><span className="mola-skeleton sk-search"/></div>
     <div className="sk-categories">{[1,2,3,4,5].map(n=><span className="mola-skeleton" key={n}/>)}</div>
     <div className="mola-grid">{[1,2,3,4].map(n=><div className="sk-product" key={n}><span className="mola-skeleton sk-product-image"/><div className="sk-product-body"><span className="mola-skeleton sk-product-title"/><span className="mola-skeleton sk-product-description"/><span className="mola-skeleton sk-product-price"/></div></div>)}</div>
    </div></div>
   </div>}
 </main>
}

export default function Menu() {
 const [data,setData]=useState<MenuState|null>(null)
 const [failed,setFailed]=useState(false)
 const [attempt,setAttempt]=useState(0)
 const [preferred,setPreferred]=useState<Lang|null>(urlLang)
 const lang = preferred || data?.settings.defaultLang || 'tr'
 useEffect(()=>{
  const ctrl = new AbortController()
  setFailed(false)
  const refresh=()=>fetch('/api/menu', {signal:ctrl.signal,credentials:'omit',headers:{Accept:'application/json'}})
   .then(async r=>{if(!r.ok) throw Error(); return r.json() as Promise<MenuState>})
   .then(menu=>{if(!menu.settings || !Array.isArray(menu.products) || !Array.isArray(menu.categories)) throw Error();setData(menu)})
   .catch(()=>{if(!ctrl.signal.aborted) setFailed(true)})
  void refresh()
  const timer=window.setInterval(()=>void refresh(),60000)
  return ()=>{ctrl.abort();clearInterval(timer)}
 },[attempt])
 useEffect(()=>{
  const sync=()=>setPreferred(urlLang())
  window.addEventListener('popstate',sync)
  return ()=>window.removeEventListener('popstate',sync)
 },[])
 useEffect(()=>{document.documentElement.lang=lang;if(data) document.title=data.settings.name+' · '+messages[lang].menu},[lang,data])
 function changeLang() {
  const next=lang==='tr'?'en':'tr'
  const url = new URL(window.location.href)
  url.searchParams.set('lang',next)
  window.history.pushState(null,'',url)
  setPreferred(next)
 }
 if (!data) return <LoadView failed={failed} retry={()=>setAttempt(n=>n+1)} lang={lang}/>
 return <MotionConfig reducedMotion="user"><MenuContent menu={data} lang={lang} changeLang={changeLang}/></MotionConfig>
}
type Panel = {kind:'product';product:Product} | {kind:'filters'|'wifi'}
function Hero({announcements,lang,name,onExplore}:{announcements:HeroAnnouncement[];lang:Lang;name:string;onExplore:()=>void}) {
 const [index,setIndex]=useState(0)
 const [interacting,setInteracting]=useState(false)
 const t=messages[lang]
 const items=announcements.map(a=>({text:local(a,lang),image:a.image})).filter(a=>a.text)
 const count=items.length
 const selected=items[index % (count || 1)]
 const current=selected?.text || ''
 useEffect(()=>{
  if(count<2 || interacting) return
  const timer=window.setTimeout(()=>setIndex(i=>(i+1)%count),6000)
  return ()=>clearTimeout(timer)
 },[count,index,interacting])
 const split=current.indexOf(':')
 const heroLabel=split>0 ? current.slice(0,split).trim() : current ? t.daily : name
 const heroTitle=(split>0 ? current.slice(split+1).trim() : current) || t.heading
 const start=useRef<number|null>(null)
 return <section className="mola-hero" aria-label={lang==='tr'?'Duyurular':'Announcements'}
  onFocus={event=>setInteracting((event.target as HTMLElement).matches(':focus-visible'))} onBlur={event=>{if(!event.currentTarget.contains(event.relatedTarget))setInteracting(false)}}
  onTouchStart={event=>{start.current=event.touches[0].clientX}}
  onTouchEnd={event=>{if(start.current!==null && count>1){const delta=event.changedTouches[0].clientX-start.current;if(Math.abs(delta)>50)setIndex(i=>(i+(delta<0?1:count-1))%count)}start.current=null}}>
  <img alt="" className="mola-hero-photo" src={selected?.image || '/images/hero.webp'} fetchPriority="high" onError={event=>{if(!event.currentTarget.src.endsWith('/images/hero.webp')) event.currentTarget.src='/images/hero.webp'}}/>
  <div className="mola-hero-copy"><span className="mola-hero-label"><Bean size={14}/>{heroLabel}</span>
   <h1>{heroTitle}</h1><button type="button" className="mola-hero-button" onClick={onExplore}>{t.explore}<ArrowDown size={15}/></button></div>
  {count>1 && <div className="mola-hero-controls" aria-label={lang==='tr'?'Duyuru gezinmesi':'Announcement navigation'}>
   <button type="button" onClick={()=>setIndex(i=>(i+count-1)%count)} aria-label={lang==='tr'?'Önceki duyuru':'Previous announcement'}><ChevronLeft size={18}/></button>
   <span aria-live={interacting?'polite':'off'}><strong>{String(index%count+1).padStart(2,'0')}</strong><i aria-hidden="true"/> {String(count).padStart(2,'0')}</span>
   <button type="button" onClick={()=>setIndex(i=>(i+1)%count)} aria-label={lang==='tr'?'Sonraki duyuru':'Next announcement'}><ChevronRight size={18}/></button>
  </div>}
 </section>
}
function MenuContent({menu,lang,changeLang}:{menu:MenuState;lang:Lang;changeLang:()=>void}) {
 const {settings:s,products,categories}=menu, t=messages[lang]
 const [bundlePage,setBundlePage]=useState(0)
 const [filters,setFilters]=useState<Filters>(emptyFilters)
 const [panel,setPanel]=useState<Panel|null>(null)
 const [copied,setCopied]=useState(false)
 const [signedIn,setSignedIn]=useState<boolean|null>(null)
 const [favorites,setFavorites]=useState<string[]>([])
 const [favoriteError,setFavoriteError]=useState('')
 const [favoritePending,setFavoritePending]=useState<string[]>([])
 const focusRef=useRef<HTMLElement|null>(null)
 const input=useRef<HTMLInputElement>(null)
 const menuHeading=useRef<HTMLHeadingElement>(null)
 const menuScrollCleanup=useRef<(()=>void)|null>(null)
 const categoryStart=useRef<HTMLDivElement>(null)
 const categoryTrack=useRef<HTMLDivElement>(null)
 const [categoryScroll,setCategoryScroll]=useState({overflow:false,left:false,right:false})
 const reduce=useReducedMotion()
 useEffect(()=>()=>menuScrollCleanup.current?.(),[])
 const updateCategoryScroll=useCallback(()=>{
  const track=categoryTrack.current
  if(!track)return
  const max=Math.max(0,track.scrollWidth-track.clientWidth)
  setCategoryScroll({overflow:max>1,left:track.scrollLeft>1,right:track.scrollLeft<max-1})
 },[])
 useEffect(()=>{
  const track=categoryTrack.current
  if(!track)return
  updateCategoryScroll()
  const observer=typeof ResizeObserver==='undefined'?null:new ResizeObserver(updateCategoryScroll)
  observer?.observe(track)
  window.addEventListener('resize',updateCategoryScroll)
  return ()=>{observer?.disconnect();window.removeEventListener('resize',updateCategoryScroll)}
 },[categories,updateCategoryScroll])
 useEffect(()=>{
  const productId=new URLSearchParams(window.location.search).get('product')
  const product=products.find(item=>item.id===productId && !item.hidden)
  if(product) setPanel({kind:'product',product})
 },[products])
 useEffect(()=>{
  const controller=new AbortController()
  fetch('/api/auth/me',{signal:controller.signal,cache:'no-store'})
   .then(response=>setSignedIn(response.ok))
   .catch(()=>{if(!controller.signal.aborted)setSignedIn(false)})
  return ()=>controller.abort()
 },[])
 useEffect(()=>{
  if (!signedIn) return
  const controller=new AbortController()
  fetch('/api/auth/favorites',{signal:controller.signal}).then(r=>{if(!r.ok)throw Error();return r.json()})
   .then((products:Product[])=>setFavorites(products.map(p=>p.id)))
   .catch(()=>{if(!controller.signal.aborted)setFavoriteError(lang==='tr'?'Favoriler yüklenemedi.':'Could not load favorites.')})
  return ()=>controller.abort()
 },[signedIn,lang])
 async function toggleFavorite(product:Product) {
  if(favoritePending.includes(product.id)) return
  const active=favorites.includes(product.id)
  setFavoritePending(current=>[...current,product.id])
  try {
   const response=await fetch('/api/auth/favorites/'+encodeURIComponent(product.id),{method:active?'DELETE':'PUT'})
   if(!response.ok)throw Error()
   setFavorites(current=>active?current.filter(id=>id!==product.id):[...current,product.id])
   setFavoriteError('')
  } catch {setFavoriteError(lang==='tr'?'Favori güncellenemedi. Tekrar deneyin.':'Could not update favorite. Please try again.')}
  finally {setFavoritePending(current=>current.filter(id=>id!==product.id))}
 }
 useEffect(()=>{if(copied){const timeout=window.setTimeout(()=>setCopied(false),2800);return ()=>clearTimeout(timeout)}},[copied])
 const select = (p:Panel) => {focusRef.current=document.activeElement as HTMLElement;setPanel(p)}
 const close=useCallback(()=>setPanel(null),[])
 const style = useMemo(()=>({'--ma':readableAccent(s.accent,s.theme)} as CSSProperties),[s.accent,s.theme])
 const ordered = useMemo(()=>inMenuOrder(products,categories),[products,categories])
 const shown = useMemo(()=>findProducts(ordered,lang,filters),[ordered,lang,filters])
 const selectedFilters=filters.diets.length+filters.allergens.length
 async function copyWifi() {
  if (!s.wifiPassword || !navigator.clipboard) {select({kind:'wifi'});return}
  try {await navigator.clipboard.writeText(s.wifiPassword);setCopied(true)} catch {select({kind:'wifi'})}
 }
 function toMenu() {
  const heading=menuHeading.current
  if(!heading)return
  menuScrollCleanup.current?.()
  heading.focus({preventScroll:true})
  const start=window.scrollY, target=start+heading.getBoundingClientRect().top-18
  const duration=750
  let frame=0,started:number|undefined
  const stop=()=>{cancelAnimationFrame(frame);window.removeEventListener('wheel',stop);window.removeEventListener('touchstart',stop);window.removeEventListener('keydown',stop);menuScrollCleanup.current=null}
  const step=(now:number)=>{
   started ??=now
   const progress=Math.min(1,(now-started)/duration)
   const eased=1-Math.pow(1-progress,3)
   window.scrollTo({top:start+(target-start)*eased,behavior:'instant'})
   if(progress<1)frame=requestAnimationFrame(step)
   else stop()
  }
  menuScrollCleanup.current=stop
  window.addEventListener('wheel',stop,{passive:true})
  window.addEventListener('touchstart',stop,{passive:true})
  window.addEventListener('keydown',stop)
  frame=requestAnimationFrame(step)
 }
 function changeCategory(id: string, event: MouseEvent<HTMLButtonElement>) {
  setFilters(current => ({...current, category: id}))
  const track = categoryTrack.current
  if (track) {
   const tab = event.currentTarget.getBoundingClientRect()
   const left = tab.left - track.getBoundingClientRect().left + track.scrollLeft
   const target = categoryScrollLeft(track.scrollLeft, track.clientWidth, left, tab.width)
   if (target !== track.scrollLeft) track.scrollTo({left:target,behavior:reduce?'instant':'smooth'})
  }
  const anchor = categoryStart.current
  if (anchor && anchor.getBoundingClientRect().top < 0) anchor.scrollIntoView({block:'start'})
 }
 const quickFilter=()=>select({kind:'filters'})
 const selectedProduct=panel?.kind==='product' ? products.find(p=>p.id===panel.product.id) : undefined
 const bundles=(s.bundlePromotions ?? []).filter(c=>c.enabled).map(c=>({campaign:c,trigger:products.find(p=>p.id===c.triggerId && !p.hidden && !p.soldOut),reward:products.find(p=>p.id===c.rewardId && !p.hidden && !p.soldOut)})).filter(item=>item.trigger && item.reward)
 const bundlePages=Math.ceil(bundles.length/3)
 const currentBundlePage=Math.min(bundlePage,Math.max(0,bundlePages-1))
 const title=panel?.kind==='product' ? local((selectedProduct ?? panel.product).name,lang) : panel?.kind==='wifi' ? t.wifi : t.filters
 return <div className="mola mola-theme" data-theme={s.theme} style={style} lang={lang}>
  <a href="#mola-menu" className="mola-skip">{t.skip}</a>
  <Header settings={s} lang={lang} actions={!panel && <WelcomeAnnouncements lang={lang}/>}/>
  <main className="mola-wrap">
   <Hero announcements={s.announcements ?? [s.announcement]} lang={lang} name={s.name} onExplore={toMenu}/>
   {bundles.length>0 && <section className="mola-bundles" aria-label={lang==='tr'?'Kampanyalar':'Offers'}><div className="mola-bundles-heading"><div><span>{lang==='tr'?'BİRLİKTE DAHA GÜZEL':'BETTER TOGETHER'}</span><h2>{lang==='tr'?'Kampanyalar':'Special offers'}</h2></div><Gift size={23}/></div><div className="mola-bundle-list">{bundles.slice(currentBundlePage*3,currentBundlePage*3+3).map(({campaign,trigger,reward})=><article className="mola-bundle" key={campaign.id}><span className="mola-bundle-badge">{campaign.percent===100?(lang==='tr'?'İKRAM':'FREE'):`%${campaign.percent}`}</span><p>{lang==='tr'?<><strong>{local(trigger!.name,lang)}</strong> alana <strong>{local(reward!.name,lang)}</strong> {campaign.percent===100?'ücretsiz':`%${campaign.percent} indirimli`}.</>:<>Buy <strong>{local(trigger!.name,lang)}</strong>, get <strong>{local(reward!.name,lang)}</strong> {campaign.percent===100?'free':`${campaign.percent}% off`}.</>}</p><small>{lang==='tr'?'Koşullu teklif · Ekibimize danışın':'Conditional offer · Ask our staff'}</small></article>)}</div>{bundlePages>1 && <nav className="mola-bundle-pagination" aria-label={lang==='tr'?'Kampanya sayfaları':'Offer pages'}><span aria-live="polite">{currentBundlePage+1} / {bundlePages}</span><div><button type="button" disabled={currentBundlePage===0} aria-label={lang==='tr'?'Önceki kampanyalar':'Previous offers'} onClick={()=>setBundlePage(currentBundlePage-1)}><ChevronLeft size={18}/></button><button type="button" disabled={currentBundlePage>=bundlePages-1} aria-label={lang==='tr'?'Sonraki kampanyalar':'Next offers'} onClick={()=>setBundlePage(currentBundlePage+1)}><ChevronRight size={18}/></button></div></nav>}</section>}
   <section className="mola-catalog" aria-labelledby="mola-menu">
    <div className="mola-tools"><h2 id="mola-menu" tabIndex={-1} ref={menuHeading}>{t.heading}</h2>
     <div className="mola-search-tools"><label className="mola-search"><Search size={18}/><input ref={input} value={filters.query} onChange={e=>setFilters({...filters,query:e.target.value})} placeholder={t.search} aria-label={t.search}/>
      {filters.query && <button type="button" onClick={()=>{setFilters({...filters,query:''});input.current?.focus()}} aria-label={t.clear}><X size={15}/></button>}</label>
      <button type="button" className={'mola-filter-button '+(selectedFilters?'active':'')} aria-haspopup="dialog" onClick={quickFilter}><SlidersHorizontal size={17}/>{t.filter}{selectedFilters ? <b>{selectedFilters}</b>:null}</button></div>
    </div>
    <div ref={categoryStart} className="mola-category-anchor"/>
    <nav className="mola-cats" aria-label={t.categories}>{categoryScroll.overflow && <button type="button" className="mola-cat-arrow" aria-label={lang==='tr'?'Önceki kategorileri göster':'Show previous categories'} aria-controls="mola-category-track" disabled={!categoryScroll.left} onClick={()=>categoryTrack.current?.scrollBy({left:-Math.max(160,categoryTrack.current.clientWidth*.65),behavior:reduce?'instant':'smooth'})}><ChevronLeft size={18}/></button>}<div className="mola-cat-track" id="mola-category-track" ref={categoryTrack} onScroll={updateCategoryScroll}>
     {[{id:'',label:t.all,Icon:LayoutGrid},...categories.map(c=>({id:c.id,label:local(c.name,lang),Icon:catIcon(c.name.tr)}))].map(({id,label,Icon})=>{
      const active=filters.category===id
      return <button type="button" key={id} aria-pressed={active} className={'mola-cat '+(active?'selected':'')} onClick={event=>changeCategory(id,event)}>
       {active && <motion.span aria-hidden layoutId="selected-menu-category" transition={reduce?{duration:0}:categorySpring} className="mola-cat-bg"/>}
       <span><Icon size={16}/>{label}</span></button>
     })}
    </div>{categoryScroll.overflow && <button type="button" className="mola-cat-arrow" aria-label={lang==='tr'?'Sonraki kategorileri göster':'Show next categories'} aria-controls="mola-category-track" disabled={!categoryScroll.right} onClick={()=>categoryTrack.current?.scrollBy({left:Math.max(160,categoryTrack.current.clientWidth*.65),behavior:reduce?'instant':'smooth'})}><ChevronRight size={18}/></button>}</nav>
    <p className="mola-sr" role="status">{shown.length} {t.products}</p>
    {favoriteError && <p role="alert">{favoriteError}</p>}
    {shown.length ? <div className="mola-grid mola-results" key={filters.category}>{shown.map(p=><div className="mola-product-wrap" key={p.id}><ProductCard p={p} lang={lang} onSelect={()=>select({kind:'product',product:p})}/>{signedIn && <button type="button" className="mola-favorite" disabled={favoritePending.includes(p.id)} aria-label={(lang==='tr'?'Favorilere ekle veya çıkar: ':'Toggle favorite: ')+local(p.name,lang)} aria-pressed={favorites.includes(p.id)} onClick={()=>void toggleFavorite(p)}><Heart size={19} fill={favorites.includes(p.id)?'currentColor':'none'}/></button>}</div>)}</div> :
      <div className="mola-empty"><BookOpen size={30}/><h3>{products.some(p=>!p.hidden)?t.unmatched:t.empty}</h3>
       {products.some(p=>!p.hidden)?<button type="button" onClick={()=>setFilters(emptyFilters)}>{t.clearAll}</button>:<p>{t.emptyHelp}</p>}</div>}
   </section>
  </main>
  <footer className="mola-wrap mola-footer" aria-label={t.info}><strong>{s.name}</strong><div><p>{t.date}: {formatDate(s.priceDate,lang)}</p><p>{t.vat}</p><p>{t.footer}</p></div></footer>
  <nav className="mola-dock" aria-label={t.quick}>
   {(s.wifiName || s.wifiPassword) && <button type="button" onClick={copyWifi} aria-label={t.password} title={s.wifiName || t.password}>{copied?<Check/>:<Wifi/>}<span>{t.wifi}</span></button>}
   <button type="button" onClick={quickFilter} aria-label={t.filters} aria-haspopup="dialog"><SlidersHorizontal/><span className="mola-dock-wide">{t.filters}</span></button>
   <button type="button" onClick={changeLang} aria-label={t.lang} title={t.lang}><Globe2/><span>{lang.toUpperCase()}</span><ChevronDown className="mola-dock-chevron"/></button>
   {s.mapsUrl && <a href={s.mapsUrl} target="_blank" rel="noreferrer" aria-label={t.maps} title={t.maps}><MapPin/></a>}
   {s.instagramUrl && <a href={s.instagramUrl} target="_blank" rel="noreferrer" aria-label={t.instagram} title={t.instagram}><Instagram/></a>}
  </nav>
  <div aria-live="polite" className="mola-toast-region"><AnimatePresence>{copied && <motion.span className="mola-toast" variants={feedbackVariants} initial={reduce?false:'initial'} animate="visible" exit="exit"><Check size={16}/>{t.copied}</motion.span>}</AnimatePresence></div>
  {panel && <Sheet title={title} desc={panel.kind==='product'?t.detail:title} theme={s.theme} style={style} onClose={close} focusRef={focusRef} lang={lang}>
   {panel.kind==='product' && <Details p={selectedProduct ?? panel.product} lang={lang}/>}
   {panel.kind==='filters' && <FilterContent filters={filters} change={setFilters} lang={lang} count={shown.length} close={close}/>}
   {panel.kind==='wifi' && <div className="mola-wifi-content">{s.wifiName && <p>{t.network}: <strong>{s.wifiName}</strong></p>}
    {s.wifiPassword && <><label>{t.wifiPass}<input readOnly value={s.wifiPassword} onFocus={e=>e.target.select()}/></label><p>{t.manual}</p></>}</div>}
  </Sheet>}
 </div>
}
