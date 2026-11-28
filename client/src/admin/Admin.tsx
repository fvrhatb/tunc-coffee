import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react'
import { Bell, BookOpen, Check, ChevronLeft, ChevronRight, Coffee, Gift, Layers3, LayoutDashboard, Pencil, Plus, QrCode, Search, Settings2, Tag, Trash2, Users, SlidersHorizontal } from 'lucide-react'
import type { Category, MenuState, Product } from '../../../shared/model'
import OutputCenter from '../output/OutputCenter'
import Login from './Login'
import Overview from './Overview'
import BulkPrices from './BulkPrices'
import Loyalty from './Loyalty'
import UserDetails from './UserDetails'
import Promotions from './Promotions'
import BundlePromotions from './BundlePromotions'
import Header from '../menu/Header'
import { readableAccent } from '../menu/helpers'
import '../menu/index.css'
import Announcements from './Announcements'
import ProductEditor, { blankProduct } from './ProductEditor'
import SettingsEditor from './SettingsEditor'
import { errorMessage, isDemo, json, request, RequestError } from './api'
import { ErrorNotice, LocalFields, Modal, MoveButtons } from './ui'
import './admin.css'

type Tab = 'overview' | 'products' | 'categories' | 'settings' | 'output' | 'users' | 'loyalty' | 'promotions' | 'announcements'
type Editor = { kind: 'product'; value: Product; isNew: boolean } | { kind: 'category'; value: Category; isNew: boolean } |
  { kind: 'removeProduct'; value: Product } | { kind: 'removeCategory'; value: Category }
const tabs = [ { id: 'overview', label: 'Genel bakış', Icon: LayoutDashboard }, { id: 'products', label: 'Ürünler', Icon: BookOpen }, { id: 'categories', label: 'Kategoriler', Icon: Layers3 },
  { id: 'loyalty', label: 'Sadakat', Icon: Gift }, { id: 'promotions', label: 'İndirimler', Icon: Tag }, { id: 'announcements', label: 'Duyurular', Icon: Bell }, { id: 'settings', label: 'Ayarlar', Icon: Settings2 }, { id: 'output', label: 'QR ve baskı', Icon: QrCode }, { id: 'users', label: 'Kullanıcılar', Icon: Users } ] as const
