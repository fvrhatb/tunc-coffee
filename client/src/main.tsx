import { createRoot } from 'react-dom/client'
import '@fontsource/poppins/400.css'
import '@fontsource/poppins/500.css'
import '@fontsource/poppins/600.css'
import '@fontsource/poppins/700.css'
import './base.css'

// Keep both imports in separate loader functions. Each route has its own CSS preload list.
const screens = {
  admin: () => import('./admin/Admin'),
  account: () => import('./account/Account'),
  menu: () => import('./menu/Menu'),
}
const route = /^\/admin(?:\/|$)/.test(location.pathname) ? 'admin' : /^\/account(?:\/|$)/.test(location.pathname) ? 'account' : 'menu'
const entry = screens[route]()
entry.then(({ default: Screen }) => createRoot(document.getElementById('root')!).render(<Screen />))
  .catch(() => {
    const root = document.getElementById('root')!
    root.textContent = 'Ekran yüklenemedi. Bağlantınızı kontrol edin. '
    const retry = document.createElement('button')
    retry.textContent = 'Yeniden dene'
    retry.onclick = () => location.reload()
    root.append(retry)
  })
