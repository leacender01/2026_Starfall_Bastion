"""Cross-platform GitHub Release, packwiz, Prism Bootstrap & GUI Updater packager."""

from __future__ import annotations

import argparse
from datetime import datetime, timezone
import hashlib
import json
import os
from pathlib import Path
import shutil
import sys
import urllib.request
from typing import Any, Sequence
import zipfile

TOOLS_DIR = Path(__file__).resolve().parent
if str(TOOLS_DIR) not in sys.path:
    sys.path.insert(0, str(TOOLS_DIR))

from build_pack import _compute_client_mods_fingerprint, build_pack  # noqa: E402
from utils import (  # noqa: E402
    PACK_ROOT,
    configure_utf8_stdio,
    copy_file_long,
    ensure_dir,
    load_charter_and_verify_lock,
    read_json_utf8,
    read_utf8,
    win_long_path,
    write_json_utf8,
    write_utf8,
)

NEOFORGE_INSTALLER_URL = (
    "https://maven.neoforged.net/releases/net/neoforged/neoforge/"
    "21.1.268/neoforge-21.1.268-installer.jar"
)
NEOFORGE_INSTALLER_FILENAME = "neoforge-21.1.268-installer.jar"
NEOFORGE_INSTALLER_SIZE = 6992416
NEOFORGE_INSTALLER_SHA256 = "6E9DA1F350AB34B303EBDEC2D446389BD176632D84B61F7BA52EB5A80086C8FF"
PACKWIZ_BOOTSTRAP_URL = (
    "https://github.com/packwiz/packwiz-installer-bootstrap/releases/"
    "download/v0.0.3/packwiz-installer-bootstrap.jar"
)

MANAGED_OVERRIDE_TREES: tuple[str, ...] = (
    "kubejs",
    "config",
    "datapacks",
    "defaultconfigs",
    "blueprints",
    "resourcepacks",
    "shaderpacks",
    "tacz",
)

SERVER_SKIP_PREFIXES: tuple[str, ...] = (
    "kubejs/client_scripts/",
    "config/defaultoptions/",
    "config/defaultoptions-common.toml",
    "config/fancymenu/",
    "resourcepacks/",
    "shaderpacks/",
)

PRESERVE_USER_RELPATHS: set[str] = {
    "config/defaultoptions/keybindings.txt",
    "config/defaultoptions/options.txt",
}


def _sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with open(win_long_path(path), "rb") as fh:
        for chunk in iter(lambda: fh.read(1024 * 256), b""):
            h.update(chunk)
    return h.hexdigest().lower()


def _is_ignored_override(rel_posix: str, side: str) -> bool:
    low = rel_posix.lower()
    name = os.path.basename(low)
    if (
        (name == "options.txt" and low not in PRESERVE_USER_RELPATHS)
        or low == "config/defaultoptions/keybinds.txt"
        or name.endswith(".bak")
        or name.endswith(".tmp")
        or name.startswith("_verify_")
        or low.startswith(("mods/", "saves/", "world/", "logs/", "screenshots/", "xaero"))
    ):
        return True
    if side == "server" and low.startswith(SERVER_SKIP_PREFIXES):
        return True
    return False


def _gather_override_files(instance_dir: Path, side: str) -> list[tuple[str, Path]]:
    overrides_src = PACK_ROOT / "01_blueprint" / "manual_overrides"
    items: list[tuple[str, Path]] = []
    for tree in MANAGED_OVERRIDE_TREES:
        root_tree = instance_dir / tree
        if not os.path.isdir(win_long_path(root_tree)):
            continue
        for root, _, files in os.walk(win_long_path(root_tree)):
            for fn in sorted(files):
                abs_p = Path(root) / fn
                rel_posix = os.path.relpath(abs_p, win_long_path(instance_dir)).replace("\\", "/")
                if _is_ignored_override(rel_posix, side):
                    continue
                if tree == "tacz" and not os.path.isfile(win_long_path(overrides_src / rel_posix)):
                    continue
                items.append((rel_posix, abs_p))
    return sorted(items, key=lambda x: x[0])


