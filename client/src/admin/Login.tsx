import { useEffect, useState } from 'react'
import { ArrowLeft, Coffee, LockKeyhole } from 'lucide-react'
import type { MenuState } from '../../../shared/model'
import { errorMessage, json, request } from './api'
import { ErrorNotice, Modal } from './ui'

function Privacy({ close }: { close: () => void }) {
  const [details, setDetails] = useState<MenuState['settings'] | null>(null)
  const [failed, setFailed] = useState(false)
  useEffect(() => { let open = true
    request<MenuState>('/api/menu').then(result => { if (open) setDetails(result.settings) }).catch(() => { if (open) setFailed(true) })
    return () => { open = false }
  }, [])
  return <Modal title="Zorunlu oturum çerezi" onClose={close}><div className="adm-prose">
    <p>{details ? `Veri sorumlusu: ${details.controller || details.name}.` : failed ? 'Veri sorumlusu bilgisi şu anda yüklenemiyor.' : 'İşletme bilgileri yükleniyor…'}</p>
    <p>Yönetici girişi sırasında kullanıcı adı, giriş denemesi bilgileri ve oturum tanımlayıcısı elektronik ortamda otomatik olarak işlenir. Amaç, yetkili kullanıcıların oturumunu sürdürmek ve panelin güvenliğini sağlamaktır. Hukuki sebep, KVKK madde 5/2-f kapsamındaki meşru menfaattir.</p>
    <p>Birinci taraf <code>qr_admin</code> çerezi yönetim API’sinde kullanılır ve sekiz saat geçerlidir. Başarısız girişlere ilişkin hesap ve bağlantı adresi özetleri, deneme sınırının uygulanması için on beş dakika süreyle değerlendirilir.</p>
    <p>Bu veriler, barındırma hizmetinin yürütülmesi için hizmet sağlayıcı tarafından işlenebilir ve kanunen gerekli olduğunda yetkili mercilere aktarılabilir.</p>
    <p>KVKK madde 11 kapsamındaki bilgi alma, düzeltme, silme ve diğer haklarınız için veri sorumlusuna başvurabilirsiniz.</p>
    {details?.contact && <p className="adm-contact">{details.contact}</p>}
    <button type="button" className="adm-primary" onClick={close}>Kapat</button>
  </div></Modal>
}

export default function Login({ onLogin }: { onLogin: (menu: MenuState) => void }) {
  const [privacy, setPrivacy] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  return <main className="adm-login"><section className="adm-login-card"><div className="adm-login-mark"><Coffee size={30}/></div><h1>Yönetici girişi</h1>
    <form className="adm-form" onSubmit={async e => {
      e.preventDefault(); if (busy) return
      const fields = new FormData(e.currentTarget); setBusy(true); setError('')
      try { await request('/api/admin/login', json('POST', { username: fields.get('username'), password: fields.get('password') }))
        onLogin(await request<MenuState>('/api/admin/menu'))
      } catch (err) { setError(errorMessage(err)) } finally { setBusy(false) }
    }}><label>Kullanıcı adı<input name="username" autoComplete="username" required autoCapitalize="none" spellCheck={false}/></label>
      <label>Şifre<input name="password" type="password" autoComplete="current-password" required/></label>
      <ErrorNotice message={error}/><button className="adm-primary" disabled={busy}><LockKeyhole size={16}/>{busy ? 'Giriş yapılıyor…' : 'Giriş yap'}</button>
    </form><button className="adm-link" onClick={() => setPrivacy(true)}>Zorunlu oturum çerezi aydınlatma metni</button>
    <a href="/" className="adm-back-link"><ArrowLeft size={16}/> Menüye dön</a></section>{privacy && <Privacy close={() => setPrivacy(false)}/>}</main>
}
