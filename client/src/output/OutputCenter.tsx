import { useEffect, useState } from 'react'
import { createPortal, flushSync } from 'react-dom'
import QRCode from 'qrcode'
import { ArrowUpRight, Download, FileJson, FileSpreadsheet, Printer, QrCode } from 'lucide-react'
import { allergens, type MenuState } from '../../../shared/model'
import { exportCatalog, priceCsv, printSections } from './catalog'
import './output.css'

function download(name: string, blob: Blob) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = name
  document.body.append(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 5000)
}
const money = (value: number) => value.toLocaleString('tr-TR') + ' TL'
const qrOptions = { margin: 4, errorCorrectionLevel: 'M' as const, width: 1600, color: { dark: '#191512', light: '#ffffff' } }

async function makeQrCard(target: string) {
  const canvas = document.createElement('canvas')
  canvas.width = 2048
  canvas.height = 3072
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Görsel hazırlanamadı')
  const image = new Image()
  await new Promise<void>((resolve, reject) => {
    image.onload = () => resolve()
    image.onerror = () => reject(new Error('Kart görseli yüklenemedi'))
    image.src = '/qr-table-card-clean.png'
  })
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height)
  // Keep the code's four-module quiet zone inside a compact, rounded backing.
  ctx.fillStyle = '#fff'
  ctx.beginPath()
  ctx.roundRect(664, 1864, 720, 720, 46)
  ctx.fill()
  const qr = await QRCode.toCanvas(target, { ...qrOptions, width: 704 })
  ctx.imageSmoothingEnabled = false
  ctx.save()
  ctx.clip()
  ctx.drawImage(qr, 672, 1872, 704, 704)
  ctx.restore()
  return canvas
}

function PaperMenu({ menu }: { menu: MenuState }) {
  const s = menu.settings
  return createPortal(<article className="mola-print">
    <header className="paper-header"><div className="paper-brand"><div>{s.logo && <img src={s.logo} alt=""/>}<div><span>MENÜ &amp; FİYAT LİSTESİ</span><h1>{s.name}</h1></div></div><span className="paper-header-mark">GÜNCEL MENÜ</span></div>
      <div className="paper-meta"><p><span>FİYATLARIN UYGULANMAYA BAŞLAMA TARİHİ</span><strong>{s.priceDate.split('-').reverse().join('.')}</strong></p><p><span>FİYAT BİLGİSİ</span><strong>Tüm fiyatlarımıza KDV dahildir.</strong></p></div>
      <p className="paper-notice">Ürünlerin içerik ve alerjen bilgilerine menü karekodundan erişebilir veya personelimizden basılı ya da sözlü bilgi isteyebilirsiniz.</p>
    </header>
    {printSections(menu).map(({category, products},index) => <section className="paper-category" key={category.id}>
      <h2><span>{String(index+1).padStart(2,'0')}</span>{category.name.tr}</h2>
      {products.map(p => <div className="paper-product" key={p.id}>
        <div className="paper-title"><strong>{p.name.tr}{p.alcohol && ' · Alkol içerir'}{p.pork && ' · Domuz kaynaklı bileşen içerir'}{p.soldOut && ' · Tükendi'}</strong>
          <span>{p.oldPrice !== null && <del>{money(p.oldPrice)}</del>} <b>{money(p.price)}</b></span></div>
        {p.sizes.map((r,i) => <p className="paper-option" key={'s'+i}>{r.name.tr} <strong>{money(r.price)}</strong></p>)}
        {p.options.map((r,i) => <p className="paper-option" key={'o'+i}>{r.name.tr} <strong>+{money(r.price)}</strong></p>)}
        {p.ingredients.tr && <p className="paper-detail"><b>İçindekiler</b> {p.ingredients.tr}</p>}
        <p className="paper-detail"><b>Alerjenler</b> {p.allergens.map(k => allergens[k][0]).join(', ') || (p.allergensReviewed ? 'Beyana tabi alerjen belirtilmedi.' : '')}
          {!p.allergensReviewed && ' Güncel alerjen bilgisini personelimizden doğrulayınız.'}</p>
        {p.calories !== null && <p className="paper-detail"><b>Enerji</b> {p.calories} kcal / porsiyon</p>}
      </div>)}
    </section>)}
  </article>, document.body)
}

