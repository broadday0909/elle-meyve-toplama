# 🌳 Altın Bahçe 3D — Büyük Açık Dünya Meyve Hasadı

Three.js ile geliştirilmiş, **yatay (landscape) geniş açılı**, **520×520m** büyük açık dünya 3D meyve toplama oyunu.

## 🌍 3 Ayrı Meyve Bahçesi (Sıralı İlerleme)
1. **🍎 Elma Bahçesi (Batı — Başlangıçta Açık):** 42 elma ağacı (`10 🪙/adet`). **12 Elma** toplayınca kuzey kapısı açılır!
2. **🍐 Armut Bahçesi (Kuzey — 2. Aşama):** 42 armut ağacı (`22 🪙/adet`). **18 Armut** toplayınca doğu kapısı açılır!
3. **🍊 Portakal Bahçesi (Doğu — 3. Aşama):** 44 portakal ağacı (`40 🪙/adet`). Tüm bahçeler açılır!

## 🏡 Köy Meydanı & Binalar
- **🏪 Köy Pazarı:** Elma, Armut ve Portakal satış noktası (`M` / buton).
- **🔨 Geliştirme Kulübesi:** Kademeli ekipman satın alma atölyesi (`U` / buton).
- **Diğer:** Arnavut kaldırımlı meydan, iki çiftlik evi, iki yel değirmeni, gölet iskelesi, nilüfer/lotus çiçekleri, fenerler, banklar, saman balyaları ve yön tabelaları.

## 🎒 4'lük Envanter & Kademeli Eşyalar
Alt kısımdaki **4'lük hotbar (`1`-`4` tuşları veya dokunma)** üzerinden kuşanılır:
1. **🪣 Kova** (`45 🪙`) — Kapasite: `22`
2. **🎒 Çuval** (`140 🪙`, *Kova gerekir*) — Kapasite: `48`, `+%8 Hız`
3. **🛒 El Arabası** (`340 🪙`, *Çuval gerekir*) — Kapasite: `95`, `+%20 Hız`, yakın mıknatıs
4. **🚚 Taşıma Arabası** (`760 🪙`, *El Arabası gerekir*) — Kapasite: `185`, `+%35 Hız`, güçlü mıknatıs

Her eşyanın **1. şahıs ve 3. şahıs 3D modelleri** ayrı ayrı tasarlanmıştır; topladığın meyveler ekipman içinde birikir ve El Arabası / Taşıma Arabası tekerlekleri yürürken döner!

## 🎮 Kontroller
- **Telefon (Yatay):** Sol joystick yürü, sağ ekran bak, **✋** veya meyveye dokunarak topla, **⚡** koş, **⬆** zıpla.
- **PC:** `WASD` yürü, `Shift` koş, `Boşluk` zıpla, `Fare / Sol Tık / E` bak & topla, `1-4` envanter, `M` pazar, `U` geliştirme kulübesi, `V` 1./3. şahıs kamera.

## ✨ Grafik & Ambiyans
- `520×520m` arazi + kabartma (`bumpMap`) çimen/toprak + arnavut kaldırımı meydan + prosedürel kabuk, ahşap, çuval, çinko kova ve portakal kabuğu dokuları.
- `PCFSoftShadowMap` gölgelendirme, üç noktalı aydınlatma, prosedürel gökyüzü kubbesi, **340 çam ağacı**, **850 kır çiçeği**, **1100 çimen tutamı**, süzülen kuşlar, kelebekler ve yumuşak ışıklı polen zerreleri.
- Web Audio API ile sürekli esen hafif rüzgâr ambiyansı, kuş cıvıltıları, ayak sesleri, toplama, satış ve bahçe kilidi açılış fanfarı.
