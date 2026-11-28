import type { MenuState, Product } from '../shared/model'
import type { Db } from './db'
import type { RowDataPacket } from 'mysql2/promise'

export type Promotion={id:number;name:string;productIds:string[];weekdays:number[];startTime:string;endTime:string;percent:number;enabled:boolean}
function parse<T>(value: unknown):T {return typeof value==='string'?JSON.parse(value):value as T}
export async function getPromotions(db:Db):Promise<Promotion[]> {
 const [rows]=await db.query<RowDataPacket[]>('SELECT * FROM menu_promotions ORDER BY id DESC')
 return rows.map(row=>({id:row.id,name:row.name,productIds:parse(row.product_ids),weekdays:parse(row.weekdays),startTime:row.start_time,endTime:row.end_time,percent:Number(row.percent),enabled:!!row.enabled}))
}
export function isActive(p:Promotion,now:Date) {
 const parts=new Intl.DateTimeFormat('en-US',{timeZone:'Europe/Istanbul',weekday:'short',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(now)
 const weekday=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].indexOf(parts.find(x=>x.type==='weekday')!.value)
 const time=parts.find(x=>x.type==='hour')!.value+':'+parts.find(x=>x.type==='minute')!.value
 if(p.startTime<p.endTime)return p.enabled && p.weekdays.includes(weekday) && time>=p.startTime && time<p.endTime
 return p.enabled && ((p.weekdays.includes(weekday) && time>=p.startTime) || (p.weekdays.includes((weekday+6)%7) && time<p.endTime))
}
export function discountedMenu(menu:MenuState,promotions:Promotion[],now=new Date()):MenuState {
 const active=promotions.filter(p=>isActive(p,now))
 const price=(value:number,percent:number)=>Math.round(value*(100-percent))/100
 return {...menu,products:menu.products.map((product:Product)=>{
  const percent=Math.max(0,...active.filter(p=>p.productIds.includes(product.id)).map(p=>p.percent))
  if(!percent)return product
  return {...product,oldPrice:product.oldPrice ?? product.price,price:price(product.price,percent),sizes:product.sizes.map(row=>({...row,price:price(row.price,percent)}))}
 })}
}
