# Limit Dynamic Island

Ekranın sağ kenarında küçük bir beyaz nokta. Dokununca açılan siyah panelde üç halka:

| Halka | Gösterdiği |
|---|---|
| 🟣 Claude token | Bugün kullanılan token / günlük hedef |
| 🔴 Duet · hafta | Bu hafta harcanan Claude Duet kredisi / haftalık limit |
| 🟢 Duet · 24 saat | Son 24 saatte harcanan kredi / 24 saatlik limit |

Bir halkaya basınca **Harcanan / Kalan** kartı açılır. Raptiye ile kart sabitlenir. Dişli ile değerler güncellenir.

## Veri nereden geliyor?

- **Claude Duet kredisi:** Herkese açık bir API yok. Değerleri Claude Duet'te *Ayarlar › Kullanım* ekranından bakıp dişliden girersin.
- **Claude token:** Claude Code kullanıyorsan bilgisayarında şunu çalıştır ve çıkan dosyayı dişlideki *içe aktar* alanından seç:

  ```bash
  npx ccusage@latest daily --json > ccusage.json
  ```

  [ccusage](https://github.com/ryoppippi/ccusage) (MIT) Claude Code'un bilgisayardaki kayıtlarını okur. Bu uygulama sadece seçtiğin dosyayı okur.

## Gizlilik

- Şifre, çerez, API anahtarı **istenmez ve saklanmaz**.
- Değerler sadece tarayıcının `localStorage`'ında kalır; uygulama hiçbir sunucuya istek atmaz.

## Çalıştırma

Derleme yok. `index.html` dosyasını açman yeterli. GitHub Pages için: *Settings › Pages › Branch: main / root*.

Haftalık sıfırlanma varsayılan olarak Pazartesi 22:00 (yerel saat); dişliden değiştirilebilir. Zaman gelince haftalık harcama otomatik sıfırlanır.

## Lisans

MIT
