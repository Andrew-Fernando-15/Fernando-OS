# Fernando-OS (AF-OS) — Master Architecture Refactoring Audit Report

**Original Audit Date:** 2026-12-14  
**Refactored Status:** **All 9 Stages Completed** — Shared font & icons are located at root `assets/` (`shared/` removed per owner layout preference; see [ARCHITECTURE_GUIDE.md](ARCHITECTURE_GUIDE.md) for the live post-refactoring architecture, load order, and developer guide)  
**Scope:** Baseline Stage 1 Audit & Stage-by-Stage Execution Ledger  
**Supporting Standard:** [NAMING_CONVENTION.md](NAMING_CONVENTION.md)  
**Baseline State Audited (Stage 1):** Pre-migration `themes/` tree (`141` files on disk, `39.53 MB` / `41,445,166 bytes`, `40,567` lines of HTML/CSS/JS; `2` tracked deletions staged/pending from Quest removal: `themes/win11/js/monterey-beacon.js`, `themes/win11/js/monterey-quest.js`).

> **Note:** Sections 1–13 preserve the immutable Stage 1 pre-refactoring baseline findings (`themes/` paths reflect that historical snapshot). Section 14 tracks the completed Stage 1–9 migration. Officially, **Monterey** uses a **macOS-inspired design with Windows-inspired features** (not Windows 11), and **Luna** is a **Windows XP-inspired desktop**.

---

## Executive Summary

Fernando-OS is a zero-framework, pure-web dual-desktop simulation (**HTML5 + CSS3 + Vanilla JS**) containing two distinct OS shells — **Monterey** (macOS-inspired design with Windows-inspired features; legacy pre-migration directory `themes/win11/`) and **Luna** (Windows XP-inspired desktop; legacy pre-migration directory `themes/winxp/`) — behind a shared root gateway (`index.html` → `boot-menu.html`).

While both environments are visually well-featured and functionally operational in headless Chromium (`0` runtime exceptions on tested load paths), the repository carries significant **structural coupling, monolith concentration, duplicated infrastructure, and asset hygiene debt**:

