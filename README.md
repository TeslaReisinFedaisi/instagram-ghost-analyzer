# 👻 IG Ghost — Instagram Hayalet Takipçi Analiz Eklentisi

> **by bivol** · Manifest V3 Chrome / Edge / Brave / Opera Eklentisi

**IG Ghost**, Instagram'daki son gönderilerine beğeni veya yorum bırakmayan **hayalet (ghost) takipçileri** güvenli hız limitleriyle tespit eden, etkileşim düzeyine göre sınıflandıran ve istersen güvenli hızlarla takipçi listenden çıkarmanı sağlayan, tamamen tarayıcında yerel çalışan bir eklentidir.

---

## ✨ Özellikler (v2.0)

- **Kendi Hesabın + Açık Erişimli Başka Hesaplar (v2.0):** Üstteki **Kendi Hesabım / Başka Hesap** geçişiyle açık erişimli herhangi bir profilin (veya takip ettiğin hesapların) hayalet takipçi analizini salt-okunur modda yapabilirsin. Bir açık profil sayfasındayken eklenti profili otomatik algılayıp **"Bu Profili Analiz Et"** kısayolu sunar.
- **Örneklem Analizi Koruması:** Büyük veya onaylı başka hesaplarda Instagram takipçi listesini ilk ~50–100 kişiyle sınırlandırırsa eklenti bunu sarı **"Örneklem Analizi"** bilgi bandıyla şeffaf biçimde sunar.
- **Görsel Önizlemeli Gönderi Seçici:** Profilindeki son gönderileri kapak görseli, gerçek beğeni/yorum sayısı, tarih ve `Sabitli` / `Reel` / `Albüm` etiketleriyle listeler. Tek tıkla **Son 2**, **Son 3**, **Son 5**, **Tümü** seçebilir veya gönderi linki yapıştırabilirsin.
- **Beğeni + Yorum Etkileşim Sınıflandırması:**
  - **Hayalet (`0 / N`):** Seçilen gönderilerin hiçbirine etkileşim vermeyen takipçiler.
  - **Düşük Etkileşim:** Seçilen gönderilerin yalnızca az bir kısmına etkileşim verenler.
  - **Aktif Takipçiler:** Düzenli beğeni veya yorum bırakanlar.
  - **Beyaz Liste (Koru):** Gerçek arkadaşlarını kalıcı olarak koruma listesine alma.
  - Opsiyonel **"Yorum yapanları da aktif say"** anahtarı varsayılan olarak açıktır.
- **🛡 Takip Ettiklerimi Koru:** Tek tıkla senin de takip ettiğin hesapları önbelleğe alıp hayalet/düşük listelerinden gizler; yakın arkadaşlarını yanlışlıkla çıkarma riskini ortadan kaldırır.
- **Kendi Kendine Öğrenen (Self-Learning) Kalibrasyon:** Sabit `doc_id` kullanmak yerine, tek seferlik 1 tıkla Instagram'ın güncel beğeni/yorum sorgu şablonunu otomatik öğrenir ve tarayıcında saklar.
- **Güvenli Takipçiden Çıkarma (`Remove Follower`):** Seçilen hesapları engellemeden yalnızca takipçi listenden çıkarır. Rastgele bekleme süreleri (`4.0–4.8 sn`), her 5 işlemde otomatik 5 dakikalık mola, canlı işlem günlüğü (`✓`/`✕`) ve **24 saatlik Günlük Güvenli Çıkarma Kotası** (varsayılan `40/gün`) içerir.
- **Eksik Veri (Truncation / Gap) Güvenlik Kilidi:** Instagram beğeni veya takipçi listesini kırpar ya da boş sayfa döndürürse eklenti bunu tespit eder ve yanlışlıkla aktif takipçi çıkarmaman için **Takipçiden Çıkar** butonunu otomatik kilitler.
- **Hibrit Mod (`followers_1.json`):** Çok takipçili hesaplarda Instagram'dan indirdiğin `followers_1.json` dosyasını yükleyip takipçi listesini API'den çekmeden, yalnızca gönderi etkileşimlerini tarayarak saniyeler içinde sonuç alabilirsin.
- **24 Saatlik Checkpoint (Kaldığı Yerden Devam):** Hız limiti (`429`), ağ kopması veya oturum kesintisinde ilerleme kaydedilir; süre dolunca kaldığı yerden devam eder.
- **Modern Shadow DOM Arayüz:** Instagram stilleriyle çakışmayan **Yan Panel (Drawer)** ve **2 sütunlu Geniş Stüdyo** görünümü, **Koyu / Açık Tema**, **TR / EN** dil desteği, **İlk 10 / İlk 25 / Tersini Seç** toplu seçim ve **CSV / TXT / JSON / Pano** dışa aktarma.

