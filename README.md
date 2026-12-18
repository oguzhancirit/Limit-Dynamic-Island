# Limit Dynamic Island

Ekranın sağ kenarında küçük bir beyaz nokta. Dokununca açılan siyah panelde üç halka:

| Halka | Gösterdiği |
|---|---|
| 🟣 5 saatlik limit | Claude'un 5 saatlik kullanım penceresinde kullanılan / kalan yüzde |
| 🔴 Haftalık limit | Claude'un haftalık limitinde kullanılan / kalan yüzde |
| 🟢 Duet kredisi | Claude Duet'te harcanan / kalan kredi ($) |

Bir halkaya basınca **Harcanan / Kalan** kartı açılır. Raptiye ile kart sabitlenir. Dişli ile değerler güncellenir.

## Veri nereden geliyor?

Bu limitler için herkese açık bir API yok. Değerleri Claude'da *Ayarlar › Kullanım* ekranından bakıp dişliden girersin: yüzdeler, Duet'te harcanan kredi ve her birinin sıfırlanma zamanı.

Sıfırlanma zamanı gelince ilgili halka kendiliğinden sıfırlanır. Haftalık limit ve Duet kredisi bir sonraki haftaya geçer. 5 saatlik pencere ise ilk mesajla yeniden başladığı için yeni zamanı sen girersin.

## Gizlilik

- Şifre, çerez, API anahtarı **istenmez ve saklanmaz**.
- Değerler sadece tarayıcının `localStorage`'ında kalır; uygulama hiçbir sunucuya istek atmaz.

## Çalıştırma

Derleme yok. `index.html` dosyasını açman yeterli. GitHub Pages için: *Settings › Pages › Branch: main / root*.

## Lisans

MIT
