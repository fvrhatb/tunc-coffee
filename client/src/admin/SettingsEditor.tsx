import { useState } from 'react'
import type { HeroAnnouncement, Settings } from '../../../shared/model'
import { ErrorNotice, FileField, LocalFields } from './ui'

export default function SettingsEditor({ initial, save, busy, error }: {
  initial: Settings; save: (s: Settings) => void; busy: boolean; error: string
}) {
  const [s, setSettings] = useState(initial)
  const [uploading, setUploading] = useState(false)
  const update = <K extends keyof Settings>(key: K, value: Settings[K]) => setSettings(old => ({ ...old, [key]: value }))
  const announcements: HeroAnnouncement[] = s.announcements ?? (s.announcement.tr || s.announcement.en ? [s.announcement] : [])
  return <form className="adm-form adm-settings" onSubmit={e => { e.preventDefault(); if (!uploading && !busy) save(s) }}>
    <fieldset disabled={busy || uploading}><legend>Marka ve görünüm</legend><label>Kafe adı<input required value={s.name} onChange={e => update('name', e.target.value)}/></label>
      <FileField label="Kafe logosu" value={s.logo} change={v => update('logo', v)} busy={setUploading}/>
      <div className="adm-pair"><label>Tema<select value={s.theme} onChange={e => update('theme', e.target.value as Settings['theme'])}><option value="light">Krem taş</option><option value="dark">Koyu espresso</option></select></label>
        <label>Vurgu rengi<input type="color" value={s.accent} onChange={e => update('accent', e.target.value)}/></label></div>
      <label>Varsayılan dil<select value={s.defaultLang} onChange={e => update('defaultLang', e.target.value as Settings['defaultLang'])}><option value="tr">Türkçe</option><option value="en">English</option></select></label>
    </fieldset>
    <fieldset disabled={busy || uploading}><legend>Günün duyurusu ve çalışma saatleri</legend>
      {announcements.map((announcement,index)=>{
        return <div className="adm-option" key={index}>
          <LocalFields label={`Duyuru ${index+1}`} value={announcement} change={value=>update('announcements',announcements.map((item,i)=>i===index?{...item,...value}:item))} multiline/>
          <FileField label={`Duyuru ${index+1} arka plan görseli`} value={announcement.image ?? ''} change={image=>update('announcements',announcements.map((item,i)=>i===index?{...item,image}:item))} busy={setUploading}/>
          <small>Yatay bir görsel tercih edin. Görsel seçilmezse varsayılan arka plan kullanılır.</small>
          <button type="button" className="adm-secondary" onClick={()=>update('announcements',announcements.filter((_,i)=>i!==index))}>Duyuruyu kaldır</button>
        </div>
      })}
      {(s.announcements ?? (s.announcement.tr || s.announcement.en ? [s.announcement] : [])).length<10 && <button type="button" className="adm-secondary" onClick={()=>update('announcements',[...(s.announcements ?? (s.announcement.tr || s.announcement.en ? [s.announcement] : [])),{tr:'',en:''}])}>Duyuru ekle</button>}
      <div className="adm-pair"><label>Açılış saati<input required type="time" value={s.opens} onChange={e => update('opens', e.target.value)}/></label>
        <label>Kapanış saati<input required type="time" value={s.closes} onChange={e => update('closes', e.target.value)}/></label></div>
    </fieldset>
    <fieldset disabled={busy}><legend>İkram kuralları</legend><label>İkram kapsamı ve boyut koşulları<textarea maxLength={600} rows={3} value={s.rewardRules ?? ''} onChange={e=>update('rewardRules',e.target.value)} placeholder="Örn. Belirli kahvelerde geçerlidir; boyut koşullarını buraya yazın."/></label><small>Bu açıklama müşteri hesabında ve ikram işlemi sırasında gösterilir.</small></fieldset>
    <fieldset disabled={busy}><legend>Misafir bağlantıları</legend><div className="adm-pair"><label>Misafir Wi-Fi ağı<input autoComplete="off" value={s.wifiName} onChange={e => update('wifiName', e.target.value)}/></label>
      <label>Misafir Wi-Fi şifresi<input autoComplete="off" value={s.wifiPassword} onChange={e => update('wifiPassword', e.target.value)}/></label></div>
      <label>Google Haritalar bağlantısı<input type="url" value={s.mapsUrl} onChange={e => update('mapsUrl', e.target.value)}/></label>
      <label>Instagram bağlantısı<input type="url" value={s.instagramUrl} onChange={e => update('instagramUrl', e.target.value)}/></label>
    </fieldset>
    <fieldset disabled={busy}><legend>İşletme ve fiyat bilgileri</legend><label>Veri sorumlusunun adı veya ticaret unvanı<input value={s.controller} onChange={e => update('controller', e.target.value)}/></label>
      <label>Veri sorumlusuna başvuru adresi ve iletişim bilgileri<textarea rows={2} value={s.contact} onChange={e => update('contact', e.target.value)}/></label>
      <label>Fiyatların uygulanmaya başlama tarihi<input required type="date" value={s.priceDate} onChange={e => update('priceDate', e.target.value)}/></label>
      <small>Ürün, boyut veya ek seçenek fiyatı değiştiğinde tarih otomatik güncellenir.</small>
    </fieldset>
    <ErrorNotice message={error}/><div className="adm-actions"><button className="adm-primary" disabled={uploading || busy}>{busy ? 'Kaydediliyor…' : 'Ayarları kaydet'}</button></div>
  </form>
}