function tabFromUrl(): Tab {
  const value = new URL(window.location.href).searchParams.get('section')
  return tabs.find(tab=>tab.id===value)?.id ?? 'overview'
}
function AdminSkeleton({tab}:{tab:Tab}) {
 return <div className="adm adm-skeleton-screen" role="status" aria-label="Yönetim paneli yükleniyor"><span className="adm-sr">Yönetim paneli yükleniyor…</span><div aria-hidden="true">
  <header className="adm-top"><div className="adm-top-inner adm-sk-header"><div className="adm-sk-brand"><i className="adm-shimmer adm-sk-logo"/><i className="adm-shimmer adm-sk-brand-text"/></div><i className="adm-shimmer adm-sk-top-button"/></div></header>
  <main className="adm-shell"><div className="adm-sk-nav">{tabs.map(item=><i key={item.id} className="adm-shimmer"/>)}</div>
   <div className="adm-sk-heading"><i className="adm-shimmer adm-sk-kicker"/><i className="adm-shimmer adm-sk-title"/><i className="adm-shimmer adm-sk-description"/></div>
   {tab==='overview' ? <><div className="adm-sk-stats">{[1,2,3,4].map(n=><div className="adm-sk-box" key={n}><i className="adm-shimmer adm-sk-icon"/><i className="adm-shimmer adm-sk-line"/><i className="adm-shimmer adm-sk-number"/></div>)}</div><div className="adm-sk-columns">{[1,2].map(n=><div className="adm-sk-box adm-sk-large" key={n}><i className="adm-shimmer adm-sk-line"/>{[1,2,3].map(i=><i key={i} className="adm-shimmer adm-sk-row"/>)}</div>)}</div></> : <div className="adm-sk-box adm-sk-list"><div className="adm-sk-filters"><i className="adm-shimmer"/><i className="adm-shimmer"/></div>{[1,2,3,4].map(n=><div className="adm-sk-list-row" key={n}><i className="adm-shimmer adm-sk-icon"/><div><i className="adm-shimmer adm-sk-line"/><i className="adm-shimmer adm-sk-short"/></div><i className="adm-shimmer adm-sk-action"/></div>)}</div>}
  </main></div></div>
}
type Account = { id:number; name:string; email:string; role:'user'|'admin'; birth_date:string|null; gender:string|null; gender_description:string|null; isSelf:boolean }
const genderNames:Record<string,string> = {woman:'Kadın',man:'Erkek',nonbinary:'Non-binary',undisclosed:'Belirtmek istemiyor'}
function UserManagement() {
  const [users,setUsers]=useState<Account[]>([])
  const [error,setError]=useState('')
  const [loading,setLoading]=useState(true)
  const [query,setQuery]=useState('')
  const [filter,setFilter]=useState('all')
  const [page,setPage]=useState(0)
  const [saving,setSaving]=useState<number|null>(null)
  const [notice,setNotice]=useState('')
  const [detail,setDetail]=useState<Account|null>(null)
  const [total,setTotal]=useState(0), [pages,setPages]=useState(1), [current,setCurrent]=useState(0), [refresh,setRefresh]=useState(0)
  useEffect(()=>{
    let active=true
    setLoading(true);setError('')
    const timer=window.setTimeout(()=>{
      const params=new URLSearchParams({page:String(page+1),role:filter,search:query.trim()})
      void request<{users:Account[];total:number;pages:number;page:number}>('/api/admin/users?'+params).then(data=>{
        if(active){setUsers(data.users);setTotal(data.total);setPages(data.pages);setCurrent(data.page-1)}
      }).catch(e=>{if(active){setUsers([]);setError(errorMessage(e))}}).finally(()=>{if(active)setLoading(false)})
    },query ? 300 : 0)
    return ()=>{active=false;window.clearTimeout(timer)}
  },[query,filter,page,refresh])
  return <section className="users-page"><header className="users-heading"><div><span>KULLANICI YÖNETİMİ</span><h2>Kullanıcılar</h2><p>Hesapları görüntüle ve erişim yetkilerini yönet.</p></div><div className="users-total"><Users size={20}/><div><strong>{total}</strong><span>kayıtlı hesap</span></div></div></header>
    <div className="users-toolbar"><label className="users-search"><Search size={18} aria-hidden="true"/><span className="adm-sr">Kullanıcı ara</span><input maxLength={100} value={query} onChange={e=>{setQuery(e.target.value);setPage(0)}} placeholder="İsim veya e-posta ara"/></label><label className="users-filter"><span className="adm-sr">Yetkiye göre filtrele</span><select value={filter} onChange={e=>{setFilter(e.target.value);setPage(0)}}><option value="all">Tüm yetkiler</option><option value="admin">Yöneticiler</option><option value="user">Kullanıcılar</option></select></label></div>
    {loading && <p role="status">Kullanıcılar yükleniyor…</p>}
    <ErrorNotice message={error}/>
    {notice && <p role="status" className="users-notice">{notice}</p>}
    {!loading && !users.length && !error && <p className="adm-empty">{total===0?'Henüz kayıtlı kullanıcı yok.':'Aramana uygun kullanıcı bulunamadı.'}</p>}
    <ul className="users-grid">{!loading && users.map(user=><li className="users-card" key={user.id} onClick={event=>{if (!(event.target as HTMLElement).closest('button,select,label')) setDetail(user)}}>
      <div className="users-card-top"><div className="users-avatar" aria-hidden="true">{user.name.trim().split(/\s+/).slice(0,2).map(n=>n[0]).join('').toLocaleUpperCase('tr-TR')}</div><span className={'users-role '+(user.role==='admin'?'users-role-admin':'')}>{user.role==='admin'?'Yönetici':'Kullanıcı'}</span></div>
      <h3>{user.name}{user.isSelf && <span className="users-self">Sen</span>}</h3><p className="users-email">{user.email}</p>
      <div className="users-details"><span>DOĞUM TARİHİ <strong>{user.birth_date ? user.birth_date.slice(0,10).split('-').reverse().join('.') : 'Belirtilmemiş'}</strong></span><span>CİNSİYET <strong>{user.gender ? (user.gender==='self_described' ? user.gender_description : genderNames[user.gender]) || 'Belirtilmemiş' : 'Belirtilmemiş'}</strong></span></div>
      <button type="button" className="users-detail-link" onClick={()=>setDetail(user)}>Kullanıcı detayını gör <ChevronRight size={16}/></button>
      {user.isSelf ? <div className="users-locked"><strong>Kendi hesabın</strong><span>Kendi yetkini değiştiremezsin.</span></div> : <label className="users-control"><span>Hesap yetkisi</span><select aria-label={`${user.name} hesap yetkisi`} value={user.role} disabled={saving!==null} onChange={async e=>{
        const role=e.target.value;setSaving(user.id);setNotice('');setError('')
        try{await request('/api/admin/users/'+user.id+'/role',json('PUT',{role}));setRefresh(n=>n+1);setNotice(`${user.name} için yetki güncellendi.`)}catch(err){setError(errorMessage(err))}finally{setSaving(null)}
      }}><option value="user">Kullanıcı</option><option value="admin">Yönetici</option></select></label>}
    </li>)}</ul>{pages>1 && <nav className="users-pages" aria-label="Kullanıcı sayfaları"><span>Sayfa {current+1} / {pages}</span><div><button type="button" className="adm-icon" aria-label="Önceki sayfa" disabled={current===0} onClick={()=>setPage(current-1)}><ChevronLeft size={18}/></button><button type="button" className="adm-icon" aria-label="Sonraki sayfa" disabled={current>=pages-1} onClick={()=>setPage(current+1)}><ChevronRight size={18}/></button></div></nav>}{detail && <UserDetails id={detail.id} name={detail.name} close={()=>setDetail(null)}/>}</section>
}
const money = (n: number) => `${n.toLocaleString('tr-TR', { maximumFractionDigits: 2 })} TL`
function replaceOrAppend<T extends { id: string }>(rows: T[], row: T) {
  return rows.some(old => old.id === row.id) ? rows.map(old => old.id === row.id ? row : old) : [...rows, row]
}
function swap<T extends {id: string}>(items: T[], id: string, otherId: string) {
  const rows = [...items], first = rows.findIndex(i => i.id === id), second = rows.findIndex(i => i.id === otherId)
  if (first >= 0 && second >= 0) [rows[first], rows[second]] = [rows[second], rows[first]]
  return rows
}

