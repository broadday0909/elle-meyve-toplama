# One Million Fruit — Unity 6 (URP) Otomatik Kurulum & Yedek Rehberi

> Bu klasör (`unity/`), **SHRED A BILLION** (Unity 6) ve **Potato Please** (Unity URP) ile aynı motor yığını üzerinde çalışır. İlk açılışta **hiçbir menüye veya Inspector ayarına tıklamana gerek kalmadan** `[InitializeOnLoad]` ile **tüm sahneyi, SSAO'yu, Active Input Handling'i (`Both`), ACES Volume'u, 2K Sunset HDRI'yi ve 17 gerçek CC0 Poly Haven `.fbx` modelini otomatik kurar!**

## 1. Tek Tıkla Windows Kurulumu (`C:\kod` Yedeği + Unity 6 Otomatik Derleme)
- Depo kökündeki **`OneMillionFruit_KurVeBaslat.bat`** dosyasına çift tıkla — **ya da** PowerShell'e şu tek satırı yapıştır:
```powershell
iex (irm https://raw.githubusercontent.com/broadday0909/elle-meyve-toplama/main/unity/kur_ve_baslat.ps1)
```
Bu tek komut sırasıyla:
1. `C:\kod\elle-meyve-toplama` (`main` Unity 6 + Web) ve `C:\kod\elle-meyve-toplama-threejs-yedek` (`backup-threejs-v11.1`) klasörlerini otomatik indirir.
2. Bilgisayarında **Unity 6 (`6000.*`)** kuruluysa **arka planda sahneyi, SSAO'yu ve `Builds\Windows\OneMillionFruit.exe`'yi derleyip oyunu başlatır**.
3. Unity 6 kurulu değilse **Unity Hub**'ı `winget` ile otomatik kurup açar.

## 2. Unity Hub ile Açarsan (Sıfır Tıklama!)
1. Unity Hub → **Projects → Add → Add project from disk** → `C:\kod\elle-meyve-toplama\unity` klasörünü aç (`6000.0.29f1` veya yeni Unity 6 LTS).
2. İlk içe aktarma biter bitmez editör **otomatik olarak**:
   - `Active Input Handling = Both` (PC `WASD`/fare + mobil dokunmatik)
   - `OMF_URPAsset.asset` (**HDR**, **4× MSAA**, **4-Cascade Soft Shadows**)
   - `OMF_URPRenderer.asset` (**otomatik `ScreenSpaceAmbientOcclusion` — `Intensity = 0.45`, `Radius = 0.35`**)
   - `OMF_SunsetVolume.asset` (**ACES Filmic + Bloom + Split Toning + Vignette + Film Grain**)
   - **17 Poly Haven `.fbx`** modelin tamamına **URP Lit materyal + RGBA kesme + gerçek boyut ölçekleme + zemin hizalama**
   - **Köy Meydanı**, 4 direkli **Geliştirme Kulübesi** ve **Köy Pazarı**, **9 Kapı**, **Göl**, **Yel Değirmeni**, **Binilebilir Araç**, **~87,6M ağaçlı 3 dev bahçe**
   kurup `Assets/Scenes/OneMillionFruit.unity` dosyasını kaydeder.
3. Sadece üstteki **`▶ Play`** tuşuna bas! (İstersen menüden `One Million Fruit → Build Windows (.exe)` veya `Build Android (.apk)` da alabilirsin.)

## 3. Eski Three.js Canlı Sürüm & Yedek
- Canlı web sürümü (değişmedi): https://broadday0909.github.io/elle-meyve-toplama/
- GitHub yedek dalı / etiketi: `backup-threejs-v11.1` / `v11.1-threejs-backup`

## 4. Kontroller
- **PC:** `WASD / Oklar` hareket, `Fare` bakış, `Shift` koşu/turbo, `E / Sol Tık` topla, `Q` **Tek Vuruş Hasat (200s)**, `F` **Toplama Arabasına Bin/İn**, `M` atmosfer değiştir, `ESC` duraklat.
- **Mobil:** Sanal joystick, sürükleme bakış, `TOPLA`, `KOŞ`, `TEK VURUŞ`, `BİN/İN` tuşları hazır (`MobileControls.cs` + `GameUI.cs`).