1. **Undocumented Cross-Environment Hard Coupling:** `themes/winxp/desktop.html` (L1274) loads `../win11/js/github-fs.js` directly, causing Luna's `GitHub` app (`luna-apps.js`) and `Local Disk (D:)` (`luna-explorer.js`) to depend silently on a file inside Monterey's directory.
2. **Oversized Non-Modular Monoliths & Global Scope Leakage:** `themes/win11/js/homescreen.js` (`4,758` lines) and `themes/win11/js/config.js` (`749` lines) execute in global scope (non-IIFE), polluting `window` with **200+ top-level functions and variables**, paired with a `9,058`-line monolithic `themes/win11/css/homescreen.css` (`1,337` CSS rule blocks). On the Luna side, `themes/winxp/js/luna-explorer.js` (`2,640` lines) and `themes/winxp/css/desktop.css` (`4,071` lines) concentrate Explorer, Control Panel, Display Properties, System Properties, Recycle Bin, and a duplicate Markdown renderer into single files.
3. **Broken & Unwired Wallpaper References:** `themes/win11/js/config.js` (L15–17, L20) still lists **4 missing image paths** (`img-6.jpg`, `img-7.jpg`, `img-8.jpg`, `img-11.jpg`), while **11 valid `.jpg` wallpapers** committed in `243bbe4` (`7` in `themes/win11/assets/wallpapers/`, `4` in `themes/winxp/assets/wallpapers/`) sit completely unreferenced (`0` code refs).
4. **Duplicated Logic & Exact Binary Asset Copies:**
   - **5 exact SHA-256 binary duplicate pairs** (`1.29 MB` redundant across icons) + **1 filename collision** (`Aboutme.png` displays a hoodie coder in Monterey vs Ice Bear in Luna, where Ice Bear is identical byte-for-byte to Monterey's `Me.png`).
   - Near-identical GitHub Markdown + DOMPurify-style HTML sanitizer (`sanitizeInlineHtml`, `renderMarkdownToDom`), Explorer breadcrumbs, Web Audio oscillator synths, desktop icon grid layout, and window clamp/drag mechanics implemented separately in Monterey and Luna.
5. **Orphaned Legacy Remnants & Profile Identity Drift:**
   - `12+` zero-listener Discovery Quest `afos:*` CustomEvents remain emitted (`afos:easter-egg-found`, etc.) after Quest UI removal.
   - Conflicting creator identity across configs/links (`andrew-fernando-15` vs `Fateless-Shadow`; `linkedin.com/in/andrew-fernando` vs `andrewafernando`).
   - `themes/winxp/intro.html` + `css/intro.css` + `js/intro.js` form an orphaned legacy pre-boot flow; `themes/win11/assets/icons/Guide.png` is superseded dead weight (`91.3 KB`); `themes/winxp/README.md` embeds a deleted screenshot (`Portfolio_website.png`).

---

## 1. Repository Structure & Complete File Inventory (All 141 Files)

### Area Breakdown
| Area | Files | Total Size | Breakdown by Type |
|---|---:|---:|---|
| Root (`/`) | 3 | 0.02 MB | 2 HTML (`index.html`, `boot-menu.html`), 1 MD (`README.md`) |
| Root Fonts (`assets/`) | 1 | 0.01 MB | 1 OTF (`Anurati-Regular.otf`) |
| Monterey (`themes/win11/`) | 64 | 34.00 MB | 3 HTML (`2,180L`), 2 CSS (`9,242L`), 15 JS (`15,846L`), 44 images/icons/wallpapers |
| Luna (`themes/winxp/`) | 73 | 5.50 MB | 5 HTML (`1,435L`), 4 CSS (`4,410L`), 8 JS (`6,771L`), 1 MD (`43L`), 2 MP3, 1 PDF, 52 icons/UI/wallpapers |
| **Total Non-`.git`** | **141** | **39.53 MB** | **39 code files (`40,567L`), 2 docs, 100 binary/SVG assets** |

| # | Current Path | Size | Lines / Dim | Ownership | Refs | Status |
|---|---|---|---|---|---:|---|
| 1 | `README.md` | 1,826 B | 82L | Shared Docs | 0 (Root Doc) | Active Doc |
| 2 | `boot-menu.html` | 5,177 B | 207L | Core Entry | 2 (index.html) | Active Entry |
| 3 | `index.html` | 11,364 B | 476L | Core Entry | 0 (Root Entry) | Active Entry |
| 4 | `assets/fonts/Anurati-Regular.otf` | 8,176 B | - | Shared Font | 2 (themes/win11/css/homescreen.css, themes/win11/css/lockscreen.css) | Active Shared |
| 5 | `themes/win11/boot.html` | 6,232 B | 285L | Monterey Boot | 3 (boot-menu.html, themes/win11/js/homescreen.js) | Active |
| 6 | `themes/win11/homescreen.html` | 113,148 B | 1858L | Monterey Desktop HTML | 4 (themes/win11/js/lockscreen.js) | Active (1,858L) |
| 7 | `themes/win11/lockscreen.html` | 1,053 B | 37L | Monterey Lockscreen | 4 (themes/win11/boot.html, themes/win11/js/homescreen.js) | Active |
| 8 | `themes/win11/assets/icons/Aboutme.png` | 209,849 B | 736x736 | Monterey Icon (Visual collision w/ WinXP Aboutme.png) | 3 (themes/win11/homescreen.html, themes/win11/js/config.js) | Active (Name Collision) |
| 9 | `themes/win11/assets/icons/File.png` | 107,652 B | 421x416 | Monterey Icon | 8 (themes/win11/homescreen.html, themes/win11/js/config.js, themes/win11/js/system-bar.js) | Active |
| 10 | `themes/win11/assets/icons/Guide.png` | 91,270 B | 457x457 | Confirmed Unused | 0 (None) | Confirmed Unused |
| 11 | `themes/win11/assets/icons/Instagram.png` | 264,734 B | 478x477 | Shared Icon (Exact Dup of WinXP) | 1 (themes/win11/js/config.js) | Exact Dup |
| 12 | `themes/win11/assets/icons/Me.png` | 563,982 B | 736x736 | Shared Icon (Exact Dup of WinXP Aboutme.png) | 4 (themes/win11/homescreen.html) | Exact Dup + Collision |
| 13 | `themes/win11/assets/icons/Tetris.jfif` | 31,803 B | - | Monterey Icon | 1 (themes/win11/js/config.js) | Active |
| 14 | `themes/win11/assets/icons/arch.png` | 66,098 B | 368x364 | Monterey Icon | 3 (themes/win11/homescreen.html, themes/win11/js/config.js) | Active |
| 15 | `themes/win11/assets/icons/connect4.jfif` | 42,997 B | - | Monterey Icon | 1 (themes/win11/js/config.js) | Active |
| 16 | `themes/win11/assets/icons/flower.png` | 227,488 B | 379x378 | Shared Icon (Exact Dup of WinXP) | 4 (themes/win11/homescreen.html, themes/win11/js/config.js) | Exact Dup |
| 17 | `themes/win11/assets/icons/games.jfif` | 21,019 B | - | Monterey Icon | 18 (themes/win11/js/config.js, themes/win11/js/system-bar.js) | Active |
| 18 | `themes/win11/assets/icons/git.png` | 230,036 B | 485x484 | Shared Icon (Exact Dup of WinXP) | 1 (themes/win11/js/config.js) | Exact Dup |
| 19 | `themes/win11/assets/icons/guide.svg` | 1,985 B | 28L | Monterey Icon | 4 (themes/win11/homescreen.html, themes/win11/js/config.js, themes/win11/js/monterey-guide.js) | Active |
| 20 | `themes/win11/assets/icons/linkedin.png` | 2,532 B | 225x225 | Shared Icon (Exact Dup of WinXP) | 1 (themes/win11/js/config.js) | Exact Dup |
| 21 | `themes/win11/assets/icons/project.png` | 43,652 B | 258x256 | Monterey Icon | 4 (themes/win11/js/config.js) | Active |
| 22 | `themes/win11/assets/icons/snake.jpg` | 43,744 B | 607x542 | Monterey Icon | 1 (themes/win11/js/config.js) | Active |
| 23 | `themes/win11/assets/icons/word.png` | 277,052 B | 450x450 | Monterey Icon | 2 (themes/win11/js/config.js) | Active |
| 24 | `themes/win11/assets/images/Andrew.jpg` | 139,122 B | 1002x1002 | Monterey Image / Preview | 6 (themes/win11/homescreen.html) | Active |
| 25 | `themes/win11/assets/images/Grow.png` | 902,256 B | 1920x1080 | Monterey Image / Preview | 5 (themes/win11/homescreen.html, themes/win11/js/config.js) | Active |
| 26 | `themes/win11/assets/images/Lock-img.jpg` | 3,868,201 B | 3840x2160 | Monterey Lockscreen BG | 1 (themes/win11/css/lockscreen.css) | Active Wallpaper |
| 27 | `themes/win11/assets/images/Settings.png` | 604,806 B | 1024x1024 | Monterey Image / Preview | 3 (themes/win11/js/config.js, themes/win11/js/system-bar.js) | Active |
| 28 | `themes/win11/assets/images/User-0.png` | 409,453 B | 589x589 | Monterey Image / Preview | 2 (themes/win11/homescreen.html) | Active |
| 29 | `themes/win11/assets/images/WinXP.png` | 2,928,109 B | 1920x1080 | Monterey Image / Preview | 5 (themes/win11/homescreen.html, themes/win11/js/config.js) | Active |
| 30 | `themes/win11/assets/images/atul-vinayak-hZioHCEWSAE-unsplash.jpg` | 1,771,527 B | 5092x3395 | Monterey Active Wallpaper | 1 (themes/win11/js/config.js) | Active Wallpaper |
| 31 | `themes/win11/assets/images/connect4.jfif` | 56,799 B | - | Monterey Image / Preview | 2 (themes/win11/js/config.js) | Active |
| 32 | `themes/win11/assets/images/homescreen.png` | 2,534,351 B | 1920x1080 | Monterey Image / Preview | 5 (themes/win11/homescreen.html, themes/win11/js/config.js) | Active |
| 33 | `themes/win11/assets/images/img-1.jpg` | 1,696,930 B | 4226x2847 | Monterey Active Wallpaper | 2 (themes/win11/css/homescreen.css, themes/win11/js/config.js) | Active Wallpaper |
| 34 | `themes/win11/assets/images/img-10.jpeg` | 1,731,608 B | 3840x2160 | Monterey Active Wallpaper | 1 (themes/win11/js/config.js) | Active Wallpaper |
| 35 | `themes/win11/assets/images/img-2.jpg` | 2,645,942 B | 3840x2160 | Monterey Active Wallpaper | 1 (themes/win11/js/config.js) | Active Wallpaper |
| 36 | `themes/win11/assets/images/img-3.jpg` | 3,179,165 B | 3840x2160 | Monterey Active Wallpaper | 1 (themes/win11/js/config.js) | Active Wallpaper |
| 37 | `themes/win11/assets/images/img-4.jpg` | 3,912,356 B | 3840x2160 | Monterey Active Wallpaper | 1 (themes/win11/js/config.js) | Active Wallpaper |
| 38 | `themes/win11/assets/images/img-5.jpg` | 3,901,197 B | 3840x2160 | Monterey Active Wallpaper | 1 (themes/win11/js/config.js) | Active Wallpaper |
| 39 | `themes/win11/assets/images/img-9.jpg` | 150,853 B | 1308x736 | Monterey Active Wallpaper | 1 (themes/win11/js/config.js) | Active Wallpaper |
| 40 | `themes/win11/assets/images/linkedin-header.jpg` | 21,414 B | 626x191 | Monterey Image / Preview | 1 (themes/win11/css/homescreen.css) | Active |
| 41 | `themes/win11/assets/images/logo.png` | 93,068 B | 600x601 | Monterey Image / Preview | 15 (themes/win11/boot.html, themes/win11/homescreen.html, themes/win11/js/config.js, themes/win11/js/homescreen.js, themes/win11/js/system-bar.js) | Active |
| 42 | `themes/win11/assets/images/snake.jfif` | 30,176 B | - | Monterey Image / Preview | 2 (themes/win11/js/config.js) | Active |
| 43 | `themes/win11/assets/images/tetris.jfif` | 93,966 B | - | Monterey Image / Preview | 2 (themes/win11/js/config.js) | Active |
| 44 | `themes/win11/assets/images/type.jfif` | 50,470 B | - | Monterey Image / Preview | 2 (themes/win11/js/config.js) | Active |
| 45 | `themes/win11/assets/wallpapers/monterey-bamboo-grove.jpg` | 576,905 B | 1920x1310 | Monterey Unwired Wallpaper (commit 243bbe4) | 0 (None) | Unwired Wallpaper |
| 46 | `themes/win11/assets/wallpapers/monterey-bloom-dark.jpg` | 117,925 B | 1344x756 | Monterey Unwired Wallpaper (commit 243bbe4) | 0 (None) | Unwired Wallpaper |
| 47 | `themes/win11/assets/wallpapers/monterey-bloom-light.jpg` | 100,570 B | 1344x756 | Monterey Unwired Wallpaper (commit 243bbe4) | 0 (None) | Unwired Wallpaper |
| 48 | `themes/win11/assets/wallpapers/monterey-coast-coupe.jpg` | 362,851 B | 1920x1097 | Monterey Unwired Wallpaper (commit 243bbe4) | 0 (None) | Unwired Wallpaper |
| 49 | `themes/win11/assets/wallpapers/monterey-forest-coupe.jpg` | 546,858 B | 1920x1314 | Monterey Unwired Wallpaper (commit 243bbe4) | 0 (None) | Unwired Wallpaper |
| 50 | `themes/win11/assets/wallpapers/monterey-minimal-dunes.jpg` | 61,616 B | 1344x756 | Monterey Unwired Wallpaper (commit 243bbe4) | 0 (None) | Unwired Wallpaper |
| 51 | `themes/win11/assets/wallpapers/monterey-tech-prism.jpg` | 84,684 B | 1344x756 | Monterey Unwired Wallpaper (commit 243bbe4) | 0 (None) | Unwired Wallpaper |
| 52 | `themes/win11/css/homescreen.css` | 176,160 B | 9058L | Monterey CSS | 2 (themes/win11/homescreen.html) | Active (9,058L Monolith) |
| 53 | `themes/win11/css/lockscreen.css` | 3,156 B | 184L | Monterey CSS | 2 (themes/win11/lockscreen.html) | Active |
| 54 | `themes/win11/js/config.js` | 24,410 B | 749L | Config (Mixed shared profile + Monterey) | 2 (themes/win11/homescreen.html) | Active (4 broken imgs, Non-IIFE) |
| 55 | `themes/win11/js/files-explorer.js` | 48,314 B | 1275L | Monterey JS | 2 (themes/win11/homescreen.html) | Active |
| 56 | `themes/win11/js/github-fs.js` | 20,440 B | 619L | Core Engine (CROSS-ENV SHARED) | 3 (themes/win11/homescreen.html, themes/winxp/desktop.html) | Active Shared (CRITICAL CROSS-THEME) |
| 57 | `themes/win11/js/homescreen.js` | 149,337 B | 4758L | Monterey Monolith | 2 (themes/win11/homescreen.html) | Active (4,758L Non-IIFE Monolith) |
| 58 | `themes/win11/js/image-viewer.js` | 8,423 B | 228L | Monterey JS | 2 (themes/win11/homescreen.html) | Active |
| 59 | `themes/win11/js/lockscreen.js` | 7,917 B | 274L | Monterey JS | 2 (themes/win11/lockscreen.html) | Active |
| 60 | `themes/win11/js/monterey-games.js` | 57,105 B | 1637L | Monterey JS | 2 (themes/win11/homescreen.html) | Active |
| 61 | `themes/win11/js/monterey-guide.js` | 37,309 B | 867L | Monterey JS | 2 (themes/win11/homescreen.html) | Active |
| 62 | `themes/win11/js/monterey-snap.js` | 9,889 B | 281L | Monterey JS | 2 (themes/win11/homescreen.html) | Active |
| 63 | `themes/win11/js/monterey-sound.js` | 5,645 B | 173L | Monterey JS | 2 (themes/win11/homescreen.html) | Active |
| 64 | `themes/win11/js/monterey-widgets.js` | 36,410 B | 1040L | Monterey JS | 2 (themes/win11/homescreen.html) | Active |
| 65 | `themes/win11/js/portfolio-apps.js` | 52,743 B | 1255L | Monterey JS | 2 (themes/win11/homescreen.html) | Active |
| 66 | `themes/win11/js/readme-viewer.js` | 18,818 B | 509L | Monterey Viewer + Core Candidate | 2 (themes/win11/homescreen.html) | Active (Duplicates Luna Markdown) |
| 67 | `themes/win11/js/seasonal-snow.js` | 30,593 B | 867L | Monterey JS | 4 (themes/win11/homescreen.html, themes/win11/lockscreen.html) | Active |
| 68 | `themes/win11/js/system-bar.js` | 48,995 B | 1314L | Monterey JS | 2 (themes/win11/homescreen.html) | Active |
| 69 | `themes/winxp/README.md` | 1,480 B | 43L | Luna Doc | 0 (None) | Stale Doc |
| 70 | `themes/winxp/Tricked.html` | 708 B | 33L | Luna Lock Power Page | 1 (themes/winxp/js/lockscreen.js) | Active (PascalCase) |
| 71 | `themes/winxp/boot.html` | 1,420 B | 47L | Luna Boot | 4 (boot-menu.html, themes/winxp/js/intro.js) | Active |
| 72 | `themes/winxp/desktop.html` | 73,611 B | 1279L | Luna Desktop HTML | 2 (themes/winxp/js/desktop.js, themes/winxp/js/lockscreen.js) | Active |
| 73 | `themes/winxp/index.html` | 1,466 B | 43L | Luna Lockscreen | 5 (themes/winxp/Tricked.html, themes/winxp/boot.html, themes/winxp/js/desktop.js) | Active (Ambiguous Name) |
| 74 | `themes/winxp/intro.html` | 1,014 B | 33L | Orphaned Legacy Intro Trio | 0 (None) | Potentially Unused |
| 75 | `themes/winxp/assets/audio/WinXp-ShutDown.mp3` | 57,010 B | - | Luna Audio | 1 (themes/winxp/desktop.html) | Active |
| 76 | `themes/winxp/assets/audio/WinXp-StartUp.mp3` | 120,040 B | - | Luna Audio | 1 (themes/winxp/index.html) | Active |
| 77 | `themes/winxp/assets/docs/Andrew Fernando CV.pdf` | 61,290 B | - | Preserved Standalone CV | 0 (None) | Excluded / Preserved |
| 78 | `themes/winxp/assets/icons/Aboutme.png` | 563,982 B | 736x736 | Shared Icon (Exact Dup w/ Win11) | 12 (themes/winxp/css/desktop.css, themes/winxp/desktop.html, themes/winxp/js/luna-help.js, themes/winxp/js/luna-vfs.js) | Exact Dup |
| 79 | `themes/winxp/assets/icons/Instagram.png` | 264,734 B | 478x477 | Shared Icon (Exact Dup w/ Win11) | 5 (themes/winxp/desktop.html, themes/winxp/js/luna-vfs.js) | Exact Dup |
| 80 | `themes/winxp/assets/icons/avatar.png` | 8,643 B | 225x225 | Luna Icon | 2 (themes/winxp/css/desktop.css, themes/winxp/css/lockscreen.css) | Active |
| 81 | `themes/winxp/assets/icons/blog.png` | 50,835 B | 300x300 | Luna Icon | 8 (themes/winxp/desktop.html, themes/winxp/js/luna-help.js, themes/winxp/js/luna-vfs.js) | Active |
| 82 | `themes/winxp/assets/icons/contact.png` | 8,490 B | 165x165 | Luna Icon | 7 (themes/winxp/desktop.html, themes/winxp/js/luna-vfs.js) | Active |
| 83 | `themes/winxp/assets/icons/fdo_andrew.png` | 23,928 B | 353x271 | Luna Icon | 6 (themes/winxp/boot.html, themes/winxp/desktop.html) | Active |
| 84 | `themes/winxp/assets/icons/flower.png` | 227,488 B | 379x378 | Shared Icon (Exact Dup w/ Win11) | 8 (themes/winxp/desktop.html, themes/winxp/js/luna-help.js, themes/winxp/js/luna-vfs.js) | Exact Dup |
| 85 | `themes/winxp/assets/icons/git.png` | 230,036 B | 485x484 | Shared Icon (Exact Dup w/ Win11) | 9 (themes/winxp/desktop.html, themes/winxp/js/luna-apps.js, themes/winxp/js/luna-help.js, themes/winxp/js/luna-vfs.js) | Exact Dup |
| 86 | `themes/winxp/assets/icons/linkedin.png` | 2,532 B | 225x225 | Shared Icon (Exact Dup w/ Win11) | 9 (themes/winxp/desktop.html, themes/winxp/js/luna-vfs.js) | Exact Dup |
| 87 | `themes/winxp/assets/icons/log_off.png` | 5,060 B | 91x95 | Luna Icon | 4 (themes/winxp/desktop.html) | Active |
| 88 | `themes/winxp/assets/icons/poweroff.png` | 24,434 B | 173x158 | Luna Icon | 7 (themes/winxp/desktop.html, themes/winxp/index.html, themes/winxp/js/luna-help.js) | Active |
| 89 | `themes/winxp/assets/icons/restart.png` | 33,673 B | 198x199 | Luna Icon | 4 (themes/winxp/desktop.html) | Active |
| 90 | `themes/winxp/assets/icons/website.png` | 43,226 B | 509x509 | Luna Icon | 6 (themes/winxp/desktop.html, themes/winxp/js/luna-help.js, themes/winxp/js/luna-vfs.js) | Active |
| 91 | `themes/winxp/assets/icons/xp/closed-folder.png` | 17,521 B | 128x128 | Luna XP Icon Pack | 6 (themes/winxp/js/luna-explorer.js, themes/winxp/js/luna-vfs.js) | Active |
| 92 | `themes/winxp/assets/icons/xp/command-prompt.png` | 909 B | 128x128 | Luna XP Icon Pack | 12 (themes/winxp/desktop.html, themes/winxp/js/luna-explorer.js, themes/winxp/js/luna-help.js, themes/winxp/js/luna-vfs.js) | Active |
| 93 | `themes/winxp/assets/icons/xp/control-panel.png` | 19,854 B | 128x128 | Luna XP Icon Pack | 12 (themes/winxp/desktop.html, themes/winxp/js/luna-explorer.js, themes/winxp/js/luna-help.js, themes/winxp/js/luna-vfs.js) | Active |
| 94 | `themes/winxp/assets/icons/xp/default-document.png` | 21,092 B | 128x128 | Luna XP Icon Pack | 8 (themes/winxp/js/luna-apps.js, themes/winxp/js/luna-explorer.js, themes/winxp/js/luna-vfs.js) | Active |
| 95 | `themes/winxp/assets/icons/xp/folder-audio.png` | 19,675 B | 128x128 | Luna XP Icon Pack | 2 (themes/winxp/js/luna-explorer.js, themes/winxp/js/luna-help.js) | Active |
| 96 | `themes/winxp/assets/icons/xp/folder-backup.png` | 19,697 B | 128x128 | Luna Unused XP Icon Extras | 0 (None) | Potentially Unused |
| 97 | `themes/winxp/assets/icons/xp/folder-document.png` | 21,692 B | 128x128 | Luna XP Icon Pack | 11 (themes/winxp/desktop.html, themes/winxp/js/luna-explorer.js, themes/winxp/js/luna-help.js, themes/winxp/js/luna-vfs.js) | Active |
| 98 | `themes/winxp/assets/icons/xp/folder-easy.png` | 20,673 B | 128x128 | Luna XP Icon Pack | 1 (themes/winxp/js/luna-help.js) | Active |
| 99 | `themes/winxp/assets/icons/xp/folder-fax.png` | 19,946 B | 128x128 | Luna Unused XP Icon Extras | 0 (None) | Potentially Unused |
| 100 | `themes/winxp/assets/icons/xp/folder-font.png` | 20,207 B | 128x128 | Luna XP Icon Pack | 1 (themes/winxp/js/luna-help.js) | Active |
| 101 | `themes/winxp/assets/icons/xp/folder-game.png` | 19,749 B | 128x128 | Luna XP Icon Pack | 2 (themes/winxp/js/luna-explorer.js, themes/winxp/js/luna-help.js) | Active |
| 102 | `themes/winxp/assets/icons/xp/folder-history.png` | 21,605 B | 128x128 | Luna Unused XP Icon Extras | 0 (None) | Potentially Unused |
| 103 | `themes/winxp/assets/icons/xp/folder-network.png` | 17,653 B | 128x128 | Luna XP Icon Pack | 1 (themes/winxp/js/luna-help.js) | Active |
| 104 | `themes/winxp/assets/icons/xp/folder-offline.png` | 22,262 B | 128x128 | Luna Unused XP Icon Extras | 0 (None) | Potentially Unused |
| 105 | `themes/winxp/assets/icons/xp/folder-picture.png` | 20,708 B | 128x128 | Luna XP Icon Pack | 8 (themes/winxp/desktop.html, themes/winxp/js/luna-explorer.js, themes/winxp/js/luna-help.js, themes/winxp/js/luna-vfs.js) | Active |
| 106 | `themes/winxp/assets/icons/xp/folder-program.png` | 22,574 B | 128x128 | Luna XP Icon Pack | 6 (themes/winxp/js/luna-apps.js, themes/winxp/js/luna-explorer.js, themes/winxp/js/luna-help.js, themes/winxp/js/luna-vfs.js) | Active |
| 107 | `themes/winxp/assets/icons/xp/folder-search.png` | 23,192 B | 128x128 | Luna XP Icon Pack | 1 (themes/winxp/js/luna-explorer.js) | Active |
| 108 | `themes/winxp/assets/icons/xp/folder-video.png` | 22,949 B | 128x128 | Luna Unused XP Icon Extras | 0 (None) | Potentially Unused |
| 109 | `themes/winxp/assets/icons/xp/folder-zip.png` | 22,821 B | 128x128 | Luna Unused XP Icon Extras | 0 (None) | Potentially Unused |
| 110 | `themes/winxp/assets/icons/xp/hard-drive.png` | 9,887 B | 128x128 | Luna XP Icon Pack | 5 (themes/winxp/desktop.html, themes/winxp/js/luna-explorer.js, themes/winxp/js/luna-help.js) | Active |
| 111 | `themes/winxp/assets/icons/xp/help-support.svg` | 1,886 B | 29L | Luna XP Icon Pack | 9 (themes/winxp/desktop.html, themes/winxp/js/luna-help.js) | Active |
| 112 | `themes/winxp/assets/icons/xp/internet-document.png` | 20,938 B | 128x128 | Luna XP Icon Pack | 2 (themes/winxp/js/luna-explorer.js, themes/winxp/js/luna-vfs.js) | Active |
| 113 | `themes/winxp/assets/icons/xp/internet-explorer.png` | 23,028 B | 128x128 | Luna XP Icon Pack | 4 (themes/winxp/desktop.html, themes/winxp/js/luna-explorer.js, themes/winxp/js/luna-help.js) | Active |
| 114 | `themes/winxp/assets/icons/xp/my-computer.png` | 20,855 B | 128x128 | Luna XP Icon Pack | 19 (themes/winxp/desktop.html, themes/winxp/js/luna-explorer.js, themes/winxp/js/luna-help.js, themes/winxp/js/luna-vfs.js) | Active |
| 115 | `themes/winxp/assets/icons/xp/network-neighborhood.png` | 21,754 B | 128x128 | Luna Unused XP Icon Extras | 0 (None) | Potentially Unused |
| 116 | `themes/winxp/assets/icons/xp/recycle-bin.png` | 21,362 B | 128x128 | Luna XP Icon Pack | 5 (themes/winxp/desktop.html, themes/winxp/js/luna-help.js) | Active |
| 117 | `themes/winxp/assets/ui/start-menu.jpg` | 878 B | 19x17 | Luna UI Asset | 3 (themes/winxp/css/desktop.css, themes/winxp/desktop.html) | Active |
| 118 | `themes/winxp/assets/ui/tricked.png` | 7,065 B | 303x166 | Luna UI Asset | 2 (themes/winxp/Tricked.html) | Active |
| 119 | `themes/winxp/assets/wallpapers/Home_screen.png` | 1,698,946 B | 1536x672 | Luna Wallpaper / Screen BG | 4 (themes/winxp/css/desktop.css, themes/winxp/desktop.html, themes/winxp/js/desktop.js) | Active Wallpaper |
| 120 | `themes/winxp/assets/wallpapers/Lock_Screen.png` | 57,342 B | 1920x1080 | Luna Wallpaper / Screen BG | 2 (themes/winxp/css/lockscreen.css, themes/winxp/js/desktop.js) | Active Wallpaper |
| 121 | `themes/winxp/assets/wallpapers/wallpaper-1.jpg` | 61,365 B | 800x600 | Luna Wallpaper / Screen BG | 3 (themes/winxp/desktop.html, themes/winxp/js/desktop.js) | Active Wallpaper |
| 122 | `themes/winxp/assets/wallpapers/wallpaper-2.jpg` | 498,690 B | 800x600 | Luna Wallpaper / Screen BG | 1 (themes/winxp/js/desktop.js) | Active Wallpaper |
| 123 | `themes/winxp/assets/wallpapers/wallpaper-3.jpg` | 56,772 B | 800x600 | Luna Wallpaper / Screen BG | 1 (themes/winxp/js/desktop.js) | Active Wallpaper |
| 124 | `themes/winxp/assets/wallpapers/wallpaper-4.jpg` | 57,971 B | 800x600 | Luna Wallpaper / Screen BG | 1 (themes/winxp/js/desktop.js) | Active Wallpaper |
| 125 | `themes/winxp/assets/wallpapers/welcome-xp.png` | 68,458 B | 1920x1080 | Luna Wallpaper / Screen BG | 4 (themes/winxp/desktop.html, themes/winxp/js/desktop.js, themes/winxp/js/lockscreen.js) | Active Wallpaper |
| 126 | `themes/winxp/assets/wallpapers/xp-golden-meadow.jpg` | 228,153 B | 1344x756 | Luna Unwired Wallpaper (commit 243bbe4) | 0 (None) | Unwired Wallpaper |
| 127 | `themes/winxp/assets/wallpapers/xp-luna-ribbon.jpg` | 58,491 B | 1344x756 | Luna Unwired Wallpaper (commit 243bbe4) | 0 (None) | Unwired Wallpaper |
| 128 | `themes/winxp/assets/wallpapers/xp-tech-circuit.jpg` | 98,422 B | 1344x756 | Luna Unwired Wallpaper (commit 243bbe4) | 0 (None) | Unwired Wallpaper |
| 129 | `themes/winxp/assets/wallpapers/xp-winter-pines.jpg` | 234,131 B | 1344x756 | Luna Unwired Wallpaper (commit 243bbe4) | 0 (None) | Unwired Wallpaper |
| 130 | `themes/winxp/css/boot.css` | 1,634 B | 89L | Luna Boot CSS | 2 (themes/winxp/boot.html) | Active |
| 131 | `themes/winxp/css/desktop.css` | 71,263 B | 4071L | Luna Desktop CSS | 2 (themes/winxp/desktop.html) | Active (4,071L Monolith) |
| 132 | `themes/winxp/css/intro.css` | 950 B | 65L | Orphaned Legacy Intro Trio | 2 (themes/winxp/intro.html) | Potentially Unused |
| 133 | `themes/winxp/css/lockscreen.css` | 3,743 B | 185L | Luna Lockscreen CSS | 2 (themes/winxp/index.html) | Active |
| 134 | `themes/winxp/js/desktop.js` | 54,563 B | 1440L | Luna Shell JS | 2 (themes/winxp/desktop.html) | Active (1,440L) |
| 135 | `themes/winxp/js/intro.js` | 1,032 B | 32L | Orphaned Legacy Intro Trio | 2 (themes/winxp/intro.html) | Potentially Unused |
| 136 | `themes/winxp/js/lockscreen.js` | 1,862 B | 55L | Luna Lockscreen JS | 2 (themes/winxp/index.html) | Active (Non-IIFE) |
| 137 | `themes/winxp/js/luna-apps.js` | 42,592 B | 1076L | Luna JS | 2 (themes/winxp/desktop.html) | Active |
| 138 | `themes/winxp/js/luna-explorer.js` | 103,851 B | 2640L | Luna JS | 2 (themes/winxp/desktop.html) | Active |
| 139 | `themes/winxp/js/luna-help.js` | 29,748 B | 692L | Luna JS | 2 (themes/winxp/desktop.html) | Active |
| 140 | `themes/winxp/js/luna-sounds.js` | 4,088 B | 138L | Luna JS | 2 (themes/winxp/desktop.html) | Active |
| 141 | `themes/winxp/js/luna-vfs.js` | 21,856 B | 698L | Luna JS | 2 (themes/winxp/desktop.html) | Active |

---

## 2. Existing Architecture Explanation

### 2.1 Boot, Routing & Lifecycle Flow
- **Primary Portal:** `index.html` (`AF-OS — System Notice`) → user clicks CTA (`boot-menu.html`) → **Boot Menu** (`boot-menu.html`) offers two static hyperlinks:
  - **Windows XP (`2001 edition`)** → `themes/winxp/boot.html` (3s auto-timeout / click / keypress) → `themes/winxp/index.html` (**Luna Lockscreen**) → click Administrator tile (`lockscreen.js` plays `WinXp-StartUp.mp3` + shows `welcome-xp.png` for 3s) → `themes/winxp/desktop.html` (**Luna Desktop**).
  - **Windows 11 (`2021 edition`)** → `themes/win11/boot.html` (animated 12s canvas/CSS intro) → `themes/win11/lockscreen.html` (tap/slide-to-unlock UI + seasonal snow or pink petals) → `themes/win11/homescreen.html` (**Monterey Desktop**).
- **Power & Lock Transitions:**
  - **Monterey:** Lock runs in-page overlay with an embedded `<iframe src="lockscreen.html">` (`unlockDesktop()` listens via `postMessage` or triggers). Sleep uses an in-page `#afos-sleep-screen`. Restart/Sign Out/Shut Down navigate to `boot.html`, `lockscreen.html`, and `../../boot-menu.html` (`POWER_ROUTES` in `homescreen.js:4375`).
  - **Luna:** Lockscreen power button opens legacy prank/notice page `Tricked.html` (`3s` redirect back to `index.html`). Desktop Start Menu Turn Off Computer applies `.is-power-grayscale` to `#desktop` and navigates to `../../boot-menu.html` (Shut Down), `desktop.html` (Restart), or `index.html` (Log Off).

### 2.2 Script & State Architecture
- **No module bundler / No ES Modules (`import`/`export`):** All browser logic relies on strict HTML `<script>` load order and shared `window` globals.
- **Monterey (`themes/win11/homescreen.html`):** Loads **14 scripts sequentially**:
  `config.js` → `monterey-sound.js` → `seasonal-snow.js` → `github-fs.js` → `readme-viewer.js` → `image-viewer.js` → `homescreen.js` → `monterey-snap.js` → `monterey-games.js` → `files-explorer.js` → `portfolio-apps.js` → `system-bar.js` → `monterey-widgets.js` → `monterey-guide.js`.
  - `config.js` (`749L`) and `homescreen.js` (`4,758L`) run **unwrapped** in global scope, creating ~200 globals plus exporting `window.afosAppManager`, `window.afosNotifications`, `window.afosErrorSystem`, `window.afosAppDock`, `window.afosShortcutManager`, `window.afosPersonalization`. All other 12 desktop scripts are IIFE-wrapped returning frozen objects (except `window.afosSystemBar` which is unfrozen).
- **Luna (`themes/winxp/desktop.html`):** Loads **7 scripts sequentially**:
  `luna-sounds.js` → `luna-vfs.js` → `desktop.js` → **`../win11/js/github-fs.js`** → `luna-explorer.js` → `luna-apps.js` → `luna-help.js`.
  - Every Luna desktop script is cleanly IIFE-wrapped with frozen API bridges (`window.lunaSounds`, `window.lunaVFS`, `window.lunaDesktop`, `window.lunaExplorer`, `window.lunaControlPanel`, `window.lunaApps`, `window.lunaHelp`), except `themes/winxp/js/lockscreen.js` and `themes/winxp/js/intro.js`.

### 2.3 Persistence Architecture (`localStorage`, `sessionStorage`, `indexedDB`)
- **Monterey keys (mixed namespaces):**
  - Legacy `mrFernandoOS.*`: `mrFernandoOS.wallpaper`, `mrFernandoOS.appearance`, `mrFernandoOS.accent`, `mrFernandoOS.reducedMotion`, `mrFernandoOS.pinnedApps`, `mrFernandoOS.recentApps`, `mrFernandoOS.desktopIcons`, `mrFernandoOS.notes`.
  - Modern `monterey.*`: `monterey.explorer.viewMode`, `monterey.games.favorites.v1`, `monterey.games.recent.v1`, `monterey.prefs.sounds`, `monterey.prefs.transitions`, `monterey.prefs.animations`, `monterey.prefs.windowTint`, `monterey.prefs.autoScrollbars`, `monterey.prefs.dockSize`, `monterey.prefs.showDesktopIcons`, `monterey.widgets.state.v1`, `monterey.widgets.notes`, `monterey.widgets.todo`.
  - Session `afos.*`: `afos.seasonalSnow.v1`, `afos.seasonalSnow.debugDate`, `afos.volumeLevel`, `afos.wifiEnabled`, `afos.bluetoothEnabled`, `afos.monterey.brightness`.
- **Luna keys (`luna.*`):**
  - `localStorage`: `luna.wallpaper`, `luna.sounds`, `luna.volume`, `luna.tray.wifi`, `luna.tray.bt`, `luna.explorer.viewMode`, `luna.vfs.fallback.v1`.
  - `IndexedDB`: Virtual filesystem store (`filesystem` record inside Luna IDB, mirrored to `luna.vfs.fallback.v1`).
- **Shared Core GitHub Cache (`sessionStorage`):**
  - `afos.githubfs.v1.*` (5-minute TTL cache in `github-fs.js`, shared across tabs/sessions for `Fateless-Shadow` read-only repos/trees/READMEs).

---

## 3. Dependency Map

```text
ENTRY PORTAL: index.html ──► boot-menu.html
                                 │
        ┌────────────────────────┴────────────────────────┐
        ▼                                                 ▼
[MONTEREY: themes/win11/]                        [LUNA: themes/winxp/]
  boot.html                                        boot.html
     └─► lockscreen.html                              └─► index.html (Lockscreen)
            ├── css/lockscreen.css                           ├── css/lockscreen.css
            ├── ../assets/fonts/Anurati-Regular.otf          └── js/lockscreen.js ──► Tricked.html
            ├── js/seasonal-snow.js (SHARED w/ desktop)             │
            └── js/lockscreen.js                                    ▼
                   │                                         desktop.html
                   ▼                                           ├── css/desktop.css (4,071L)
            homescreen.html (1,858L)                           ├── js/luna-sounds.js ──► window.lunaSounds
              ├── css/homescreen.css (9,058L)                  ├── js/luna-vfs.js    ──► window.lunaVFS (IDB + luna:vfs-changed)
              ├── ../../../assets/fonts/Anurati-Regular.otf    ├── js/desktop.js     ──► window.lunaDesktop
              ├── js/config.js (globals)                       ├── ../win11/js/github-fs.js ──► window.afosGithubFS  [!! CROSS-THEME !!]
              ├── js/monterey-sound.js                         ├── js/luna-explorer.js (2,640L) ──► window.lunaExplorer / lunaControlPanel
              ├── js/seasonal-snow.js                          ├── js/luna-apps.js     ──► window.lunaApps
              ├── js/github-fs.js ──────────────────────────►  └── js/luna-help.js     ──► window.lunaHelp
              ├── js/readme-viewer.js
              ├── js/image-viewer.js
              ├── js/homescreen.js (4,758L hub + 200+ globals)
              ├── js/monterey-snap.js
              ├── js/monterey-games.js (requires afosGamesCatalog in config.js)
              ├── js/files-explorer.js (requires afosGithubFS + readme-viewer + image-viewer)
              ├── js/portfolio-apps.js (requires appRegistry, afosProfile, afosProjects, afosAppManager)
              ├── js/system-bar.js     (requires afosAppManager, launchApp, afosNotifications, afosGithubFS, seasonal-snow)
              ├── js/monterey-widgets.js (requires launchApp, afosAppManager, seasonal-snow)
              └── js/monterey-guide.js   (requires launchApp, afosSystemBar, afosWidgets, openStartMenu)

EXTERNAL DEPENDENCIES:
  - Google Fonts CDN (Space Grotesk, JetBrains Mono in index/boot-menu; Manrope in win11/homescreen.html)
  - cdnjs Font Awesome 6.5.1 CSS (orphaned themes/winxp/intro.html only)
  - GitHub REST & Raw APIs (api.github.com, raw.githubusercontent.com)
  - Embedded Portfolio Game/Project Iframes (andrew-fernando-15.github.io/Projects/*, Click-to-grow-flower/, Portfolio-3/, portfolio-practice/)
```

---

## 4. Shared vs Environment-Specific Component Map

For every proposed `core/` or `shared/` extraction, genuine multi-consumer usage or cross-environment need has been verified:

| Component / Candidate | Current Location(s) | Verified Consumers | Classification | Evidence of Genuine Shared Need |
|---|---|---|---|---|
| **GitHub Read-Only FS** | `themes/win11/js/github-fs.js` (`619L`) | **Monterey** (`files-explorer.js`, `readme-viewer.js`, `system-bar.js`) **& Luna** (`luna-explorer.js`, `luna-apps.js`) | **`core/fos-core-github-fs.js`** | Literally imported across themes via `<script src="../win11/js/github-fs.js">` in `winxp/desktop.html` today. Pure API/cache layer with zero DOM. |
| **Markdown & Safe Inline HTML Renderer** | `themes/win11/js/readme-viewer.js` (`L16-300+`) **AND** `themes/winxp/js/luna-explorer.js` (`L1765-1960`) | **Monterey** README Viewer **& Luna** Document Viewer | **`core/fos-core-markdown.js`** | Same `SAFE_HTML_TAGS`, `resolveUrl`/`resolveMdUrl`, `sanitizeInlineHtml`, and `renderMarkdownToDom` parser verbatim-duplicated (~200 lines) differing only in root CSS class (`.readme-markdown` vs `.luna-md-body`), which can be passed as an option! |
| **Web Audio Synth Helper** | `themes/win11/js/monterey-sound.js` & `themes/winxp/js/luna-sounds.js` | Both environments | **Optional `core/fos-core-audio.js`** (low priority) | Both create lazily resumed `AudioContext` + envelope `OscillatorNode` + `GainNode`; sound profiles & storage keys (`monterey.prefs.*` vs `luna.*`) must remain env-owned. |
| **Byte Formatter & HTML Escaper** | `escapeHtml`, `formatBytes` repeated across `homescreen.js`, `files-explorer.js`, `image-viewer.js`, `luna-explorer.js` | Both environments | **`core/fos-core-utils.js`** | Identical pure functions re-declared in 4+ files. |
| **Profile & External Identity Metadata** | Split between `themes/win11/js/config.js` & hardcoded HTML in `winxp/desktop.html`, `win11/homescreen.html` | Both environments + root entry | **`config/fos-config-profile.js`** | Single source for `Andrew Amirtharaj Fernando`, verified links (`Fateless-Shadow`, `andrewafernando`), eliminating stale `andrew-fernando-15` conflicts. |
| **Shared Binary Icons (`5` pairs)** | `themes/win11/assets/icons/*` & `themes/winxp/assets/icons/*` | Both desktops & virtual filesystems | **`shared/assets/icons/`** | Verified byte-for-byte identical via SHA-256 (`1,288,772 B` saved). |
| **Anurati Display Font** | `assets/fonts/Anurati-Regular.otf` | `win11/css/lockscreen.css`, `win11/css/homescreen.css` | **`shared/assets/fonts/`** | Already sitting outside `themes/` at root `/assets/fonts/`. |
| **Window Managers / Taskbars / Start Menus / Themes** | `homescreen.js`, `system-bar.js`, `monterey-*`, `desktop.js`, `luna-*` | Environment-specific | **Keep Environment-Owned (`fos-env-luna/`, `fos-env-monterey/`)** | Fundamentally different UX/physics: Monterey supports Snap Layouts, 2-way Dock/Top Bar, Quick Switcher, Glassmorphism; Luna supports classic taskbar, All Programs flyout, XP dialog buttons, 8-edge resize & Luna CSS. Merging UI would violate strict theme isolation! |

---

## 5. Duplicate Asset Report

### 5.1 Exact Binary Duplicates (5 Confirmed Groups — `SHA-256` Identical)
Consolidating these 5 pairs removes **5 redundant copies (`1,288,772 bytes` / ~1.23 MiB saved)**:

| # | Copy A (Win11 / Monterey) | Copy B (WinXP / Luna) | Size | Dim | Notes |
|---|---|---|---:|---|---|
| 1 | `themes/win11/assets/icons/Me.png` | `themes/winxp/assets/icons/Aboutme.png` | 563,982 B | 736×736 | **CRITICAL NAME COLLISION:** Same Ice Bear image named `Me.png` in Win11 and `Aboutme.png` in WinXP, while Win11 also has a *different* `Aboutme.png`! |
| 2 | `themes/win11/assets/icons/Instagram.png` | `themes/winxp/assets/icons/Instagram.png` | 264,734 B | 478×477 | Exact binary match. |
| 3 | `themes/win11/assets/icons/git.png` | `themes/winxp/assets/icons/git.png` | 230,036 B | 485×484 | Exact binary match. |
| 4 | `themes/win11/assets/icons/flower.png` | `themes/winxp/assets/icons/flower.png` | 227,488 B | 379×378 | Exact binary match. |
| 5 | `themes/win11/assets/icons/linkedin.png` | `themes/winxp/assets/icons/linkedin.png` | 2,532 B | 225×225 | Exact binary match. |

### 5.2 Visual Similarity & Naming Overlap Candidates (Visually Inspected — Do NOT Blindly Merge!)
All flagged image pairs were opened and inspected directly:

1. **`themes/win11/assets/icons/Aboutme.png` (209,849 B, 736×736) vs `themes/winxp/assets/icons/Aboutme.png` (563,982 B, 736×736):**
   - **Result:** **NOT Duplicates (Filename Collision!)** — Win11 `Aboutme.png` is a black-and-white hoodie programmer illustration; WinXP `Aboutme.png` is the full-color Ice Bear coffee portrait (= Win11 `Me.png`). **Must rename separately** so `Aboutme.png` ceases to mean two opposite images.
2. **`themes/win11/assets/images/WinXP.png` (2,928,109 B, 1920×1080) vs `themes/winxp/assets/wallpapers/Home_screen.png` (1,698,946 B, 1536×672, MAD=11.85):**
   - **Result:** **NOT Duplicates (Different Function & Content!)** — `WinXP.png` has static old XP icons (`Andrew CV`, `Portfolio1`, etc.) and taskbar baked into the image and serves as Monterey's AndrewXP project thumbnail. `Home_screen.png` is the clean cropped Bliss wallpaper used live in Luna. **Keep separate.**
3. **`themes/winxp/assets/wallpapers/Lock_Screen.png` (57,342 B, 1920×1080) vs `themes/winxp/assets/wallpapers/welcome-xp.png` (68,458 B, 1920×1080, MAD=1.04):**
   - **Result:** **NOT Duplicates (Different Overlays!)** — `Lock_Screen.png` places `"Fernando / Andrew / XP Professional"` on the left for the dual-column logon screen; `welcome-xp.png` centers `"welcome / XP Professional"` for the post-login welcome splash & optional wallpaper. **Keep separate.**
4. **XP Icon Set Visual Family (`folder-document.png`, `folder-game.png`, `folder-history.png`, `folder-picture.png`, MAD 10.1–13.9):**
   - **Result:** **NOT Duplicates** — Distinct 128×128 icons sharing the standard XP yellow folder silhouette.

### 5.3 Asset Weight / Performance Note
- Monterey alone totals **34.00 MB** largely due to unoptimized 4K JPEGs and uncompressed PNG screenshots (`Lock-img.jpg` 3.87 MB, `img-4.jpg` 3.91 MB, `img-5.jpg` 3.90 MB, `img-3.jpg` 3.18 MB, `WinXP.png` 2.93 MB, `img-2.jpg` 2.65 MB, `homescreen.png` 2.53 MB). Stage 8 optimization (optional WebP/lossless compression *only with visual fidelity check*) would cut initial load weight dramatically without altering appearance.

---

## 6. Dead-Code & Broken Reference Report

### 6.1 Classification Matrix

| Category | Item(s) | Evidence / Finding | Safe Action (Stage 7) |
|---|---|---|---|
| **1. Confirmed Unused (`1` file on disk + `2` pending deletions + JS/doc items)** | `themes/win11/assets/icons/Guide.png` (`91,270 B`) | `0` refs in HTML/CSS/JS; `guide.svg` (`1,985 B`) replaced it cleanly for the Guide icon. | Remove `Guide.png` in Stage 7. |
| **1. Confirmed Unused (Tracked Pending Deletions)** | `themes/win11/js/monterey-beacon.js`, `themes/win11/js/monterey-quest.js` | Already deleted on disk during Discovery Quest removal (`D` in `git status`), awaiting commit. CSS classes `.quest-*`/`.beacon-*` already `0` lines remaining. | Stage/commit clean deletions. |
| **1. Confirmed Unused (Dead Quest CustomEvents in Monterey)** | `themes/win11/js/homescreen.js:2722,3155` (`afos:easter-egg-found`), plus `afos:desktop-contextmenu`, `afos:explorer-navigate`, `afos:explorer-readme`, `afos:game-launched`, `afos:notif-category-change`, `afos:notification-action`, `afos:quick-settings-action`, `afos:reminder-added`, `afos:start-launch`, `afos:terminal-command`, `afos:universal-search-run`, `afos:user-personalization-action` | Verified `0` listeners anywhere in the repo across all `.js`/`.html` files; leftover telemetry hooks built exclusively for the removed Quest objective tracker (`config.js:345` *"Wait for the beacon..."* is an active Reflex Bench game description, NOT Quest — **keep**!). | Remove dead event dispatches only after confirming no external test relies on them. |
| **2. Potentially Unused (Orphaned Flow & Icon Extras)** | `themes/winxp/intro.html`, `themes/winxp/css/intro.css`, `themes/winxp/js/intro.js` | Legacy pre-boot animation from standalone `Portfolio-Win-Xp`; `0` local links point to `intro.html` (`boot-menu.html` skips straight to `themes/winxp/boot.html`). Loads external Font Awesome CDN `6.5.1`. *(Note: `themes/win11/js/config.js:74` & `homescreen.html:246` reference an external `Portfolio-Win-Xp/intro.html` GitHub Pages URL, not this local file.)* | Archive to `docs/legacy/` or remove after confirming no external deep-link dependency. |
| **2. Potentially Unused (Icon Extras)** | `themes/winxp/assets/icons/xp/`: `folder-backup.png`, `folder-fax.png`, `folder-history.png`, `folder-offline.png`, `folder-video.png`, `folder-zip.png`, `network-neighborhood.png` (`147 KB`) | Unreferenced extras from the imported XP icon set (`0` refs in HTML/CSS/JS). | Archive to `docs/` or keep under `xp-reserve/` if future folder customization uses them. |
| **3. Explicitly Preserved / Uncertain** | `themes/winxp/assets/docs/Andrew Fernando CV.pdf` (`61,290 B`) | `0` runtime references since CV app removal from Luna desktop, **but** prior project rule explicitly forbade deleting standalone CV PDFs without owner approval. | Move to `docs/archive/andrew-fernando-cv.pdf` or ask owner before deletion. |
| **3. Valid Unwired Assets (NOT Dead Code!)** | **11 wallpapers committed in `243bbe4`:** `monterey-bamboo-grove.jpg`, `monterey-bloom-dark.jpg`, `monterey-bloom-light.jpg`, `monterey-coast-coupe.jpg`, `monterey-forest-coupe.jpg`, `monterey-minimal-dunes.jpg`, `monterey-tech-prism.jpg`; `xp-golden-meadow.jpg`, `xp-luna-ribbon.jpg`, `xp-tech-circuit.jpg`, `xp-winter-pines.jpg` | Committed in `243bbe4`, currently `0` refs in `config.js` or `desktop.js`! Do NOT delete — meanwhile `config.js` points to **4 non-existent `img-*` paths** (`img-6.jpg`, `img-7.jpg`, `img-8.jpg`, `img-11.jpg`). | Wire the 11 valid wallpapers into their respective wallpaper lists and drop the 4 missing `img-*` paths. |
| **4. Broken Reference (Doc)** | `themes/winxp/README.md:2` → `assets/wallpapers/Portfolio_website.png` | `Portfolio_website.png` was deleted in commit `243bbe4`. | Fix image path to point to active screenshot/wallpaper. |

---

## 7. Naming Inconsistency Report

1. **Internal vs Folder Naming Mismatch:** Folders are named `themes/win11/` and `themes/winxp/`, yet internal filenames & comments use `monterey-*`, `luna-*`, `afos-*`, and `mrFernandoOS.*`.
2. **Entry Point Ambiguity:** `themes/winxp/index.html` is a **lock screen** (matching `themes/win11/lockscreen.html`), while `themes/win11/homescreen.html` is a **desktop** (matching `themes/winxp/desktop.html`).
3. **Opaque Wallpapers Stored Inside `images/`:** Monterey's wallpaper list mixes numbered opaque names (`img-1.jpg`..`img-10.jpeg`, `atul-vinayak-...`) inside `assets/images/` alongside app icons/screenshots, while newer wallpapers sit unwired inside `assets/wallpapers/`.
4. **CasingChaos:** Mixed PascalCase (`Tricked.html`, `Aboutme.png`, `Instagram.png`, `Lock_Screen.png`, `Home_screen.png`, `Settings.png`, `Tetris.jfif`, `User-0.png`, `Guide.png`), underscores (`log_off.png`), spaces (`Andrew Fernando CV.pdf`), and legacy suffixes (`-1.jpg`, `.jfif`).
5. **`Aboutme.png` Asset Collision:** Identical filename across `themes/win11/assets/icons/` and `themes/winxp/assets/icons/` resolving to **completely different portraits**.
6. **Stale Handle Identity Drift:** `themes/win11/js/config.js` exports `githubUser: "andrew-fernando-15"` and `linkedinHandle: "linkedin.com/in/andrew-fernando"`, conflicting with live About cards & GitHub Disks (`Fateless-Shadow`, `andrewafernando`). Likewise `themes/winxp/desktop.html` holds mixed legacy & current links (`andrew-fernando-b6362a346` vs `andrewafernando`).

---

## 8. High-Risk Dependency & Blast-Radius Report

| Risk Area | Affected Files | Severity | Blast Radius & Mechanism | Isolation Recommendation |
|---|---|---|---|---|
| **R1: Cross-Theme Script Load (`../win11/`)** | `themes/winxp/desktop.html`, `luna-apps.js`, `luna-explorer.js`, `themes/win11/js/github-fs.js` | **CRITICAL** | Renaming or refactoring `themes/win11/js/github-fs.js` breaks Luna's `GitHub` app & `Local Disk (D:)` silently across environments. | Stage 4/5: Extract to `core/fos-core-github-fs.js` as a neutral Core service imported explicitly by both environments. |
| **R2: Unscoped Globals in `homescreen.js` & `config.js`** | `themes/win11/js/homescreen.js` (`4,758L`), `config.js` (`749L`), all Monterey modules | **CRITICAL** | ~200 bare globals (`launchApp`, `focusWindow`, `clamp`, `wallpapers`, `appRegistry`, etc.). Any helper added in a sibling module can silently shadow or crash Monterey. Zero clear dependency graph between script tags. | Stage 5/6: Wrap in IIFEs/modular files exposing explicit frozen facades (`montereyShell`, `fosConfig`), splitting `homescreen.js` cleanly by subsystem. |
| **R3: Strict `<script>` Load Order Dependencies** | `homescreen.html` (14 scripts), `desktop.html` (7 scripts) | **HIGH** | `portfolio-apps.js`, `monterey-games.js`, `monterey-widgets.js`, `monterey-guide.js`, and `system-bar.js` capture globals (`afosProfile`, `launchApp`, `afosGithubFS`) at script parse time; reordering tags throws immediate `ReferenceError` or null hooks. | Document explicit load graph; pass dependencies cleanly or resolve via core registry/bridge after boot. |
| **R4: CSS Selector Leaks & Monolith Size** | `homescreen.css` (`9,058L`), `desktop.css` (`4,071L`), `lockscreen.css` | **HIGH** | Unprefixed selectors (`*`, `html`, `body`, `.window`, `.window-body`, `.window-controls`, `.icon-column`, `.cmd-body`, `.hidden`) appear in multiple CSS files (`body` in 5 files, `*` in 4 files). If CSS files are ever combined into a shared bundle without namespacing, both themes collide instantly. | Keep stylesheets strictly scoped to environment HTML pages; add `.luna-*` / `.monterey-*` root prefixes during Stage 6 modular CSS split. |
| **R5: Duplicated Markdown Sanitizer Maintenance Skew** | `themes/win11/js/readme-viewer.js` vs `themes/winxp/js/luna-explorer.js` | **MEDIUM** | Two copies of `sanitizeInlineHtml` / `renderMarkdownToDom`. Note `readme-viewer.js` handles linked badge images (`[![alt](img)](link)`) and header alignment, whereas `luna-explorer.js` has a slightly older fork — security/XSS patches must currently be applied twice. | Extract single hardened `core/fos-core-markdown.js` in Stage 5 and consume from both viewers. |
| **R6: Storage Key Fragmentation** | `homescreen.js`, `system-bar.js`, `monterey-*.js`, `luna-*.js` | **MEDIUM** | Monterey uses 3 inconsistent key prefixes (`mrFernandoOS.*`, `monterey.*`, `afos.*`) mixed across `localStorage` & `sessionStorage`. Renaming keys blindly resets user wallpaper, theme, dock pins, notepad notes, and widgets. | Preserve existing storage key strings (or support dual-read migration helpers) during all structural stages! |
| **R7: Missing Wallpaper 404s on Appearance Pane** | `themes/win11/js/config.js` (L15–17, L20) | **MEDIUM** | 4 broken entries (`img-6/7/8/11.jpg`) render empty thumbnail tiles in Personalization Studio and set broken backgrounds if clicked. | Fix separately from structural move (or wire `assets/wallpapers/` during wallpaper cleanup once approved). |

---

## 9. Functional Baseline Checklist

Verified against actual HTML/CSS/JS implementations and headless Chromium CDP route checks (`0` uncaught exceptions on all 10 routes):

| Area / Feature | Environment | Runtime Mechanics & Key Files Verified | Status (Baseline) |
|---|---|---|---|
| Pre-boot Notice & Boot Selector | Root | `index.html` → CTA → `boot-menu.html` linking to `themes/winxp/boot.html` & `themes/win11/boot.html` | Operational (`index.html:465` copy typo notes `index.html`) |
| Monterey Boot & Lockscreen | Monterey | `win11/boot.html` (12s anim) → `win11/lockscreen.html` + `js/lockscreen.js` (tap/drag slider, `Anurati` clock, snow/petals) → `homescreen.html` | Operational |
| Luna Boot & Lockscreen | Luna | `winxp/boot.html` (click/Enter/3s) → `winxp/index.html` + `js/lockscreen.js` (Administrator tile + `WinXp-StartUp.mp3` + `welcome-xp.png` or `Tricked.html`) → `desktop.html` | Operational (`intro.html` orphaned) |
| Monterey Window Manager & Snap | Monterey | Drag, 8-way resize, min/max/restore, z-index focus, Alt+Tab switcher (`homescreen.js`), 4 Snap Layouts (`monterey-snap.js`) | Operational |
| Luna Window Manager | Luna | Pointer-event smooth drag + `rAF`, 8-edge resize, titlebar dblclick max/restore, taskbar focus (`desktop.js`), power grayscale dialog | Operational |
| Monterey Start Menu, Dock & System Bar | Monterey | Categories, search, pinned/recent persistence, Universal Search, Wi-Fi/BT/Vol/Brightness/Battery/Calendar popups, Notification Center + Reminders (`system-bar.js`) | Operational |
| Luna Start Menu, Taskbar & Tray | Luna | Dual-column XP Start Menu + All Programs hover flyout (`desktop.js`), XP Tray Wi-Fi/BT/Volume/Battery/Calendar + Info Balloon (`luna-apps.js`) | Operational |
| Monterey File Explorer (`Local Disk A:`) | Monterey | Icon/Details view (default Icon), breadcrumbs, directory tree, live GitHub public repo browsing, README Markdown viewer, Image Viewer (`files-explorer.js`, `github-fs.js`, `readme-viewer.js`, `image-viewer.js`) | Operational (rate-limit/cache backed) |
| Luna My Computer, Disk C:, Disk D:, Recycle Bin | Luna | Dual-pane Explorer, persistent IndexedDB VFS (`C:\`, `My Documents`, delete → Recycle Bin, restore/empty), live `@Fateless-Shadow` `D:\` + Document Viewer (`luna-vfs.js`, `luna-explorer.js`, cross-theme `../win11/js/github-fs.js`) | Operational |
| Games Hub vs XP Games | Both | Monterey: unified `Games` app with 20 games (4 iframe + 16 built-in canvas/logic engines), search, favorites, recently played (`monterey-games.js`, `config.js`). Luna: CMD mini-games (`knock`/`joke`/`matrix`/`rickroll`) + Click to Grow Flower | Operational |
| Monterey Widgets & Winter Snow | Monterey | Drag/resize/collision-aware Desktop Widgets (Clock, Calendar, Weather, Notes, Todo, System, Productivity — `monterey-widgets.js`); seasonal snow Nov 15–Jan 26 toggleable (`seasonal-snow.js`, starts off) | Operational |
| Settings & Personalization | Both | Monterey: 12-pane Settings + Personalization Studio (`homescreen.js`, `portfolio-apps.js`, `monterey-sound.js`) — **no XP leak**; *4 wallpaper thumbs in `config.js` are broken `img-*` paths*. Luna: XP Control Panel, Display Properties (`7` XP wallpapers), System Properties (`luna-explorer.js`, `desktop.js`) | Operational (4 missing Monterey wallpapers noted) |
| About, Portfolio Apps, Blog, CMD | Both | Monterey: 2-sided 3D flipping business card (`Andrew Fernando` + `ChatGPT/Claude/Grok` contributors), Projects, GitHub/LinkedIn/Instagram, Calculator, Notepad, SysInfo, Terminal. Luna: AndrewXP About portfolio, Blog, Address Book, GitHub app, LinkedIn app, CMD | Operational |
| Help / Directory Guide (Post-Quest) | Both | Monterey: **Fernando-OS Guide** (6 illustrated directory categories, zero Quest UI remaining) (`monterey-guide.js`). Luna: **Windows XP Help & Support Center** (6 Luna categories, desktop/Start Menu icons, working shortcuts) (`luna-help.js`) | Operational (`QUEST_MATCHES=0` UI/logic) |

---

## 10. Proposed Target Folder Structure

Aligned directly with Parts 2, 3, and 4 (`kebab-case`, internal `luna` & `monterey` identities, isolated CSS/JS/assets, zero circular dependencies):

```text
Fernando-OS/
├── index.html                              # Pre-boot AF-OS System Notice (links to boot-menu.html)
├── boot-menu.html                          # Dual environment selector -> environments/fos-env-{luna,monterey}/boot.html
├── README.md                               # Root repository documentation
├── core/                                   # Genuinely shared, DOM-minimal/UI-neutral system engines
│   ├── fos-core-github-fs.js               # Read-only GitHub REST/Raw filesystem & session cache
│   ├── fos-core-markdown.js                # Extracted Markdown + safe HTML sanitizer shared by both README/Doc viewers
│   ├── fos-core-utils.js                   # Shared pure utilities (escapeHtml, formatBytes, clamp)
│   └── fos-core-audio.js                   # Optional shared Web Audio oscillator helper
├── shared/                                 # Genuinely shared binary assets (byte-verified identical or global)
│   └── assets/
│       ├── fonts/
│       │   └── anurati-regular.otf
│       └── icons/
│           ├── fos-shared-avatar-icebear.png   # Canonical Me.png / WinXP Aboutme.png (563,982 B)
│           ├── fos-shared-flower.png           # Canonical flower.png (227,488 B)
│           ├── fos-shared-github.png           # Canonical git.png (230,036 B)
│           ├── fos-shared-instagram.png        # Canonical Instagram.png (264,734 B)
│           └── fos-shared-linkedin.png         # Canonical linkedin.png (2,532 B)
├── config/                                 # Non-UI structured configuration
│   ├── fos-config-profile.js               # Single source of truth for developer bio & verified links
│   ├── fos-config-projects.js              # Portfolio projects catalog
│   ├── fos-monterey-config.js              # Monterey appRegistry, games catalog, settings index, wallpapers
│   └── fos-luna-config.js                  # Extracted Luna wallpapers & help/app manifest
├── environments/
│   ├── fos-env-luna/                       # Windows XP / AndrewXP environment (zero Win11 coupling)
│   │   ├── boot.html
│   │   ├── lockscreen.html                 # Renamed from themes/winxp/index.html
│   │   ├── desktop.html
│   │   ├── tricked.html                    # Renamed from Tricked.html
│   │   ├── css/
│   │   │   ├── fos-luna-boot.css
│   │   │   ├── fos-luna-lockscreen.css
│   │   │   └── fos-luna-desktop.css        # Modularized later into shell, taskbar, explorer, apps, help
│   │   ├── js/
│   │   │   ├── fos-luna-lockscreen.js
│   │   │   ├── fos-luna-shell.js           # Core XP window manager, start menu, CMD, desktop icons
│   │   │   ├── fos-luna-vfs.js
│   │   │   ├── fos-luna-explorer.js        # Modularized later: explorer, control panel, recycle bin, doc viewer
│   │   │   ├── fos-luna-apps.js
│   │   │   ├── fos-luna-help.js
│   │   │   └── fos-luna-sounds.js
│   │   └── assets/
│   │       ├── audio/
│   │       ├── icons/                      # Luna-exclusive icons + xp/ 128px icon pack
│   │       ├── ui/
│   │       └── wallpapers/                 # Both active XP wallpapers + 4 unwired xp-*.jpg wallpapers
│   └── fos-env-monterey/                   # Windows 11-inspired Monterey environment (zero XP coupling)
│       ├── boot.html
│       ├── lockscreen.html
│       ├── desktop.html                    # Renamed from homescreen.html
│       ├── css/
│       │   ├── fos-monterey-lockscreen.css
│       │   └── fos-monterey-desktop.css    # Modularized later: tokens, shell, apps, widgets, guide, games
│       ├── js/
│       │   ├── fos-monterey-lockscreen.js
│       │   ├── fos-monterey-shell.js       # Modularized later from 4,758L homescreen.js
│       │   ├── fos-monterey-explorer.js
│       │   ├── fos-monterey-image-viewer.js
│       │   ├── fos-monterey-readme-viewer.js
│       │   ├── fos-monterey-games.js
│       │   ├── fos-monterey-guide.js
│       │   ├── fos-monterey-widgets.js
│       │   ├── fos-monterey-snap.js
│       │   ├── fos-monterey-sound.js
│       │   ├── fos-monterey-seasonal-snow.js
│       │   ├── fos-monterey-portfolio-apps.js
│       │   └── fos-monterey-system-bar.js
│       └── assets/
│           ├── icons/                      # Including fos-monterey-icon-about-hoodie.png + guide.svg
│           ├── images/                     # Non-wallpaper project previews & logos
│           └── wallpapers/                 # Separated active + 7 unwired monterey-*.jpg wallpapers
├── docs/                                   # Consolidated documentation + preserved archives
│   ├── ARCHITECTURE_AUDIT_REPORT.md
│   ├── NAMING_CONVENTION.md
│   ├── luna-legacy-readme.md
│   └── archive/                            # Optional preserved CV PDF / archived legacy intro files
└── tests/                                  # Centralized Playwright/CDP headless verification scripts
    ├── fos-test-routes.mjs
    ├── fos-test-monterey.mjs
    └── fos-test-luna.mjs
```

---

## 11. Complete File Migration Mapping (All 141 Files: `Old Path → Proposed New Path`)

| # | Old Path | Proposed New Path | References / Action |
|---|---|---|---|
| 1 | `README.md` | `README.md (keep at root; update path docs)` | Update internal path examples after migration |
| 2 | `boot-menu.html` | `boot-menu.html (keep at root)` | Update links at L169 & L183 -> environments/fos-env-{luna,monterey}/boot.html |
| 3 | `index.html` | `index.html (keep at root; fix footer label -> boot-menu.html)` | Self-contained (fix line 465 copy hint) |
| 4 | `assets/fonts/Anurati-Regular.otf` | `shared/assets/fonts/anurati-regular.otf` | themes/win11/css/homescreen.css, themes/win11/css/lockscreen.css |
| 5 | `themes/win11/boot.html` | `environments/fos-env-monterey/boot.html` | boot-menu.html, themes/win11/js/homescreen.js + lockscreen.html redirect |
| 6 | `themes/win11/homescreen.html` | `environments/fos-env-monterey/desktop.html (optional homescreen.html redirect stub)` | themes/win11/js/lockscreen.js (monterey-lockscreen.js + power routes) |
| 7 | `themes/win11/lockscreen.html` | `environments/fos-env-monterey/lockscreen.html` | themes/win11/boot.html, themes/win11/js/homescreen.js + lockscreen.js redirect |
| 8 | `themes/win11/assets/icons/Aboutme.png` | `environments/fos-env-monterey/assets/icons/fos-monterey-icon-about-hoodie.png` | themes/win11/homescreen.html, themes/win11/js/config.js |
| 9 | `themes/win11/assets/icons/File.png` | `environments/fos-env-monterey/assets/icons/fos-monterey-icon-file.png` | themes/win11/homescreen.html, themes/win11/js/config.js, themes/win11/js/system-bar.js |
| 10 | `themes/win11/assets/icons/Guide.png` | `REMOVE in Stage 7 (superseded by guide.svg)` | 0 inbound references |
| 11 | `themes/win11/assets/icons/Instagram.png` | `shared/assets/icons/fos-shared-instagram.png` | themes/win11/js/config.js + Luna refs |
| 12 | `themes/win11/assets/icons/Me.png` | `shared/assets/icons/fos-shared-avatar-icebear.png` | themes/win11/homescreen.html + Luna Aboutme.png refs |
| 13 | `themes/win11/assets/icons/Tetris.jfif` | `environments/fos-env-monterey/assets/icons/fos-monterey-icon-tetris.jfif` | themes/win11/js/config.js |
| 14 | `themes/win11/assets/icons/arch.png` | `environments/fos-env-monterey/assets/icons/fos-monterey-icon-arch.png` | themes/win11/homescreen.html, themes/win11/js/config.js |
| 15 | `themes/win11/assets/icons/connect4.jfif` | `environments/fos-env-monterey/assets/icons/fos-monterey-icon-connect4.jfif` | themes/win11/js/config.js |
| 16 | `themes/win11/assets/icons/flower.png` | `shared/assets/icons/fos-shared-flower.png` | themes/win11/homescreen.html, themes/win11/js/config.js + Luna refs |
| 17 | `themes/win11/assets/icons/games.jfif` | `environments/fos-env-monterey/assets/icons/fos-monterey-icon-games.jfif` | themes/win11/js/config.js, themes/win11/js/system-bar.js |
| 18 | `themes/win11/assets/icons/git.png` | `shared/assets/icons/fos-shared-github.png` | themes/win11/js/config.js + Luna refs |
| 19 | `themes/win11/assets/icons/guide.svg` | `environments/fos-env-monterey/assets/icons/fos-monterey-icon-guide.svg` | themes/win11/homescreen.html, themes/win11/js/config.js, themes/win11/js/monterey-guide.js |
| 20 | `themes/win11/assets/icons/linkedin.png` | `shared/assets/icons/fos-shared-linkedin.png` | themes/win11/js/config.js + Luna refs |
| 21 | `themes/win11/assets/icons/project.png` | `environments/fos-env-monterey/assets/icons/fos-monterey-icon-project.png` | themes/win11/js/config.js |
| 22 | `themes/win11/assets/icons/snake.jpg` | `environments/fos-env-monterey/assets/icons/fos-monterey-icon-snake.jpg` | themes/win11/js/config.js |
| 23 | `themes/win11/assets/icons/word.png` | `environments/fos-env-monterey/assets/icons/fos-monterey-icon-word.png` | themes/win11/js/config.js |
| 24 | `themes/win11/assets/images/Andrew.jpg` | `environments/fos-env-monterey/assets/images/fos-monterey-andrew.jpg` | themes/win11/homescreen.html |
| 25 | `themes/win11/assets/images/Grow.png` | `environments/fos-env-monterey/assets/images/fos-monterey-grow.png` | themes/win11/homescreen.html, themes/win11/js/config.js |
| 26 | `themes/win11/assets/images/Lock-img.jpg` | `environments/fos-env-monterey/assets/wallpapers/fos-monterey-lockscreen-bg.jpg` | themes/win11/css/lockscreen.css |
| 27 | `themes/win11/assets/images/Settings.png` | `environments/fos-env-monterey/assets/images/fos-monterey-settings.png` | themes/win11/js/config.js, themes/win11/js/system-bar.js |
| 28 | `themes/win11/assets/images/User-0.png` | `environments/fos-env-monterey/assets/images/fos-monterey-user-0.png` | themes/win11/homescreen.html |
| 29 | `themes/win11/assets/images/WinXP.png` | `environments/fos-env-monterey/assets/images/fos-monterey-winxp.png` | themes/win11/homescreen.html, themes/win11/js/config.js |
| 30 | `themes/win11/assets/images/atul-vinayak-hZioHCEWSAE-unsplash.jpg` | `environments/fos-env-monterey/assets/wallpapers/fos-monterey-wp-unsplash-sunset.jpg` | themes/win11/js/config.js |
| 31 | `themes/win11/assets/images/connect4.jfif` | `environments/fos-env-monterey/assets/images/fos-monterey-connect4.jfif` | themes/win11/js/config.js |
| 32 | `themes/win11/assets/images/homescreen.png` | `environments/fos-env-monterey/assets/images/fos-monterey-homescreen.png` | themes/win11/homescreen.html, themes/win11/js/config.js |
| 33 | `themes/win11/assets/images/img-1.jpg` | `environments/fos-env-monterey/assets/wallpapers/fos-monterey-wp-img-1.jpg` | themes/win11/css/homescreen.css, themes/win11/js/config.js |
| 34 | `themes/win11/assets/images/img-10.jpeg` | `environments/fos-env-monterey/assets/wallpapers/fos-monterey-wp-img-10.jpeg` | themes/win11/js/config.js |
| 35 | `themes/win11/assets/images/img-2.jpg` | `environments/fos-env-monterey/assets/wallpapers/fos-monterey-wp-img-2.jpg` | themes/win11/js/config.js |
| 36 | `themes/win11/assets/images/img-3.jpg` | `environments/fos-env-monterey/assets/wallpapers/fos-monterey-wp-img-3.jpg` | themes/win11/js/config.js |
| 37 | `themes/win11/assets/images/img-4.jpg` | `environments/fos-env-monterey/assets/wallpapers/fos-monterey-wp-img-4.jpg` | themes/win11/js/config.js |
| 38 | `themes/win11/assets/images/img-5.jpg` | `environments/fos-env-monterey/assets/wallpapers/fos-monterey-wp-img-5.jpg` | themes/win11/js/config.js |
| 39 | `themes/win11/assets/images/img-9.jpg` | `environments/fos-env-monterey/assets/wallpapers/fos-monterey-wp-img-9.jpg` | themes/win11/js/config.js |
| 40 | `themes/win11/assets/images/linkedin-header.jpg` | `environments/fos-env-monterey/assets/images/fos-monterey-linkedin-header.jpg` | themes/win11/css/homescreen.css |
| 41 | `themes/win11/assets/images/logo.png` | `environments/fos-env-monterey/assets/images/fos-monterey-logo.png` | themes/win11/boot.html, themes/win11/homescreen.html, themes/win11/js/config.js, themes/win11/js/homescreen.js, themes/win11/js/system-bar.js |
| 42 | `themes/win11/assets/images/snake.jfif` | `environments/fos-env-monterey/assets/images/fos-monterey-snake.jfif` | themes/win11/js/config.js |
| 43 | `themes/win11/assets/images/tetris.jfif` | `environments/fos-env-monterey/assets/images/fos-monterey-tetris.jfif` | themes/win11/js/config.js |
| 44 | `themes/win11/assets/images/type.jfif` | `environments/fos-env-monterey/assets/images/fos-monterey-type.jfif` | themes/win11/js/config.js |
| 45 | `themes/win11/assets/wallpapers/monterey-bamboo-grove.jpg` | `environments/fos-env-monterey/assets/wallpapers/fos-monterey-bamboo-grove.jpg` | Wire into config wallpapers list (0 refs currently) |
| 46 | `themes/win11/assets/wallpapers/monterey-bloom-dark.jpg` | `environments/fos-env-monterey/assets/wallpapers/fos-monterey-bloom-dark.jpg` | Wire into config wallpapers list (0 refs currently) |
| 47 | `themes/win11/assets/wallpapers/monterey-bloom-light.jpg` | `environments/fos-env-monterey/assets/wallpapers/fos-monterey-bloom-light.jpg` | Wire into config wallpapers list (0 refs currently) |
| 48 | `themes/win11/assets/wallpapers/monterey-coast-coupe.jpg` | `environments/fos-env-monterey/assets/wallpapers/fos-monterey-coast-coupe.jpg` | Wire into config wallpapers list (0 refs currently) |
| 49 | `themes/win11/assets/wallpapers/monterey-forest-coupe.jpg` | `environments/fos-env-monterey/assets/wallpapers/fos-monterey-forest-coupe.jpg` | Wire into config wallpapers list (0 refs currently) |
| 50 | `themes/win11/assets/wallpapers/monterey-minimal-dunes.jpg` | `environments/fos-env-monterey/assets/wallpapers/fos-monterey-minimal-dunes.jpg` | Wire into config wallpapers list (0 refs currently) |
| 51 | `themes/win11/assets/wallpapers/monterey-tech-prism.jpg` | `environments/fos-env-monterey/assets/wallpapers/fos-monterey-tech-prism.jpg` | Wire into config wallpapers list (0 refs currently) |
| 52 | `themes/win11/css/homescreen.css` | `environments/fos-env-monterey/css/fos-monterey-desktop.css (split in Stage 6)` | environments/fos-env-monterey/desktop.html + bg/header url() |
| 53 | `themes/win11/css/lockscreen.css` | `environments/fos-env-monterey/css/fos-monterey-lockscreen.css` | environments/fos-env-monterey/lockscreen.html + font url() |
| 54 | `themes/win11/js/config.js` | `config/fos-monterey-config.js (+ extract profile/projects to config/fos-config-{profile,projects}.js)` | desktop.html; fix 4 missing img-* & stale profile handles |
| 55 | `themes/win11/js/files-explorer.js` | `environments/fos-env-monterey/js/fos-monterey-explorer.js` | themes/win11/homescreen.html |
| 56 | `themes/win11/js/github-fs.js` | `core/fos-core-github-fs.js` | Both monterey/desktop.html & luna/desktop.html |
| 57 | `themes/win11/js/homescreen.js` | `environments/fos-env-monterey/js/fos-monterey-shell.js (modularize Stage 6)` | monterey/desktop.html; prune dead Quest event emissions |
| 58 | `themes/win11/js/image-viewer.js` | `environments/fos-env-monterey/js/fos-monterey-image-viewer.js` | themes/win11/homescreen.html |
| 59 | `themes/win11/js/lockscreen.js` | `environments/fos-env-monterey/js/fos-monterey-lockscreen.js` | themes/win11/lockscreen.html |
| 60 | `themes/win11/js/monterey-games.js` | `environments/fos-env-monterey/js/fos-monterey-games.js` | themes/win11/homescreen.html |
| 61 | `themes/win11/js/monterey-guide.js` | `environments/fos-env-monterey/js/fos-monterey-guide.js` | themes/win11/homescreen.html |
| 62 | `themes/win11/js/monterey-snap.js` | `environments/fos-env-monterey/js/fos-monterey-snap.js` | themes/win11/homescreen.html |
| 63 | `themes/win11/js/monterey-sound.js` | `environments/fos-env-monterey/js/fos-monterey-sound.js` | themes/win11/homescreen.html |
| 64 | `themes/win11/js/monterey-widgets.js` | `environments/fos-env-monterey/js/fos-monterey-widgets.js` | themes/win11/homescreen.html |
| 65 | `themes/win11/js/portfolio-apps.js` | `environments/fos-env-monterey/js/fos-monterey-portfolio-apps.js` | themes/win11/homescreen.html |
| 66 | `themes/win11/js/readme-viewer.js` | `environments/fos-env-monterey/js/fos-monterey-readme-viewer.js (+ extract pure parser -> core/fos-core-markdown.js)` | monterey/desktop.html; shares Markdown logic w/ Luna |
| 67 | `themes/win11/js/seasonal-snow.js` | `environments/fos-env-monterey/js/fos-monterey-seasonal-snow.js` | themes/win11/homescreen.html, themes/win11/lockscreen.html |
| 68 | `themes/win11/js/system-bar.js` | `environments/fos-env-monterey/js/fos-monterey-system-bar.js` | themes/win11/homescreen.html |
| 69 | `themes/winxp/README.md` | `docs/luna-legacy-readme.md (fix broken Portfolio_website.png ref)` | Update screenshot path to Bliss/desktop preview |
| 70 | `themes/winxp/Tricked.html` | `environments/fos-env-luna/tricked.html` | themes/winxp/js/lockscreen.js |
| 71 | `themes/winxp/boot.html` | `environments/fos-env-luna/boot.html` | boot-menu.html, themes/winxp/js/intro.js |
| 72 | `themes/winxp/desktop.html` | `environments/fos-env-luna/desktop.html` | themes/winxp/js/desktop.js, themes/winxp/js/lockscreen.js |
| 73 | `themes/winxp/index.html` | `environments/fos-env-luna/lockscreen.html (keep legacy index redirect if bookmarked)` | themes/winxp/Tricked.html, themes/winxp/boot.html, themes/winxp/js/desktop.js |
| 74 | `themes/winxp/intro.html` | `ARCHIVE/REMOVE in Stage 7 (orphaned pre-boot intro -> docs/legacy/luna-intro.html)` | 0 local inbound refs (only intro.html -> intro.css/js) |
| 75 | `themes/winxp/assets/audio/WinXp-ShutDown.mp3` | `environments/fos-env-luna/assets/audio/fos-luna-winxp-shutdown.mp3` | themes/winxp/desktop.html |
| 76 | `themes/winxp/assets/audio/WinXp-StartUp.mp3` | `environments/fos-env-luna/assets/audio/fos-luna-winxp-startup.mp3` | themes/winxp/index.html |
| 77 | `themes/winxp/assets/docs/Andrew Fernando CV.pdf` | `docs/archive/andrew-fernando-cv.pdf (PRESERVE per prior CV rule; confirm w/ user before deleting)` | 0 runtime refs (CV UI removed from Luna desktop) |
| 78 | `themes/winxp/assets/icons/Aboutme.png` | `DEDUP -> shared/assets/icons/fos-shared-avatar-icebear.png` | themes/winxp/css/desktop.css, themes/winxp/desktop.html, themes/winxp/js/luna-help.js, themes/winxp/js/luna-vfs.js |
| 79 | `themes/winxp/assets/icons/Instagram.png` | `DEDUP -> shared/assets/icons/fos-shared-instagram.png` | themes/winxp/desktop.html, themes/winxp/js/luna-vfs.js |
| 80 | `themes/winxp/assets/icons/avatar.png` | `environments/fos-env-luna/assets/icons/fos-luna-avatar.png` | themes/winxp/css/desktop.css, themes/winxp/css/lockscreen.css |
| 81 | `themes/winxp/assets/icons/blog.png` | `environments/fos-env-luna/assets/icons/fos-luna-blog.png` | themes/winxp/desktop.html, themes/winxp/js/luna-help.js, themes/winxp/js/luna-vfs.js |
| 82 | `themes/winxp/assets/icons/contact.png` | `environments/fos-env-luna/assets/icons/fos-luna-contact.png` | themes/winxp/desktop.html, themes/winxp/js/luna-vfs.js |
| 83 | `themes/winxp/assets/icons/fdo_andrew.png` | `environments/fos-env-luna/assets/icons/fos-luna-fdo-andrew.png` | themes/winxp/boot.html, themes/winxp/desktop.html |
| 84 | `themes/winxp/assets/icons/flower.png` | `DEDUP -> shared/assets/icons/fos-shared-flower.png` | themes/winxp/desktop.html, themes/winxp/js/luna-help.js, themes/winxp/js/luna-vfs.js |
| 85 | `themes/winxp/assets/icons/git.png` | `DEDUP -> shared/assets/icons/fos-shared-github.png` | themes/winxp/desktop.html, themes/winxp/js/luna-apps.js, themes/winxp/js/luna-help.js, themes/winxp/js/luna-vfs.js |
| 86 | `themes/winxp/assets/icons/linkedin.png` | `DEDUP -> shared/assets/icons/fos-shared-linkedin.png` | themes/winxp/desktop.html, themes/winxp/js/luna-vfs.js |
| 87 | `themes/winxp/assets/icons/log_off.png` | `environments/fos-env-luna/assets/icons/fos-luna-log-off.png` | themes/winxp/desktop.html |
| 88 | `themes/winxp/assets/icons/poweroff.png` | `environments/fos-env-luna/assets/icons/fos-luna-poweroff.png` | themes/winxp/desktop.html, themes/winxp/index.html, themes/winxp/js/luna-help.js |
| 89 | `themes/winxp/assets/icons/restart.png` | `environments/fos-env-luna/assets/icons/fos-luna-restart.png` | themes/winxp/desktop.html |
| 90 | `themes/winxp/assets/icons/website.png` | `environments/fos-env-luna/assets/icons/fos-luna-website.png` | themes/winxp/desktop.html, themes/winxp/js/luna-help.js, themes/winxp/js/luna-vfs.js |
| 91 | `themes/winxp/assets/icons/xp/closed-folder.png` | `environments/fos-env-luna/assets/icons/xp/closed-folder.png` | themes/winxp/js/luna-explorer.js, themes/winxp/js/luna-vfs.js |
| 92 | `themes/winxp/assets/icons/xp/command-prompt.png` | `environments/fos-env-luna/assets/icons/xp/command-prompt.png` | themes/winxp/desktop.html, themes/winxp/js/luna-explorer.js, themes/winxp/js/luna-help.js, themes/winxp/js/luna-vfs.js |
| 93 | `themes/winxp/assets/icons/xp/control-panel.png` | `environments/fos-env-luna/assets/icons/xp/control-panel.png` | themes/winxp/desktop.html, themes/winxp/js/luna-explorer.js, themes/winxp/js/luna-help.js, themes/winxp/js/luna-vfs.js |
| 94 | `themes/winxp/assets/icons/xp/default-document.png` | `environments/fos-env-luna/assets/icons/xp/default-document.png` | themes/winxp/js/luna-apps.js, themes/winxp/js/luna-explorer.js, themes/winxp/js/luna-vfs.js |
| 95 | `themes/winxp/assets/icons/xp/folder-audio.png` | `environments/fos-env-luna/assets/icons/xp/folder-audio.png` | themes/winxp/js/luna-explorer.js, themes/winxp/js/luna-help.js |
| 96 | `themes/winxp/assets/icons/xp/folder-backup.png` | `environments/fos-env-luna/assets/icons/xp-reserve/folder-backup.png (Stage 7 archive candidate)` | 0 inbound refs currently |
| 97 | `themes/winxp/assets/icons/xp/folder-document.png` | `environments/fos-env-luna/assets/icons/xp/folder-document.png` | themes/winxp/desktop.html, themes/winxp/js/luna-explorer.js, themes/winxp/js/luna-help.js, themes/winxp/js/luna-vfs.js |
| 98 | `themes/winxp/assets/icons/xp/folder-easy.png` | `environments/fos-env-luna/assets/icons/xp/folder-easy.png` | themes/winxp/js/luna-help.js |
| 99 | `themes/winxp/assets/icons/xp/folder-fax.png` | `environments/fos-env-luna/assets/icons/xp-reserve/folder-fax.png (Stage 7 archive candidate)` | 0 inbound refs currently |
| 100 | `themes/winxp/assets/icons/xp/folder-font.png` | `environments/fos-env-luna/assets/icons/xp/folder-font.png` | themes/winxp/js/luna-help.js |
| 101 | `themes/winxp/assets/icons/xp/folder-game.png` | `environments/fos-env-luna/assets/icons/xp/folder-game.png` | themes/winxp/js/luna-explorer.js, themes/winxp/js/luna-help.js |
| 102 | `themes/winxp/assets/icons/xp/folder-history.png` | `environments/fos-env-luna/assets/icons/xp-reserve/folder-history.png (Stage 7 archive candidate)` | 0 inbound refs currently |
| 103 | `themes/winxp/assets/icons/xp/folder-network.png` | `environments/fos-env-luna/assets/icons/xp/folder-network.png` | themes/winxp/js/luna-help.js |
| 104 | `themes/winxp/assets/icons/xp/folder-offline.png` | `environments/fos-env-luna/assets/icons/xp-reserve/folder-offline.png (Stage 7 archive candidate)` | 0 inbound refs currently |
| 105 | `themes/winxp/assets/icons/xp/folder-picture.png` | `environments/fos-env-luna/assets/icons/xp/folder-picture.png` | themes/winxp/desktop.html, themes/winxp/js/luna-explorer.js, themes/winxp/js/luna-help.js, themes/winxp/js/luna-vfs.js |
| 106 | `themes/winxp/assets/icons/xp/folder-program.png` | `environments/fos-env-luna/assets/icons/xp/folder-program.png` | themes/winxp/js/luna-apps.js, themes/winxp/js/luna-explorer.js, themes/winxp/js/luna-help.js, themes/winxp/js/luna-vfs.js |
| 107 | `themes/winxp/assets/icons/xp/folder-search.png` | `environments/fos-env-luna/assets/icons/xp/folder-search.png` | themes/winxp/js/luna-explorer.js |
| 108 | `themes/winxp/assets/icons/xp/folder-video.png` | `environments/fos-env-luna/assets/icons/xp-reserve/folder-video.png (Stage 7 archive candidate)` | 0 inbound refs currently |
| 109 | `themes/winxp/assets/icons/xp/folder-zip.png` | `environments/fos-env-luna/assets/icons/xp-reserve/folder-zip.png (Stage 7 archive candidate)` | 0 inbound refs currently |
| 110 | `themes/winxp/assets/icons/xp/hard-drive.png` | `environments/fos-env-luna/assets/icons/xp/hard-drive.png` | themes/winxp/desktop.html, themes/winxp/js/luna-explorer.js, themes/winxp/js/luna-help.js |
| 111 | `themes/winxp/assets/icons/xp/help-support.svg` | `environments/fos-env-luna/assets/icons/xp/help-support.svg` | themes/winxp/desktop.html, themes/winxp/js/luna-help.js |
| 112 | `themes/winxp/assets/icons/xp/internet-document.png` | `environments/fos-env-luna/assets/icons/xp/internet-document.png` | themes/winxp/js/luna-explorer.js, themes/winxp/js/luna-vfs.js |
| 113 | `themes/winxp/assets/icons/xp/internet-explorer.png` | `environments/fos-env-luna/assets/icons/xp/internet-explorer.png` | themes/winxp/desktop.html, themes/winxp/js/luna-explorer.js, themes/winxp/js/luna-help.js |
| 114 | `themes/winxp/assets/icons/xp/my-computer.png` | `environments/fos-env-luna/assets/icons/xp/my-computer.png` | themes/winxp/desktop.html, themes/winxp/js/luna-explorer.js, themes/winxp/js/luna-help.js, themes/winxp/js/luna-vfs.js |
| 115 | `themes/winxp/assets/icons/xp/network-neighborhood.png` | `environments/fos-env-luna/assets/icons/xp-reserve/network-neighborhood.png (Stage 7 archive candidate)` | 0 inbound refs currently |
| 116 | `themes/winxp/assets/icons/xp/recycle-bin.png` | `environments/fos-env-luna/assets/icons/xp/recycle-bin.png` | themes/winxp/desktop.html, themes/winxp/js/luna-help.js |
| 117 | `themes/winxp/assets/ui/start-menu.jpg` | `environments/fos-env-luna/assets/ui/fos-luna-start-menu.jpg` | themes/winxp/css/desktop.css, themes/winxp/desktop.html |
| 118 | `themes/winxp/assets/ui/tricked.png` | `environments/fos-env-luna/assets/ui/fos-luna-tricked.png` | themes/winxp/Tricked.html |
| 119 | `themes/winxp/assets/wallpapers/Home_screen.png` | `environments/fos-env-luna/assets/wallpapers/fos-luna-home-screen.png` | themes/winxp/css/desktop.css, themes/winxp/desktop.html, themes/winxp/js/desktop.js |
| 120 | `themes/winxp/assets/wallpapers/Lock_Screen.png` | `environments/fos-env-luna/assets/wallpapers/fos-luna-lock-screen.png` | themes/winxp/css/lockscreen.css, themes/winxp/js/desktop.js |
| 121 | `themes/winxp/assets/wallpapers/wallpaper-1.jpg` | `environments/fos-env-luna/assets/wallpapers/fos-luna-wallpaper-1.jpg` | themes/winxp/desktop.html, themes/winxp/js/desktop.js |
| 122 | `themes/winxp/assets/wallpapers/wallpaper-2.jpg` | `environments/fos-env-luna/assets/wallpapers/fos-luna-wallpaper-2.jpg` | themes/winxp/js/desktop.js |
| 123 | `themes/winxp/assets/wallpapers/wallpaper-3.jpg` | `environments/fos-env-luna/assets/wallpapers/fos-luna-wallpaper-3.jpg` | themes/winxp/js/desktop.js |
| 124 | `themes/winxp/assets/wallpapers/wallpaper-4.jpg` | `environments/fos-env-luna/assets/wallpapers/fos-luna-wallpaper-4.jpg` | themes/winxp/js/desktop.js |
| 125 | `themes/winxp/assets/wallpapers/welcome-xp.png` | `environments/fos-env-luna/assets/wallpapers/fos-luna-welcome-xp.png` | themes/winxp/desktop.html, themes/winxp/js/desktop.js, themes/winxp/js/lockscreen.js |
| 126 | `themes/winxp/assets/wallpapers/xp-golden-meadow.jpg` | `environments/fos-env-luna/assets/wallpapers/fos-luna-xp-golden-meadow.jpg` | Wire into fos-luna-shell.js LUNA_WALLPAPERS (0 refs currently) |
| 127 | `themes/winxp/assets/wallpapers/xp-luna-ribbon.jpg` | `environments/fos-env-luna/assets/wallpapers/fos-luna-xp-luna-ribbon.jpg` | Wire into fos-luna-shell.js LUNA_WALLPAPERS (0 refs currently) |
| 128 | `themes/winxp/assets/wallpapers/xp-tech-circuit.jpg` | `environments/fos-env-luna/assets/wallpapers/fos-luna-xp-tech-circuit.jpg` | Wire into fos-luna-shell.js LUNA_WALLPAPERS (0 refs currently) |
| 129 | `themes/winxp/assets/wallpapers/xp-winter-pines.jpg` | `environments/fos-env-luna/assets/wallpapers/fos-luna-xp-winter-pines.jpg` | Wire into fos-luna-shell.js LUNA_WALLPAPERS (0 refs currently) |
| 130 | `themes/winxp/css/boot.css` | `environments/fos-env-luna/css/fos-luna-boot.css` | themes/winxp/boot.html |
| 131 | `themes/winxp/css/desktop.css` | `environments/fos-env-luna/css/fos-luna-desktop.css (split in Stage 6)` | themes/winxp/desktop.html |
| 132 | `themes/winxp/css/intro.css` | `ARCHIVE/REMOVE in Stage 7 (orphaned pre-boot intro -> docs/legacy/luna-intro.css)` | 0 local inbound refs (only intro.html -> intro.css/js) |
| 133 | `themes/winxp/css/lockscreen.css` | `environments/fos-env-luna/css/fos-luna-lockscreen.css` | themes/winxp/index.html |
| 134 | `themes/winxp/js/desktop.js` | `environments/fos-env-luna/js/fos-luna-shell.js` | themes/winxp/desktop.html |
| 135 | `themes/winxp/js/intro.js` | `ARCHIVE/REMOVE in Stage 7 (orphaned pre-boot intro -> docs/legacy/luna-intro.js)` | 0 local inbound refs (only intro.html -> intro.css/js) |
| 136 | `themes/winxp/js/lockscreen.js` | `environments/fos-env-luna/js/fos-luna-lockscreen.js` | themes/winxp/index.html |
| 137 | `themes/winxp/js/luna-apps.js` | `environments/fos-env-luna/js/fos-luna-apps.js` | themes/winxp/desktop.html (uses core github-fs) |
| 138 | `themes/winxp/js/luna-explorer.js` | `environments/fos-env-luna/js/fos-luna-explorer.js` | themes/winxp/desktop.html (uses core github-fs) |
| 139 | `themes/winxp/js/luna-help.js` | `environments/fos-env-luna/js/fos-luna-help.js` | themes/winxp/desktop.html |
| 140 | `themes/winxp/js/luna-sounds.js` | `environments/fos-env-luna/js/fos-luna-sounds.js` | themes/winxp/desktop.html |
| 141 | `themes/winxp/js/luna-vfs.js` | `environments/fos-env-luna/js/fos-luna-vfs.js` | themes/winxp/desktop.html |

---

## 12. Proposed Shared Asset Consolidation Mapping

1. **Icons (`shared/assets/icons/`):** Consolidating 5 exact binary duplicates eliminates **1,288,772 bytes** (~1.23 MiB) and resolves the `Aboutme.png` filename collision:
   - `themes/win11/assets/icons/Me.png` + `themes/winxp/assets/icons/Aboutme.png` → **`shared/assets/icons/fos-shared-avatar-icebear.png`** *(update Monterey About card front/back `homescreen.html` + Luna `desktop.html`, `desktop.css`, `luna-help.js`, `luna-vfs.js`)*.
   - `themes/win11/assets/icons/Instagram.png` + `themes/winxp/assets/icons/Instagram.png` → **`shared/assets/icons/fos-shared-instagram.png`** *(update `fos-monterey-config.js`, `fos-env-luna/desktop.html`, `fos-luna-vfs.js`)*.
   - `themes/win11/assets/icons/flower.png` + `themes/winxp/assets/icons/flower.png` → **`shared/assets/icons/fos-shared-flower.png`** *(update `fos-monterey-config.js`, `fos-monterey/desktop.html`, `fos-env-luna/desktop.html`, `fos-luna-help.js`, `fos-luna-vfs.js`)*.
   - `themes/win11/assets/icons/git.png` + `themes/winxp/assets/icons/git.png` → **`shared/assets/icons/fos-shared-github.png`** *(update `fos-monterey-config.js`, `fos-env-luna/desktop.html`, `fos-luna-apps.js`, `fos-luna-help.js`, `fos-luna-vfs.js`)*.
   - `themes/win11/assets/icons/linkedin.png` + `themes/winxp/assets/icons/linkedin.png` → **`shared/assets/icons/fos-shared-linkedin.png`** *(update `fos-monterey-config.js`, `fos-monterey/desktop.html`, `fos-env-luna/desktop.html`, `fos-luna-vfs.js`)*.
   - Monterey's distinct hoodie portrait (`themes/win11/assets/icons/Aboutme.png`) stays Monterey-exclusive at **`environments/fos-env-monterey/assets/icons/fos-monterey-icon-about-hoodie.png`**.
2. **Font (`shared/assets/fonts/`):** Move root `assets/fonts/Anurati-Regular.otf` → **`shared/assets/fonts/anurati-regular.otf`**; update `@font-face src` in `fos-monterey-lockscreen.css` and `fos-monterey-desktop.css`.
3. **Explicitly NOT Consolidated (Verified Distinct Assets):**
   - `WinXP.png` (project card screenshot with baked desktop) ≠ `Home_screen.png` (clean Bliss wallpaper).
   - `Lock_Screen.png` (left-aligned `"Fernando Andrew XP Professional"`) ≠ `welcome-xp.png` (centered `"welcome XP Professional"`).

---

## 13. Risks & Mitigation Plan

1. **Broken Script Load Order During Directory Moves (`homescreen.js` / `config.js` Globals):**
   - *Mitigation:* Never reorganize script load order inside the same stage as directory relocation. Perform pure path moves in Stage 3–4 first with identical `<script>` order, verify via headless Chrome (`0` console errors), then refactor globals in Stage 5–6.
2. **Breaking External Links or Saved Browser State (`themes/winxp/index.html`, `themes/win11/homescreen.html`, `localStorage` keys):**
   - *Mitigation:* Keep existing `localStorage` & IndexedDB key strings untouched (`luna.*`, `mrFernandoOS.*`, `monterey.*`, `afos.*`). If GitHub Pages bookmarks may hit legacy URLs (`themes/winxp/index.html`, `themes/win11/homescreen.html`), leave tiny HTML `<meta refresh>` stubs during transition or coordinate explicit cutover.
3. **Local `file://` vs HTTP Origin Testing Bias:**
   - *Mitigation:* Because shared core files (`../../core/...`) and shared icons (`../../shared/...`) use parent-directory relative paths and VFS uses IndexedDB, always run verification over a local HTTP server (mirroring GitHub Pages static serving) AND check both desktop (`1280×800`) and mobile (`390×844`) viewports.
4. **Accidental Deletion of Uncommitted Wallpaper Pack or Preserved CV PDF:**
   - *Mitigation:* Stage 7 removal list separates **Confirmed Dead** (`Guide.png`, dead `afos:*` quest event emissions) from **Reserved Valid Assets** (`monterey-*.jpg`, `xp-*.jpg`) and **User-Protected Archives** (`Andrew Fernando CV.pdf`). Nothing enters `rm` without explicit sign-off.
5. **Visual Regressions When Splitting `homescreen.css` (`9,058L`) or `desktop.css` (`4,071L`):**
   - *Mitigation:* Capture baseline before/after screenshots of key views (Boot Menu, both Lockscreens, both Desktops, File Explorers, Settings/Control Panel, Games, Guide/Help, Widgets, About card front & back) before touching CSS splits in Stage 6, preserving exact cascade order when extracting `@import` or stacked `<link>` partials.

---

## 14. Recommended Staged Migration Plan (Part 8 Blueprint)

Each stage ends with a green Git checkpoint and headless Chromium pass before advancing:

- **Stage 1: Repository & Dependency Audit** *(Completed in this deliverable)*
  - **Scope:** Inventory 141 files, trace JS/CSS/HTML/asset references, verify baseline routes, publish audit + naming standards.
  - **Rollback:** N/A (read-only audit).
- **Stage 2: Finalize Folder Structure, Documentation & Naming Baseline** *(Completed — scaffold created, audit docs moved to `docs/`, baseline test harness added at `tests/fos-test-baseline.mjs`)*
  - **Scope:** Create `core/`, `shared/`, `environments/fos-env-luna/`, `environments/fos-env-monterey/`, `config/`, `docs/`, `tests/`; move `ARCHITECTURE_AUDIT_REPORT.md` & `NAMING_CONVENTION.md` into `docs/`.
  - **Risk:** Low (empty scaffold + docs + read-only tests only). **Verify:** `node tests/fos-test-baseline.mjs` confirms `index.html`, `themes/win11/`, `themes/winxp/` unaffected. **Rollback:** Delete new scaffold dirs & move docs back to root.
- **Stage 3: Consolidate Shared Assets & Fix Icon Collision** *(Completed — 1 font + 5 exact duplicate icon pairs moved into `shared/`, `Aboutme.png` collision resolved to `fos-monterey-icon-about-hoodie.png`, all references & VFS legacy migrator updated)*
  - **Scope:** Move `assets/fonts/Anurati-Regular.otf` → `shared/assets/fonts/anurati-regular.otf`; deduplicate the 5 identical PNG icon pairs into `shared/assets/icons/`; rename `win11/assets/icons/Aboutme.png` → `fos-monterey-icon-about-hoodie.png`. (Monterey `assets/wallpapers/` split & stale doc fix remain scheduled with Stage 4/5/7 as planned.)
  - **Risk:** Medium (`img` 404 or missing `@font-face`). **Verify:** Network `status >= 400` scan = `0` and all `<img>` elements decode (`naturalWidth > 0`) on both lockscreens & desktops. **Rollback:** Single atomic revert.
- **Stage 4: Establish Environment Isolation (`fos-env-luna/` & `fos-env-monterey/`) & Shared Core Extraction of `github-fs`** *(Completed — `core/fos-core-github-fs.js` extracted, all `themes/win11/` and `themes/winxp/` files relocated and prefixed under `environments/fos-env-monterey/` and `environments/fos-env-luna/`, `boot-menu.html` and internal redirects updated, zero `themes/` references remaining in runtime code)*
  - **Scope:** Move `themes/win11/js/github-fs.js` → `core/fos-core-github-fs.js` first so **zero cross-theme `../win11/` reference exists**; migrate `themes/winxp/` → `environments/fos-env-luna/` (`index.html` → `lockscreen.html`, `Tricked.html` → `tricked.html`, CSS/JS `fos-luna-*`) and `themes/win11/` → `environments/fos-env-monterey/` (`homescreen.html` → `desktop.html`, CSS/JS `fos-monterey-*`); update `boot-menu.html`, internal redirects (`POWER_ROUTES`, lockscreen/desktop scripts), and test runner.
  - **Dependencies:** Stage 3. **Risk:** High (broken relative paths across HTML/CSS/JS). **Verify:** Full route walk (`index.html` → `boot-menu.html` → both boots → both lockscreens → both desktops → all power routes) with `0` console errors and `0` 404s. **Rollback:** Revert Stage 4 commit.
- **Stage 5: Modularize Shared Core & Configuration Layer** *(Completed — `core/fos-core-markdown.js` & `core/fos-core-utils.js` created and wired into both environments; `config/fos-config-profile.js`, `config/fos-config-projects.js`, `config/fos-monterey-config.js`, and `config/fos-luna-config.js` extracted with IIFE scoping; 4 missing wallpaper entries removed; GitHub/LinkedIn handles unified; both lockscreen scripts IIFE-wrapped)*
  - **Scope:** Extract shared Markdown/HTML sanitizer (`core/fos-core-markdown.js`) out of Monterey `readme-viewer.js` & Luna `luna-explorer.js`; extract shared utilities (`core/fos-core-utils.js`); split config into `config/` (`fos-config-profile.js`, `fos-config-projects.js`, `fos-monterey-config.js`, `fos-luna-config.js`); fix broken wallpaper entries (`img-6/7/8/11`) & handle inconsistencies; wrap config/lockscreens in strict IIFEs.
  - **Dependencies:** Stage 4. **Risk:** Medium-High (Markdown XSS handling & global symbol expectations). **Verify:** Test Core Markdown table/XSS rendering across both Monterey & Luna, config exports, and zero wallpaper/asset 404s. **Rollback:** Revert Stage 5 commit.
- **Stage 6: Modularize Environment-Specific Monoliths (`fos-monterey-shell.js`/CSS, `fos-luna-explorer.js`/CSS)** *(Completed — split Monterey `9,058L` CSS into 4 ordered files (`base`, `shell`, `apps`, `features`) and Luna `4,071L` CSS into 3 ordered files (`base`, `shell`, `apps`) with byte-identical cascade verification; extracted `fos-monterey-notifications.js` & `fos-monterey-terminal.js` + strict IIFE-encapsulated `fos-monterey-shell.js` eliminating ~180 global leaks; split Control Panel / Display Properties / System Properties / Recycle Bin into `fos-luna-system.js`)*
  - **Scope:** Extract independent subsystems (`fos-monterey-notifications.js`, `fos-monterey-terminal.js`, `fos-luna-system.js`), wrap `fos-monterey-shell.js` in strict IIFE keeping only public compatibility bridge APIs, and split both monolithic desktop CSS stylesheets at exact top-level rule boundaries.
  - **Dependencies:** Stage 5. **Risk:** High (subtle global variable timing or CSS cascade specificity changes). **Verify:** Full headless Chromium suite confirming Notifications, Terminal, Settings, Control Panel, Display Properties, System Properties, Recycle Bin, Help/Guide, and zero leaked shell globals. **Rollback:** Atomic commit per environment.
- **Stage 7: Remove Confirmed Dead Code & Obsolete Resources** *(Completed — deleted unused `Guide.png` (`91,270 B`), removed `13` orphaned Quest telemetry `afos:*` CustomEvents (`21` dispatch sites across 5 Monterey modules), and safely preserved uncertain/reserve items (`intro.html`, `7` reserve `xp/*.png` icons, `Andrew Fernando CV.pdf`, and `11` unwired wallpapers))*
  - **Scope:** Delete confirmed unused `Guide.png`; clean up orphaned Quest telemetry `afos:*` CustomEvents (`afos:easter-egg-found`, etc.) after verifying `0` callers; preserve uncertain/reserve assets pending explicit owner instruction.
  - **Dependencies:** Stage 6. **Risk:** Low. **Rollback:** `git revert`.
- **Stage 8: Full Regression Testing & Performance Check** *(Completed — consolidated static/isolation/reference/event/footprint gates into `tests/fos-test-static.mjs`, expanded `tests/fos-test-baseline.mjs` across desktop `1280×800` and mobile `390×844` viewports, fixed `LAUNCHED` premature lifecycle reset in `fos-monterey-games.js` & `fos-monterey-guide.js`, and measured full repo footprint at `38.34 MB` with `21` heavy assets `>= 250 KB`)*
  - **Scope:** Move verification harness checks into `tests/`, run automated Chrome E2E suite across desktop (`1280×800`) and mobile (`390×844`) viewports; review multi-MB raster PNG/JPEGs with user before optional compression.
  - **Rollback:** Revert any optimization commits.
- **Stage 9: Documentation & Final Architecture Review** *(Completed — updated root `README.md`, fixed `environments/fos-env-luna/README.md` broken image reference, updated `docs/NAMING_CONVENTION.md`, added `docs/ARCHITECTURE_GUIDE.md`, and verified clean static + multi-viewport Chrome E2E pass)*
  - **Scope:** Update root `README.md`, clean legacy `environments/fos-env-luna/README.md`, finalize `docs/` architecture map and developer guide matching actual repo layout.

---

## 15. Regression Testing Plan (Post-Migration Verification Matrix)

Maintain an automated Chrome DevTools Protocol test suite in `tests/`:

1. **Static & Structural Gate (runs on every commit):**
   - Zero relative `404` HTML/CSS/JS/asset references across all entry HTML, CSS `url()`, and JS string literals.
   - Zero cross-environment imports (`grep` verifies `fos-env-luna` never references `fos-env-monterey` or vice versa).
   - Zero Quest/Beacon leftovers; CSS brace depth `= 0` across all `.css`; `node --check` passes on every `.js`.
2. **Routing & Boot Verification:**
   - `index.html` → `boot-menu.html` → `fos-env-luna/boot.html` → `lockscreen.html` → `desktop.html`.
   - `boot-menu.html` → `fos-env-monterey/boot.html` → `lockscreen.html` → `desktop.html`.
   - Power transitions (Sign out / Restart / Shut down) cleanly navigate without `404`.
3. **Monterey (`fos-env-monterey`) E2E Matrix:**
   - All 19 Launchable Apps open, focus, drag, resize, minimize, maximize/restore, snap (`4` layouts), and close with dock/Start Menu sync.
   - File Explorer (`Local Disk A:`): opens in Icon View by default, loads `@Fateless-Shadow` repos, opens `README.md` via `fos-core-markdown`, opens Images via `image-viewer`, survives network failure with cached/error state.
   - Games Library: search, category tabs, favorites/recent persistence, built-in canvas/puzzle game launch & clean exit.
   - Widgets: add, drag, resize, non-overlap check, persist across reload.
   - System Bar & Personalization: Quick Settings (brightness, volume, Wi-Fi, BT), Notifications + Reminders, Universal Search, Dark/Light/Auto + accent tint + sound/motion toggles, Seasonal Snow off at start & toggleable, About Business Card 3D flip (both sides + links), Fernando-OS Guide (all 6 categories + app shortcuts).
4. **Luna (`fos-env-luna`) E2E Matrix:**
   - Pointer-drag smoothing, double-click & button maximize/restore, 8-edge resize, taskbar multi-window focus & switching.
   - `Local Disk (C:)` + `My Documents`: create/delete file → moves to Recycle Bin → persists across reload → Restore & Empty Recycle Bin.
   - `Local Disk (D:)` + `GitHub` App: loads live `@Fateless-Shadow` repositories with pagination, navigates folders, opens `README.md` in XP Document Viewer, keeps drive read-only.
   - `Control Panel` + `Display Properties` (wallpaper persistence) + `System Properties` + `About Me` + `CMD` mini-games + `LinkedIn` + `System Tray` popups (Wi-Fi, BT, Vol, Battery, Calendar) + `Windows XP Help & Support` (desktop & Start Menu launch, all 6 categories, shortcuts) + Turn Off grayscale overlay.
5. **Cross-Viewport & Clean-Console Gate:**
   - `1280×800` desktop and `390×844` mobile passes with **0 uncaught runtime exceptions**, **0 console errors**, and **0 local 404s**.
