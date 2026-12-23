# Limit Dynamic Island

Ekranın sağ kenarında küçük bir beyaz nokta. Üstüne gelince siyah bir şerit akışkan biçimde açılır ve üç halka gösterir:

| Halka | Gösterdiği |
|---|---|
| 🟣 Claude / 5 hours | Claude'un 5 saatlik penceresinde kullanılan / kalan yüzde |
| 🔵 Claude / Weekly | Claude'un haftalık limitinde kullanılan / kalan yüzde |
| 🟢 Claude / Duet | Claude Duet'te harcanan / kalan kredi ($) |

- Halka %80 kullanılınca turuncu, %10 ya da daha az kalınca kırmızı olur.
- Bir halkaya basınca yanından **Harcanan / Kalan / Yenilenir** kartı akarak çıkar. Raptiye paneli açık tutar.
- Alttaki dişli, sekmeli ayarlar paneline dönüşür: *Panel* (halkada ne gösterilsin, Demo / Manuel / Otomatik, Claude bağlantısı) ve *Limitler* (değerler ve sıfırlanma zamanları).
- Şekiller birbirine yapışıp ayrılır (SVG "goo" filtresi), geçişler yaylı animasyonla akar.

## Masaüstü uygulaması

Bilgisayarda ekranın sağ kenarında hep üstte duran sürüm. Fare panelin dışındayken tıklamalar alttaki pencerelere geçer; Dock'ta görünmez, menü çubuğunda küçük bir simgesi olur (oradan *Çık*).

**İndir:** [Releases › latest](../../releases/tag/latest)

- **Mac:** `Limit-Dynamic-Island-mac.dmg` dosyasını aç, uygulamayı *Uygulamalar* klasörüne sürükle. İmzasız olduğu için ilk açılışta macOS uyarır: *Sistem Ayarları › Gizlilik ve Güvenlik* ekranının altında **Yine de Aç**'a bas.
- **Windows:** `Limit-Dynamic-Island-windows.exe` dosyasını çalıştır. SmartScreen uyarırsa *Ek bilgi › Yine de çalıştır*.

Ayarlardaki *Bilgisayar açılınca başlat* ile oturum açılışında kendiliğinden başlar.

Her `main` güncellemesinde GitHub Actions uygulamayı yeniden derleyip bu sürüme koyar.

### Claude Code ile kurulum (Mac)

Claude Code'a "bu repoyu klonla ve masaüstüme kur" demen yeterli. Elle yapmak istersen:

```bash
git clone https://github.com/oguzhancirit/Limit-Dynamic-Island.git
cd Limit-Dynamic-Island
npm run install-mac
```

Kendi bilgisayarında derlendiği için macOS uyarısı çıkmaz.

## Veri nereden geliyor?

**Otomatik (önerilen):** Dişli › *Panel* › **Claude'a bağlan** düğmesine bas ve açılan pencerede claude.ai'ye kendi hesabınla gir. 5 saatlik ve haftalık yüzdeler, sıfırlanma zamanlarıyla birlikte kendiliğinden gelir. Daha önce Manuel moda geçtiysen *Kullanım verisi*ni **Otomatik** yapıp kaydet.

- Gündüz 3 dakikada bir güncellenir; 00:00–01:30 arası 15, 01:30–03:00 arası 30, 03:00–08:00 arası 60 dakikada bir.
- Model çağrısı yapmaz; token ya da limit harcamaz.
- Claude'un Kullanım ekranının okuduğu adresi kullanır. Bu adres resmî olarak belgelenmemiştir; değişirse otomatik güncelleme durabilir.
- Google ile giriş "tarayıcı güvenli değil" derse e-posta ile gir.

**Manuel:** Değerleri Claude'da *Ayarlar › Kullanım* ekranından bakıp *Limitler* sekmesine girersin. Duet kredisi her iki modda da elle girilir.

## Gizlilik

- Şifreni claude.ai'nin kendi giriş sayfasına yazarsın; uygulama şifreyi okumaz ve saklamaz.
- Bağlanırsan claude.ai oturum çerezleri yalnızca bu bilgisayarda, uygulamanın kendi profilinde kalır. **Bağlantıyı kes** bu oturumu siler.
- Uygulama bu oturumla yalnızca claude.ai'den hesap kimliğini ve kullanım bilgisini okur; başka bir sunucuya veri göndermez.
- Bağlanmazsan hiçbir sunucuya istek atmaz. Değerler bu cihazda kalır.

## Geliştirme

```bash
npm install
npm start        # masaüstü sürümü
npm run dist     # kurulum dosyası üretir (dist/)
```

Web sürümü için derleme gerekmez: `index.html` dosyasını tarayıcıda açman yeterli.

## Lisans

MIT
