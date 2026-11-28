import { useId, type CSSProperties, type ReactNode, type RefObject } from 'react'
import { Drawer } from 'vaul'
import { motion, useReducedMotion } from 'motion/react'
import { Bean, Cherry, Check, Clock3, Egg, Fish, Flame, Flower2, Grape, Leaf, Milk, Nut, Shell, Shrimp, Sprout, Wheat, X } from 'lucide-react'
import { allergens, badges, diets, type Lang, type PriceRow, type Product, type Settings } from '../../../shared/model'
import { type Allergen, type Filters, local, money } from './helpers'
import { Flags, Price, ProductPhoto } from './ProductCard'
import { messages } from './labels'
import { panelVariants } from './motion'

export function Sheet({title,desc,children,theme,style,onClose,focusRef,lang}:{ title:string;desc:string;children:ReactNode;theme:Settings['theme'];style:CSSProperties;onClose:()=>void;focusRef:RefObject<HTMLElement | null>;lang:Lang }) {
 const reduce = useReducedMotion()
 return <Drawer.Root open onOpenChange={open=>{if(!open) onClose()}} shouldScaleBackground={false} autoFocus>
  <Drawer.Portal><Drawer.Overlay className="mola-scrim"/>
  <Drawer.Content className="mola-sheet mola-theme" data-theme={theme} style={style}
   onCloseAutoFocus={e=>{e.preventDefault();focusRef.current?.focus({preventScroll:true})}}>
   <div className="mola-sheet-top"><span className="mola-handle"/><Drawer.Close aria-label={messages[lang].close} className="mola-close"><X size={18}/></Drawer.Close></div>
   <div className="mola-sheet-scroll" data-vaul-no-drag>
    <Drawer.Title className="mola-sheet-heading">{title}</Drawer.Title>
    <Drawer.Description className="mola-sr">{desc}</Drawer.Description>
    <motion.div variants={panelVariants} initial={reduce ? false : 'initial'} animate="visible">{children}</motion.div>
   </div>
  </Drawer.Content></Drawer.Portal>
 </Drawer.Root>
}

const allergenIcons = { gluten:Wheat,crustaceans:Shrimp,eggs:Egg,fish:Fish,peanuts:Nut,soy:Bean,milk:Milk,nuts:Nut,celery:Leaf,mustard:Flower2,sesame:Sprout,sulphites:Grape,lupin:Cherry,molluscs:Shell }
function PriceTable({title,rows,lang,extra=false}:{title:string;rows:PriceRow[];lang:Lang;extra?:boolean}) {
 if (!rows.length) return null
 return <section className="mola-spec"><h3>{title}</h3>{extra && <p>{messages[lang].ask}</p>}
  <dl className="mola-pricerows">{rows.map((r,i)=><div key={i}><dt>{local(r.name,lang)}</dt><dd>{extra && r.price>0 ? '+' : ''}{money(r.price,lang)}</dd></div>)}</dl></section>
}
export function Details({p,lang}:{p:Product;lang:Lang}) {
 const t=messages[lang], i=lang==='tr'?0:1
 return <div className="mola-detail"><Flags p={p} lang={lang}/>
  <div className="mola-sheet-photo"><ProductPhoto image={p.image} key={p.image} priority/></div>
  <div className="mola-detail-price"><Price p={p} lang={lang}/>{p.soldOut && <span className="mola-chip">{t.sold}</span>}</div>
  <p className="mola-detail-desc">{local(p.description,lang)}</p>
  <div className="mola-info-chips">
   {p.badges.map(b=><span key={b} className="mola-chip">{badges[b][i]}</span>)}
   {p.diets.map(d=><span key={d} className="mola-chip"><Leaf size={14}/>{diets[d][i]}</span>)}
   {p.calories!==null && <span className="mola-chip"><Flame size={14}/>{p.calories} kcal</span>}
   {p.minutes!==null && <span className="mola-chip"><Clock3 size={14}/>{p.minutes} {t.min}</span>}
  </div>
  {local(p.ingredients,lang) && <section className="mola-spec"><h3>{t.ingredients}</h3><p>{local(p.ingredients,lang)}</p></section>}
  <section className="mola-spec"><h3>{t.allergens}</h3>
   {p.allergens.length>0 && <div className="mola-info-chips">{p.allergens.map(a=>{const Icon=allergenIcons[a];return <span className="mola-chip" key={a}><Icon size={14}/>{allergens[a][i]}</span>})}</div>}
   {!p.allergensReviewed ? <p>{t.unknown}</p> : !p.allergens.length && <p>{t.none}</p>}
  </section>
  <PriceTable title={t.sizes} rows={p.sizes} lang={lang}/>
  <PriceTable title={t.options} rows={p.options} lang={lang} extra/>
 </div>
}
function toggle<T,>(values:T[],key:T) {return values.includes(key)?values.filter(x=>x!==key):[...values,key]}
export function FilterContent({filters,change,lang,count,close}:{filters:Filters;change:(filters:Filters)=>void;lang:Lang;count:number;close:()=>void}) {
 const t=messages[lang], i=lang==='tr'?0:1, note=useId()
 return <div className="mola-filter-form">
  <fieldset><legend>{t.diet}</legend><div className="mola-filter-options">
   {(Object.keys(diets) as (keyof typeof diets)[]).map(d=><button type="button" aria-pressed={filters.diets.includes(d)} key={d} onClick={()=>change({...filters,diets:toggle(filters.diets,d)})}>
    {filters.diets.includes(d) ? <Check size={15}/> : <Leaf size={15}/>} {diets[d][i]}</button>)}</div></fieldset>
  <fieldset aria-describedby={note}><legend>{t.avoid}</legend><div className="mola-filter-options">
   {(Object.keys(allergens) as Allergen[]).map(a=>{const Icon=allergenIcons[a];return <button type="button" aria-pressed={filters.allergens.includes(a)} key={a} onClick={()=>change({...filters,allergens:toggle(filters.allergens,a)})}>
    {filters.allergens.includes(a) ? <Check size={15}/> : <Icon size={15}/>} {allergens[a][i]}</button>})}</div>
   <p id={note}>{t.caution}</p></fieldset>
  <div className="mola-filter-actions"><button onClick={()=>change({...filters,allergens:[],diets:[]})}>{t.reset}</button>
  <button className="mola-primary" onClick={close}>{t.show} ({count})</button></div>
 </div>
}
