# Tunç Coffee

Butik kafeler için iki dilli dijital QR menü, müşteri sadakat kartı ve yönetim paneli. Sipariş veya ödeme almaz.

- Ürünler, kategoriler, alerjenler, kampanyalar ve duyurular
- Beş damgada kahve ikramı, süreli müşteri kodları ve barista işlemleri
- QR kod, basılı fiyat listesi ve veri dışa aktarma
- E-posta ve parola ile müşteri hesabı; isteğe bağlı Google girişi
- [Salt okunur yönetim paneli demosu](https://coffee.ferhatb.com/admin/demo)

React, TypeScript, Vite, Node.js, Express ve MySQL ile geliştirilmiştir.

## Yerel kurulum

Node.js 20.19 veya üzeri (güncel LTS önerilir), npm ve MySQL ya da MariaDB gerekir. Önce boş bir veritabanı ve bu veritabanında tablo oluşturma yetkisi olan bir kullanıcı oluşturun. Gerçek işletme verilerini etkilememek için yeni, ayrı bir veritabanı kullanın.

1. Depoyu klonlayın ve klasörüne girin:

   ```sh
   git clone https://github.com/fvrhatb/tunc-coffee.git
   cd tunc-coffee
   ```

2. Ortam dosyasını oluşturun: Windows PowerShell'de `Copy-Item .env.example .env`, macOS/Linux'ta `cp .env.example .env` çalıştırın. `.env` dosyasında `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `ADMIN_USERNAME` ve `ADMIN_PASSWORD` değerlerini doldurun. Yönetici parolası en az 12 karakter ve en fazla 72 bayt olmalıdır. `PORT` ile `PUBLIC_URL` adresindeki port eşleşmelidir.

3. Bağımlılıkları kurun ve uygulamayı hazırlayın:

   ```sh
   npm ci
   npm run setup -- --demo
   npm start
   ```

   Kurulum tabloları, ilk yöneticiyi ve örnek menüyü oluşturur. Boş menüyle başlamak için ikinci komutta `-- --demo` bölümünü kaldırın. Mevcut menü yeniden kurulurken üzerine yazılmaz. Kaynak kod ve örnek veriler canlı işletmenin veritabanını veya müşteri bilgilerini içermez.

4. Varsayılan ayarlarla `http://127.0.0.1:8080` adresini, yönetim paneli için `http://127.0.0.1:8080/admin` adresini açın. Yönetim için `.env` dosyasındaki yönetici bilgilerini kullanın. `.env` otomatik okunur; sistemde zaten tanımlı ortam değişkenleri önceliklidir.

## Google ile giriş

Google OAuth yapılandırması isteğe bağlıdır. Google Cloud'da bir Web uygulaması OAuth istemcisi oluşturun, `.env` dosyasındaki `GOOGLE_CLIENT_ID` ve `GOOGLE_CLIENT_SECRET` alanlarını doldurun. Yetkili yönlendirme URI'sine `PUBLIC_URL` değerini izleyen `/api/auth/google/callback` yolunu ekleyin; örneğin `http://127.0.0.1:8080/api/auth/google/callback`. Google test modundaysa giriş yapacak hesapları test kullanıcısı olarak ekleyin. Değişiklik sonrası uygulamayı yeniden başlatın.

## Diğer komutlar

- `npm test`: otomatik testler. Gerçek veritabanı testi için ayrıca adı `_test` ile biten ayrı bir veritabanı gerekir.
- `npm run build`: sunucuyu ve arayüzü derler.
- `npm run setup -- --reset-password`: `.env` içindeki yönetici parolasını yeniler ve yöneticinin mevcut oturumlarını kapatır.

cPanel ve Passenger ile yayınlamak için [cPanel kurulum rehberine](README_CPANEL.md) bakın. `.env` ve özel anahtarları GitHub'a yüklemeyin; bu dosyalar `.gitignore` ile dışlanır.
