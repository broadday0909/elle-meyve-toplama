# One Million Fruit — Windows Tek Tik Otomatik Kurulum & Derleme Betigi
$ErrorActionPreference = "Stop"

$Root = "C:\kod"
$RepoDir = Join-Path $Root "elle-meyve-toplama"
$BackupDir = Join-Path $Root "elle-meyve-toplama-threejs-yedek"
$UnityProj = Join-Path $RepoDir "unity"
$RepoUrl = "https://github.com/broadday0909/elle-meyve-toplama.git"

Write-Host "=== ONE MILLION FRUIT — OTOMATIK UNITY 6 KURULUM ===" -ForegroundColor Yellow

# 1. C:\kod yedek + ana repo indirme
if (!(Test-Path $Root)) { New-Item -ItemType Directory -Path $Root | Out-Null }

if (!(Get-Command git -ErrorAction SilentlyContinue)) {
    Write-Host "[1/4] Git bulunamadi, winget ile kuruluyor..." -ForegroundColor Cyan
    winget install -e --id Git.Git --accept-package-agreements --accept-source-agreements
    $env:Path = [System.Environment]::GetEnvironmentVariable("Path","Machine") + ";" + [System.Environment]::GetEnvironmentVariable("Path","User")
}

if (!(Test-Path $RepoDir)) {
    Write-Host "[2/4] Ana proje (Unity 6 + Web) C:\kod altina indiriliyor..." -ForegroundColor Cyan
    git clone $RepoUrl $RepoDir
} else {
    Write-Host "[2/4] Ana proje guncelleniyor..." -ForegroundColor Cyan
    git -C $RepoDir pull origin main
}

if (!(Test-Path $BackupDir)) {
    Write-Host "[2/4] Three.js v11.1 yedegi C:\kod altina indiriliyor..." -ForegroundColor Cyan
    git clone --branch backup-threejs-v11.1 $RepoUrl $BackupDir
}

# 2. Kurulu Unity 6 Editor ara
$EditorsRoot = "C:\Program Files\Unity\Hub\Editor"
$UnityExe = $null
if (Test-Path $EditorsRoot) {
    $UnityExe = Get-ChildItem -Path $EditorsRoot -Directory |
        Where-Object { $_.Name -like "6000.*" } |
        Sort-Object Name -Descending |
        ForEach-Object { Join-Path $_.FullName "Editor\Unity.exe" } |
        Where-Object { Test-Path $_ } |
        Select-Object -First 1
}

# 3. Unity 6 kuruluysa otomatik sahne + SSAO + Windows .exe derle ve calistir!
if ($UnityExe) {
    Write-Host "[3/4] Unity 6 bulundu: $UnityExe" -ForegroundColor Green
    Write-Host "[3/4] Sahne, SSAO, ACES Volume, 17 PBR FBX ve Windows .exe otomatik derleniyor (ilk seferde 3-6 dk surebilir)..." -ForegroundColor Cyan
    $LogFile = Join-Path $UnityProj "omf_build.log"
    $Args = @(
        "-quit", "-batchmode",
        "-projectPath", "`"$UnityProj`"",
        "-executeMethod", "OneMillionFruit.Editor.OneMillionFruitSetup.BuildWindowsExe",
        "-logFile", "`"$LogFile`""
    )
    $Proc = Start-Process -FilePath $UnityExe -ArgumentList $Args -Wait -PassThru
    $OutExe = Join-Path $UnityProj "Builds\Windows\OneMillionFruit.exe"
    if ($Proc.ExitCode -eq 0 -and (Test-Path $OutExe)) {
        Write-Host "[4/4] Basarili! Oyun baslatiliyor: $OutExe" -ForegroundColor Green
        Start-Process $OutExe
        exit 0
    } else {
        Write-Host "[!] Otomatik derleme tamamlanamadi (Unity lisansi/giris gerekebilir). Log: $LogFile" -ForegroundColor Yellow
        Write-Host "[4/4] Unity Editor dogrudan aciliyor — sahne ilk acilista otomatik kurulacak!" -ForegroundColor Cyan
        Start-Process -FilePath $UnityExe -ArgumentList "-projectPath `"$UnityProj`""
        exit 0
    }
}

# 4. Unity 6 yoksa Unity Hub'i kur/ac
$HubExe = "C:\Program Files\Unity Hub\Unity Hub.exe"
if (!(Test-Path $HubExe)) {
    Write-Host "[3/4] Unity Hub bulunamadi, winget ile kuruluyor..." -ForegroundColor Cyan
    if (Get-Command winget -ErrorAction SilentlyContinue) {
        winget install -e --id Unity.UnityHub --accept-package-agreements --accept-source-agreements
    }
}

if (Test-Path $HubExe) {
    Write-Host "[4/4] Unity Hub aciliyor! Unity 6 LTS kurup projeyi ekle: $UnityProj" -ForegroundColor Green
    Write-Host "      (Projeyi ilk actiginda tum sahne, SSAO ve 17 FBX HICBIR TUSA BASMADAN otomatik kurulur!)" -ForegroundColor Yellow
    Start-Process $HubExe
} else {
    Write-Host "[!] Unity Hub indirilemedi. https://unity.com/download adresinden kurup $UnityProj klasorunu ac." -ForegroundColor Red
}
