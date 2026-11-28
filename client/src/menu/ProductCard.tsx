import { useState } from 'react'
import { ArrowUpRight, Coffee, Leaf, Sparkles, Star } from 'lucide-react'
import { badges, type Lang, type Product } from '../../../shared/model'
import { local, money } from './helpers'
import { messages } from './labels'

export function ProductPhoto({ image, priority = false }: { image: string; priority?: boolean }) {
 const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
 return <span className={'mola-photo ' + (status === 'ready' ? 'ready' : '')}>
  {(!image || status === 'error') ? <Coffee className="mola-ph-icon" aria-hidden /> : <>
   {priority && <img className="mola-photo-backdrop" src={image} alt="" aria-hidden="true" decoding="async" />}
   <img className="mola-photo-main" src={image} alt="" decoding="async" loading={priority ? 'eager' : 'lazy'} onLoad={()=>setStatus('ready')} onError={()=>setStatus('error')} />
  </>}
 </span>
}
export function Flags({p,lang}:{p:Product;lang:Lang}) {
 const t = messages[lang]
 if (!p.alcohol && !p.pork) return null
 return <span className="mola-flags">{[p.alcohol && t.alcohol, p.pork && t.pork].filter(Boolean).join(' · ')}</span>
}
export function Price({p,lang}:{p:Product;lang:Lang}) {
 const t = messages[lang]
 return <span className="mola-price">{p.oldPrice !== null && p.oldPrice > p.price && <del><span className="mola-sr">{t.was} </span>{money(p.oldPrice,lang)}</del>}
 <strong><span className="mola-sr">{t.price} </span>{money(p.price, lang)}</strong></span>
}
export default function ProductCard({p,lang,onSelect}:{p:Product;lang:Lang;onSelect:()=>void}) {
 const t = messages[lang]
 const BadgeIcon = { chef: Star, seasonal: Leaf, new: Sparkles }
 return <button type="button" className={'mola-card'+(p.soldOut?' sold':'')} onClick={onSelect} aria-haspopup="dialog">
  <span className="mola-card-picture">
   <ProductPhoto image={p.image} key={p.image}/>
   <span className="mola-badges">{p.soldOut ? <span className="mola-tag sold-tag">{t.sold}</span> : p.badges.slice(0,1).map(b=>{
    const Icon = BadgeIcon[b]
    return <span key={b} className={'mola-tag tag-'+b}><Icon size={12} aria-hidden />{badges[b][lang==='tr'?0:1]}</span>
   })}</span>
  </span>
  <span className="mola-card-body">
   <span className="mola-card-title">{local(p.name,lang)}</span><Flags p={p} lang={lang}/>
   <span className="mola-desc">{local(p.description,lang)}</span>
   <span className="mola-card-bottom"><Price p={p} lang={lang}/><span className="mola-card-arrow"><ArrowUpRight size={16} aria-hidden/></span></span>
  </span>
 </button>
}
