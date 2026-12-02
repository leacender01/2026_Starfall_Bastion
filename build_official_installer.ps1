$ErrorActionPreference = 'Continue'
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem

$packRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
$factoryRoot = Split-Path -Parent (Split-Path -Parent $packRoot)
$charterPath = Join-Path $packRoot '00_pack_charter.json'
$modListPath = Join-Path $packRoot '01_blueprint\mod_list.json'
if (-not (Test-Path -LiteralPath $charterPath)) {
    Write-Error "Missing charter file: $charterPath"
    exit 1
}
if (-not (Test-Path -LiteralPath $modListPath)) {
    Write-Error "Missing mod_list.json: $modListPath"
    exit 1
}
$charter = ([System.IO.File]::ReadAllText($charterPath, [System.Text.Encoding]::UTF8)) | ConvertFrom-Json
$packVersion = [string]$charter.version
$mcVersion = [string]$charter.mc_version
if ([string]::IsNullOrWhiteSpace($packVersion) -or [string]::IsNullOrWhiteSpace($mcVersion)) {
    Write-Error "Charter missing version or mc_version: $charterPath"
    exit 1
}
$modListObj = ([System.IO.File]::ReadAllText($modListPath, [System.Text.Encoding]::UTF8)) | ConvertFrom-Json
$clientModCount = @($modListObj.mods | Where-Object { ([string]$_.side).ToLowerInvariant() -in @('both', 'client') }).Count

$releaseDir = Join-Path $packRoot '04_releases'
$clientZipSrc = Join-Path $releaseDir "2026_Starfall_Bastion-$packVersion-client.zip"
$neoforgeJarSrc = Join-Path $factoryRoot '_engine\_mod_cache\neoforge-21.1.268-installer.jar'
$outZip = Join-Path $releaseDir "Starfall_Bastion_v${packVersion}_OfficialLauncher_Installer.zip"
$stagingDir = Join-Path $env:TEMP ('sb_installer_stage_' + [Guid]::NewGuid().ToString('N'))

if (-not (Test-Path -LiteralPath $clientZipSrc)) {
    Write-Error "Missing client release zip: $clientZipSrc"
    exit 1
}
if (-not (Test-Path -LiteralPath $neoforgeJarSrc)) {
    Write-Error "Missing NeoForge installer jar: $neoforgeJarSrc"
    exit 1
}

$utf8Bom = New-Object System.Text.UTF8Encoding($true)
$asciiEnc = [System.Text.Encoding]::ASCII

