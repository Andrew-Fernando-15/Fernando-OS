# Fernando-OS (AF-OS) — Master Naming & Structure Convention

**Status:** Active Standard (Stage 9 Complete — Refactored Baseline Enforced)  
**Scope:** Entire `Fernando-OS` repository (`core/`, `assets/`, `environments/fos-env-luna/`, `environments/fos-env-monterey/`, `config/`, `docs/`, `tests/`)

---

## 1. Environment Identities & Directory Ownership

| Internal Identity | Directory | Visible UI Branding (Preserved) | Purpose |
|---|---|---|---|
| **Monterey** | `environments/fos-env-monterey/` | Monterey / AF-OS | macOS-inspired design with Windows-inspired features |
| **Luna** | `environments/fos-env-luna/` | Luna / AndrewXP | Classic Windows XP-inspired desktop simulation |
| **Core Engine** | `core/` | — (Invisible infrastructure) | Environment-agnostic JS services (`github-fs`, `markdown`, `utils`) |
| **Shared Assets** | `assets/` | — | Canonical font & SHA-256 deduplicated icons at repo root shared across both environments |
| **Config** | `config/` | — | Structured non-UI metadata (profile, projects, theme catalogs) |
| **Docs** | `docs/` | — | Architecture guide, naming rules, audit & migration records |
| **Tests** | `tests/` | — | Static gate & headless Chromium CDP multi-viewport regression tests |

---

## 2. File & Directory Naming Rules

1. **Standardized lower-kebab-case** for all new and migrated directories, stylesheets, and JavaScript modules:
   - Legacy collisions resolved cleanly (`Tricked.html` -> `tricked.html`, `homescreen.html` -> `desktop.html`, Monterey `Aboutme.png` -> `fos-monterey-icon-about-hoodie.png`, Luna `Aboutme.png` / Monterey `Me.png` -> `assets/icons/fos-shared-avatar-icebear.png`, Monterey Guide icon standardized to `guide.png`).
   - Legacy assets intentionally preserved for backward compatibility remain documented in [ARCHITECTURE_GUIDE.md](ARCHITECTURE_GUIDE.md).
2. **Mandatory ownership prefix for every module, stylesheet, config, and test:**

| Layer / Scope | Filename Pattern | Implemented Files |
|---|---|---|
| Core engine JS | `fos-core-<capability>.js` | `fos-core-github-fs.js`, `fos-core-markdown.js`, `fos-core-utils.js` |
| Shared assets | `fos-shared-<purpose>.<ext>` | `fos-shared-avatar-icebear.png`, `fos-shared-flower.png`, `fos-shared-github.png`, `fos-shared-instagram.png`, `fos-shared-linkedin.png`, `anurati-regular.otf` |
| Shared & env configs | `fos-config-<scope>.js` / `fos-<env>-config.js` | `fos-config-profile.js`, `fos-config-projects.js`, `fos-monterey-config.js`, `fos-luna-config.js` |
| Luna JS & CSS | `fos-luna-<module>.(js\|css)` | CSS: `fos-luna-base.css`, `fos-luna-shell.css`, `fos-luna-apps.css`, `fos-luna-boot.css`, `fos-luna-lockscreen.css`, `fos-luna-intro.css`; JS: `fos-luna-lockscreen.js`, `fos-luna-vfs.js`, `fos-luna-shell.js`, `fos-luna-explorer.js`, `fos-luna-system.js`, `fos-luna-apps.js`, `fos-luna-help.js`, `fos-luna-sounds.js`, `fos-luna-intro.js` |
| Monterey JS & CSS | `fos-monterey-<module>.(js\|css)` | CSS: `fos-monterey-base.css`, `fos-monterey-shell.css`, `fos-monterey-apps.css`, `fos-monterey-features.css`, `fos-monterey-lockscreen.css`; JS: `fos-monterey-lockscreen.js`, `fos-monterey-shell.js`, `fos-monterey-notifications.js`, `fos-monterey-terminal.js`, `fos-monterey-explorer.js`, `fos-monterey-games.js`, `fos-monterey-guide.js`, `fos-monterey-widgets.js`, `fos-monterey-snap.js`, `fos-monterey-sound.js`, `fos-monterey-system-bar.js`, `fos-monterey-seasonal-snow.js`, `fos-monterey-image-viewer.js`, `fos-monterey-readme-viewer.js`, `fos-monterey-portfolio-apps.js` |
| Tests | `fos-test-<target>.mjs` | `fos-test-static.mjs`, `fos-test-baseline.mjs` |

