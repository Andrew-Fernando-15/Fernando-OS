# Fernando-OS (AF-OS) — Dual Desktop Web Portfolio

A zero-framework, pure **HTML5 + CSS3 + Vanilla JavaScript** desktop simulation portfolio featuring two cleanly isolated operating-system environments behind a unified boot selector:

- **Monterey (`environments/fos-env-monterey/`)** — Windows 11-inspired modern desktop (*Mr.Fernando OS*)
- **Luna (`environments/fos-env-luna/`)** — Classic Windows XP-inspired desktop (*AndrewXP*)

---

## Live Demo

- **Portfolio Entry:** [https://Fateless-Shadow.github.io/Fernando-OS](https://Fateless-Shadow.github.io/Fernando-OS)
- **GitHub Profile:** [Fateless-Shadow](https://github.com/Fateless-Shadow)
- **LinkedIn:** [andrewafernando](https://www.linkedin.com/in/andrewafernando/)

---

## Environments & Key Features

### Monterey (`environments/fos-env-monterey/`)
- **Desktop & Window Manager:** Smooth dragging, 8-way resizing, Snap Layouts (`Ctrl+Alt+Z`), Application Switcher (`Ctrl+Alt+Q`), Start Menu with search & pinned/recent persistence, Bottom Dock, and Top System Bar.
- **Local Disk (`A:`):** Read-only GitHub-backed File Explorer (`Fateless-Shadow`) opening in Icon View by default, with folder/tree navigation, rendered Markdown `README.md` viewer, and Image Viewer.
- **Games Hub:** Centralized library of 20 games (search, categories, favorites, recently played, canvas/logic runners, and embedded portfolio games).
- **Desktop Widgets & Personalization:** Movable/resizable Desktop Widgets, 12-pane Settings + Personalization Studio, Light/Dark/Auto mode, accent colors, interactive toggleable Winter Snow (off by default on boot), Quick Settings, Notifications & Reminders, and Universal Search.
- **About Card & Directory:** Two-sided 3D flipping business card (`Andrew Fernando` & contributors) plus **Fernando-OS Guide** (6 interactive visitor directory categories).

### Luna (`environments/fos-env-luna/`)
- **Authentic XP Experience:** Boot & dual-column lockscreen (`Welcome`), green Start button & classic dual-pane Start Menu with *All Programs* flyout, XP taskbar, System Tray popups (Wi-Fi, Bluetooth, Volume, Battery, Clock/Calendar), and grayscale Shutdown/Restart/Log Off dialog.
- **Persistent Virtual Filesystem & Storage:** IndexedDB-backed `Local Disk (C:)` & `My Documents`, file/folder deletion to working Recycle Bin with restore & permanent empty, plus read-only **Local Disk (`D:`)** connected to live `@Fateless-Shadow` GitHub repositories and XP Document Viewer.
- **Native XP Apps & Support:** AndrewXP About portfolio, GitHub & LinkedIn desktop apps, Control Panel, Display Properties, System Properties, Command Prompt mini-games (`knock`, `help`, `dir`), and **Windows XP Help & Support** (6 categories).

---

## Repository Structure

```text
Fernando-OS/
├── index.html                          # Pre-boot system notice -> boot-menu.html
├── boot-menu.html                      # Environment selector (Luna XP / Monterey Win11)
├── core/                               # Shared, UI-neutral JS infrastructure
│   ├── fos-core-github-fs.js           # Read-only GitHub REST/Raw API filesystem & session cache
│   ├── fos-core-markdown.js            # Shared Markdown & safe sanitized HTML renderer
│   └── fos-core-utils.js               # Pure helpers (clamp, escapeHtml, formatBytes)
├── assets/                             # Shared assets at repo root (fonts & deduplicated icons)
│   ├── fonts/anurati-regular.otf
│   └── icons/fos-shared-*.png
├── config/                             # Structured non-UI configuration (strict IIFE)
│   ├── fos-config-profile.js           # Profile & external links (Fateless-Shadow / andrewafernando)
│   ├── fos-config-projects.js          # Portfolio projects catalog
│   ├── fos-monterey-config.js          # Monterey apps, 20-game catalog, settings, 8 wallpapers
│   └── fos-luna-config.js              # Luna wallpapers & Help categories
├── environments/
│   ├── fos-env-luna/                   # Windows XP / AndrewXP environment (isolated)
│   └── fos-env-monterey/               # Windows 11-inspired Monterey environment (isolated)
├── docs/                               # Architecture documentation & refactoring records
│   ├── ARCHITECTURE_GUIDE.md           # Current architecture, load order & API guide
│   ├── NAMING_CONVENTION.md            # Naming & namespace isolation rules
│   └── ARCHITECTURE_AUDIT_REPORT.md    # 9-stage refactoring audit & completion ledger
└── tests/                              # Automated static & headless Chrome CDP test suites
    ├── fos-test-static.mjs             # Syntax, CSS brace balance, isolation, broken-ref & footprint gate
    └── fos-test-baseline.mjs           # Desktop (1280x800) + Mobile (390x844) Chrome E2E suite
```

---

## Running & Testing Locally

1. Clone the repository:
   ```bash
   git clone https://github.com/Fateless-Shadow/Fernando-OS.git
   cd Fernando-OS
   ```
2. Serve locally (recommended for proper module/font/history behavior) or open `index.html`:
   ```bash
   npx serve .
   # or: python -m http.server 8080
   ```
3. Run verification checks (Node.js + local Google Chrome required for headless CDP tests):
   ```bash
   node tests/fos-test-static.mjs
   node tests/fos-test-baseline.mjs
   ```

---

## Documentation

- [Architecture Guide](docs/ARCHITECTURE_GUIDE.md) — Current directory map, strict `<link>`/`<script>` load graphs, storage keys, and live CustomEvents.
- [Naming & Isolation Convention](docs/NAMING_CONVENTION.md) — Rules preventing Luna/Monterey cross-pollution and global leaks.
- [Architecture Audit & Migration Report](docs/ARCHITECTURE_AUDIT_REPORT.md) — Complete Stage 1–9 refactoring audit and execution record.

---

## Author

**Andrew Fernando** — Computer Engineering Student  
Building creative web interfaces, systems tooling, and interactive browser environments.
