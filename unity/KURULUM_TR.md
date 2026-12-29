# One Million Fruit — Unity 6 (URP) Kurulum & Yedek Rehberi

> Bu klasör (`unity/`), **SHRED A BILLION** (Unity 6) ve **Potato Please** (Unity URP) ile aynı oyun motoru ve teknik yığın üzerinde kurulmuştur: gerçek **Poly Haven CC0 `.fbx` modelleri (17 adet)**, **9 gerçek PBR doku seti**, **2K Sunset HDRI Skybox**, **ACES Filmic + Bloom + Split Toning + Vignette + Film Grain**, **GPU-Instanced 87,6M ağaç chunk-streaming**, **rüzgâr + güneş altı ışık geçiren yaprak shader'ı**, ve **gerçek `Rigidbody` meyve sekme/yuvarlanma fiziği**.

## 1. Eski Three.js Yedeği Nerede?
- GitHub dalı & etiketi (dokunulmamış `v11.1`): `backup-threejs-v11.1` / `v11.1-threejs-backup`
- Canlı Three.js web sürümü hâlâ yayında: https://broadday0909.github.io/elle-meyve-toplama/
- **Windows `C:\kod` için:** Bu çalışma ortamı uzak Linux VM olduğundan senin bilgisayarındaki `C:\kod` diskine doğrudan yazamaz. Kendi bilgisayarında tek komutla hem yedeği hem Unity projesini `C:\kod` içine alabilirsin:

```powershell
mkdir C:\kod
cd C:\kod
git clone https://github.com/broadday0909/elle-meyve-toplama.git
git clone --branch backup-threejs-v11.1 https://github.com/broadday0909/elle-meyve-toplama.git elle-meyve-toplama-threejs-yedek
```

## 2. Unity 6'da Açma ve Oyunu Tek Tıkla Kurma
1. **Unity Hub**'ı indir ve **Unity 6 (`6000.0.29f1` veya daha yeni Unity 6.x LTS)** kur.
2. Unity Hub → **Projects → Add → Add project from disk** → `C:\kod\elle-meyve-toplama\unity` klasörünü seç ve aç.
3. İlk açılışta Unity paketleri ve 17 `.fbx` modeli otomatik içe aktaracak (1-2 dakika).
   - Eğer Unity ilk açılışta Input System uyarısı sorarsa **Project Settings → Player → Other Settings → Active Input Handling → `Both`** seçip editörü yeniden başlat (`WASD`/fare ve dokunmatik kontroller birlikte çalışır).
4. Üst menüden tek tıkla: **`One Million Fruit → Build Complete Game (URP)`**
   - Tüm URP ayarlarını (**HDR**, **4× MSAA**, **4-Cascade Soft Shadows**), **ACES Filmic + Bloom + Split Toning + Vignette + Film Grain Volume**, **2K Sunset HDRI Skybox**, **PBR materyaller** ve **17 Poly Haven `.fbx` modelin tamamına otomatik URP Lit materyal + RGBA kesme + gerçek boyut ölçekleme + zemin hizalama** uygular.
   - **Köy Meydanı**, 4 direkli **Geliştirme Kulübesi** ve **Köy Pazarı** (tezgâh üstünde çekiç, gaz lambası, elma/armut), çift eğimli çatılı/bacalı 2 köy evi, **9 Kapı** (29m base kenarı + 580m halka yol), **Göl**, **Yel Değirmeni**, **Binilebilir Araç**, **Oyuncu Rig'i** ve **~87,6M ağaçlı 3 dev bahçeyi** kurup `Assets/Scenes/OneMillionFruit.unity` olarak kaydeder.
5. **Üstten `▶ Play`** tuşuna bas!

## 3. SHRED A BILLION / Potato Please Seviyesinde SSAO Ekleme (30 Saniye)
Oluşturulan `Assets/Settings/OMF_URPRenderer.asset` dosyasını seç → Inspector en altta **Add Renderer Feature → Screen Space Ambient Occlusion (SSAO)** seçip `Intensity = 0.45`, `Radius = 0.35` yap. `OMF_TerrainBlend.shader` içinde `DepthOnly` ve `DepthNormals` geçişleri hazır olduğu için arazi, ağaç kökleri, kasa, fıçı, duvar ve sepet diplerine gerçek Unity URP köşe kararması gelir!

## 4. Kontroller
- **PC:** `WASD / Oklar` hareket, `Fare` bakış, `Shift` koşu/turbo, `E / Sol Tık` topla, `Q` **Tek Vuruş Hasat (200s)**, `F` **Toplama Arabasına Bin/İn**, `M` atmosfer değiştir, `ESC` duraklat.
- **Mobil (Android APK / iOS):** `File → Build Profiles → Android` ile doğrudan APK alınabilir; dokunmatik joystick, sürükleme bakış ve `KOŞ` tuşu (`MobileControls.cs` + `GameUI.cs`) hazırdır.

## 5. PC (`.exe`) veya Steam Build Alma
- `File → Build Profiles → Windows → Build` ile **~100–250 MB** native DirectX 11/12 **60+ FPS** oyun çıktısı alırsın!