try {
    [System.IO.Directory]::CreateDirectory($stagingDir) | Out-Null
    $installerSub = Join-Path $stagingDir '_installer'
    [System.IO.Directory]::CreateDirectory($installerSub) | Out-Null

    # 1. Pure ASCII + CRLF launcher batch file
    $batLines = @(
        '@echo off',
        'chcp 65001 >nul',
        "title Starfall Bastion v$packVersion Installer",
        'if not exist "%~dp0_installer\install_starfall.ps1" (',
        '    echo.',
        '    echo [ERROR] Installer files not found.',
        '    echo Please EXTRACT the entire ZIP archive to a normal folder first,',
        '    echo then double-click Install_Starfall_Bastion.bat inside the extracted folder.',
        '    echo Do NOT double-click directly inside the ZIP preview window.',
        '    echo.',
        '    pause',
        '    exit /b 1',
        ')',
        'powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0_installer\install_starfall.ps1"',
        'set "EXIT_CODE=%ERRORLEVEL%"',
        'echo.',
        'if not "%EXIT_CODE%"=="0" (',
        '    echo [ERROR] Installation did not finish cleanly. See details above.',
        ')',
        'pause',
        'exit /b %EXIT_CODE%'
    )
    $batContent = ($batLines -join "`r`n") + "`r`n"
    $batPath = Join-Path $stagingDir 'Install_Starfall_Bastion.bat'
    [System.IO.File]::WriteAllText($batPath, $batContent, $asciiEnc)

    # 2. README in Traditional Chinese (UTF-8 BOM + CRLF)
    $readmeLines = @(
        '==============================================================',
        "  星殞堡壘 Starfall Bastion v$packVersion - 官方啟動器一鍵安裝包",
        '==============================================================',
        '',
        '【3 步驟開始遊玩（適用完全沒裝過模組的純淨官方 Minecraft）】',
        '',
        '1. 全部解壓縮：',
        '   對下載的 ZIP 壓縮檔按右鍵 ->「全部解壓縮」到任意資料夾',
        '   （請勿直接在壓縮檔預覽視窗裡點兩下執行！）',
        '',
        '2. 關閉官方 Minecraft 啟動器並安裝：',
        '   - 若尚未開啟過官方啟動器，請先開一次登入微軟帳號後關掉。',
        '   - 雙擊「Install_Starfall_Bastion.bat」等待安裝完成',
        "   （會自動處理 Java 21、NeoForge 21.1.268、$clientModCount 個模組與設定）。",
        '',
        '3. 啟動遊戲：',
        '   打開官方 Minecraft 啟動器 -> 左下角選擇',
        "   「星殞堡壘 Starfall Bastion v$packVersion」-> 按「開始遊戲」！",
        '',
        '【貼心提醒】',
        '- 本安裝包會建立獨立資料夾 (.minecraft\modpacks\2026_Starfall_Bastion)，',
        '  不會動到你原本的純淨原版存檔。',
        '- 預設已開啟繁體中文翻譯、FreshAnimations 怪物動畫與 Complementary 光影。',
        '- 如果覺得電腦跑光影較吃力，進遊戲後按「K」鍵（或到顯示設定 -> 光影）',
        '  即可一鍵關閉光影，不影響多人連線！'
    )
    $readmeContent = ($readmeLines -join "`r`n") + "`r`n"
    $readmePath = Join-Path $stagingDir 'README_安裝說明.txt'
    [System.IO.File]::WriteAllText($readmePath, $readmeContent, $utf8Bom)

    # 3. Main PowerShell 5.1 Installer Script (_installer\install_starfall.ps1)
    $installPs1 = @'
param(
    [string]$TargetMcDir = (Join-Path $env:APPDATA '.minecraft'),
    [switch]$SkipLauncherCheck
)

$ErrorActionPreference = 'Continue'
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem

$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$installerJar = Join-Path $scriptDir 'neoforge-21.1.268-installer.jar'
$clientZip = Join-Path $scriptDir 'client_pack.zip'

function Test-IsJava21 {
    param([string]$ExePath)
    if ([string]::IsNullOrWhiteSpace($ExePath)) { return $false }
    if (-not (Test-Path -LiteralPath $ExePath)) { return $false }
    try {
        $verOut = & $ExePath -version 2>&1
        $verText = ($verOut | Out-String)
        return ($verText -match 'version "21\.')
    } catch {
        return $false
    }
}

function Expand-ZipOverwrite {
    param(
        [string]$ZipPath,
        [string]$DestDir
    )
    if (-not (Test-Path -LiteralPath $DestDir)) {
        [System.IO.Directory]::CreateDirectory($DestDir) | Out-Null
    }
    $fullDestRoot = [System.IO.Path]::GetFullPath($DestDir)
    if (-not $fullDestRoot.EndsWith([System.IO.Path]::DirectorySeparatorChar)) {
        $fullDestRoot += [System.IO.Path]::DirectorySeparatorChar
    }

    $zip = [System.IO.Compression.ZipFile]::OpenRead($ZipPath)
    try {
        $total = $zip.Entries.Count
        $count = 0
        foreach ($entry in $zip.Entries) {
            $count++
            if ($entry.FullName.EndsWith('/') -or $entry.FullName.EndsWith('\') -or [string]::IsNullOrEmpty($entry.Name)) {
                continue
            }
            $relPath = $entry.FullName.Replace('/', [System.IO.Path]::DirectorySeparatorChar)
            $destPath = [System.IO.Path]::GetFullPath((Join-Path $DestDir $relPath))
            if (-not $destPath.StartsWith($fullDestRoot, [System.StringComparison]::OrdinalIgnoreCase)) {
                throw "Unsafe zip entry path: $($entry.FullName)"
            }
            $parentDir = Split-Path -Parent $destPath
            if (-not (Test-Path -LiteralPath $parentDir)) {
                [System.IO.Directory]::CreateDirectory($parentDir) | Out-Null
            }
            [System.IO.Compression.ZipFileExtensions]::ExtractToFile($entry, $destPath, $true)
        }
        Write-Host "  -> Extracted $count entries into $DestDir"
    } finally {
        $zip.Dispose()
    }
}

Write-Host '==============================================================' -ForegroundColor Cyan
Write-Host '  星殞堡壘 Starfall Bastion v__PACK_VERSION__ - 官方啟動器一鍵安裝程式' -ForegroundColor Cyan
Write-Host '==============================================================' -ForegroundColor Cyan
Write-Host ''

if (-not (Test-Path -LiteralPath $installerJar)) {
    Write-Host "[錯誤] 找不到 NeoForge 安裝器：$installerJar" -ForegroundColor Red
    exit 1
}
if (-not (Test-Path -LiteralPath $clientZip)) {
    Write-Host "[錯誤] 找不到模組包壓縮檔：$clientZip" -ForegroundColor Red
    exit 1
}

# Step 1: Ensure Official Launcher is closed
Write-Host '[1/6] 檢查 Minecraft 啟動器是否正在執行...'
if (-not $SkipLauncherCheck) {
    while ($true) {
        $running = Get-Process -Name 'Minecraft', 'MinecraftLauncher' -ErrorAction SilentlyContinue
        if (-not $running) { break }
        Write-Host '  [提醒] 偵測到 Minecraft 官方啟動器正在執行！' -ForegroundColor Yellow
        Write-Host '  請先完全關閉 Minecraft 啟動器（以免設定檔被覆寫），關好後按 Enter 繼續...' -ForegroundColor Yellow
        Read-Host | Out-Null
    }
}
Write-Host '  -> 確認啟動器未執行。' -ForegroundColor Green

# Step 2: Validate .minecraft & launcher_profiles.json
Write-Host '[2/6] 檢查官方啟動器資料夾 (.minecraft)...'
$profilesPath = Join-Path $TargetMcDir 'launcher_profiles.json'
if (-not (Test-Path -LiteralPath $TargetMcDir) -or -not (Test-Path -LiteralPath $profilesPath)) {
    Write-Host ''
    Write-Host "[錯誤] 找不到 $profilesPath" -ForegroundColor Red
    Write-Host '請先打開一次「官方 Minecraft 啟動器」並登入帳號（讓系統建立 .minecraft），' -ForegroundColor Yellow
    Write-Host '然後關閉啟動器，再重新雙擊 Install_Starfall_Bastion.bat。' -ForegroundColor Yellow
    exit 1
}

$origProfilesText = [System.IO.File]::ReadAllText($profilesPath, [System.Text.Encoding]::UTF8)
$origProfilesObj = $origProfilesText | ConvertFrom-Json
if ($null -eq $origProfilesObj.profiles) {
    Write-Host '[錯誤] launcher_profiles.json 格式異常（缺少 profiles 欄位）。' -ForegroundColor Red
    exit 1
}
$hadNeoForgeProfile = ($null -ne $origProfilesObj.profiles.PSObject.Properties['neoforge'])
Write-Host "  -> 目標目錄：$TargetMcDir" -ForegroundColor Green

# Step 3: Find or auto-download Java 21
Write-Host '[3/6] 偵測或安裝 Java 21...'
$javaExe = $null

$patternCandidates = @(
    (Join-Path $env:LOCALAPPDATA 'Programs\EclipseAdoptium\jdk-21*\bin\java.exe'),
    'C:\Program Files\Eclipse Adoptium\jdk-21*\bin\java.exe',
    'C:\Program Files\Eclipse Adoptium\jre-21*\bin\java.exe',
    'C:\Program Files\Java\jdk-21*\bin\java.exe',
    'C:\Program Files\Microsoft\jdk-21*\bin\java.exe',
    'C:\Program Files\Zulu\zulu-21*\bin\java.exe'
)
foreach ($pat in $patternCandidates) {
    $matched = Get-Item -Path $pat -ErrorAction SilentlyContinue | Sort-Object FullName -Descending
    foreach ($m in $matched) {
        if (Test-IsJava21 $m.FullName) {
            $javaExe = $m.FullName
            break
        }
    }
    if ($javaExe) { break }
}

if (-not $javaExe) {
    $launcherJavaCandidates = @(
        (Join-Path $env:LOCALAPPDATA 'Packages\Microsoft.4297127D64EC6_8wekyb3d8bbwe\LocalCache\Local\runtime\java-runtime-delta\windows-x64\java-runtime-delta\bin\java.exe'),
        'C:\Program Files (x86)\Minecraft Launcher\runtime\java-runtime-delta\windows-x64\java-runtime-delta\bin\java.exe',
        (Join-Path $env:APPDATA '.minecraft\runtime\java-runtime-delta\windows-x64\java-runtime-delta\bin\java.exe'),
        (Join-Path $TargetMcDir 'runtime\java-runtime-delta\windows-x64\java-runtime-delta\bin\java.exe')
    )
    foreach ($cand in $launcherJavaCandidates) {
        if (Test-IsJava21 $cand) {
            $javaExe = $cand
            break
        }
    }
}

if (-not $javaExe) {
    $cmdJava = Get-Command 'java' -ErrorAction SilentlyContinue
    if ($cmdJava -and (Test-IsJava21 $cmdJava.Source)) {
        $javaExe = $cmdJava.Source
    }
}

if (-not $javaExe) {
    $cachedPattern = Join-Path $env:LOCALAPPDATA 'StarfallBastion\jre21\*\bin\java.exe'
    $cachedHits = Get-Item -Path $cachedPattern -ErrorAction SilentlyContinue | Sort-Object FullName -Descending
    foreach ($hit in $cachedHits) {
        if (Test-IsJava21 $hit.FullName) {
            $javaExe = $hit.FullName
            break
        }
    }
}

if (-not $javaExe) {
    Write-Host '  -> 本機未找到 Java 21，正在自動下載免安裝版 Eclipse Temurin JRE 21...' -ForegroundColor Yellow
    $jreBase = Join-Path $env:LOCALAPPDATA 'StarfallBastion'
    $jreZip = Join-Path $jreBase 'jre21_download.zip'
    $jreExtractDir = Join-Path $jreBase 'jre21'
    [System.IO.Directory]::CreateDirectory($jreBase) | Out-Null
    [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
    $url = 'https://api.adoptium.net/v3/binary/latest/21/ga/windows/x64/jre/hotspot/normal/eclipse?project=jdk'
    Invoke-WebRequest -Uri $url -OutFile $jreZip -UseBasicParsing
    if (Test-Path -LiteralPath $jreExtractDir) {
        Remove-Item -LiteralPath $jreExtractDir -Recurse -Force
    }
    Expand-ZipOverwrite -ZipPath $jreZip -DestDir $jreExtractDir
    if (Test-Path -LiteralPath $jreZip) {
        Remove-Item -LiteralPath $jreZip -Force
    }
    $found = Get-ChildItem -LiteralPath $jreExtractDir -Filter 'java.exe' -Recurse -ErrorAction SilentlyContinue | Select-Object -First 1
    if ($found -and (Test-IsJava21 $found.FullName)) {
        $javaExe = $found.FullName
    }
}

if (-not $javaExe) {
    Write-Host '[錯誤] 無法取得可用的 Java 21，請確認網路連線或手動安裝 Java 21。' -ForegroundColor Red
    exit 1
}
Write-Host "  -> 使用 Java 21：$javaExe" -ForegroundColor Green

# Step 4: Install NeoForge 21.1.268 client
Write-Host '[4/6] 安裝 NeoForge 21.1.268 (Minecraft __MC_VERSION__)...'
$versionsDir = Join-Path $TargetMcDir 'versions'
if (-not (Test-Path -LiteralPath $versionsDir)) {
    [System.IO.Directory]::CreateDirectory($versionsDir) | Out-Null
}
$nfJson = Join-Path $versionsDir 'neoforge-21.1.268\neoforge-21.1.268.json'
if (Test-Path -LiteralPath $nfJson) {
    Write-Host '  -> NeoForge 21.1.268 已安裝，略過重複安裝。' -ForegroundColor Green
} else {
    Write-Host '  -> 首次安裝 NeoForge 依賴庫（可能需要 30~90 秒下載官方檔案，請稍候）...'
    Push-Location -LiteralPath $env:TEMP
    try {
        & $javaExe -jar "$installerJar" --installClient "$TargetMcDir"
        $nfExit = $LASTEXITCODE
    } finally {
        Pop-Location
    }
    if ($nfExit -ne 0 -or -not (Test-Path -LiteralPath $nfJson)) {
        Write-Host "[錯誤] NeoForge 安裝失敗 (ExitCode=$nfExit)。請確認網路連線正常後重試。" -ForegroundColor Red
        exit 1
    }
    Write-Host '  -> NeoForge 21.1.268 安裝完成！' -ForegroundColor Green
}

# Step 5: Extract modpack into isolated gameDir
Write-Host '[5/6] 安裝模組包檔案至獨立資料夾...'
$gameDir = Join-Path $TargetMcDir 'modpacks\2026_Starfall_Bastion'
if (-not (Test-Path -LiteralPath $gameDir)) {
    [System.IO.Directory]::CreateDirectory($gameDir) | Out-Null
}
$managedDirs = @('mods', 'kubejs', 'defaultconfigs', 'datapacks')
foreach ($mDirName in $managedDirs) {
    $mPath = Join-Path $gameDir $mDirName
    if (Test-Path -LiteralPath $mPath) {
        Remove-Item -LiteralPath $mPath -Recurse -Force
    }
}
Expand-ZipOverwrite -ZipPath $clientZip -DestDir $gameDir

$optionsPath = Join-Path $gameDir 'options.txt'
if (-not (Test-Path -LiteralPath $optionsPath)) {
    $defaultOpts = @(
        'lang:zh_tw',
        'renderDistance:8',
        'simulationDistance:6',
        'resourcePacks:["vanilla","mod_resources","file/Factory_TW_Lang","file/FreshAnimations_v1.11.2_1.20+.zip"]',
        'key_iris.keybind.reload:key.keyboard.unknown',
        'key_iris.keybind.shaderPackSelection:key.keyboard.unknown',
        'key_iris.keybind.toggleShaders:key.keyboard.k',
        'key_key.kubejs.kubedex:key.keyboard.unknown',
        'key_key.buildinggadgets2.settings_menu:key.keyboard.g',
        'key_key.buildinggadgets2.range:key.keyboard.unknown',
        'key_key.buildinggadgets2.anchor:key.keyboard.unknown',
        'key_key.buildinggadgets2.undo:key.keyboard.unknown',
        'key_key.oritech.augment_screen:key.keyboard.p',
        'key_key.socialInteractions:key.keyboard.unknown',
        'key_key.tacz.reload.desc:key.keyboard.r',
        'key_key.tacz.fire_select.desc:key.keyboard.x',
        'key_key.tacz.crawl.desc:key.keyboard.c',
        'key_key.tacz.melee.desc:key.keyboard.v',
        'key_key.tacz.zoom.desc:key.keyboard.left.alt',
        'key_key.tacz.refit.desc:key.keyboard.z',
        'key_key.tacz.inspect.desc:key.keyboard.h',
        'key_key.tacz.interact.desc:key.keyboard.o',
        'key_key.sophisticatedbackpacks.open_backpack:key.keyboard.b',
        'key_key.sophisticatedbackpacks.inventory_interaction:key.keyboard.unknown',
        'key_key.lightmanscurrency.open_wallet:key.keyboard.left.bracket',
        'key_key.lightmanscurrency.portable_atm:key.keyboard.unknown',
        'key_gui.xaero_open_map:key.keyboard.m',
        'key_gui.xaero_minimap_settings:key.keyboard.y',
        'key_gui.xaero_waypoints_key:key.keyboard.u',
        'key_gui.xaero_new_waypoint:key.keyboard.unknown',
        'key_gui.xaero_enlarge_map:key.keyboard.unknown',
        'key_key.ftbchunks.map:key.keyboard.unknown',
        'key_key.ftbchunks.minimap.zoomIn:key.keyboard.unknown',
        'key_key.ftbchunks.minimap.zoomOut:key.keyboard.unknown',
        'key_key.recruits.command_screen_key:key.keyboard.i',
        'key_key.recruits.map_screen_key:key.keyboard.unknown',
        'key_key.recruits.team_screen_key:key.keyboard.unknown',
        'key_key.curios.open.desc:key.keyboard.unknown',
        'key_key.guideme.guide:key.keyboard.unknown',
        'key_key.saveToolbarActivator:key.keyboard.unknown',
        'key_key.loadToolbarActivator:key.keyboard.unknown',
        'key_key.securitycraft.cameraEmitRedstone:key.keyboard.unknown',
        'key_key.securitycraft.setDefaultViewingDirection:key.keyboard.unknown',
        'key_key.immersive_aircraft.dismount:key.keyboard.unknown',
        'key_key.smallships.ship_sail:key.keyboard.unknown',
        'key_key.celestech.ver:key.keyboard.unknown',
        'key_key.celestech.ver_mundo:key.keyboard.unknown',
        'key_key.celestech.visor_prospectar:key.keyboard.unknown',
        'key_key.celestech.visor_alternar:key.keyboard.unknown',
        'key_key.celestech.ensamblador_girar:key.keyboard.unknown',
        'key_key.celestech.ensamblador_biblioteca:key.keyboard.unknown',
        'key_key.celestech.implante_sobremarcha:key.keyboard.j',
        'key_key.celestech.implante_bolsillo:key.keyboard.unknown',
        'key_key.celestech.implante_impulso:key.keyboard.unknown',
        'key_key.celestech.implante_modo:key.keyboard.unknown'
    ) -join "`r`n"
    $defaultOpts += "`r`n"
    [System.IO.File]::WriteAllText($optionsPath, $defaultOpts, (New-Object System.Text.UTF8Encoding($false)))
    Write-Host '  -> 已寫入預設繁中、動畫資源包與建議視距設定 (options.txt)。' -ForegroundColor Green
} else {
    Write-Host '  -> 保留現有設定與存檔 (options.txt / saves / xaero)。' -ForegroundColor Green
}

# Step 6: Detect RAM & Register Official Launcher Profile
Write-Host '[6/6] 偵測記憶體並設定官方啟動器設定檔...'
$totalRamGb = 16.0
try {
    $cs = Get-CimInstance -ClassName Win32_ComputerSystem
    if ($cs -and $cs.TotalPhysicalMemory) {
        $totalRamGb = [math]::Round(($cs.TotalPhysicalMemory / 1GB), 1)
    }
} catch {
    $totalRamGb = 16.0
}

if ($totalRamGb -ge 30) {
    $maxG = 10; $minG = 4
} elseif ($totalRamGb -ge 15) {
    $maxG = 8; $minG = 4
} elseif ($totalRamGb -ge 11) {
    $maxG = 6; $minG = 3
} else {
    $maxG = 5; $minG = 2
    Write-Host "  [提醒] 偵測到本機總記憶體為 ${totalRamGb} GB（建議 16 GB 以上）。若進遊戲覺得卡頓，請按「K」鍵關閉光影。" -ForegroundColor Yellow
}

$backupPath = Join-Path $TargetMcDir 'launcher_profiles.json.starfall.bak'
Copy-Item -LiteralPath $profilesPath -Destination $backupPath -Force

$profilesObj = ([System.IO.File]::ReadAllText($profilesPath, [System.Text.Encoding]::UTF8)) | ConvertFrom-Json
if (-not $hadNeoForgeProfile -and ($null -ne $profilesObj.profiles.PSObject.Properties['neoforge'])) {
    $profilesObj.profiles.PSObject.Properties.Remove('neoforge')
}

$nowUtc = (Get-Date).ToUniversalTime().ToString('yyyy-MM-ddTHH:mm:ss.fffZ')
$existingStarfall = $profilesObj.profiles.PSObject.Properties['starfall_bastion']
$createdUtc = $nowUtc
if ($existingStarfall -and $existingStarfall.Value -and $existingStarfall.Value.created) {
    $createdUtc = $existingStarfall.Value.created
}

$javaArgsStr = "-Xmx${maxG}G -Xms${minG}G -XX:+UnlockExperimentalVMOptions -XX:+UseG1GC -XX:G1NewSizePercent=20 -XX:G1ReservePercent=20 -XX:MaxGCPauseMillis=50 -XX:G1HeapRegionSize=32M"
$profileObj = [PSCustomObject]@{
    created       = $createdUtc
    gameDir       = $gameDir
    icon          = 'Beacon'
    javaArgs      = $javaArgsStr
    lastUsed      = $nowUtc
    lastVersionId = 'neoforge-21.1.268'
    name          = '星殞堡壘 Starfall Bastion v__PACK_VERSION__'
    type          = 'custom'
}

$profilesObj.profiles | Add-Member -MemberType NoteProperty -Name 'starfall_bastion' -Value $profileObj -Force
$jsonOut = $profilesObj | ConvertTo-Json -Depth 20
[System.IO.File]::WriteAllText($profilesPath, $jsonOut, (New-Object System.Text.UTF8Encoding($false)))

Write-Host ''
Write-Host '==============================================================' -ForegroundColor Green
Write-Host '  安裝完成！歡迎來到《星殞堡壘 Starfall Bastion v__PACK_VERSION__》' -ForegroundColor Green
Write-Host '==============================================================' -ForegroundColor Green
Write-Host "  獨立模組目錄：$gameDir"
Write-Host "  系統記憶體  ：${totalRamGb} GB（已自動配給 -Xmx${maxG}G -Xms${minG}G）"
Write-Host '  啟動器設定檔：星殞堡壘 Starfall Bastion v__PACK_VERSION__ (NeoForge 21.1.268)'
Write-Host ''
Write-Host '下一步：' -ForegroundColor Cyan
Write-Host '  1. 打開「官方 Minecraft 啟動器」'
Write-Host '  2. 左下角切換為「星殞堡壘 Starfall Bastion v__PACK_VERSION__」'
Write-Host '  3. 點擊綠色「開始遊戲」按鈕，進去後選「多人遊戲」連上朋友給你的 IP！'
Write-Host '  （若覺得光影太吃顯卡，進遊戲按「K」鍵即可關閉光影）'
Write-Host ''
exit 0
'@

    $installPs1Path = Join-Path $installerSub 'install_starfall.ps1'
    $installPs1Expanded = $installPs1.Replace('__PACK_VERSION__', $packVersion).Replace('__MC_VERSION__', $mcVersion)
    $installPs1Normalized = ($installPs1Expanded -replace "`r?`n", "`r`n")
    [System.IO.File]::WriteAllText($installPs1Path, $installPs1Normalized, $utf8Bom)

    # 4. Copy bundled NeoForge installer jar & updated client pack zip
    $stagedJar = Join-Path $installerSub 'neoforge-21.1.268-installer.jar'
    $stagedClientZip = Join-Path $installerSub 'client_pack.zip'
    Copy-Item -LiteralPath $neoforgeJarSrc -Destination $stagedJar -Force
    Copy-Item -LiteralPath $clientZipSrc -Destination $stagedClientZip -Force

    # 5. Package final installer zip
    if (Test-Path -LiteralPath $outZip) {
        Remove-Item -LiteralPath $outZip -Force
    }
    $zipArchive = [System.IO.Compression.ZipFile]::Open($outZip, [System.IO.Compression.ZipArchiveMode]::Create)
    try {
        [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zipArchive, $batPath, 'Install_Starfall_Bastion.bat', [System.IO.Compression.CompressionLevel]::Optimal) | Out-Null
        [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zipArchive, $readmePath, 'README_安裝說明.txt', [System.IO.Compression.CompressionLevel]::Optimal) | Out-Null
        [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zipArchive, $installPs1Path, '_installer/install_starfall.ps1', [System.IO.Compression.CompressionLevel]::Optimal) | Out-Null
        [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zipArchive, $stagedJar, '_installer/neoforge-21.1.268-installer.jar', [System.IO.Compression.CompressionLevel]::NoCompression) | Out-Null
        [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zipArchive, $stagedClientZip, '_installer/client_pack.zip', [System.IO.Compression.CompressionLevel]::NoCompression) | Out-Null
    } finally {
        $zipArchive.Dispose()
    }

    $info = Get-Item -LiteralPath $outZip
    $mb = [math]::Round($info.Length / 1MB, 2)
    Write-Host "Built installer zip: $($info.FullName) ($($info.Length) bytes / $mb MB)"
} finally {
    if (Test-Path -LiteralPath $stagingDir) {
        Remove-Item -LiteralPath $stagingDir -Recurse -Force -ErrorAction SilentlyContinue
    }
}
