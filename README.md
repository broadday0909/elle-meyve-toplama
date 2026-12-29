# 🌳 Altın Bahçe 3D — Büyük Açık Dünya Meyve Toplama Oyunu

Three.js ile yapılmış, hem bilgisayarda hem de telefonda doğrudan tarayıcıdan oynanabilen **380×380m 3D açık dünya meyve toplama oyunu**.

## 🌍 Dünya & Bölgeler
- **🏡 Köy Meydanı (Düz Teras):** Işık sütunlu Pazar Standı, iki çiftlik evi/ahır, saman balyaları, dönen yel değirmeni, taş su kuyusu, fenerler ve yön tabelaları.
- **🍎 Elma & Armut Korusu:** Geniş batı ormanı (~46+ meyve ağacı).
- **🍊 Narenciye Vadisi:** Güney portakal bahçesi (~46+ meyve ağacı).
- **🍑 Şeftali Tepesi:** Kuzeyde pembe çiçekli bahar tepesi (~48+ meyve ağacı).
- **🌟 Altın Zirve:** Doğuda altın kemer anıtı altında nadir **Altın Elma** ağaçları (`+100 🪙`).
- **💧 Zümrüt Gölet:** Dalga dokulu su, ahşap iskele, nilüferler ve lotus çiçekleri.
- **Doğa & Atmosfer:** `InstancedMesh` ile **240+ çevre çam ağacı**, **650+ kır çiçeği**, **900+ çimen tutamı**, prosedürel gökyüzü kubbesi (sky dome), süzülen kuşlar, altın polen zerreleri, kelebekler ve devriye gezen arılar.

## 🎮 Kontroller
- **Telefon / Tablet:** Sol joystick ile yürü, sağ ekranda parmağını sürükleyerek bak, **✋** butonuna veya doğrudan meyveye dokunarak topla. **⚡** koş, **⬆** zıpla, **📷** kamera geçişi.
- **Bilgisayar:** `WASD` / Ok tuşları ile yürü, `Shift` koş, `Boşluk` zıpla, fare ile etrafa bak, `Sol Tık` veya `E` ile topla/sat, `V` ile 1./3. şahıs kamera değiştir, `M` ile pazar menüsünü aç.

## ✨ Özellikler
- **Tam Düz Ufuk Kamera:** `YXZ` sıfır-roll (zero-roll) quaternion ve doğal 60° FOV ile her bakışta düz ve net perspektif.
- Prosedürel `CanvasTexture` dokuları: çimen, ağaç kabuğu, örgü sepet, ahşap kalas, su dalgaları ve Türkçe yön tabelaları.
- Pazar standında meyve satışı ve 4 geliştirme: **Sepet Kapasitesi**, **Hız Çizmesi**, **Uzun Uzanma**, **Meyve Mıknatısı**.
- Görev zinciri, seviye sistemi, mini harita radarı ve otomatik kayıt (`localStorage`).
- Yerel `vendor/three.module.min.js` (dış CDN gerektirmez).
