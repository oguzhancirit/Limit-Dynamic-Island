# Limit Dynamic Island

Ekranın sağ kenarında küçük bir beyaz nokta. Üstüne gelince siyah bir şerit akışkan biçimde açılır ve üç halka gösterir:

| Halka | Gösterdiği |
|---|---|
| 🟣 Claude / 5 hours | Claude'un 5 saatlik penceresinde kullanılan / kalan yüzde |
| 🔵 Claude / Weekly | Claude'un haftalık limitinde kullanılan / kalan yüzde |
| 🟢 Claude / Duet | Claude Duet'te harcanan / kalan kredi ($) |

- Halka %80 kullanılınca turuncu, %10 ya da daha az kalınca kırmızı olur.
- Bir halkaya basınca yanından **Harcanan / Kalan / Yenilenir** kartı akarak çıkar. Raptiye paneli açık tutar.
- Alttaki dişli, sekmeli ayarlar paneline dönüşür: *Panel* (halkada ne gösterilsin, Demo / Manuel) ve *Limitler* (değerler ve sıfırlanma zamanları).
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

Bu limitler için herkese açık bir API yok. Değerleri Claude'da *Ayarlar › Kullanım* ekranından bakıp *Limitler* sekmesine girersin. Kaydedince panel Manuel moda geçer.

Sıfırlanma zamanı gelince ilgili halka kendiliğinden sıfırlanır. Haftalık limit ve Duet kredisi bir sonraki haftaya geçer; 5 saatlik pencere ilk mesajla yeniden başladığı için yeni zamanı sen girersin.

## Gizlilik

- Şifre, çerez, API anahtarı **istenmez ve saklanmaz**.
- Değerler yalnızca bu cihazda (`localStorage`) kalır; uygulama hiçbir sunucuya istek atmaz.

## Geliştirme

```bash
npm install
npm start        # masaüstü sürümü
npm run dist     # kurulum dosyası üretir (dist/)
```

Web sürümü için derleme gerekmez: `index.html` dosyasını tarayıcıda açman yeterli.

## Lisans

MIT
