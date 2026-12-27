# Fernando-OS — Architecture & Developer Guide

**Baseline:** Post-Stage 9 Modular Architecture (`core/`, `assets/`, `config/`, `environments/fos-env-{luna,monterey}/`, `docs/`, `tests/`)  
**Enforced Rules:** Strict environment isolation (`fos-env-luna` and `fos-env-monterey` never reference each other) and strict IIFE encapsulation across all modules.

---

## 1. Entry Flow & Isolation Model

1. [index.html](../index.html) displays the initial display/non-affiliation system notice and routes to [boot-menu.html](../boot-menu.html).
2. [boot-menu.html](../boot-menu.html) offers clean entry into either isolated desktop:
   - **Monterey (macOS-inspired design with Windows-inspired features):** [environments/fos-env-monterey/boot.html](../environments/fos-env-monterey/boot.html) -> `lockscreen.html` -> `desktop.html`.
   - **Luna (Windows XP-inspired desktop):** [environments/fos-env-luna/boot.html](../environments/fos-env-luna/boot.html) -> `lockscreen.html` -> `desktop.html` (with optional `tricked.html` prank screen).
3. Power actions inside each environment navigate within that environment or back to `../../boot-menu.html`.

---

## 2. Shared Layers (`core/`, `assets/`, `config/`)

### `core/` (Pure Infrastructure, Zero Theme Presentation)
- `core/fos-core-utils.js` — Exports `window.fosCoreUtils` (`clamp`, `escapeHtml`, `formatBytes`).
- `core/fos-core-github-fs.js` — Exports `window.afosGithubFS`; multi-owner read-only GitHub REST + Raw filesystem supporting `@Fateless-Shadow` repositories and `Andrew-Fernando-15/Fernando-OS` with owner-scoped sessionStorage caching (`afos.githubfs.v1.*`), rate-limit handling, and error fallback for Monterey (`A:`) and Luna (`D:`, GitHub App).
- `core/fos-core-markdown.js` — Exports `window.fosCoreMarkdown` (`resolveUrl`, `sanitizeInlineHtml`, `renderMarkdownToDom`); eliminates duplicated XSS sanitization and Markdown table/heading/badge parsing across Monterey README Viewer and Luna Document Viewer.

### Root `assets/` (Shared Display Font & SHA-256 Deduplicated Icons)
- `assets/fonts/anurati-regular.otf` — Display typeface for Monterey lockscreen/desktop clock.
- `assets/icons/` — 5 canonical binary-deduplicated PNG icons (`fos-shared-avatar-icebear.png`, `fos-shared-flower.png`, `fos-shared-github.png`, `fos-shared-instagram.png`, `fos-shared-linkedin.png`), saving `1,288,772 B` across themes while keeping Luna VFS legacy path normalization intact.

### `config/` (IIFE-Wrapped Static Data & Registries)
- `config/fos-config-profile.js` — Single source of truth for developer profile, email, bio, GitHub (`Fateless-Shadow`), and LinkedIn (`andrewafernando`).
- `config/fos-config-projects.js` — Portfolio project cards and demo URLs.
- `config/fos-monterey-config.js` — Monterey `appRegistry`, 20-game catalog (`afosGamesCatalog`), 8 verified wallpaper entries, and Settings search index.
- `config/fos-luna-config.js` — Luna wallpaper manifest (`7` wallpapers) and Help category index (`6` categories).

---

## 3. Environment Load Order (Exact Cascade & Dependencies)

### A. Monterey (`environments/fos-env-monterey/desktop.html`)

**Ordered Stylesheets (`<head>`):**
1. `css/fos-monterey-base.css` (`2,682` lines — variables, themes, desktop icons, start menu, glass windows, core animations)
2. `css/fos-monterey-shell.css` (`2,456` lines — dock, system bar popups, search, portfolio cards, about vcard, settings panels)
3. `css/fos-monterey-apps.css` (`1,984` lines — explorer, image viewer, README markdown, terminal, snap layouts, widgets, seasonal snow)
4. `css/fos-monterey-features.css` (`1,936` lines — personalization studio, desktop menus, games hub, guide directory)