def _build_overrides_zip(entries: list[tuple[str, Path]], out_zip: Path) -> tuple[int, str]:
    tmp_zip = out_zip.with_suffix(".zip.tmp")
    ensure_dir(out_zip.parent)
    with zipfile.ZipFile(win_long_path(tmp_zip), "w", compression=zipfile.ZIP_DEFLATED) as zf:
        for rel_posix, src in entries:
            zf.write(win_long_path(src), rel_posix, compress_type=zipfile.ZIP_DEFLATED)
    os.replace(win_long_path(tmp_zip), win_long_path(out_zip))
    with zipfile.ZipFile(win_long_path(out_zip), "r") as zf:
        bad = zf.testzip()
        if bad is not None:
            raise RuntimeError(f"Corrupt entry '{bad}' in {out_zip}")
    size = os.path.getsize(win_long_path(out_zip))
    return size, _sha256_file(out_zip)


def _toml_str(val: str) -> str:
    return json.dumps(str(val), ensure_ascii=False)


def _write_pw_toml(
    dest_path: Path,
    *,
    name: str,
    filename: str,
    side: str,
    url: str,
    hash_format: str,
    hash_value: str,
) -> None:
    lines = [
        f"name = {_toml_str(name)}",
        f"filename = {_toml_str(filename)}",
        f"side = {_toml_str(side)}",
        "",
        "[download]",
        f"url = {_toml_str(url)}",
        f"hash-format = {_toml_str(hash_format)}",
        f"hash = {_toml_str(hash_value)}",
        "",
    ]
    write_utf8(dest_path, "\n".join(lines), newline="\n")


def _build_packwiz_site(
    pack_dir: Path,
    packwiz_dir: Path,
    *,
    version: str,
    repo: str,
    tag: str,
    client_entries: list[tuple[str, Path]],
    mod_manifest_entries: list[dict[str, Any]],
    extras_entries: list[dict[str, Any]],
) -> dict[str, int]:
    if os.path.isdir(win_long_path(packwiz_dir)):
        shutil.rmtree(win_long_path(packwiz_dir))
    ensure_dir(packwiz_dir)

    # 1. Copy client override files
    for rel_posix, src in client_entries:
        copy_file_long(src, packwiz_dir / rel_posix)

    # 2. Emit mods/*.pw.toml
    mods_meta_dir = ensure_dir(packwiz_dir / "mods")
    for m in mod_manifest_entries:
        h_fmt = "sha1" if m.get("sha1") else "sha512"
        h_val = str(m.get("sha1") or m.get("sha512") or "")
        if not h_val:
            raise ValueError(f"Mod '{m['slug']}' missing hash (sha1/sha512) for packwiz.")
        _write_pw_toml(
            mods_meta_dir / f"{m['slug']}.pw.toml",
            name=str(m["name"]),
            filename=str(m["filename"]),
            side=str(m["side"]),
            url=str(m["url"]),
            hash_format=h_fmt,
            hash_value=h_val,
        )

    # 3. Emit resourcepacks/*.pw.toml & shaderpacks/*.pw.toml (skip any extras already bundled directly in overrides)
    client_rel_set = {rel for rel, _ in client_entries}
    for ex in extras_entries:
        target_rel = str(ex["target"]).replace("\\", "/")
        if target_rel in client_rel_set:
            continue
        rel_dir = os.path.dirname(target_rel)
        ex_meta_dir = ensure_dir(packwiz_dir / rel_dir)
        h_fmt = "sha512" if ex.get("sha512") else "sha1"
        h_val = str(ex.get("sha512") or ex.get("sha1") or "")
        _write_pw_toml(
            ex_meta_dir / f"{ex['slug']}.pw.toml",
            name=str(ex["name"]),
            filename=str(ex["filename"]),
            side="client",
            url=str(ex["url"]),
            hash_format=h_fmt,
            hash_value=h_val,
        )

    # 4. Generate index.toml covering all files inside packwiz_site/ (excluding pack.toml & index.toml)
    idx_lines = ['hash-format = "sha256"', ""]
    file_count = 0
    for root, _, files in os.walk(win_long_path(packwiz_dir)):
        for fn in sorted(files):
            abs_p = Path(root) / fn
            rel_posix = os.path.relpath(abs_p, win_long_path(packwiz_dir)).replace("\\", "/")
            if rel_posix in {"pack.toml", "index.toml"}:
                continue
            file_hash = _sha256_file(abs_p)
            idx_lines.append("[[files]]")
            idx_lines.append(f"file = {_toml_str(rel_posix)}")
            idx_lines.append(f"hash = {_toml_str(file_hash)}")
            if rel_posix.endswith(".pw.toml"):
                idx_lines.append("metafile = true")
            elif rel_posix in PRESERVE_USER_RELPATHS:
                idx_lines.append("preserve = true")
            idx_lines.append("")
            file_count += 1
    write_utf8(packwiz_dir / "index.toml", "\n".join(idx_lines), newline="\n")

    # 5. Generate pack.toml
    index_hash = _sha256_file(packwiz_dir / "index.toml")
    pack_toml = "\n".join(
        [
            'name = "星殞堡壘 2026 Starfall Bastion"',
            'author = "StarfallBastion"',
            f"version = {_toml_str(version)}",
            'pack-format = "packwiz:1.1.0"',
            "",
            "[index]",
            'file = "index.toml"',
            'hash-format = "sha256"',
            f"hash = {_toml_str(index_hash)}",
            "",
            "[versions]",
            'minecraft = "1.21.1"',
            'neoforge = "21.1.268"',
            "",
        ]
    )
    write_utf8(packwiz_dir / "pack.toml", pack_toml, newline="\n")
    return {"pw_files": file_count, "mods": len(mod_manifest_entries), "extras": len(extras_entries)}