---

## 🚀 Kurulum Rehberi (Chrome / Edge / Brave / Opera)

Bu eklenti derleme (`npm` / `webpack`) gerektirmez; doğrudan indirip tarayıcıya yükleyebilirsin:

1. Sağ üstteki yeşil **`<> Code`** → **`Download ZIP`** seçeneğiyle projeyi indir ve ZIP dosyasını bir klasöre çıkar *(veya `git clone https://github.com/TeslaReisinFedaisi/instagram-ghost-analyzer.git` ile klonla)*.
2. Tarayıcı adres çubuğuna aşağıdakini yazıp Enter'a bas:
   - **Chrome / Brave / Opera:** `chrome://extensions`
   - **Microsoft Edge:** `edge://extensions`
3. Sağ üst köşedeki **Geliştirici modu (Developer mode)** anahtarını aç.
4. **Paketlenmemiş öğe yükle (Load unpacked)** butonuna tıkla ve indirdiğin `instagram-ghost-analyzer` klasörünü seç.
5. Araç çubuğundaki yapboz (🧩) simgesinden **IG Ghost** eklentisini sabitleyebilirsin.

---

## 📖 Nasıl Kullanılır?

### 1. Gönderileri Yükleme
1. [instagram.com](https://www.instagram.com/) adresine girip hesabında oturum aç ve **kendi profil sayfana** geç.
2. Sağ alttaki **IG Ghost** butonuna (veya araç çubuğundaki hayalet simgesine) tıklayıp paneli aç.
3. **Son Gönderilerimi Yükle** butonuna tıkla. Profilindeki son gönderiler gerçek beğeni ve yorum sayılarıyla listelenir (varsayılan olarak en yeni 3 gönderi seçili gelir).
4. İstersen `Son 2`, `Son 3`, `Son 5` veya manuel seçim yap; **"Yorum yapanları da aktif say"** tercihini belirle.

### 2. Tek Seferlik Kalibrasyon (İlk Kullanımda)
Instagram beğeni listesinin GraphQL sorgu numarasını periyodik olarak değiştirdiği için ilk analizde kalibrasyon ekranı çıkabilir:
1. Kalibrasyon ekranı açıkken sol tarafta Instagram üzerindeki herhangi bir gönderine tıkla.
2. Gönderinin **"beğenme"** sayısına 1 kez basıp beğenenler listesini aç.
3. Eklenti o anki güncel sorguyu otomatik yakalayıp tarayıcı hafızasına kaydeder ve **analizi kendiliğinden devam ettirir**.
4. Sonraki tüm taramalarda tekrar kalibrasyon yapman gerekmez (`✓ Beğeni Sorgusu: Hazır`).

### 3. Sonuçları İnceleme ve Yönetme
- Üstteki **KPI kartlarından** toplam takipçi, hayalet sayısı/oranı, düşük etkileşim ve aktif takipçi sayılarını gör.
- Yakın arkadaşlarını ve tanıdıklarını korumak için filtre çubuğundaki **🛡 Takip Ettiklerimi Koru** butonunu aktif et veya kişi bazında **Koru (Beyaz Liste)** butonunu kullan.
- Listeyi **CSV**, **TXT**, **JSON** olarak indirebilir veya kullanıcı adlarını panoya kopyalayabilirsin.
- Seçili hayalet hesapları çıkarmak için **Takipçiden Çıkar** butonuna bas (alt çubuktaki **Günlük kota** göstergesini takip ederek güvenli sınırda kalabilirsin).

### 4. Hibrit Mod (Çok Takipçili Hesaplar İçin)
Binlerce takipçin varsa takipçi listesini API üzerinden sayfa sayfa çekmek yerine:
1. Instagram *Hesaplar Merkezi → Bilgilerin ve izinlerin → Bilgilerini indir* bölümünden **JSON** formatında takipçi verini indir (`followers_1.json`).
2. IG Ghost gönderi seçim ekranındaki **Hibrit Takipçi Dosyası → `followers_1.json Yükle`** butonundan dosyanı seç.
3. Analizi başlattığında eklenti yalnızca seçtiğin 2–3 gönderinin etkileşimlerini API'den okur ve saniyeler içinde tamamlanır.

---

## 🔒 Güvenlik ve Gizlilik

- **%100 Yerel Çalışır:** Hiçbir şifre, çerez, kullanıcı adı veya analiz verisi üçüncü parti bir sunucuya gönderilmez; her şey yalnızca kendi tarayıcında işlenir ve `localStorage` / `chrome.storage.local` içinde saklanır.
- **Konservatif Hız Limitleri:** Varsayılan **Çok Güvenli** profilde tarama ve takipçi çıkarma işlemleri arasında rastgele gecikmeler ve periyodik koruma molaları bulunur.
- **Otomatik Kısıtlama Koruması:** Instagram `429` veya işlem engeli döndürürse eklenti işlemi anında durdurur, ilerlemeyi kaydeder ve bekleme süresi önerir.

---

## 🛠 Sorun Giderme

| Durum | Çözüm |
| --- | --- |
| Eklenti mevcut Instagram sekmesinde tepki vermiyor | Eklentiyi yeni yüklediysen veya güncellediysen Instagram sekmesini **F5** ile bir kez yenile. |
| Gönderi kartlarında beğeni sayısı `0` görünüyor | Kendi profil sayfana geçip **F5** ile yeniledikten sonra **Son Gönderilerimi Yükle** butonuna bas. |
| Takipçiden Çıkar butonu kilitli görünüyor | Instagram bir gönderinin beğeni listesini kırptıysa veya boş takipçi sayfası döndürdüyse yanlış işlem yapılmaması için güvenlik kilidi devreye girmiştir; ilgili gönderiyi çıkarıp tekrar analiz edebilirsin. |
| Eski bir sorgu çalışmıyorsa | Sağ üstteki **Ayarlar (⚙) → Sorgu Önbelleğini Sıfırla** butonuna basıp 1 kez yeniden kalibre et. |

---

## 📁 Proje Yapısı

```text
instagram-ghost-analyzer/
├── manifest.json          # Manifest V3 eklenti tanımı
├── background.js          # Arka plan servis çalışanı (rozet & sekme yönetimi)
├── icons/                 # 16px, 48px, 128px hayalet temalı eklenti simgeleri
├── popup/
│   ├── popup.html         # Araç çubuğu popup arayüzü
│   ├── popup.css          # Popup stilleri
│   └── popup.js           # Bağlantı durumu, özet istatistikler & hızlı başlatma
└── content/
    ├── bridge.js          # MAIN world pasif ağ yakalayıcı & Instagram fetch köprüsü
    ├── i18n.js            # Türkçe ve İngilizce dil sözlüğü
    ├── styles.js          # Shadow DOM koyu/açık tema stilleri
    ├── engine.js          # Gönderi/etkileşim analizi, koruma, kota, checkpoint & çıkarma motoru
    └── ui.js              # Shadow DOM analiz stüdyosu arayüzü
```

---

## 🤖 Yapay Zeka Kullanım Beyanı

Bu projenin mimari planlaması, kodlaması, hata ayıklama süreci ve dokümantasyonu **yapay zeka destekli** olarak (Google Antigravity / Gemini) geliştirilmiştir. Proje yönlendirmesi, özellik kararları, gerçek ortam testleri ve yayınlama süreçleri proje sahibi (**bivol**) tarafından yönetilmiş ve doğrulanmıştır.

---

## ⚠️ Yasal Uyarı

Bu araç yalnızca kişisel hesap analizi ve yönetimi için geliştirilmiş bağımsız bir tarayıcı eklentisidir; Instagram veya Meta ile herhangi bir resmi bağlantısı yoktur. Kullanım sorumluluğu tamamen kullanıcıya aittir.

## 📄 Lisans

[MIT License](LICENSE) · Geliştiren: **bivol**