**Ordered Scripts (`<body>`):**
1. `../../config/fos-config-profile.js`
2. `../../config/fos-config-projects.js`
3. `../../config/fos-monterey-config.js`
4. `../../core/fos-core-utils.js`
5. `js/fos-monterey-sound.js`
6. `js/fos-monterey-seasonal-snow.js`
7. `../../core/fos-core-github-fs.js`
8. `../../core/fos-core-markdown.js`
9. `js/fos-monterey-readme-viewer.js`
10. `js/fos-monterey-image-viewer.js`
11. `js/fos-monterey-notifications.js`
12. `js/fos-monterey-shell.js`
13. `js/fos-monterey-terminal.js`
14. `js/fos-monterey-snap.js`
15. `js/fos-monterey-games.js`
16. `js/fos-monterey-explorer.js`
17. `js/fos-monterey-portfolio-apps.js`
18. `js/fos-monterey-system-bar.js`
19. `js/fos-monterey-widgets.js`
20. `js/fos-monterey-guide.js`

### B. Luna (`environments/fos-env-luna/desktop.html`)

**Ordered Stylesheets (`<head>`):**
1. `css/fos-luna-base.css` (`1,139` lines — desktop, icons, classic taskbar, Start menu, XP windows, dialogs, CMD)
2. `css/fos-luna-shell.css` (`1,587` lines — My Computer / Explorer panes, drive details, Control Panel, Recycle Bin, tray popups)
3. `css/fos-luna-apps.css` (`1,345` lines — Document viewer, About AndrewXP site, Help & Support Center, shutdown grayscale overlay)

**Ordered Scripts (`<body>`):**
1. `../../config/fos-luna-config.js`
2. `../../core/fos-core-utils.js`
3. `js/fos-luna-sounds.js`
4. `js/fos-luna-vfs.js`
5. `js/fos-luna-shell.js`
6. `../../core/fos-core-github-fs.js`
7. `../../core/fos-core-markdown.js`
8. `js/fos-luna-explorer.js`
9. `js/fos-luna-system.js`
10. `js/fos-luna-apps.js`
11. `js/fos-luna-help.js`

---

## 4. Storage Keys & Persistence Guarantees

Never rename or clear existing `localStorage` / `sessionStorage` / `IndexedDB` keys during UI changes without providing backward-compatible migration:

- **Luna:** `luna.wallpaper`, `luna.sounds`, `luna.volume`, `luna.tray.wifi`, `luna.tray.bt`, `luna.explorer.viewMode`, `luna.vfs.fallback.v1`, IndexedDB database `afos-luna-vfs`.
- **Monterey:** `mrFernandoOS.*`, `monterey.*`, `afos.*` keys across Start Menu pins, recent apps, wallpaper, accent, dark/light/auto mode, reduced motion, dock size, widget layout, games library favorites/recents, seasonal snow toggles, and notepad notes.
- **Core GitHub Cache:** `afos.githubfs.v1.*` in `sessionStorage`.

---

## 5. Preserved Reserve Items

The following legacy or optional items remain preserved in-place pending explicit owner action:
- **Orphaned Pre-Boot Intro:** `environments/fos-env-luna/intro.html`, `css/fos-luna-intro.css`, `js/fos-luna-intro.js`.
- **Standalone CV PDF:** `environments/fos-env-luna/assets/docs/Andrew Fernando CV.pdf` (explicitly excluded from automatic deletion).
- **Reserve XP Folder Icons (`7` PNGs):** `folder-backup.png`, `folder-fax.png`, `folder-history.png`, `folder-offline.png`, `folder-video.png`, `folder-zip.png`, `network-neighborhood.png` in `environments/fos-env-luna/assets/icons/xp/`.
- **Unwired Wallpapers (`11` JPGs):** `7` `monterey-*.jpg` in `environments/fos-env-monterey/assets/wallpapers/` and `4` `xp-*.jpg` in `environments/fos-env-luna/assets/wallpapers/`.

---

## 6. Verification & Automated Testing

Both suites live under `tests/` and exit non-zero on any regression:

```bash
# Fast static structural gate (<1s): JS syntax, CSS brace balance, zero cross-theme
# imports, zero broken runtime asset/script paths, zero orphan afos:* events, and repo footprint
node tests/fos-test-static.mjs

# Full static + headless Chromium CDP multi-viewport E2E suite (1280x800 & 390x844)
node tests/fos-test-baseline.mjs
```
