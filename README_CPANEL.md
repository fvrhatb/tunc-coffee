# Butik kafe QR menüsü

Her kafe için bir alt alan adı, bir veritabanı ve bir Passenger uygulaması kurulur. Misafirler `/` adresinde menüyü açar. İşletme `/admin` adresinden yayınlanan içeriği düzenler. Masadaki QR doğrudan kafenin kalıcı menü adresini taşır. Ürün ve fiyat değişikliklerinde aynı baskı çalışmaya devam eder.

## 1. Dosyalar

```text
app.js                        Passenger için CommonJS başlangıç dosyası
client/
  index.html                  React giriş belgesi
  vite.config.mts             React + Tailwind v4 yerel derlemesi
  public/images/              Yerel örnek WebP fotoğraflar
  src/main.tsx                Müşteri ve yönetim ekranlarını ayrı yükler
  src/menu/index.css          Liquid Glass, renk, tipografi ve hareket tercihleri
  src/menu/motion.ts          Kategori geçişi ve geri bildirim animasyonları
  src/menu/                   Vitrin, kart, Vaul ürün ve filtre çekmeceleri
  src/admin/                  Oturum, Radix diyalogları, ürün ve marka düzenleme
  src/output/                 SVG/PNG karekod, A4 baskı, JSON ve CSV
  dist/                       Express'in sunduğu derlenmiş müşteri ve admin dosyaları
shared/model.ts               Tipler, 14 alerjen, rozet ve diyet sözlüğü
shared/seed.ts                İsteğe bağlı iki dilli örnek menü
server/
  index.ts, app.ts            Başlatma, API, statik dosyalar ve SPA yönlendirmesi
  auth.ts, upload.ts          Oturumlar, giriş sınırlaması ve WebP kabulü
  catalog.ts, db.ts           Doğrulama, fiyat tarihi ve işlem bütünlüğü
  init.ts                     İlk yönetici, katalog ve parola yenileme
  dist/                       Node.js'in çalıştıracağı derlenmiş JavaScript
database/schema.sql           InnoDB tabloları ve ilişkiler
scripts/package_cpanel.py     Derlenmiş dosyaları kurulum ZIP'ine alır
```

## 2. Paketi hazırlama

Teslim edilen **butik-qr-cpanel.zip** derlenmiştir. Kaynak kodu değiştirdiğinizde proje kökünde aşağıdaki komutlarla yeniden üretin. Paket aracı Python 3 standart kütüphanesini kullanır. Vite, Tailwind, fontlar ve React yerel derleme bağımlılıklarıdır.

```sh
npm ci
npm run build
npm test
python scripts/package_cpanel.py
```

Node.js 20.19+ uyumluluğu korunur. Node.js 20'nin resmî desteği sona erdiğinden yeni üretim kurulumunda sağlayıcının sunduğu desteklenen ve güncel yamaları alan LTS sürümünü seçin. [Node.js sürüm tablosu](https://nodejs.org/en/about/previous-releases)

## 3. cPanel hesabını hazırlama

