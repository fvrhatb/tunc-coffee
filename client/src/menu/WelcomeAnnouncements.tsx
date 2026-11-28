import { useEffect, useState } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { Bell, X, ArrowRight } from 'lucide-react'
import type { Lang, Localized } from '../../../shared/model'
import { local } from './helpers'

type Announcement={id:number;title:Localized;body:Localized}
export default function WelcomeAnnouncements({lang}:{lang:Lang}) {
 const [items,setItems]=useState<Announcement[]>([])
 const [available,setAvailable]=useState<Announcement[]>([])
 const [index,setIndex]=useState(0)
 const [open,setOpen]=useState(false)
 useEffect(()=>{
  const ctrl=new AbortController()
  fetch('/api/announcements',{signal:ctrl.signal,credentials:'omit',cache:'no-store'})
   .then(async r=>{if(!r.ok)throw Error();return r.json() as Promise<Announcement[]>})
   .then(rows=>{
    let seen:Record<string,number>={}
    try{const saved=JSON.parse(sessionStorage.getItem('tunc-announcement-times')||'{}');if(saved && typeof saved==='object' && !Array.isArray(saved))seen=saved}catch{}
    const pending=rows.filter(row=>!seen[row.id] || Date.now()-seen[row.id]>=30*60*1000)
    setAvailable(rows);setItems(pending);setOpen(pending.length>0)
   }).catch(()=>{})
  return ()=>ctrl.abort()
 },[])
 const current=items[index]
 function dismiss(close=false) {
  if(!current)return
  try{
   const saved=JSON.parse(sessionStorage.getItem('tunc-announcement-times')||'{}')
   const seen=saved && typeof saved==='object' && !Array.isArray(saved)?saved:{}
   sessionStorage.setItem('tunc-announcement-times',JSON.stringify({...seen,[current.id]:Date.now()}))
  }catch{}
  if(close || index+1>=items.length)setOpen(false)
  else setIndex(index+1)
 }
 if(!available.length)return null
 const title=current?local(current.title,lang):'', body=current?local(current.body,lang):''
 return <><button type="button" className="welcome-reopen" aria-label={(lang==='tr'?'Duyurular':'Announcements')+`: ${available.length}`} onClick={()=>{setItems(available);setIndex(0);setOpen(true)}}><Bell size={17}/><span className="welcome-reopen-label">{lang==='tr'?'Duyurular':'Announcements'}</span><span className="welcome-reopen-count">{available.length}</span></button>
 {current && <Dialog.Root open={open} onOpenChange={next=>{if(!next)dismiss(true)}}>
  <Dialog.Portal><Dialog.Overlay className="welcome-overlay"/>
   <Dialog.Content className="welcome-dialog" aria-describedby={body?'welcome-description':undefined}>
    <div className="welcome-icon"><Bell size={22}/></div>
    <Dialog.Close className="welcome-close" aria-label={lang==='tr'?'Kapat':'Close'}><X size={19}/></Dialog.Close>
    <span className="welcome-label">{lang==='tr'?'TUNÇ COFFEE’DEN HABERLER':'NEWS FROM TUNÇ COFFEE'}</span>
    <Dialog.Title className="welcome-title">{title}</Dialog.Title>
    {body && <Dialog.Description id="welcome-description" className="welcome-description">{body}</Dialog.Description>}
    <div className="welcome-actions"><button onClick={()=>dismiss()}>{index+1<items.length?(lang==='tr'?'Sonraki duyuru':'Next announcement'):(lang==='tr'?'Menüyü keşfet':'Explore the menu')} <ArrowRight size={17}/></button>
     {items.length>1 && <span>{index+1} / {items.length}</span>}</div>
   </Dialog.Content>
  </Dialog.Portal>
 </Dialog.Root>}</>
}
