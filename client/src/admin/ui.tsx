import { useEffect, useRef, useState, type ReactNode } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { ArrowDown, ArrowUp, ImagePlus, X } from 'lucide-react'
import type { Localized } from '../../../shared/model'
import { compressImage, errorMessage, request } from './api'

export function Modal({ title, subtitle, onClose, children }: {
  title: string; subtitle?: string; onClose: () => void; children: ReactNode
}) {
  const opener = useRef(document.activeElement as HTMLElement | null)
  return <Dialog.Root open onOpenChange={open => { if (!open) onClose() }}>
    <Dialog.Portal><Dialog.Overlay className="adm-backdrop" />
      <Dialog.Content className="adm-dialog" {...(!subtitle && { 'aria-describedby': undefined })}
        onCloseAutoFocus={event => { if (opener.current?.isConnected) { event.preventDefault(); opener.current.focus() } }}>
        <div className="adm-dialog-heading"><div><Dialog.Title>{title}</Dialog.Title>
          {subtitle && <Dialog.Description>{subtitle}</Dialog.Description>}</div>
          <button type="button" onClick={onClose} className="adm-icon" aria-label="Kapat"><X size={20}/></button>
        </div>{children}
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>
}

export function LocalFields({ label, value, change, multiline = false, required = false, maxLength }: {
  label: string; value: Localized; change: (value: Localized) => void; multiline?: boolean; required?: boolean; maxLength?: number
}) {
  return <div className="adm-pair">{(['tr','en'] as const).map(lang => <label key={lang}>{label} · {lang.toUpperCase()}
    {multiline ? <textarea rows={2} lang={lang} value={value[lang]} required={required && lang === 'tr'} maxLength={maxLength}
      onChange={event => change({ ...value, [lang]: event.target.value })}/> :
      <input lang={lang} value={value[lang]} required={required && lang === 'tr'} maxLength={maxLength}
        onChange={event => change({ ...value, [lang]: event.target.value })}/>}
  </label>)}</div>
}

export function FileField({ label, value, change, busy }: {
  label: string; value: string; change: (url: string) => void; busy: (active: boolean) => void
}) {
  const [working, setWorking] = useState(false)
  const [error, setError] = useState('')
  const live = useRef(true)
  useEffect(() => { live.current = true; return () => { live.current = false } }, [])
  async function upload(file?: File) {
    if (!file) return
    busy(true); setWorking(true); setError('')
    try {
      const body = new FormData()
      body.append('image', await compressImage(file), 'gorsel.webp')
      const result = await request<{url: string}>('/api/admin/upload', { method: 'POST', body })
      if (live.current) change(result.url)
    } catch (err) { if (live.current) setError(errorMessage(err)) }
    finally { if (live.current) { setWorking(false); busy(false) } }
  }
  return <div className="adm-image-field">
    {value ? <img src={value} alt={`${label} önizlemesi`}/> : <span className="adm-placeholder"><ImagePlus/></span>}
    <div><label>{label}<input type="file" accept="image/png,image/jpeg,image/webp" disabled={working}
      onChange={e => { void upload(e.target.files?.[0]); e.target.value = '' }}/></label>
      {working && <small role="status">Görsel hazırlanıyor ve yükleniyor…</small>}
      {value && <button className="adm-link" type="button" onClick={() => change('')} disabled={working}>Görseli kaldır</button>}
      {error && <p role="alert" className="adm-error">{error}</p>}
    </div>
  </div>
}

export function MoveButtons({ name, up, down }: { name: string; up?: () => void; down?: () => void }) {
  return <div className="adm-arrows"><button type="button" className="adm-icon" disabled={!up} aria-label={`${name} yukarı taşı`} onClick={up}><ArrowUp size={17}/></button>
    <button type="button" className="adm-icon" disabled={!down} aria-label={`${name} aşağı taşı`} onClick={down}><ArrowDown size={17}/></button></div>
}

export function ErrorNotice({ message }: { message: string }) {
  return message ? <p role="alert" className="adm-error">{message}</p> : null
}