def _pages_base_url(repo: str) -> str:
    if "/" not in repo:
        return f"https://example.github.io/{repo}"
    owner, repo_name = repo.split("/", 1)
    return f"https://{owner.lower()}.github.io/{repo_name}"


def _download_or_locate_bootstrap(cache_dir: Path, dry_run: bool) -> bytes | None:
    local_cache = cache_dir / "packwiz-installer-bootstrap.jar"
    if os.path.isfile(win_long_path(local_cache)):
        with open(win_long_path(local_cache), "rb") as fh:
            return fh.read()
    if dry_run:
        return None
    ensure_dir(cache_dir)
    req = urllib.request.Request(
        PACKWIZ_BOOTSTRAP_URL,
        headers={"User-Agent": "StarfallBastionRelease/1.0"},
    )
    with urllib.request.urlopen(req, timeout=30) as resp:
        data = resp.read()
    if len(data) < 4 or data[:2] != b"PK":
        raise RuntimeError("Downloaded packwiz-installer-bootstrap.jar is not a valid JAR.")
    with open(win_long_path(local_cache), "wb") as fh:
        fh.write(data)
    return data


def _build_prism_bootstrap_zip(
    out_zip: Path,
    *,
    repo: str,
    bootstrap_jar_bytes: bytes | None,
) -> bool:
    pages_url = f"{_pages_base_url(repo)}/pack.toml"
    instance_cfg = "\n".join(
        [
            "ConfigVersion=1.2",
            "InstanceType=OneSix",
            "name=2026_Starfall_Bastion",
            "OverrideCommands=true",
            f'PreLaunchCommand="\\"$INST_JAVA\\" -jar packwiz-installer-bootstrap.jar {pages_url}"',
            "OverrideJavaArgs=true",
            "JvmArgs=-Xms4G -Xmx8G -XX:+UseG1GC",
            "",
        ]
    )
    mmc_pack = {
        "formatVersion": 1,
        "components": [
            {
                "cachedName": "Minecraft",
                "cachedRequires": [{"equals": "1.21.1", "uid": "net.minecraft"}],
                "important": True,
                "uid": "net.minecraft",
                "version": "1.21.1",
            },
            {
                "cachedName": "NeoForge",
                "cachedRequires": [{"equals": "1.21.1", "uid": "net.minecraft"}],
                "uid": "net.neoforged",
                "version": "21.1.268",
            },
        ],
    }

    tmp_zip = out_zip.with_suffix(".zip.tmp")
    ensure_dir(out_zip.parent)
    with zipfile.ZipFile(win_long_path(tmp_zip), "w", compression=zipfile.ZIP_DEFLATED) as zf:
        zf.writestr("instance.cfg", instance_cfg.encode("utf-8"))
        zf.writestr("mmc-pack.json", (json.dumps(mmc_pack, indent=2) + "\n").encode("utf-8"))
        if bootstrap_jar_bytes is not None:
            zf.writestr("minecraft/packwiz-installer-bootstrap.jar", bootstrap_jar_bytes)
        else:
            zf.writestr(
                "minecraft/README_BOOTSTRAP.txt",
                f"Download packwiz-installer-bootstrap.jar from {PACKWIZ_BOOTSTRAP_URL}\n".encode("utf-8"),
            )
    os.replace(win_long_path(tmp_zip), win_long_path(out_zip))
    with zipfile.ZipFile(win_long_path(out_zip), "r") as zf:
        if zf.testzip() is not None:
            raise RuntimeError(f"Corrupt entry in {out_zip}")
    return bootstrap_jar_bytes is not None