1. Pakette **Setup Node.js App** özelliği, MySQL veya MariaDB, HTTPS ve uygulama kullanıcısına yazılabilir kalıcı bir klasör bulunmalı. Alt alan adının DNS kaydını ve SSL sertifikasını doğrulayın. Menü kök URL'de çalışır, örneğin `https://menu.kafeadi.com/`.
2. **MySQL Database Wizard** üzerinden bu kafeye özel veritabanını ve kullanıcıyı oluşturun. Kullanıcıyı yalnızca bu veritabanına yetkilendirin. cPanel'in eklediği hesap öneki dâhil tam isimleri kaydedin.
3. phpMyAdmin'de doğru veritabanını seçip **İçe Aktar** ile `database/schema.sql` dosyasını çalıştırın. Fiyatlar TL olarak `DECIMAL(10,2)` alanlarında, porsiyonlar, alerjenler ve iki dilli açıklamalar JSON alanlarında tutulur.
4. **Setup Node.js App → Create Application** ekranında Production modunu seçin. Örnek Application root `apps/kafe-menu`, Application URL `menu.kafeadi.com/`, Application startup file `app.js`. Uygulama kökünü `public_html` dışında tutun. ZIP'i bu köke açın. `app.js` ile `package.json` doğrudan kökte görünmeli.
5. **Environment Variables** alanlarını aşağıdaki gibi doldurup kaydedin. Panel tarafından sağlanan `PORT` varsa onu koruyun. Sayısal `PORT` sağlamayan kurulumlarda örneğin `8080` değerini ortam değişkeni olarak girin. Uygulama tek kez bu değeri dinler. Passenger normal otomatik bağlama düzeninde dinleyiciyi kendi soketine bağlar. [CloudLinux Node.js Selector](https://docs.cloudlinux.com/cloudlinuxos/lve_manager/) · [Passenger port bağlama davranışı](https://www.phusionpassenger.com/docs/advanced_guides/in_depth/node/reverse_port_binding.html)

| Değişken | Örnek veya açıklama |
| --- | --- |
| NODE_ENV | production |
| PORT | Panelin sayısal değeri veya panelde tanımladığınız değer |
| PUBLIC_URL | https://menu.kafeadi.com |
| DB_HOST / DB_PORT | Sağlayıcının MySQL adresi ve portu, sıklıkla localhost / 3306 |
| DB_NAME / DB_USER / DB_PASSWORD | Tam veritabanı adı, kullanıcı adı ve güçlü parola |
| UPLOAD_DIR | Önerilen kalıcı mutlak yol, ör. /home/HESAP/menu-media. Varsayılan uygulama kökünde var/uploads |
| TRUSTED_PROXY | İsteğe bağlı. Proxy arkasında gerçek istemci adresi için yalnızca sağlayıcının doğruladığı proxy IP veya CIDR listesi |

## 4. Bağımlılıklar ve ilk yönetici

Uzak MySQL bağlantısında doğrulanabilir CA sertifikası varsa `DB_SSL_CA` kullanın. Yalnızca açıkça kabul edilmiş kendinden imzalı sunucularda `DB_SSL_MODE=unverified` seçeneği bağlantıyı şifreler fakat sunucu kimliğini doğrulamaz; iki ayarı birlikte kullanmayın. cPanel üzerindeki uygulama ve MySQL aynı sunucudaysa sağlayıcının önerdiği yerel bağlantıyı kullanın.

**Setup Node.js App** ekranında gösterilen sanal ortam etkinleştirme komutunu cPanel Terminal'de çalıştırın ve uygulama köküne geçin. CloudLinux'un yönettiği `node_modules` bağlantısını koruyun. ZIP'e geliştirici bilgisayarının `node_modules` dizini girmez. Sunucuda şu komut yalnızca Express, veritabanı ve oturum için gereken paketleri kurar.

```sh
npm install --omit=dev --ignore-scripts --no-audit --no-fund
```

CLI için de aynı veritabanı ayarları gerekir. Panel değişkenlerinin interaktif terminalde tanımlı olup olmadığı sağlayıcıya bağlıdır. Örnekteki adları hesap bilgilerinize göre değiştirin. Gizli değerler terminalde görüntülenmez.

```bash
export DB_HOST=localhost DB_PORT=3306 DB_NAME=HESAP_menu DB_USER=HESAP_menu
read -rsp "Veritabanı parolası: " DB_PASSWORD; echo; export DB_PASSWORD
read -rp "Yönetici kullanıcı adı: " ADMIN_USERNAME; export ADMIN_USERNAME
read -rsp "Yönetici parolası: " ADMIN_PASSWORD; echo; export ADMIN_PASSWORD
node server/dist/server/init.js
unset ADMIN_PASSWORD DB_PASSWORD
```

Parola en az 12 karakter ve bcrypt sınırı nedeniyle en fazla 72 UTF-8 bayt olmalıdır. İlk kurulum yukarıdaki haliyle **boş menü** açar. İki dilli örnek menüyü denemek için ilk çalıştırmada `node server/dist/server/init.js --demo` kullanın. Mevcut kataloğu yeniden çalıştırmak ürünleri korur. Parola yenilemek için aynı kullanıcı adı ve yeni parola ile `--reset-password` kullanın. Bu işlem o yöneticinin açık oturumlarını sonlandırır.

Panelde **Restart** seçin. Terminalden yeniden başlatma destekleniyorsa uygulama kökünde `mkdir -p tmp && touch tmp/restart.txt` kullanılabilir. `/api/menu` JSON yanıtı, `/` menü ekranı ve `/admin` giriş ekranı üzerinden kontrol edin.

## 5. Kafeye teslim

1. **Ayarlar** ekranında marka, logo, çalışma saatleri, renk, tema, dil, misafir Wi-Fi ve bağlantıları girin. Veri sorumlusunun gerçek unvanı ve başvuru iletişimini doldurun. Giriş ekranındaki aydınlatma metnini işletmenin hukuki sebebi, barındırma sağlayıcısı ve aktarım koşulları ile karşılaştırın. Müşteri menüsü izleme çerezi kullanmaz. Yönetim API'sinin sekiz saatlik birinci taraf oturum çerezi üretimde `HttpOnly`, `Secure` ve `SameSite=Strict` kullanır. [KVKK Çerez Uygulamaları Hakkında Rehber](https://www.kvkk.gov.tr/Icerik/7353/Cerez-Uygulamalari-Hakkinda-Rehber)
2. Kategori ve ürünleri girin. Tükenen ürünü tek dokunuşla işaretleyin. Tamamen gizlenen ürün müşteri ekranından ve basılı listeden çıkar. Fotoğraf telefonda Canvas ile WebP'ye çevrilir. Sunucu dosya yapısını, görselin boyutlarını ve dosyanın 150.000 bayttan küçük olduğunu kontrol eder.
3. Örnek menü ve yapay zekâyla üretilen fotoğrafları satışa sunulan gerçek ürünlerle eşleştirin. Fiyat, porsiyon, beslenme beyanı, içerik ve alerjenleri geçerli reçeteyle doğrulayın. Varyasyondaki süt veya başka bir bileşen alerjenleri değiştiriyorsa bunu açıklamada belirtin. Alerjen incelemesi tamamlanmamış ürünler ilgili hariç tutma filtresinde gösterilmez. [Tarım ve Orman Bakanlığı kılavuz açıklaması](https://istanbul.tarimorman.gov.tr/Sayfalar/Detay.aspx?Liste=Duyuru&OgeId=465)
4. Baz fiyatı, indirim öncesi fiyatı, porsiyon veya ilave fiyatını değiştirin. Geçerlilik tarihi İstanbul gününe göre güncellenir. Gerektiğinde **Ayarlar** ekranından elle düzeltilebilir. Eski fiyat girişinin dayanağını işletme kendi kayıtlarında doğrular. İki yönetici aynı sürümü düzenlerse ikinci kayıt çakışma uyarısı verir.
5. **QR ve baskı** ekranından 1600 px PNG veya vektörel SVG indirin. Karekodun çevresindeki beyaz boşluğu koruyun. Gerçek boyutlu mat baskıyı müşterilerin oturduğu mesafeden farklı telefonlarla okutun. Karekodun açtığı HTTPS adresini, masadaki Wi-Fi ve mobil veriyle deneyin.
6. Aynı ekrandan güncel A4 listeyi yazdırın veya tarayıcının **PDF olarak kaydet** hedefini seçin. Tarayıcı üstbilgi/altbilgi seçeneğini kapatın. Her girişteki fiyat listesi ile talep eden misafire verilecek basılı listeyi kasa fiyatlarıyla eşleştirin. Fiyat değiştiğinde mevcut kâğıt çıktıları yenileyin. QR ile içerik/alerjen bilgisine erişim ve personelden alternatif bilgi alma duyurusunu görünür yerde bulundurun. [Ticaret Bakanlığı fiyat listesi rehberi](https://tuketici.ticaret.gov.tr/yayinlar/tuketici-bilgi-rehberi/fiyat-etiketleri-hakkinda-bilgilendirme) · [Tarım ve Orman Bakanlığı](https://istanbul.tarimorman.gov.tr/Sayfalar/Detay.aspx?Liste=Duyuru&OgeId=465)
7. JSON ürün kataloğunu, CSV ise ürün, eski fiyat, porsiyon ve ilave fiyat satırlarını dışa aktarır. Bakanlığa elektronik bildirim gereken bir işletmede güncel bildirim kanalını ve formatını ayrıca doğrulayın.

## 6. Yedekleme, güncelleme ve sorun giderme

Veritabanını cPanel yedeği veya tutarlı bir SQL dökümü ile, `UPLOAD_DIR` dizinini de dosya yedeği ile birlikte saklayın. Yönetici hesabı, marka ayarları ve yüklenen fotoğrafları geri yüklemek için ikisi de gerekir. Yeni sürümün derlenmiş dosyalarını aynı uygulama köküne açın, üretim bağımlılıklarını kilit dosyasına göre güncelleyin ve Passenger'ı yeniden başlatın. Versiyon geri dönüşü için eski dağıtım paketi ile uyumlu veritabanı ve medya yedeğini birlikte tutun.

| Belirti | Kontrol |
| --- | --- |
| Açılış 503 veriyor | Passenger hata günlüğü, `app.js`, `server/dist/server/index.js`, üretim bağımlılıkları, Node sürümü ve sayısal PORT |
| Menü kurulmadı mesajı | Doğru DB_NAME üzerinde şema aktarımı ve ilk yönetici komutu |
| Girişte 403 veya oturum açılmıyor | Adres çubuğundaki HTTPS kökeni ile PUBLIC_URL birebir eşleşmeli. Alt alan adını ve sertifikayı kontrol edin |
| Yönetim girişleri birlikte sınıra takılıyor | Sağlayıcının ters proxy adresini ve istemci IP iletimini doğrulayın. TRUSTED_PROXY değerini doğrulanmış proxy ile sınırlandırın |
| Görsel yüklenemiyor | Uygulama kullanıcısının UPLOAD_DIR yazma izni, tarayıcının Canvas WebP desteği, dosya ve istek sınırları |
| İlk okutma bekliyor | Passenger boşta kalan süreci yeniden açabilir. Sağlayıcının LVE/işlem limitlerini ve veritabanı erişimini kontrol edin |

## 7. Yerel çalışma ve doğrulama

Kaynak klasöründe `npm ci` ve `npm run build` çalıştırın. Boş bir MySQL/MariaDB veritabanına şemayı aktarın. `.env.example` dosyasının yerel `.env` kopyasında adres ve kimlik bilgilerini doldurun. İlk yönetici için geçici olarak ADMIN_USERNAME ve ADMIN_PASSWORD tanımlayıp `node --env-file=.env server/dist/server/init.js --demo` çalıştırın. Daha sonra `node --env-file=.env app.js` ile başlatın ve PUBLIC_URL değerini açın.

Temel kontroller `npm test` ile çalışır. Gerçek veritabanı entegrasyon testi için ayrıca yalnızca denemeye ayrılmış, adı `_test` ile biten bir veritabanı oluşturun. Test komutunun ortamına DB_HOST, DB_PORT, DB_USER, DB_PASSWORD ile bu veritabanının adını TEST_DB_NAME olarak verin. Test kurulum, iki süreçte oturum, eşzamanlı düzenleme, görsel yükleme, QR hedefi ve giriş sınırlamasını kullanır.
