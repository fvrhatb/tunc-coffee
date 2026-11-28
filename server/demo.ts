import express from 'express'
import { seed } from '../shared/seed'

// Demo is entirely independent of authentication and of the live database.
export function demoRouter(origin: string) {
  const router = express.Router()
  router.use((req,res,next)=>{
    if (req.method === 'GET' || req.method === 'HEAD' || (req.method === 'POST' && req.path === '/loyalty/lookup')) return next()
    res.status(403).json({error:'Demo modunda değişiklik yapılamaz.'})
  })
  const date='2026-11-27 12:00:00'
  const activity=[{id:1,kind:'stamp',receipt_ref:'DEMO-102',operator_name:'Demo barista',created_at:date,name:'Deniz Yılmaz'}]
  const users=[{id:1,name:'Deniz Yılmaz',email:'deniz@example.test',role:'user',birth_date:null,gender:null,gender_description:null,isSelf:false}]
  router.get('/menu',(_req,res)=>res.json({...seed,settings:{...seed.settings,wifiName:'Demo ağı',wifiPassword:'',contact:'',controller:'',mapsUrl:'',instagramUrl:''}}))
  router.get('/announcements',(_req,res)=>res.json([{id:1,title:{tr:'Kahve molasına hoş geldin',en:'Welcome to your coffee break'},body:{tr:'Beş damgada bir kahve bizden.',en:'Enjoy a coffee after five stamps.'},promotionId:null,enabled:true}]))
  router.get('/promotions',(_req,res)=>res.json([{id:1,name:'Öğleden sonra indirimi',productIds:['flat-white'],weekdays:[1,2,3,4,5],startTime:'14:00',endTime:'17:00',percent:20,enabled:true}]))
  router.get('/loyalty/history',(_req,res)=>res.json(activity))
  router.post('/loyalty/lookup',express.json({limit:'1kb'}),(req,res)=>{
    if(req.body?.code !== '123456') return res.status(404).json({error:'Demo için 123456 kodunu kullanın.'})
    res.json({name:'Deniz Yılmaz',stamps:3,rewardMode:false,availableRewards:1,earnedRewards:2,activity:[{kind:'stamp',createdAt:date}],favorites:['Flat White']})
  })
  router.get('/users',(req,res)=>{
    const term=typeof req.query.search==='string'?req.query.search.toLocaleLowerCase('tr-TR').trim():''
    const role=typeof req.query.role==='string'?req.query.role:'all'
    const matches=users.filter(u=>(role==='all'||role===u.role)&&(!term||`${u.name} ${u.email}`.toLocaleLowerCase('tr-TR').includes(term)))
    res.json({users:matches,total:users.length,filtered:matches.length,page:1,pages:1})
  })
  router.get('/users/:id/details',(req,res)=>{
    if(req.params.id!=='1')return res.status(404).json({error:'Demo kullanıcı bulunamadı.'})
    res.json({name:users[0].name,email:users[0].email,role:'user',stamps:3,earned:2,redeemed:1,available:1,activity,favorites:[{id:'flat-white',name:'Flat White'}]})
  })
  router.get('/qr-target',(_req,res)=>res.json({url:origin+'/'}))
  router.use((_req,res)=>res.status(404).json({error:'Demo sayfası bulunamadı.'}))
  return router
}