def _build_updater_zip(out_zip: Path, *, repo: str) -> None:
    tpl_path = TOOLS_DIR / "templates" / "starfall_updater_gui.ps1"
    ps1_tpl = read_utf8(tpl_path).lstrip("\ufeff").replace("__GITHUB_REPO__", repo)
    ps1_crlf = ps1_tpl.replace("\r\n", "\n").replace("\n", "\r\n")

    bat_lines = [
        "@echo off",
        "chcp 65001 >nul",
        'if not exist "%~dp0_updater\\starfall_updater_gui.ps1" (',
        "    echo.",
        "    echo [ERROR] Updater script not found.",
        "    echo Please EXTRACT the entire ZIP archive to a normal folder first,",
        "    echo then double-click Starfall_Bastion_Updater.bat inside the extracted folder.",
        "    echo Do NOT double-click directly inside the ZIP preview window.",
        "    echo.",
        "    pause",
        "    exit /b 1",
        ")",
        'start "" powershell.exe -STA -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File "%~dp0_updater\\starfall_updater_gui.ps1"',
        "exit /b 0",
    ]
    bat_bytes = ("\r\n".join(bat_lines) + "\r\n").encode("ascii")

    readme_lines = [
        "==============================================================",
        "  星殞堡壘 Starfall Bastion - GitHub 雲端差分安裝 & 更新器 v2",
        "==============================================================",
        "",
        "【Prism Launcher 玩家（最推薦：全自動開機更新）】",
        "- 直接在 Prism Launcher「新增實例 -> 從壓縮檔匯入」選擇",
        "  Starfall_Bastion_Prism_Bootstrap.zip（僅 ~150 KB），",
        "  以後每次按「啟動遊戲」皆會自動從 GitHub Pages 差分同步到最新版！",
        "",
        "【官方 Minecraft 啟動器玩家】",
        "1. 若尚未開過「官方 Minecraft 啟動器」，請先開一次登入微軟帳號後關閉。",
        "2. 對這個 ZIP 按右鍵 ->「全部解壓縮」到任意資料夾。",
        "3. 雙擊「Starfall_Bastion_Updater.bat」，點擊【一鍵安裝 / 差分更新】！",
        "   -> 只下載新增／異動的模組與 2~8 MB 設定檔（不重抓整包，保留存檔與選項）。",
        "4. 點視窗內的【開啟官方 Minecraft 啟動器】，左下角選「星殞堡壘」開始遊戲！",
    ]
    readme_bytes = ("\r\n".join(readme_lines) + "\r\n").encode("utf-8-sig")
    ps1_bytes = ps1_crlf.encode("utf-8-sig")

    tmp_zip = out_zip.with_suffix(".zip.tmp")
    ensure_dir(out_zip.parent)
    with zipfile.ZipFile(win_long_path(tmp_zip), "w", compression=zipfile.ZIP_DEFLATED) as zf:
        zf.writestr("Starfall_Bastion_Updater.bat", bat_bytes)
        zf.writestr("README_使用說明.txt", readme_bytes)
        zf.writestr("_updater/starfall_updater_gui.ps1", ps1_bytes)
    os.replace(win_long_path(tmp_zip), win_long_path(out_zip))
    with zipfile.ZipFile(win_long_path(out_zip), "r") as zf:
        if zf.testzip() is not None:
            raise RuntimeError(f"Corrupt entry in {out_zip}")


