// =============================
// AF-OS MONTEREY — FERNANDO-OS GUIDE (PERMANENT VISITOR DIRECTORY)
// Architectural visitor directory cataloging implemented Monterey features across
// six expandable categories with in-window navigation and verified shortcuts.
// =============================

(function initMontereyGuideApp(globalScope) {
  const bodyEl = document.getElementById("monterey-guide-body");
  if (!bodyEl) return;

  function openStartMenuSafely(ev) {
    ev?.stopPropagation?.();
    globalScope.afosSystemBar?.closeAllPopups?.(true);
    const startMenuEl = document.getElementById("start-menu");
    if (typeof globalScope.openStartMenu === "function") {
      globalScope.openStartMenu();
      return;
    }
    if (startMenuEl && !startMenuEl.classList.contains("open")) {
      document.getElementById("afos-start-trigger")?.click();
    }
  }

  function createIllustrationSvg(kind) {
    switch (kind) {
      case "desktop-nav":
        return `
          <svg viewBox="0 0 180 86" class="monterey-guide-svg" aria-hidden="true">
            <rect x="18" y="14" width="64" height="44" rx="7" fill="currentColor" fill-opacity="0.11" stroke="currentColor" stroke-width="1.5"/>
            <rect x="74" y="22" width="84" height="48" rx="7" fill="currentColor" fill-opacity="0.06" stroke="currentColor" stroke-width="1.5"/>
            <line x1="28" y1="24" x2="72" y2="24" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" opacity="0.65"/>
            <line x1="84" y1="32" x2="146" y2="32" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" opacity="0.65"/>
            <path d="M116 39V63M84 51H148" stroke="currentColor" stroke-width="1.2" stroke-dasharray="3 3" opacity="0.55"/>
            <circle cx="48" cy="41" r="9" fill="none" stroke="currentColor" stroke-width="1.5"/>
            <path d="M48 35V47M42 41H54" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/>
            <path d="M36 73H144" stroke="currentColor" stroke-width="2" stroke-linecap="round" opacity="0.35"/>
            <circle cx="152" cy="14" r="3.5" fill="currentColor" fill-opacity="0.65"/>
          </svg>`;

      case "applications":
        return `
          <svg viewBox="0 0 180 86" class="monterey-guide-svg" aria-hidden="true">
            <rect x="24" y="14" width="44" height="58" rx="8" fill="currentColor" fill-opacity="0.1" stroke="currentColor" stroke-width="1.5"/>
            <circle cx="46" cy="34" r="10" fill="none" stroke="currentColor" stroke-width="1.6"/>
            <line x1="34" y1="53" x2="58" y2="53" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" opacity="0.7"/>
            <line x1="34" y1="60" x2="52" y2="60" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" opacity="0.5"/>
            <rect x="78" y="18" width="38" height="36" rx="7" fill="currentColor" fill-opacity="0.14" stroke="currentColor" stroke-width="1.5"/>
            <path d="M88 30L95 36L88 42M100 42H107" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>
            <rect x="124" y="24" width="34" height="46" rx="7" fill="currentColor" fill-opacity="0.08" stroke="currentColor" stroke-width="1.5"/>
            <path d="M133 36H149M133 44H149M133 52H143" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" opacity="0.75"/>
            <rect x="78" y="60" width="38" height="12" rx="4" fill="currentColor" fill-opacity="0.12" stroke="currentColor" stroke-width="1.2"/>
          </svg>`;

      case "files-projects":
        return `
          <svg viewBox="0 0 180 86" class="monterey-guide-svg" aria-hidden="true">
            <path d="M22 24C22 20.7 24.7 18 28 18H46L52 24H82C85.3 24 88 26.7 88 30V62C88 65.3 85.3 68 82 68H28C24.7 68 22 65.3 22 62V24Z" fill="currentColor" fill-opacity="0.11" stroke="currentColor" stroke-width="1.5"/>
            <line x1="34" y1="40" x2="76" y2="40" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" opacity="0.7"/>
            <line x1="34" y1="50" x2="66" y2="50" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" opacity="0.55"/>
            <path d="M88 44H106M106 44V26H122M106 44V60H122" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" opacity="0.7"/>
            <rect x="122" y="16" width="36" height="20" rx="5" fill="currentColor" fill-opacity="0.14" stroke="currentColor" stroke-width="1.4"/>
            <rect x="122" y="48" width="36" height="22" rx="5" fill="currentColor" fill-opacity="0.08" stroke="currentColor" stroke-width="1.4"/>
            <circle cx="132" cy="26" r="2.5" fill="currentColor"/>
            <path d="M130 62L137 55L143 60L148 56L152 62" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>`;

      case "system-features":
        return `
          <svg viewBox="0 0 180 86" class="monterey-guide-svg" aria-hidden="true">
            <circle cx="52" cy="43" r="24" fill="currentColor" fill-opacity="0.08" stroke="currentColor" stroke-width="1.5"/>
            <circle cx="52" cy="43" r="14" fill="none" stroke="currentColor" stroke-width="1.3" stroke-dasharray="3 3" opacity="0.75"/>
            <circle cx="52" cy="43" r="4" fill="currentColor"/>
            <path d="M52 43L64 31" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
            <rect x="92" y="20" width="64" height="12" rx="6" fill="currentColor" fill-opacity="0.1" stroke="currentColor" stroke-width="1.3"/>
            <circle cx="140" cy="26" r="4" fill="currentColor"/>
            <rect x="92" y="38" width="64" height="12" rx="6" fill="currentColor" fill-opacity="0.1" stroke="currentColor" stroke-width="1.3"/>
            <circle cx="114" cy="44" r="4" fill="currentColor" fill-opacity="0.75"/>
            <rect x="92" y="56" width="64" height="12" rx="6" fill="currentColor" fill-opacity="0.1" stroke="currentColor" stroke-width="1.3"/>
            <path d="M102 62H144" stroke="currentColor" stroke-width="2" stroke-linecap="round" opacity="0.55"/>
          </svg>`;

      case "personalization":
        return `
          <svg viewBox="0 0 180 86" class="monterey-guide-svg" aria-hidden="true">
            <circle cx="50" cy="44" r="20" fill="currentColor" fill-opacity="0.16" stroke="currentColor" stroke-width="1.5"/>
            <circle cx="72" cy="44" r="20" fill="currentColor" fill-opacity="0.08" stroke="currentColor" stroke-width="1.5"/>
            <rect x="102" y="18" width="54" height="22" rx="6" fill="currentColor" fill-opacity="0.12" stroke="currentColor" stroke-width="1.4"/>
            <rect x="102" y="46" width="25" height="22" rx="6" fill="currentColor" fill-opacity="0.09" stroke="currentColor" stroke-width="1.4"/>
            <rect x="131" y="46" width="25" height="22" rx="6" fill="currentColor" fill-opacity="0.15" stroke="currentColor" stroke-width="1.4"/>
            <path d="M143.5 52V62M138.5 57H148.5" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>
          </svg>`;

      case "entertainment":
      default:
        return `
          <svg viewBox="0 0 180 86" class="monterey-guide-svg" aria-hidden="true">
            <rect x="26" y="18" width="46" height="50" rx="8" fill="currentColor" fill-opacity="0.09" stroke="currentColor" stroke-width="1.5"/>
            <rect x="34" y="26" width="12" height="12" rx="2.5" fill="currentColor" fill-opacity="0.35" stroke="currentColor" stroke-width="1.2"/>
            <rect x="50" y="26" width="12" height="12" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.2"/>
            <rect x="34" y="42" width="12" height="12" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.2"/>
            <rect x="50" y="42" width="12" height="12" rx="2.5" fill="currentColor" fill-opacity="0.55" stroke="currentColor" stroke-width="1.2"/>
            <path d="M124 62C124 44 106 38 106 24C116 24 124 32 124 42C124 32 132 24 142 24C142 38 124 44 124 62Z" fill="currentColor" fill-opacity="0.15" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>
            <circle cx="124" cy="20" r="3" fill="currentColor"/>
            <path d="M90 66H156" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" opacity="0.45"/>
          </svg>`;
    }
  }

  const GUIDE_CATEGORIES = [
    {
      id: "desktop-navigation",
      wing: "01",
      title: "Desktop & Navigation",
      shortDescription: "Start Menu, Universal Search, Dock, Desktop Context Menu, and window snapping.",
      overview: "Navigate Monterey from the top System Bar, bottom Application Dock, Start Menu launcher, and desktop workspace.",
      accent: "#3b82f6",
      accentRgb: "59, 130, 246",
      illustration: "desktop-nav",
      features: [
        {
          title: "Start Menu & Pinned Grid",
          badge: "Top-Left AF-OS",
          description: "Browse All Applications, switch category tabs (Applications, Projects, System, Social), reorder Pinned tiles, check Recent launches, search, or open Power actions (Lock, Sleep, Sign out, Restart, Shut Down).",
          actions: [
            {
              label: "Open Start Menu",
              primary: true,
              onClick: openStartMenuSafely
            }
          ]
        },
        {
          title: "Universal Search",
          badge: "Top System Bar",
          description: "Expandable instant search across registered apps, 12 Settings panes, all 20 Games, Widgets, cached Local Disk (A:) repositories & files, and system actions.",
          actions: [
            {
              label: "Open Search",
              onClick: (ev) => {
                ev?.stopPropagation?.();
                globalScope.afosSystemBar?.openSearch?.();
              }
            }
          ]
        },
        {
          title: "Desktop Icons & Context Menu",
          badge: "Right-Click Desktop",
          description: "Drag desktop icons to custom positions (saved across reloads) or right-click empty desktop space for Refresh Desktop, Arrange Icons, Toggle Icons, Select All, Widgets, Snap Layouts, Studio, and Lock.",
          actions: [
            {
              label: "Arrange Desktop Icons",
              onClick: () => typeof globalScope.arrangeDesktopIcons === "function" && globalScope.arrangeDesktopIcons()
            },
            {
              label: "Desktop & Dock Settings",
              onClick: () => globalScope.afosPortfolioApps?.openSettingsPane?.("desktop")
            }
          ]
        },
        {
          title: "Window Controls, Snap Layouts & Quick Switch",
          badge: "Window Manager",
          description: "Drag title bars, resize from any edge or corner, hover/right-click a Maximize button or press Ctrl+Alt+Z for multi-zone Snap Layouts, or cycle open windows with Ctrl+Alt+Q.",
          actions: [
            {
              label: "Try Snap Layouts",
              onClick: (ev) => {
                ev?.stopPropagation?.();
                globalScope.afosSnapLayouts?.openForFocusedWindow?.();
              }
            },
            {
              label: "Quick Switch",
              onClick: (ev) => {
                ev?.stopPropagation?.();
                if (typeof globalScope.triggerApplicationSwitcher === "function") {
                  globalScope.triggerApplicationSwitcher(1);
                }
              }
            }
          ]
        }
      ]
    },
    {
      id: "applications",
      wing: "02",
      title: "Applications",
      shortDescription: "About Me identity card, Terminal shell, Calculator, Notepad, and social windows.",
      overview: "Core standalone applications and profile previews built directly inside Monterey's window manager.",
      accent: "#6366f1",
      accentRgb: "99, 102, 241",
      illustration: "applications",
      features: [
        {
          title: "About Me",
          badge: "Interactive 3D Card",
          description: "Two-sided rounded digital business card for Andrew Fernando with GitHub, LinkedIn, Email links, and a clickable reverse side showcasing Project Contributors (Andrew, ChatGPT, Claude, Grok).",
          actions: [
            {
              label: "Open About Me",
              primary: true,
              onClick: () => globalScope.launchApp?.("about")
            }
          ]
        },
        {
          title: "Terminal",
          badge: "Command Shell",
          description: "Interactive shell supporting help, about, projects, open <target>, github, contact, system, date, time, monterey, and clear with arrow-key command history.",
          actions: [
            {
              label: "Open Terminal",
              onClick: () => globalScope.launchApp?.("terminal")
            }
          ]
        },
        {
          title: "Calculator",
          badge: "Utility",
          description: "Standard arithmetic calculator with expression preview, percentage, sign toggle, backspace, chained operations, and divide-by-zero protection.",
          actions: [
            {
              label: "Open Calculator",
              onClick: () => globalScope.launchApp?.("calculator")
            }
          ]
        },
        {
          title: "Notepad",
          badge: "Text Scratchpad",
          description: "Multi-note local text editor with browser localStorage persistence, live word & character counts, unsaved-draft confirmation, and .txt file export.",
          actions: [
            {
              label: "Open Notepad",
              onClick: () => globalScope.launchApp?.("notepad")
            }
          ]
        },
        {
          title: "Social Profile Windows",
          badge: "GitHub · LinkedIn · Instagram",
          description: "Dedicated Monterey social windows showcasing Andrew's GitHub, LinkedIn, and Instagram cards with links to projects, email contact notice, and external profiles.",
          actions: [
            {
              label: "GitHub",
              onClick: () => globalScope.launchApp?.("github")
            },
            {
              label: "LinkedIn",
              onClick: () => globalScope.launchApp?.("linkedin")
            },
            {
              label: "Instagram",
              onClick: () => globalScope.launchApp?.("instagram")
            }
          ]
        }
      ]
    },
    {
      id: "files-projects",
      wing: "03",
      title: "Files & Projects",
      shortDescription: "GitHub-backed Local Disk (A:), README & Image viewers, Projects showcase, and live previews.",
      overview: "Inspect live public repositories from Fateless-Shadow on Local Disk (A:) or explore Andrew's featured web builds.",
      accent: "#10b981",
      accentRgb: "16, 185, 129",
      illustration: "files-projects",
      features: [
        {
          title: "File Explorer — Local Disk (A:)",
          badge: "GitHub Virtual Drive",
          description: "Read-only File Explorer dynamically loading Fateless-Shadow public repositories in Icon View (default) or Details View with expandable directory tree, sorting, search, breadcrumbs, Back/Forward/Up history, and cached fallback.",
          actions: [
            {
              label: "Open File Explorer",
              primary: true,
              onClick: () => globalScope.launchApp?.("files")
            }
          ]
        },
        {
          title: "README Markdown Viewer",
          badge: "Read-Only Reader",
          description: "Formatted Markdown reader opening repository README.md files cleanly inside Monterey with refresh support and direct GitHub source links.",
          actions: [
            {
              label: "View Fernando-OS README",
              onClick: () => {
                if (globalScope.afosReadmeViewer && typeof globalScope.afosReadmeViewer.openReadme === "function") {
                  globalScope.afosReadmeViewer.openReadme({
                    owner: "Andrew-Fernando-15",
                    repo: "Fernando-OS",
                    branch: "main",
                    path: "README.md"
                  });
                } else {
                  globalScope.launchApp?.("files");
                }
              }
            }
          ]
        },
        {
          title: "AF-OS Image Viewer",
          badge: "Repository Media",
          description: "Inspect repository image files directly from File Explorer with Zoom In/Out, Fit-to-Window, Reset, natural pixel dimensions, and file size metrics.",
          actions: [
            {
              label: "Browse Images in Files",
              onClick: () => globalScope.launchApp?.("files")
            }
          ]
        },
        {
          title: "Projects & Project Viewer",
          badge: "Portfolio Catalog",
          description: "Filterable portfolio showcase (Desktop OS, Experiments, Games) paired with Project Viewer for embedded live previews and one-click repository README inspection.",
          actions: [
            {
              label: "Open Projects",
              onClick: () => globalScope.launchApp?.("projects")
            },
            {
              label: "Open Project Viewer",
              onClick: () => globalScope.launchApp?.("viewer")
            }
          ]
        }
      ]
    },
    {
      id: "system-features",
      wing: "04",
      title: "System Features",
      shortDescription: "System Information, Quick Settings, Notification Center with Reminders, and Help.",
      overview: "Simulated OS controls, live runtime inspection, categorized alerts, and keyboard shortcut references.",
      accent: "#0ea5e9",
      accentRgb: "14, 165, 233",
      illustration: "system-features",
      features: [
        {
          title: "System Information",
          badge: "Runtime Summary",
          description: "Displays AF-OS version, architecture stack, current appearance & dock state, active desktop widgets, seasonal status, simulated control states, open apps, and viewport dimensions.",
          actions: [
            {
              label: "Open System Info",
              primary: true,
              onClick: () => globalScope.launchApp?.("sysinfo")
            }
          ]
        },
        {
          title: "Quick Settings & Top System Bar",
          badge: "Simulated Controls",
          description: "Control simulated Wi-Fi, Bluetooth, Dark Mode, UI Sounds, Animations, Brightness slider (35%–100%), Volume slider (0%–100%) & Mute, Battery readout, and the center Calendar popup.",
          actions: [
            {
              label: "Open Quick Settings",
              onClick: (ev) => {
                ev?.stopPropagation?.();
                globalScope.afosSystemBar?.openQuickSettings?.();
              }
            }
          ]
        },
        {
          title: "Notification Center & Reminders",
          badge: "All · System · Apps · Reminders",
          description: "Organized notification drawer filtering All, System, Apps, and Reminders alerts, complete with inline local Reminder creation, quick dismiss, and clear-all controls.",
          actions: [
            {
              label: "Open Notifications",
              onClick: (ev) => {
                ev?.stopPropagation?.();
                globalScope.afosSystemBar?.openNotifications?.();
              }
            }
          ]
        },
        {
          title: "AF-OS Help & Shortcuts",
          badge: "Reference",
          description: "Built-in cheat sheet covering window snapping plus Ctrl+Alt+Q (Quick Switch), Ctrl+Alt+W (Close), Ctrl+Alt+E (Files), Ctrl+Alt+I (Settings), Ctrl+Alt+D (Show Desktop), and Ctrl+Alt+L (Lock).",
          actions: [
            {
              label: "Open Help",
              onClick: () => globalScope.launchApp?.("help")
            }
          ]
        }
      ]
    },
    {
      id: "personalization",
      wing: "05",
      title: "Personalization",
      shortDescription: "Appearance modes, accents, wallpapers, Desktop Widgets, Sound & Motion, and Season Control.",
      overview: "Tailor Monterey's visual theme, interactive widgets, audio/motion preferences, and seasonal winter snowfall.",
      accent: "#d97706",
      accentRgb: "217, 119, 6",
      illustration: "personalization",
      features: [
        {
          title: "Personalization Studio & Settings",
          badge: "12 Settings Panes",
          description: "Choose Auto/Light/Dark appearance modes, pick 8 Accent Colors, preview and apply curated wallpapers, enable Window Background Tint, or search across 12 Settings panes.",
          actions: [
            {
              label: "Open Studio",
              primary: true,
              onClick: () => globalScope.afosPortfolioApps?.openSettingsPane?.("appearance")
            }
          ]
        },
        {
          title: "Desktop Widgets",
          badge: "6 Widget Types",
          description: "Add, drag, resize, auto-arrange, or reset 6 persistent desktop widgets: Clock & Date, Calendar, Weather (Simulated), Quick Notes, To-Do List, and System Monitor.",
          actions: [
            {
              label: "Manage Widgets",
              onClick: () => globalScope.launchApp?.("widgets")
            }
          ]
        },
        {
          title: "Dock Size & Motion Preferences",
          badge: "Dock · Sound & Motion",
          description: "Switch between Compact, Standard, and Large dock sizes, toggle Web Audio UI sound effects, independently disable transitions or animations, and sync Reduced Motion.",
          actions: [
            {
              label: "Desktop & Dock",
              onClick: () => globalScope.afosPortfolioApps?.openSettingsPane?.("desktop")
            },
            {
              label: "Sound & Motion",
              onClick: () => globalScope.afosPortfolioApps?.openSettingsPane?.("sound")
            }
          ]
        },
        {
          title: "Winter Seasonal Experience",
          badge: "Nov 15 – Jan 26",
          description: "Monterey-only winter experience in the top System Bar with independent toggles for falling Snowfall, capped Ground Snow drift accumulation, and draggable Broom & Dustbin cleanup physics.",
          getActions: () => {
            if (globalScope.afosSeasonalSnow && typeof globalScope.afosSeasonalSnow.isWinterDate === "function" && globalScope.afosSeasonalSnow.isWinterDate()) {
              return [
                {
                  label: "Open Season Control",
                  onClick: (ev) => {
                    ev?.stopPropagation?.();
                    globalScope.afosSystemBar?.openSeasonControl?.();
                  }
                }
              ];
            }
            return [];
          },
          statusTag: () => (
            globalScope.afosSeasonalSnow?.isWinterDate?.()
              ? "Active in System Bar"
              : "Activates Nov 15 – Jan 26"
          )
        }
      ]
    },
    {
      id: "entertainment",
      wing: "06",
      title: "Entertainment",
      shortDescription: "Central Games hub (20 titles), Click To Grow experiment, and Terminal discoverables.",
      overview: "Play 20 built-in and hosted arcade games inside one Games launcher or experiment with interactive sketches.",
      accent: "#e11d48",
      accentRgb: "225, 29, 72",
      illustration: "entertainment",
      features: [
        {
          title: "Games Hub (20 Titles)",
          badge: "6 Game Categories",
          description: "Single central library spanning Puzzle, Arcade, Strategy, Memory, Word, and Brain titles — including Tetris, Snake, Connect 4, Word Attack, 2048 Merge, Minesweeper Mini, Neon Pong, Brick Breaker, and more with search, Favorites, and Recently Played.",
          actions: [
            {
              label: "Open Games Hub",
              primary: true,
              onClick: () => globalScope.launchApp?.("games")
            }
          ]
        },
        {
          title: "Click To Grow",
          badge: "Interactive Experiment",
          description: "Botanical mini-app pairing the WebGL Click To Grow Flower sketch with Monterey's interactive bloom stage counter.",
          actions: [
            {
              label: "Open Click To Grow",
              onClick: () => globalScope.launchApp?.("click-to-grow")
            }
          ]
        },
        {
          title: "Terminal Discoverables & Project Demos",
          badge: "Shell & Preview",
          description: "Try running 'monterey', 'secret', or 'neofetch' inside Terminal, or open interactive web previews in Project Viewer.",
          actions: [
            {
              label: "Open Terminal",
              onClick: () => globalScope.launchApp?.("terminal")
            },
            {
              label: "Open Project Viewer",
              onClick: () => globalScope.launchApp?.("viewer")
            }
          ]
        }
      ]
    }
  ];

  let activeCategoryId = null;

  function getCategory(categoryId) {
    return GUIDE_CATEGORIES.find(c => c.id === categoryId) || null;
  }

  function applyAccentVars(el, cat) {
    if (!el || !cat) return;
    el.style.setProperty("--guide-accent", cat.accent);
    el.style.setProperty("--guide-accent-rgb", cat.accentRgb);
  }

  function buildDashboardHeader() {
    const hero = document.createElement("section");
    hero.className = "monterey-guide-hero";

    const emblem = document.createElement("div");
    emblem.className = "monterey-guide-hero-emblem";
    const emblemImg = document.createElement("img");
    emblemImg.src = "assets/icons/guide.png";
    emblemImg.alt = "";
    emblem.appendChild(emblemImg);

    const copyWrap = document.createElement("div");
    copyWrap.className = "monterey-guide-hero-copy";

    const eyebrowRow = document.createElement("div");
    eyebrowRow.className = "monterey-guide-eyebrow-row";
    const eyebrow = document.createElement("span");
    eyebrow.className = "monterey-guide-eyebrow";
    eyebrow.textContent = "Visitor Directory · Monterey Environment";
    const indexPill = document.createElement("span");
    indexPill.className = "monterey-guide-meta-pill";
    indexPill.textContent = `${GUIDE_CATEGORIES.length} Directory Wings`;
    eyebrowRow.append(eyebrow, indexPill);

    const title = document.createElement("h2");
    title.className = "monterey-guide-title";
    title.textContent = "Fernando-OS Guide";

    const intro = document.createElement("p");
    intro.className = "monterey-guide-intro";
    intro.textContent = "Explore everything built inside Monterey at a glance — from workspace navigation and standalone apps to GitHub-backed files, system utilities, customization, and 20 arcade titles. Select any wing below to view its features and open tools directly.";

    copyWrap.append(eyebrowRow, title, intro);
    hero.append(emblem, copyWrap);
    return hero;
  }

  function buildOverviewGrid() {
    const grid = document.createElement("div");
    grid.className = "monterey-guide-grid";
    grid.setAttribute("role", "list");
    grid.setAttribute("aria-label", "Fernando-OS Directory Categories");

    GUIDE_CATEGORIES.forEach(cat => {
      const card = document.createElement("button");
      card.type = "button";
      card.className = "monterey-guide-card";
      card.dataset.categoryId = cat.id;
      card.setAttribute("role", "listitem");
      card.setAttribute("aria-expanded", "false");
      card.setAttribute("aria-label", `${cat.title}: ${cat.shortDescription} Open section`);
      applyAccentVars(card, cat);

      const art = document.createElement("div");
      art.className = "monterey-guide-card-art";
      art.innerHTML = createIllustrationSvg(cat.illustration);

      const wingBadge = document.createElement("span");
      wingBadge.className = "monterey-guide-wing-tag";
      wingBadge.textContent = `Wing ${cat.wing}`;
      art.appendChild(wingBadge);

      const content = document.createElement("div");
      content.className = "monterey-guide-card-content";

      const title = document.createElement("h3");
      title.className = "monterey-guide-card-title";
      title.textContent = cat.title;

      const desc = document.createElement("p");
      desc.className = "monterey-guide-card-desc";
      desc.textContent = cat.shortDescription;

      content.append(title, desc);

      const footer = document.createElement("div");
      footer.className = "monterey-guide-card-footer";
      const count = document.createElement("span");
      count.className = "monterey-guide-card-count";
      count.textContent = `${cat.features.length} ${cat.features.length === 1 ? "feature" : "features"}`;

      const cue = document.createElement("span");
      cue.className = "monterey-guide-card-cue";
      cue.textContent = "Open wing";
      const arrow = document.createElement("span");
      arrow.setAttribute("aria-hidden", "true");
      arrow.textContent = "›";
      cue.append(" ", arrow);

      footer.append(count, cue);
      card.append(art, content, footer);

      card.addEventListener("click", () => {
        setActiveCategory(cat.id);
      });

      grid.appendChild(card);
    });

    return grid;
  }

  function buildExpandedCategoryView(cat) {
    const wrap = document.createElement("div");
    wrap.className = "monterey-guide-detail-shell";
    applyAccentVars(wrap, cat);

    // Top in-window navigation & switcher bar
    const navBar = document.createElement("div");
    navBar.className = "monterey-guide-subnav";

    const backBtn = document.createElement("button");
    backBtn.type = "button";
    backBtn.id = "monterey-guide-overview-btn";
    backBtn.className = "monterey-guide-back-btn";
    backBtn.textContent = "← Overview";
    backBtn.setAttribute("aria-label", "Return to Fernando-OS Guide overview");
    backBtn.addEventListener("click", () => setActiveCategory(null));

    const tabs = document.createElement("div");
    tabs.className = "monterey-guide-wing-tabs";
    tabs.setAttribute("role", "tablist");
    tabs.setAttribute("aria-label", "Switch Guide categories");

    GUIDE_CATEGORIES.forEach(item => {
      const isSelected = item.id === cat.id;
      const tab = document.createElement("button");
      tab.type = "button";
      tab.className = "monterey-guide-wing-tab" + (isSelected ? " is-active" : "");
      tab.dataset.categoryId = item.id;
      tab.setAttribute("role", "tab");
      tab.setAttribute("aria-selected", isSelected ? "true" : "false");
      tab.setAttribute("aria-expanded", isSelected ? "true" : "false");
      applyAccentVars(tab, item);

      const num = document.createElement("span");
      num.className = "monterey-guide-wing-tab-num";
      num.textContent = item.wing;

      const label = document.createElement("span");
      label.textContent = item.title;

      tab.append(num, label);
      tab.addEventListener("click", () => {
        if (activeCategoryId === item.id) {
          setActiveCategory(null);
        } else {
          setActiveCategory(item.id);
        }
      });

      tabs.appendChild(tab);
    });

    navBar.append(backBtn, tabs);

    // Expanded Wing Header Board
    const detailSection = document.createElement("section");
    detailSection.id = "monterey-guide-expanded-panel";
    detailSection.className = "monterey-guide-expanded";
    detailSection.setAttribute("aria-labelledby", "monterey-guide-expanded-heading");

    const head = document.createElement("div");
    head.className = "monterey-guide-expanded-header";

    const artWrap = document.createElement("div");
    artWrap.className = "monterey-guide-expanded-art";
    artWrap.innerHTML = createIllustrationSvg(cat.illustration);

    const headText = document.createElement("div");
    headText.className = "monterey-guide-expanded-text";

    const badgeRow = document.createElement("div");
    badgeRow.className = "monterey-guide-eyebrow-row";
    const wingPill = document.createElement("span");
    wingPill.className = "monterey-guide-wing-tag is-inline";
    wingPill.textContent = `Wing ${cat.wing} · ${cat.features.length} Implemented Features`;
    badgeRow.appendChild(wingPill);

    const h3 = document.createElement("h2");
    h3.id = "monterey-guide-expanded-heading";
    h3.className = "monterey-guide-expanded-title";
    h3.textContent = cat.title;

    const overview = document.createElement("p");
    overview.className = "monterey-guide-expanded-copy";
    overview.textContent = cat.overview;

    headText.append(badgeRow, h3, overview);

    const collapseBtn = document.createElement("button");
    collapseBtn.type = "button";
    collapseBtn.id = "monterey-guide-collapse-btn";
    collapseBtn.className = "afos-inline-btn monterey-guide-collapse-btn";
    collapseBtn.textContent = "Collapse ▴";
    collapseBtn.setAttribute("aria-label", `Collapse ${cat.title} section`);
    collapseBtn.addEventListener("click", () => setActiveCategory(null));

    head.append(artWrap, headText, collapseBtn);

    // Feature List inside Expanded Wing
    const featureList = document.createElement("div");
    featureList.className = "monterey-guide-feature-grid";

    cat.features.forEach(feat => {
      const card = document.createElement("article");
      card.className = "monterey-guide-feature-card";

      const top = document.createElement("div");
      top.className = "monterey-guide-feature-top";

      const fTitle = document.createElement("h3");
      fTitle.className = "monterey-guide-feature-title";
      fTitle.textContent = feat.title;

      const badge = document.createElement("span");
      badge.className = "monterey-guide-feature-badge";
      badge.textContent = feat.badge;

      top.append(fTitle, badge);

      const fDesc = document.createElement("p");
      fDesc.className = "monterey-guide-feature-desc";
      fDesc.textContent = feat.description;

      card.append(top, fDesc);

      const resolvedActions = typeof feat.getActions === "function"
        ? feat.getActions()
        : (Array.isArray(feat.actions) ? feat.actions : []);
      const statusText = typeof feat.statusTag === "function" ? feat.statusTag() : "";

      if (resolvedActions.length > 0 || statusText) {
        const footer = document.createElement("div");
        footer.className = "monterey-guide-feature-actions";

        resolvedActions.forEach(act => {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = act.primary ? "afos-inline-btn is-primary" : "afos-inline-btn";
          btn.textContent = act.label;
          btn.addEventListener("click", (ev) => {
            act.onClick?.(ev);
          });
          footer.appendChild(btn);
        });

        if (statusText) {
          const tag = document.createElement("span");
          tag.className = "monterey-guide-feature-status";
          tag.textContent = statusText;
          footer.appendChild(tag);
        }

        card.appendChild(footer);
      }

      featureList.appendChild(card);
    });

    detailSection.append(head, featureList);
    wrap.append(navBar, detailSection);
    return wrap;
  }

  function render({ focusTarget = null } = {}) {
    bodyEl.innerHTML = "";

    const activeCat = activeCategoryId ? getCategory(activeCategoryId) : null;
    if (activeCat) {
      bodyEl.classList.add("is-detail-mode");
      bodyEl.appendChild(buildExpandedCategoryView(activeCat));
    } else {
      bodyEl.classList.remove("is-detail-mode");
      bodyEl.append(buildDashboardHeader(), buildOverviewGrid());
    }

    bodyEl.scrollTop = 0;

    if (focusTarget === "overview") {
      const firstCard = bodyEl.querySelector(".monterey-guide-card");
      firstCard?.focus({ preventScroll: true });
    } else if (focusTarget === "detail") {
      const collapseBtn = document.getElementById("monterey-guide-collapse-btn");
      collapseBtn?.focus({ preventScroll: true });
    }
  }

  function setActiveCategory(categoryId) {
    const next = categoryId && getCategory(categoryId) ? categoryId : null;
    if (next === activeCategoryId) return;
    const wasDetail = Boolean(activeCategoryId);
    activeCategoryId = next;
    render({ focusTarget: next ? "detail" : (wasDetail ? "overview" : null) });
  }

  document.addEventListener("afos:season-state-change", () => {
    if (activeCategoryId === "personalization") {
      render();
    }
  });

  document.addEventListener("afos:app-state-change", (ev) => {
    const d = ev?.detail;
    if (d && d.id === "guide" && d.lifecycle === "closed" && activeCategoryId !== null) {
      activeCategoryId = null;
      render();
    }
  });

  render();

  globalScope.afosGuide = Object.freeze({
    openOverview: () => {
      setActiveCategory(null);
      return globalScope.launchApp?.("guide");
    },
    openCategory: (id) => {
      if (!getCategory(id)) return null;
      setActiveCategory(id);
      return globalScope.launchApp?.("guide");
    },
    collapseCategory: () => setActiveCategory(null),
    getActiveCategory: () => activeCategoryId,
    getCategories: () => GUIDE_CATEGORIES.map(c => ({
      id: c.id,
      wing: c.wing,
      title: c.title,
      shortDescription: c.shortDescription,
      featureCount: c.features.length,
      features: c.features.map(f => f.title)
    }))
  });
})(window);
