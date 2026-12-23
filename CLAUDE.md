# Limit Dynamic Island: Claude Code için kurulum notu

Kullanıcı "masaüstüme kur" derse, bu repoyu klonladıktan sonra repo klasöründe şunu çalıştır:

```bash
npm run install-mac
```

Bu komut bağımlılıkları kurar, uygulamayı bu Mac için derler, `/Applications` (yazılamıyorsa `~/Applications`) klasörüne kopyalar ve açar. Gereken tek şey Node.js 20 veya üstü; yoksa önce kullanıcıya sor, sonra Homebrew ile `brew install node` kur.

- Uygulama açılınca ekranın sağ kenarında küçük beyaz bir nokta görünür; Dock'ta simgesi olmaz, menü çubuğunda küçük halka simgesi olur.
- Bilgisayar açılışında başlaması için: panelde dişli › Panel › "Bilgisayar açılınca başlat: Açık" › Değişiklikleri kaydet.
- Otomatik limit: kurulumdan sonra kullanıcıya panelde dişli › Panel › "Claude'a bağlan" ile claude.ai'ye kendisinin girmesini söyle (şifreyi sen isteme, girme). Manuel moddaysa "Otomatik"i seçip kaydetmeli. Duet kredisi elle girilir.
- İsteğe bağlı ek kaynak: terminaldeki `claude` için `~/.claude/limit-island/statusline.sh` durum satırı betiği. `~/.claude/settings.json` içine yalnızca kullanıcı isterse ekle, mevcut `statusLine`'ı ezme. Masaüstü uygulamasında çalışmaz.
- Güncellemek için: `git pull` ve yeniden `npm run install-mac`.
- Kod: `index.html`, `style.css`, `app.js` (arayüz), `desktop/main.js` (pencere), `desktop/preload.js`.
- Değerler ve claude.ai oturumu yalnızca bu bilgisayarda, uygulamanın kendi profilinde tutulur. Koda şifre, çerez veya anahtar ekleme; repo herkese açık.
