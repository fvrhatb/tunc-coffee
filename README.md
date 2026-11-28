# Tunç Coffee

Butik kafeler için dijital QR menü, müşteri sadakat kartı ve yönetim paneli. Uygulama sipariş veya ödeme almaz.

- Mobil uyumlu Türkçe/İngilizce menü, ürün arama ve filtreler
- Beş damgada kahve ikramı ve barista için sadakat yönetimi
- Ürün, kategori, kampanya ve duyuru yönetimi
- QR kod ve yazdırılabilir fiyat listesi
- Örnek verilerle çalışan salt okunur yönetim paneli: [Demoyu aç](https://coffee.ferhatb.com/admin/demo)

React, TypeScript, Vite, Node.js, Express ve MySQL kullanır.

## Kurulum

Node.js 20.19+ ve MySQL/MariaDB gerekir. `.env.example` dosyasını `.env` olarak kopyalayın ve bağlantı bilgilerini ayarlayın. Ardından `npm ci` ve `npm run build` komutlarını çalıştırın. Veritabanını hazırlama, ilk yönetici oluşturma ve cPanel kurulumu için [kurulum rehberine](README_CPANEL.md) bakın.

Kontroller: `npm test`. Gerçek veritabanı entegrasyon testi için ayrı, adı `_test` ile biten bir test veritabanı gerekir.