3. **Prohibited generic or ambiguous names:**
   - Never use bare `main.js`, `app.js`, `style.css`, `new.js`, `final.js`, or un-prefixed environment modules.
   - Never use `index.html` inside an environment folder for a lockscreen; both environments expose `boot.html`, `lockscreen.html`, and `desktop.html`.
   - Never reuse an identical filename for distinct visuals across environments.

---

## 3. Code & Namespace Conventions

### 3.1 JavaScript Module Boundaries
- **Strict IIFE encapsulation mandatory:** Every environment, core, config, and lockscreen `.js` file wraps internal state inside `(function init... (globalScope) { "use strict"; ... })(window);`.
- **Frozen Public API Surface:** Modules expose explicit read-only facades (`Object.freeze(...)`) or minimal compatibility globals:
  - **Core:** `window.fosCoreUtils`, `window.fosCoreMarkdown`, `window.afosGithubFS`
  - **Config:** `window.fosConfigProfile`, `window.fosConfigProjects`, `window.fosMontereyConfig`, `window.fosLunaConfig` (plus compatibility aliases `afosProfile`, `afosProjects`, `appRegistry`, etc.)
  - **Luna:** `window.lunaDesktop`, `window.lunaExplorer`, `window.lunaControlPanel`, `window.lunaVFS`, `window.lunaApps`, `window.lunaHelp`, `window.lunaSounds`
  - **Monterey:** `window.afosAppManager`, `window.afosFilesExplorer`, `window.afosWidgets`, `window.afosGamesLauncher`, `window.afosGuide`, `window.afosSystemBar`, `window.afosSeasonalSnow`, `window.afosSoundAndMotion`, `window.afosSnapLayouts`, `window.afosNotifications`, `window.afosErrorSystem`, `window.fosMontereyTerminal`, `window.afosReadmeViewer`, `window.afosImageViewer`, `window.afosPortfolioApps`, `window.afosPersonalization`
- **No cross-environment imports:** `environments/fos-env-luna/` MUST NEVER load scripts or stylesheets from `environments/fos-env-monterey/` or vice versa. Both may load only `core/*`, `config/*`, and root `assets/*`. Enforced automatically by `tests/fos-test-static.mjs`.

### 3.2 Live CustomEvents (Zero Orphans Policy)
- Monterey & lockscreen events currently active (paired dispatch + listener verified by `tests/fos-test-static.mjs`):
  - `afos:app-state-change`, `afos:appearance-change`, `afos:lockscreen-unlocked`, `afos:notifications-change`, `afos:personalization-change`, `afos:season-state-change`, `afos:snap-layout-applied`, `afos:sound-motion-change`, `afos:tray-change`, `afos:widgets-change`, `afos:window-opened`.
- Do not add fire-and-forget `CustomEvent` dispatches with zero listeners.

### 3.3 Browser Storage Key Namespaces (`localStorage`, `sessionStorage`, `indexedDB`)
Maintain strict key isolation so neither environment overwrites or resets the other's preferences or VFS:
- **Luna Keys (`luna.*`):** `luna.wallpaper`, `luna.sounds`, `luna.volume`, `luna.tray.wifi`, `luna.tray.bt`, `luna.explorer.viewMode`, `luna.vfs.fallback.v1`, IndexedDB `afos-luna-vfs`.
- **Monterey Keys (`monterey.*` + legacy `mrFernandoOS.*` / `afos.*` aliases):** Existing user preference keys (`mrFernandoOS.*`, `monterey.*`, `afos.*`) remain preserved in-place so existing visitors do not lose settings.
- **Core GitHub Read-Only Cache:** `afos.githubfs.v1.*` in `sessionStorage`.
