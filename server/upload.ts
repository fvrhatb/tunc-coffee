import { randomUUID } from 'node:crypto'
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import multer from 'multer'
import {HttpError} from './catalog'
const limit = 150_000
export const receiveImage = multer({storage:multer.memoryStorage(),limits:{fileSize:limit,files:1,fields:0,parts:2}}).single('image')

// Accept the still-image WebP variants produced by browser canvas encoders.
export function checkWebp(data: Buffer) {
  const reject = () => { throw new HttpError(422,'150 KB altında, geçerli bir WebP görseli yükleyin.') }
  const tag = (i:number) => data.toString('ascii',i,i+4)
  if (data.length < 24 || data.length >= limit || tag(0)!=='RIFF' || tag(8)!=='WEBP' || data.readUInt32LE(4)!==data.length-8) reject()
  let imageCount=0, cursor=12
  while (cursor < data.length) {
    if (cursor+8>data.length) reject()
    const chunk=tag(cursor), size=data.readUInt32LE(cursor+4), i=cursor+8
    if (size === 0 || i+size>data.length) reject()
    let width=0,height=0
    if (chunk==='VP8 ') {
      if (size <= 10 || (data[i]&1)!==0 || data.readUIntLE(i+3,3)!==0x2a019d) reject()
      width=data.readUInt16LE(i+6)&0x3fff
      height=data.readUInt16LE(i+8)&0x3fff
      imageCount++
    } else if (chunk==='VP8L') {
      if (size <= 5 || data[i]!==0x2f || data[i+4]>>5) reject()
      const packed=data.readUInt32LE(i+1)
      width=1+(packed&0x3fff)
      height=1+((packed>>>14)&0x3fff)
      imageCount++
    } else if (chunk==='VP8X') {
      if (size!==10 || cursor!==12 || (data[i]&0x02)) reject()
      width=data.readUIntLE(i+4,3)+1
      height=data.readUIntLE(i+7,3)+1
    } else if (chunk!=='ALPH' && chunk!=='ICCP') reject()
    if ((chunk.startsWith('VP8')) && (!width || !height || width>4096 || height>4096)) reject()
    cursor=i+size+(size%2)
  }
  if (imageCount!==1 || cursor !==data.length) reject()
}
export async function storeWebp(file: Express.Multer.File | undefined, directory: string) {
  if (!file || file.mimetype !== 'image/webp') throw new HttpError(422,'WebP görseli gerekli.')
  checkWebp(file.buffer)
  const name=randomUUID()+'.webp'
  await mkdir(directory,{recursive:true})
  await writeFile(path.join(directory,name),file.buffer,{flag:'wx',mode:0o640})
  return {url:'/uploads/'+name}
}