export default function OutputCenter({ menu }: { menu: MenuState }) {
  const [target, setTarget] = useState('')
  const [preview, setPreview] = useState('')
  const [card, setCard] = useState<HTMLCanvasElement | null>(null)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  const [paper, setPaper] = useState(menu)
  const [busy, setBusy] = useState(false)
  const [outputError, setOutputError] = useState('')
  useEffect(() => {
    let mounted = true
    const controller = new AbortController()
    setError('')
    void (async () => {
      const response = await fetch(location.pathname.replace(/\/$/,'') === '/admin/demo' ? '/api/demo/admin/qr-target' : '/api/admin/qr-target', { signal: controller.signal, credentials: location.pathname.replace(/\/$/,'') === '/admin/demo' ? 'omit' : 'same-origin' })
      if (!response.ok) throw new Error()
      const { url } = await response.json() as {url: string}
      await document.fonts.ready
      const image = await makeQrCard(url)
      if (mounted) { setTarget(url); setCard(image); setPreview(image.toDataURL('image/png')) }
    })().catch(() => { if (mounted) setError('QR kodu hazırlanamadı. Bağlantıyı ve oturumu kontrol edin.') })
    return () => { mounted = false; controller.abort() }
  }, [attempt])

  async function saveQr(type: 'png' | 'svg') {
    try {
      const blob = type === 'svg'
        ? new Blob([await QRCode.toString(target, { ...qrOptions, type: 'svg' })], { type: 'image/svg+xml' })
        : await new Promise<Blob>((resolve, reject) => {
          QRCode.toCanvas(target, qrOptions).then(canvas =>
            canvas.toBlob(file => file ? resolve(file) : reject(new Error()), 'image/png')).catch(reject)
        })
      download('menu-qr.' + type, blob)
    } catch { setError('QR dosyası indirilemedi. Yeniden deneyin.') }
  }
  function saveCard() {
    card?.toBlob(file => file ? download('tunc-coffee-masa-karti.png', file) : setError('Kart indirilemedi. Yeniden deneyin.'), 'image/png')
  }
  async function issue(format: 'print' | 'json' | 'csv') {
    setBusy(true)
    setOutputError('')
    try {
      const demo = location.pathname.replace(/\/$/,'') === '/admin/demo'
      const response = await fetch(demo ? '/api/demo/admin/menu' : format === 'print' ? '/api/menu' : '/api/admin/menu', { cache: 'no-store', credentials: demo ? 'omit' : 'same-origin' })
      if (!response.ok) throw new Error()
      const current: MenuState = await response.json()
      if (format === 'print') {
        flushSync(() => setPaper(current))
        window.print()
      } else if (format === 'json') {
        download('menu.json', new Blob([JSON.stringify(exportCatalog(current), null, 2)], { type: 'application/json' }))
      } else {
        download('fiyat-listesi.csv', new Blob([priceCsv(current)], { type: 'text/csv;charset=utf-8' }))
      }
    } catch { setOutputError('Güncel fiyatlar alınamadı. Bağlantınızı ve oturumunuzu kontrol edip tekrar deneyin.') }
    finally { setBusy(false) }
  }
  return <div className="output-center">
    <header className="output-heading"><div><span>MENÜ ARAÇLARI</span><h1>QR ve baskı merkezi</h1><p>Menünü paylaş, fiyat listeni yazdır ve verilerini indir.</p></div><a href="/" target="_blank" rel="noreferrer">Menüyü görüntüle <ArrowUpRight size={16}/></a></header>
    <section className="output-qr-card"><div className="output-qr-copy"><div className="output-icon"><QrCode size={22}/></div><span className="output-eyebrow">MASA KAREKODU</span><h2>Menün, masada yerini alsın.</h2><p>Logon ve menü karekodunla hazırlanan kartı indir, bastır ve masalarına yerleştir.</p>
      <div className="output-actions output-downloads"><button className="output-primary" disabled={!card} onClick={saveCard}><Download size={16}/> Masa kartını indir</button>{(['svg','png'] as const).map(type => <button className="output-secondary" key={type} disabled={!target} onClick={() => void saveQr(type)}><Download size={16}/> QR {type.toUpperCase()}</button>)}</div><p className="output-download-hint">Masa kartı: yüksek çözünürlüklü PNG · Karekod: SVG veya PNG</p>
      {error && <p className="output-error" role="alert">{error} <button type="button" onClick={() => setAttempt(n => n+1)}>Yeniden dene</button></p>}
      {target && /^https?:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/i.test(target) && <p className="output-local-note">Bu adres yalnızca bu cihazda çalışır. Baskıdan önce menünün herkese açık adresini ayarlayın.</p>}
    </div><div className="output-qr-preview">{preview ? <img className="output-card-preview" src={preview} alt="Logo ve menü karekodu içeren masa kartı ön izlemesi"/> : <div className="output-qr-placeholder" role="status">{error?'Kart hazırlanamadı':'Kart hazırlanıyor…'}</div>}<p>BASKIYA HAZIR MASA KARTI</p></div></section>
    <div className="output-tool-grid"><section className="output-tool"><div className="output-tool-icon"><Printer size={21}/></div><span className="output-eyebrow">A4 / YAZDIR</span><h2>Basılı fiyat listesi</h2><p>Güncel ürünleri, fiyatları ve içerik bilgilerini yazıcıya veya PDF’e aktar.</p><button className="output-tool-action" disabled={busy} onClick={() => void issue('print')}><Printer size={16}/> Fiyat listesini yazdır <ArrowUpRight size={16}/></button></section>
    <section className="output-tool"><div className="output-tool-icon"><Download size={21}/></div><span className="output-eyebrow">DIŞA AKTAR</span><h2>Menü verileri</h2><p>Ürün kataloğunu saklamak veya fiyatları tabloda incelemek için indir.</p><div className="output-actions"><button className="output-secondary" disabled={busy} onClick={() => void issue('json')}><FileJson size={16}/> JSON indir</button><button className="output-secondary" disabled={busy} onClick={() => void issue('csv')}><FileSpreadsheet size={16}/> CSV indir</button></div></section></div>
    {outputError && <p role="alert">{outputError}</p>}
    <PaperMenu menu={paper}/>
  </div>
}
