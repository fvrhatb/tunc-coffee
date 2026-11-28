import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Bean, ChevronDown, UserRound } from 'lucide-react'
import type { Lang, Settings } from '../../../shared/model'

export default function Header({settings,lang,actions,adminAuthenticated=false}:{settings:Settings;lang:Lang;actions?:ReactNode;adminAuthenticated?:boolean}) {
 const [role,setRole]=useState<'user'|'admin'|'guest'|null>(adminAuthenticated?'admin':null)
 const [loggingOut,setLoggingOut]=useState(false)
 const [logoutError,setLogoutError]=useState(false)
 const menu=useRef<HTMLDetailsElement>(null)
 useEffect(()=>{
  if(adminAuthenticated){setRole('admin');return}
  const controller=new AbortController()
  fetch('/api/auth/me',{signal:controller.signal,cache:'no-store'})
   .then(async response=>setRole(response.ok ? (await response.json()).role : 'guest'))
   .catch(()=>{if(!controller.signal.aborted)setRole('guest')})
  return ()=>controller.abort()
 },[adminAuthenticated])
 useEffect(()=>{
  const close=(event:PointerEvent)=>{if(menu.current && !menu.current.contains(event.target as Node))menu.current.open=false}
  document.addEventListener('pointerdown',close)
  return ()=>document.removeEventListener('pointerdown',close)
 },[])
 const account=lang==='tr'?'Hesabım':'My account'
 async function logout() {
  if(loggingOut)return
  setLoggingOut(true);setLogoutError(false)
  try {
   const adminResponse=await fetch('/api/admin/logout',{method:'POST',credentials:'same-origin'})
   if(!adminResponse.ok)throw new Error('admin logout failed')
   const response=await fetch('/api/auth/logout',{method:'POST',credentials:'same-origin'})
   if(!response.ok)throw new Error('logout failed')
   window.location.assign('/')
  } catch {setLogoutError(true);setLoggingOut(false)}
 }
 return <header className="mola-header"><div className="mola-wrap mola-header-inner">
  <a href="/" className="mola-brand">{settings.logo ? <img src={settings.logo} alt="" className="mola-brand-logo"/> :
   <span className="mola-emblem"><Bean size={28} strokeWidth={1.5} aria-hidden/></span>}
   <span className="mola-wordmark">{settings.name}</span></a>
  <div className="mola-header-actions">
   {actions}
   <nav className="mola-auth-nav" aria-label={lang==='tr'?'Hesap':'Account'}>
    {role==='user' && <a className="mola-auth-primary" href="/account"><UserRound size={16}/>{account}</a>}
    {(role==='admin' || role==='guest') && <details className="mola-auth-dropdown" ref={menu} onKeyDown={event=>{
     if(event.key==='Escape' && menu.current?.open){event.preventDefault();menu.current.open=false;menu.current.querySelector('summary')?.focus()}
    }}>
     <summary className="mola-auth-primary"><UserRound size={16}/>{role==='admin'?account:(lang==='tr'?'Giriş yap':'Log in')}<ChevronDown size={15}/></summary>
     <div className="mola-auth-menu">
      {role==='admin' ? <><a href="/account">{account}</a><a href="/admin">{lang==='tr'?'Yönetim paneli':'Admin panel'}</a><button type="button" className="mola-auth-logout" disabled={loggingOut} onClick={()=>void logout()}>{loggingOut?(lang==='tr'?'Çıkış yapılıyor…':'Signing out…'):(lang==='tr'?'Çıkış yap':'Log out')}</button>{logoutError && <p role="alert" className="mola-auth-error">{lang==='tr'?'Çıkış yapılamadı. Tekrar dene.':'Could not sign out. Try again.'}</p>}</> :
       <><a href="/account">{lang==='tr'?'Giriş yap':'Log in'}</a><a href="/account?mode=register">{lang==='tr'?'Kayıt ol':'Sign up'}</a></>}
     </div>
    </details>}
   </nav>
  </div>
 </div></header>
}