def export_github_release(
    *,
    tag: str,
    repo: str,
    out_dir: Path,
    packwiz_out: Path,
    dry_run: bool,
) -> dict[str, Any]:
    charter = load_charter_and_verify_lock(PACK_ROOT)
    version = str(charter.get("version") or "").strip()
    if not version:
        raise ValueError("00_pack_charter.json missing required 'version'")
    effective_repo = (
        repo.strip()
        or os.environ.get("GITHUB_REPOSITORY", "").strip()
        or str(charter.get("github_repo") or "leacender01/2026_Starfall_Bastion")
    )
    tag_clean = tag.strip() or f"v{version}"

    # 1. Compile blueprint -> 03_instance/{server,client}
    build_res = build_pack(str(charter["pack_name"]))

    client_dir = PACK_ROOT / "03_instance" / "client"
    server_dir = PACK_ROOT / "03_instance" / "server"
    ensure_dir(out_dir)

    # 2. Gather and pack client overrides zip first so client_fingerprint can be embedded in server meta
    client_entries = _gather_override_files(client_dir, "client")
    ov_client_path = out_dir / "overrides_client.zip"
    ov_c_size, ov_c_sha = _build_overrides_zip(client_entries, ov_client_path)

    client_mods_fp = _compute_client_mods_fingerprint(PACK_ROOT)
    client_fp = hashlib.sha256(f"{client_mods_fp}|{ov_c_sha}".encode("utf-8")).hexdigest().lower()
    write_json_utf8(
        server_dir / "config" / "starfall_build_meta.json",
        {
            "version": version,
            "github_repo": effective_repo,
            "manifest_url": f"https://github.com/{effective_repo}/releases/latest/download/manifest.json",
            "client_mods_fingerprint": client_mods_fp,
            "client_fingerprint": client_fp,
        },
    )

    server_entries = _gather_override_files(server_dir, "server")
    updater_ps1 = PACK_ROOT / "tools" / "update_server.ps1"
    if os.path.isfile(win_long_path(updater_ps1)):
        server_entries.append(("tools/update_server.ps1", updater_ps1))
    ov_server_path = out_dir / "overrides_server.zip"
    ov_s_size, ov_s_sha = _build_overrides_zip(server_entries, ov_server_path)

    # 3. Copy first-party bridge jar (~8 KB)
    bridge_src = PACK_ROOT / "01_blueprint" / "sidecars" / "starfall_structurize_bridge" / "dist" / "starfall_structurize_bridge-1.0.0.jar"
    if not os.path.isfile(win_long_path(bridge_src)):
        raise FileNotFoundError(f"Missing first-party bridge jar: {bridge_src}")
    bridge_dst = out_dir / bridge_src.name
    copy_file_long(bridge_src, bridge_dst)

    # 4. Build manifest mod entries (109 direct CDN + 1 first-party Release jar)
    mod_list_data = read_json_utf8(PACK_ROOT / "01_blueprint" / "mod_list.json")
    release_base_url = f"https://github.com/{effective_repo}/releases/download/{tag_clean}"

    mod_manifest_entries: list[dict[str, Any]] = []
    for raw in mod_list_data.get("mods", []):
        if not isinstance(raw, dict):
            continue
        slug = str(raw.get("slug") or "")
        filename = str(raw.get("filename") or "")
        side = str(raw.get("side") or "both").lower()
        source = str(raw.get("source") or "local").lower()
        if source == "local":
            dl_url = f"{release_base_url}/{filename}"
        else:
            dl_url = str(raw.get("download_url") or "")
        if not dl_url or not filename:
            raise ValueError(f"Mod '{slug}' missing download URL or filename in mod_list.json")
        entry: dict[str, Any] = {
            "slug": slug,
            "name": str(raw.get("name") or slug),
            "filename": filename,
            "side": side,
            "source": source,
            "url": dl_url,
            "sha1": str(raw.get("sha1") or ""),
        }
        if raw.get("sha512"):
            entry["sha512"] = str(raw["sha512"])
        mod_manifest_entries.append(entry)

    # 5. Extras (FreshAnimations + ComplementaryUnbound from Modrinth CDN)
    extras_path = PACK_ROOT / "01_blueprint" / "extras_list.json"
    extras_entries: list[dict[str, Any]] = []
    if os.path.isfile(win_long_path(extras_path)):
        extras_raw = read_json_utf8(extras_path)
        for ex in extras_raw.get("extras", []):
            if isinstance(ex, dict) and ex.get("url"):
                extras_entries.append(ex)

    # 6. Build manifest.json
    changelog_lines = [
        f"v{version}（伺服器零卡頓與商店即時回應全面優化）：實裝 KubeJS 商店 SNBT 範本快取＋單次背包快照（消除買槍與翻頁重複解析卡頓，並新增 60ms 連點防抖與 `outpost_spec:`/`vehicle_rearm` 動態升級路由）；全面錯開 `ServerEvents.tick` 相位避免 `%40` 峰值塞車；側邊欄 `sb_hud` 採動態倒數差量更新；側掛虛擬貨幣掃描降載 67%、虛擬彈藥改為奇數次僅掃手持槍；調整 Superb Warfare 超視距同步與拋射物強制載入區塊上限",
        "v0.36.0（CelesTech UI 全面統一 × RTX 4090 實機視覺總檢 × 戰鬥載具手感優化）：統一戰術空投與全息藍圖選單/修復提示HUD至 CelesTech 工業深灰橘金設計語言並於高階採購新增子系統標章；調整 Superb Warfare 防爆毀建築、煙霧斷仇恨、載具自修與防彈插板規格；軌道空降倉高階冷卻縮短為 60 秒並附帶緩速震波與基地底座自動清理；反裝甲火箭兵實裝 2 秒雷射預警鎖定後發射載具破甲火箭，並於商店新增 M18 煙霧彈、RGO 手榴彈與一鍵載具整補",
        "v0.35.0（CelesTech 軌道主軸 × AE2 自動產線 × 哨站專精 × 裝甲飛彈攻防 × 氣象電力策略）：新增「CelesTech 軌道空降倉」與 AE2 自動合成防彈板／電池／醫療包；已奪取我方前哨全面換裝碳纖重工建築並支援右鍵改裝【火力掩體 / 野戰醫護 / AE2前進點】；新增 Superb Warfare 載具整補與 T3+ 反裝甲敵兵、夜間 Ballistix 空襲飛彈（MFFS/砲塔防空攔截）；新增離子風暴電網降載與備用電池穩壓、酸雨腐蝕防線與殘敵雷達高光清掃",
        "v0.34.1（緊急穩定性修復）：修正戰線士兵落水救援讀取未定義 _prof.y 產生 NaN 座標之 Watchdog 卡死崩潰；於 Java 側掛新增 EntityTickEvent.Pre 非有限座標防護，並將 LootJS 寶箱清理升級為 addTableModifier(LootType.CHEST)",
        "v0.34.0（空砲塔自訂升級＋HUD重排＋山岳隧道道路＋戰鬥義體強化）：放置砲塔為空座架＋無限彈藥＋基地供電驅動，右鍵直開 Starfall 砲塔升級網、關閉 FTB Chunks 舊小地圖只留 Xaero、哨站道路線性錨點＋穿山隧道、世界寶箱淨空槍彈與戰鬥義體永久乘區",
    ]
    manifest_obj = {
        "pack_id": str(charter["pack_name"]),
        "pack_name": "星殞堡壘 Starfall Bastion",
        "version": version,
        "tag": tag_clean,
        "github_repo": effective_repo,
        "released_at": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "minecraft_version": "1.21.1",
        "neoforge_version": "21.1.268",
        "neoforge_version_id": "neoforge-21.1.268",
        "client_mods_fingerprint": client_mods_fp,
        "client_fingerprint": client_fp,
        "neoforge_installer": {
            "filename": NEOFORGE_INSTALLER_FILENAME,
            "url": NEOFORGE_INSTALLER_URL,
            "size_bytes": NEOFORGE_INSTALLER_SIZE,
            "sha256": NEOFORGE_INSTALLER_SHA256,
        },
        "overrides_client": {
            "filename": "overrides_client.zip",
            "url": f"{release_base_url}/overrides_client.zip",
            "size_bytes": ov_c_size,
            "sha256": ov_c_sha,
        },
        "overrides_server": {
            "filename": "overrides_server.zip",
            "url": f"{release_base_url}/overrides_server.zip",
            "size_bytes": ov_s_size,
            "sha256": ov_s_sha,
        },
        "mods": mod_manifest_entries,
        "extras": extras_entries,
        "changelog": changelog_lines,
    }
    write_json_utf8(out_dir / "manifest.json", manifest_obj)

    # 7. Build packwiz_site/
    pw_stats = _build_packwiz_site(
        PACK_ROOT,
        packwiz_out,
        version=version,
        repo=effective_repo,
        tag=tag_clean,
        client_entries=client_entries,
        mod_manifest_entries=mod_manifest_entries,
        extras_entries=extras_entries,
    )

    # 8. Build Starfall_Bastion_Prism_Bootstrap.zip & Starfall_Bastion_Updater.zip
    bootstrap_cache = TOOLS_DIR / ".cache"
    bootstrap_bytes = _download_or_locate_bootstrap(bootstrap_cache, dry_run=dry_run)
    has_bootstrap_jar = _build_prism_bootstrap_zip(
        out_dir / "Starfall_Bastion_Prism_Bootstrap.zip",
        repo=effective_repo,
        bootstrap_jar_bytes=bootstrap_bytes,
    )
    _build_updater_zip(out_dir / "Starfall_Bastion_Updater.zip", repo=effective_repo)

    return {
        "ok": True,
        "version": version,
        "tag": tag_clean,
        "repo": effective_repo,
        "build": build_res,
        "overrides_client_bytes": ov_c_size,
        "overrides_server_bytes": ov_s_size,
        "mods_count": len(mod_manifest_entries),
        "packwiz": pw_stats,
        "prism_bootstrap_with_jar": has_bootstrap_jar,
    }


def main(argv: Sequence[str] | None = None) -> int:
    configure_utf8_stdio()
    parser = argparse.ArgumentParser(description="Build GitHub Release & packwiz artifacts.")
    parser.add_argument("--tag", default="", help="Git tag name (e.g. v0.22.1).")
    parser.add_argument("--repo", default="", help="GitHub repository <owner>/<name>.")
    parser.add_argument("--out", default="dist_release", help="Output folder for release assets.")
    parser.add_argument("--packwiz-out", default="packwiz_site", help="Output folder for GitHub Pages packwiz site.")
    parser.add_argument("--dry-run", action="store_true", help="Skip external network bootstrap fetch during offline lint.")
    args = parser.parse_args(argv)

    out_dir = Path(args.out) if Path(args.out).is_absolute() else (PACK_ROOT / args.out)
    pw_out = Path(args.packwiz_out) if Path(args.packwiz_out).is_absolute() else (PACK_ROOT / args.packwiz_out)
    res = export_github_release(
        tag=args.tag,
        repo=args.repo,
        out_dir=out_dir,
        packwiz_out=pw_out,
        dry_run=args.dry_run,
    )
    print(f"[OK] export_github_release: {json.dumps(res, ensure_ascii=False)}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