function CategoryEditor({ category, isNew, busy, error, close, save }: {
  category: Category; isNew: boolean; busy: boolean; error: string; close: () => void; save: (row: Category) => void
}) {
  const [name, setName] = useState(category.name)
  return <Modal title={isNew ? 'Kategori ekle' : 'Kategoriyi düzenle'} onClose={() => { if (!busy) close() }}>
    <form className="adm-form" onSubmit={e => { e.preventDefault(); if (!busy) save({ ...category, name }) }}>
      <LocalFields label="Kategori adı" value={name} change={setName} required/><ErrorNotice message={error}/>
      <div className="adm-actions"><button type="button" className="adm-secondary" disabled={busy} onClick={close}>Vazgeç</button>
        <button className="adm-primary" disabled={busy}>{busy ? 'Kaydediliyor…' : 'Kategoriyi kaydet'}</button></div>
    </form></Modal>
}

export default function Admin() {
  const [menu, setMenu] = useState<MenuState | null>(null)
  const [phase, setPhase] = useState<'loading' | 'login' | 'ready' | 'error'>('loading')
  const [tab, setTab] = useState<Tab>(tabFromUrl)
  const [bulk,setBulk]=useState(false)
  const [selected,setSelected]=useState<string[]>([])
  const [editor, setEditor] = useState<Editor | null>(null)
  const [needle, setNeedle] = useState(''), [category, setCategory] = useState('')
  const [productPage,setProductPage]=useState(0)
  const [busy, setBusy] = useState(false), [error, setError] = useState(''), [notice, setNotice] = useState('')
  const [conflict, setConflict] = useState(false)
  const lock = useRef(false)
  const load = useCallback(async () => {
    setPhase('loading'); setEditor(null); setSelected([]); setError(''); setConflict(false)
    try { setMenu(await request<MenuState>('/api/admin/menu')); setPhase('ready') }
    catch (err) { setMenu(null)
      if (err instanceof RequestError && err.status === 401) setPhase('login')
      else { setPhase('error'); setError(errorMessage(err)) }
    }
  }, [])
  useEffect(() => { document.documentElement.lang = 'tr'; document.title = 'Menü yönetimi'; void load() }, [load])
  useEffect(() => {
    const sync=()=>setTab(tabFromUrl())
    window.addEventListener('popstate',sync)
    return ()=>window.removeEventListener('popstate',sync)
  },[])
  useEffect(() => { if (notice) { const timer = window.setTimeout(() => setNotice(''), 4000); return () => window.clearTimeout(timer) } }, [notice])

  async function save(next: MenuState, message: string, clearSelection = false) {
    if (lock.current || conflict) return
    lock.current = true; setBusy(true); setError(''); setNotice('')
    try { setMenu(await request<MenuState>('/api/admin/menu', json('PUT', next))); setEditor(null); setBulk(false); setSelected(current=>clearSelection?[]:current.filter(id=>next.products.some(p=>p.id===id))); setNotice(message) }
    catch (err) {
      if (err instanceof RequestError && err.status === 409) { setConflict(true); setError('Menü başka bir yönetici tarafından değiştirildi. Bu düzenlemeyi kapatıp güncel menüyü yükleyin.') }
      else if (err instanceof RequestError && err.status === 401) { setMenu(null); setEditor(null); setPhase('login') }
      else setError(errorMessage(err))
    } finally { lock.current = false; setBusy(false) }
  }
  function changeTab(next:Tab) {
    const url=new URL(window.location.href)
    if(next==='overview') url.searchParams.delete('section')
    else url.searchParams.set('section',next)
    if(url.href!==window.location.href) window.history.pushState(null,'',url)
    setTab(next)
  }
  function open(next: Editor) { setError(''); setEditor(next) }
  if (phase === 'login') return <div className="adm"><Login onLogin={data => { setMenu(data); setPhase('ready'); setConflict(false); setError('') }}/></div>
  if (phase === 'loading') return <AdminSkeleton tab={tab}/>
  if (phase !== 'ready' || !menu) return <main className="adm adm-shell"><section className="adm-loading"><h1>Menü yönetimi</h1><ErrorNotice message={error}/>
    <button className="adm-primary" onClick={() => void load()}>Yeniden dene</button></section></main>

  const blocked = busy || conflict
  const groups = menu.categories.filter(c => !category || category === c.id)
    .map(c => ({ ...c, rows: menu.products.filter(p => p.categoryId === c.id), visible: menu.products.filter(p => p.categoryId === c.id && `${p.name.tr} ${p.name.en}`.toLocaleLowerCase('tr').includes(needle.trim().toLocaleLowerCase('tr'))) }))
  const filteredProducts=groups.flatMap(group=>group.visible.map(product=>({product,group})))
  const pageCount=Math.ceil(filteredProducts.length/9)
  const currentPage=Math.min(productPage,Math.max(0,pageCount-1))
  const pageProducts=filteredProducts.slice(currentPage*9,currentPage*9+9)
  const visibleIds = pageProducts.map(item=>item.product.id)
  const allVisibleSelected = visibleIds.length>0 && visibleIds.every(id=>selected.includes(id))
  function selectVisible() {
    if(allVisibleSelected) {
      const visible=new Set(visibleIds)
      setSelected(current=>current.filter(id=>!visible.has(id)))
    } else setSelected(current=>[...new Set([...current,...visibleIds])])
  }
  function updateSelected(update:(product:Product)=>Product,message:string) {
    const ids=new Set(selected)
    void save({...menu!,products:menu!.products.map(product=>ids.has(product.id)?update(product):product)},message,true)
  }
  function addProduct() { if (menu?.categories.length) open({ kind: 'product', value: blankProduct(category || menu.categories[0].id), isNew: true }); else changeTab('categories') }
  return <>{isDemo() ? <header className="demo-header"><a href="/">Tunç Coffee</a><a href="https://ferhatb.com/projeler/km05mfwxz">Projeye dön ↗</a></header> : <div className="mola-theme" data-theme={menu.settings.theme} style={{'--ma':readableAccent(menu.settings.accent,menu.settings.theme)} as CSSProperties}><Header settings={menu.settings} lang={menu.settings.defaultLang} adminAuthenticated/></div>}<div className="adm">
    <main className="adm-shell">
      {isDemo() && <div className="demo-banner" role="status"><strong>Yönetim paneli demosu</strong><span>Örnek veriler kullanılır. Değişiklikler kaydedilmez. Sadakat kartını incelemek için 123456 kodunu gir.</span></div>}
      <nav className="adm-nav" aria-label="Yönetim bölümleri">{tabs.map(({ id, label, Icon }) => <button key={id} type="button" aria-current={tab === id ? 'page' : undefined}
        disabled={busy} onClick={() => { changeTab(id); if (!conflict) setError('') }}><Icon size={18}/>{label}</button>)}</nav>
      {conflict && <div className="adm-conflict"><p>Menünün daha yeni bir sürümü var. Yenilemek açık düzenlemeleri kapatır.</p><button className="adm-secondary" onClick={() => void load()}>Güncel menüyü yükle</button></div>}
      {!editor && tab !== 'settings' && <ErrorNotice message={error}/>}
      {tab === 'overview' && <Overview menu={menu} openProducts={()=>changeTab('products')} openOutput={()=>changeTab('output')} editProduct={p=>{changeTab('products');open({kind:'product',value:p,isNew:false})}}/>}
      {tab === 'products' && <section className="product-manager"><div className="adm-section-heading"><div><span className="adm-section-kicker">MENÜ YÖNETİMİ</span><h2>Ürünler</h2><p>Menünü düzenle, fiyatlarını ve ürün durumlarını yönet.</p></div><div className="adm-heading-actions"><button className="adm-secondary" disabled={blocked || !menu.products.length} onClick={()=>{setError('');setBulk(true)}}><SlidersHorizontal size={16}/> Toplu fiyat</button><button className="adm-primary" disabled={blocked} onClick={addProduct}><Plus size={17}/>{menu.categories.length ? 'Ürün ekle' : 'Önce kategori ekle'}</button></div></div>
        <div className="adm-filters product-manager-filters"><label className="adm-search"><Search size={18}/><span className="adm-sr">Ürün ara</span><input type="search" placeholder="Ürün ara" value={needle} onChange={e => {setNeedle(e.target.value);setProductPage(0)}}/></label>
          <label><span className="adm-sr">Kategoriye göre filtrele</span><select value={category} onChange={e => {setCategory(e.target.value);setProductPage(0)}}><option value="">Tüm kategoriler</option>{menu.categories.map(c => <option key={c.id} value={c.id}>{c.name.tr}</option>)}</select></label></div>
        <div className="adm-selection-bar"><label className="adm-select-all"><input type="checkbox" checked={allVisibleSelected} disabled={blocked || !visibleIds.length} onChange={selectVisible}/><span>Bu sayfadakileri seç</span></label>
         <span aria-live="polite">{selected.length ? `${selected.length} ürün seçildi · ` : ''}{filteredProducts.length} ürün bulundu</span>
         {selected.length>0 && <button type="button" className="adm-selection-clear" disabled={blocked} onClick={()=>setSelected([])}>Seçimi temizle</button>}
        </div>
        {selected.length>0 && <div className="adm-selection-actions" aria-label="Seçili ürün işlemleri">
         <strong>{selected.length} ürün seçili</strong><div>
          <button className="adm-secondary" disabled={blocked} onClick={()=>{setError('');setBulk(true)}}>Fiyat değiştir</button>
          <button className="adm-secondary" disabled={blocked} onClick={()=>updateSelected(p=>({...p,soldOut:true}),'Seçili ürünler tükendi olarak işaretlendi.')}>Tükendi yap</button>
          <button className="adm-secondary" disabled={blocked} onClick={()=>updateSelected(p=>({...p,soldOut:false}),'Seçili ürünler mevcut olarak işaretlendi.')}>Mevcut yap</button>
          <button className="adm-secondary" disabled={blocked} onClick={()=>updateSelected(p=>({...p,hidden:true}),'Seçili ürünler gizlendi.')}>Gizle</button>
          <button className="adm-secondary" disabled={blocked} onClick={()=>updateSelected(p=>({...p,hidden:false}),'Seçili ürünler yayınlandı.')}>Yayınla</button>
          <label>Kategoriye taşı <select aria-label="Seçili ürünleri kategoriye taşı" value="" disabled={blocked} onChange={e=>{const destination=e.target.value;if(destination) updateSelected(p=>({...p,categoryId:destination}),'Seçili ürünler taşındı.')}}><option value="">Kategori seç</option>{menu.categories.map(c=><option key={c.id} value={c.id}>{c.name.tr}</option>)}</select></label>
         </div>
        </div>}
        {!groups.some(g => g.visible.length) && <p className="adm-empty">{menu.products.length ? 'Bu seçimle eşleşen ürün bulunamadı.' : 'Menüye ilk ürününüzü ekleyin.'}</p>}
        <ul className="product-card-grid">{pageProducts.map(({product:p,group:g}) => {
          const index = g.rows.findIndex(row => row.id === p.id)
          const move = (other: Product) => void save({ ...menu, products: swap(menu.products, p.id, other.id) }, 'Ürün sırası güncellendi.')
          return <li key={p.id} className={'product-manage-card'+(selected.includes(p.id)?' is-selected':'')}><div className="product-manage-image">{p.image ? <img alt="" loading="lazy" src={p.image}/> : <span className="product-manage-placeholder"><Coffee size={32}/></span>}<label className="product-manage-select"><input className="adm-product-checkbox" type="checkbox" aria-label={p.name.tr+' seç'} checked={selected.includes(p.id)} disabled={blocked} onChange={e=>setSelected(current=>e.target.checked?[...current,p.id]:current.filter(id=>id!==p.id))}/><span>Seç</span></label><span className={'product-manage-badge'+(p.soldOut || p.hidden?' muted':'')}>{p.hidden?'Gizli':p.soldOut?'Tükendi':'Yayında'}</span></div>
            <div className="product-manage-body"><span className="product-manage-category">{g.name.tr}</span><h3>{p.name.tr}</h3><strong className="product-manage-price">{money(p.price)}</strong><div className="product-manage-actions"><button type="button" className={'adm-status' + (p.soldOut ? ' sold' : '')} aria-label={`${p.name.tr} tükendi`} aria-pressed={p.soldOut} disabled={blocked}
              onClick={() => void save({ ...menu, products: replaceOrAppend(menu.products, { ...p, soldOut: !p.soldOut }) }, p.soldOut ? 'Ürün satışta olarak işaretlendi.' : 'Ürün tükendi olarak işaretlendi.')}>
              <i aria-hidden="true"/>{p.soldOut ? 'Tükendi' : p.hidden ? 'Mevcut' : 'Yayında'}</button>
              <MoveButtons name={p.name.tr} up={!blocked && !needle && index > 0 ? () => move(g.rows[index-1]) : undefined} down={!blocked && !needle && index < g.rows.length-1 ? () => move(g.rows[index+1]) : undefined}/>
              <button className="adm-icon" aria-label={`${p.name.tr} düzenle`} disabled={blocked} onClick={() => open({ kind: 'product', value: p, isNew: false })}><Pencil size={17}/></button>
              <button className="adm-icon" aria-label={`${p.name.tr} sil`} disabled={blocked} onClick={() => open({ kind: 'removeProduct', value: p })}><Trash2 size={17}/></button></div></div></li>
        })}</ul>{pageCount>1 && <nav className="product-pagination" aria-label="Ürün sayfaları"><span aria-live="polite">{currentPage+1} / {pageCount} · {filteredProducts.length} ürün</span><div><button type="button" className="adm-icon" aria-label="Önceki ürünler" disabled={currentPage===0} onClick={()=>setProductPage(currentPage-1)}><ChevronLeft size={18}/></button><button type="button" className="adm-icon" aria-label="Sonraki ürünler" disabled={currentPage>=pageCount-1} onClick={()=>setProductPage(currentPage+1)}><ChevronRight size={18}/></button></div></nav>}
      </section>}
      {tab === 'categories' && <section><div className="adm-section-heading"><h2>Kategoriler</h2><button className="adm-primary" disabled={blocked} onClick={() => open({ kind: 'category', value: { id: crypto.randomUUID(), name: { tr: '', en: '' } }, isNew: true })}><Plus size={17}/>Kategori ekle</button></div>
        {!menu.categories.length && <p className="adm-empty">İlk kategorinizi ekleyerek menüyü düzenlemeye başlayın.</p>}
        <ul className="adm-list">{menu.categories.map((c, i) => { const count = menu.products.filter(p => p.categoryId === c.id).length
          const move = (other: Category) => void save({ ...menu, categories: swap(menu.categories, c.id, other.id) }, 'Kategori sırası güncellendi.')
          return <li key={c.id} className="adm-product"><div><h3>{c.name.tr}</h3><small>{c.name.en} · {count} ürün</small></div><div className="adm-item-tools">
            <MoveButtons name={c.name.tr} up={!blocked && i > 0 ? () => move(menu.categories[i-1]) : undefined} down={!blocked && i+1 < menu.categories.length ? () => move(menu.categories[i+1]) : undefined}/>
            <button className="adm-icon" disabled={blocked} aria-label={`${c.name.tr} düzenle`} onClick={() => open({ kind: 'category', value: c, isNew: false })}><Pencil size={17}/></button>
            <button className="adm-icon" disabled={blocked || count > 0} aria-label={`${c.name.tr} sil`} title={count ? 'Önce bu kategorideki ürünleri taşıyın veya silin.' : 'Kategoriyi sil'} onClick={() => open({ kind: 'removeCategory', value: c })}><Trash2 size={17}/></button></div></li> })}</ul>
      </section>}
      {tab === 'settings' && <section><div className="adm-section-heading"><h2>Kafe ayarları</h2></div><SettingsEditor key={menu.revision} initial={menu.settings} busy={blocked} error={error}
        save={settings => void save({ ...menu, settings }, 'Kafe ayarları kaydedildi.')}/></section>}
      {tab === 'output' && <section><OutputCenter menu={menu}/></section>}
      {tab === 'users' && <UserManagement/>}
      {tab === 'loyalty' && <Loyalty rewardRules={menu.settings.rewardRules}/>}
      {tab === 'promotions' && <><BundlePromotions menu={menu} busy={blocked} save={next=>void save(next,'Ürün kampanyaları güncellendi.')}/><Promotions menu={menu}/></>}
      {tab === 'announcements' && <Announcements/>}
    </main>
    {bulk && <BulkPrices menu={menu} initialSelected={selected} busy={busy} error={error} close={()=>{if(!busy){setBulk(false);setError('')}}} save={next=>void save(next,'Fiyatlar güncellendi.',true)}/>}
    {editor?.kind === 'product' && <ProductEditor product={editor.value} isNew={editor.isNew} categories={menu.categories} busy={busy} error={error} onClose={() => setEditor(null)}
      save={row => void save({ ...menu, products: replaceOrAppend(menu.products, row) }, 'Ürün kaydedildi.')}/>}
    {editor?.kind === 'category' && <CategoryEditor category={editor.value} isNew={editor.isNew} busy={busy} error={error} close={() => setEditor(null)}
      save={row => void save({ ...menu, categories: replaceOrAppend(menu.categories, row) }, 'Kategori kaydedildi.')}/>}
    {(editor?.kind === 'removeCategory' || editor?.kind === 'removeProduct') && <Modal title={`${editor.value.name.tr} silinsin mi?`} onClose={() => { if (!busy) setEditor(null) }}>
      <p className="adm-delete-message">{editor.kind === 'removeCategory' ? 'Kategori' : 'Ürün'} menüden kalıcı olarak silinecek.</p><ErrorNotice message={error}/><div className="adm-actions">
        <button className="adm-secondary" disabled={busy} onClick={() => setEditor(null)}>Vazgeç</button><button className="adm-danger" disabled={blocked} onClick={() => {
          if (editor.kind === 'removeCategory') { setCategory(''); void save({ ...menu, categories: menu.categories.filter(c => c.id !== editor.value.id) }, 'Kategori silindi.') }
          else void save({ ...menu, products: menu.products.filter(p => p.id !== editor.value.id) }, 'Ürün silindi.') }}>Sil</button></div></Modal>}
    <div role="status" aria-live="polite" className={notice ? 'adm-toast' : 'adm-sr'}>{notice && <Check size={16}/>} {notice}</div>
  </div></>
}
