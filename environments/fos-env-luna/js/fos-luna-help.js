// =============================
// LUNA (WINDOWS XP) — WINDOWS XP HELP & SUPPORT CENTER
// Native Luna-styled Help & Support Center cataloging actual implemented
// features inside environments/fos-env-luna/ with left navigation, Welcome view, and
// working application shortcuts.
// =============================

(function initLunaHelpAndSupport(globalScope) {
  const desk = globalScope.lunaDesktop;
  const winEl = document.getElementById("help-window");
  const navListEl = document.getElementById("luna-help-nav-list");
  const mainEl = document.getElementById("luna-help-main");
  const statusEl = document.getElementById("luna-help-status");
  const backBtn = document.getElementById("luna-help-back");
  const fwdBtn = document.getElementById("luna-help-forward");
  const homeBtn = document.getElementById("luna-help-home-btn");

  if (!desk || !winEl || !navListEl || !mainEl) return;

  function openStartMenuSafely(ev) {
    ev?.stopPropagation?.();
    const sm = document.getElementById("start-menu");
    if (sm && sm.classList.contains("hidden")) {
      document.getElementById("start-button")?.click();
    }
  }

  const HELP_CATEGORIES = [
    {
      id: "desktop-navigation",
      title: "Desktop & Navigation",
      icon: "assets/icons/xp/my-computer.png",
      shortDesc: "Start Menu, All Programs, Taskbar, Quick Launch, Desktop Context Menu, and XP window controls.",
      intro: "Explore how to launch applications, manage open windows, and navigate the AndrewXP workspace.",
      accent: "#1b59c8",
      features: [
        {
          title: "Start Menu & All Programs",
          icon: "assets/icons/xp/folder-program.png",
          location: "Green Start Button",
          description: "Dual-column Windows XP Start Menu pairing blog, contact, and About Me shortcuts on the left with My Documents, My Computer, Control Panel, Help & Support, Power options, and a cascading All Programs flyout.",
          actions: [
            { label: "Open Start Menu", primary: true, onClick: openStartMenuSafely }
          ]
        },
        {
          title: "Taskbar, Window Tabs & Quick Launch",
          icon: "assets/icons/xp/internet-explorer.png",
          location: "Bottom Taskbar",
          description: "Quick Launch buttons for Show Desktop, My Computer, and Command Prompt sit beside active taskbar buttons that focus, minimize, or restore open XP windows."
        },
        {
          title: "Desktop Icons & Right-Click Context Menu",
          icon: "assets/icons/xp/my-computer.png",
          location: "Desktop Workspace",
          description: "Auto-wrapping XP desktop icon grid with selection highlights and a right-click desktop context menu to Arrange Icons By Name, Refresh Desktop, open My Computer or Command Prompt, or launch Display Properties.",
          actions: [
            { label: "Arrange Icons By Name", onClick: () => desk.arrangeDesktopIcons?.() },
            { label: "Refresh Desktop", onClick: () => desk.refreshDesktop?.() }
          ]
        },
        {
          title: "Movable & Resizable Luna Windows",
          icon: "assets/icons/xp/folder-easy.png",
          location: "Window Titlebar & Edges",
          description: "Smooth cursor-locked titlebar dragging, double-click Maximize/Restore toggle, 8-direction edge & corner resizing, and Minimize/Maximize/Close caption controls."
        }
      ]
    },
    {
      id: "programs-applications",
      title: "Programs & Applications",
      icon: "assets/icons/xp/folder-program.png",
      shortDesc: "About Me (AndrewXP), Command Prompt, Blog, Contact Address Book, GitHub, LinkedIn, Portfolio1, and Instagram.",
      intro: "Launch interactive portfolio software, terminal tools, writing notes, and web-framed applications inside AndrewXP.",
      accent: "#215dc6",
      features: [
        {
          title: "About Me — AndrewXP Website",
          icon: "../../assets/icons/fos-shared-avatar-icebear.png",
          location: "Desktop / Start Menu",
          description: "Classic XP-styled personal portfolio featuring Home, All Projects, Contact, and About AndrewXP navigation tabs, an internal site search box, 6 topic cards, and Developer vs. Designer Edition tracks.",
          actions: [
            { label: "Open About Me", primary: true, onClick: () => desk.openWindow("about") }
          ]
        },
        {
          title: "Command Prompt (cmd.exe)",
          icon: "assets/icons/xp/command-prompt.png",
          location: "All Programs / Quick Launch",
          description: "Interactive C:\\WINDOWS\\system32\\cmd.exe console supporting help, dir, ver, whoami, time, date, about, clear/cls, open computer, open control, open github, open portfolio, exit, plus Up/Down command history.",
          actions: [
            { label: "Open Command Prompt", onClick: () => desk.openWindow("cmd") }
          ]
        },
        {
          title: "AndrewXP Blog & Contact Address Book",
          icon: "assets/icons/blog.png",
          location: "Desktop / Start Menu",
          description: "Read articles inside AndrewXP Blog with a dedicated post reader view, or open Contact — Address Book displaying email, GitHub, and LinkedIn contact details.",
          actions: [
            { label: "Open Blog", onClick: () => desk.openWindow("blog") },
            { label: "Open Address Book", onClick: () => desk.openWindow("contact") }
          ]
        },
        {
          title: "GitHub & LinkedIn Desktop Apps",
          icon: "../../assets/icons/fos-shared-github.png",
          location: "Desktop / Start Menu",
          description: "Read-only GitHub client connected to @Fateless-Shadow with repository browsing, pagination, and README previews, alongside a LinkedIn profile application respecting platform embedding policies.",
          actions: [
            { label: "Open GitHub App", onClick: () => desk.openWindow("git") },
            { label: "Open LinkedIn App", onClick: () => desk.openWindow("linkedin") }
          ]
        },
        {
          title: "Portfolio1 & Instagram Dialog",
          icon: "assets/icons/website.png",
          location: "Desktop / All Programs",
          description: "View Portfolio1 inside a Microsoft Internet Explorer-styled window or use the classic XP link confirmation popup to open Instagram in a browser tab.",
          actions: [
            { label: "Open Portfolio1", onClick: () => desk.openWindow("portfolio") },
            { label: "Open Instagram Link", onClick: () => desk.openWindow("instagram") }
          ]
        }
      ]
    },
    {
      id: "files-storage",
      title: "Files & Storage",
      icon: "assets/icons/xp/hard-drive.png",
      shortDesc: "My Computer, Local Disk (C:), My Documents, GitHub-connected Local Disk (D:), Document Viewer, and Recycle Bin.",
      intro: "Browse persistent local virtual storage on C:\\, read-only GitHub repositories on D:\\, and manage deleted files in the Recycle Bin.",
      accent: "#2d6a4f",
      features: [
        {
          title: "My Computer & Windows Explorer",
          icon: "assets/icons/xp/my-computer.png",
          location: "Desktop / Start Menu / Quick Launch",
          description: "Dual-pane Windows Explorer with blue Task Pane sidebar, Back/Forward/Up navigation, Icon & Details views, name/type/size sorting, clickable breadcrumbs, Address bar, and instant view filtering.",
          actions: [
            { label: "Open My Computer", primary: true, onClick: () => desk.openWindow("computer") }
          ]
        },
        {
          title: "Local Disk (C:) & My Documents",
          icon: "assets/icons/xp/folder-document.png",
          location: "IndexedDB Virtual Filesystem",
          description: "Browser-persistent virtual storage holding C:\\, My Documents, Sample Notes, and C:\\Projects shortcuts. User files and folders can be opened or deleted safely into the Recycle Bin.",
          actions: [
            { label: "Browse Local Disk (C:)", onClick: () => globalScope.lunaExplorer?.open?.("C:\\") },
            { label: "Open My Documents", onClick: () => globalScope.lunaExplorer?.open?.("My Documents") }
          ]
        },
        {
          title: "Local Disk (D:) — GitHub Drive & Document Viewer",
          icon: "assets/icons/xp/hard-drive.png",
          location: "My Computer / @Fateless-Shadow",
          description: "Read-only hard drive dynamically fetching all accessible @Fateless-Shadow repositories with Drive Properties, pagination, folder traversal, Markdown README rendering, source/text inspection, and image preview.",
          actions: [
            { label: "Browse Local Disk (D:)", onClick: () => globalScope.lunaExplorer?.open?.("D:\\") },
            { label: "Drive (D:) Properties", onClick: () => globalScope.lunaExplorer?.openDriveProperties?.() }
          ]
        },
        {
          title: "Functional Recycle Bin",
          icon: "assets/icons/xp/recycle-bin.png",
          location: "Desktop / System Folder",
          description: "Tracks deleted C:\\ files and folders with original path, size, type, and timestamp metadata. Supports restoring items back cleanly, individual permanent delete, and Empty Recycle Bin confirmations.",
          actions: [
            { label: "Open Recycle Bin", onClick: () => desk.openWindow("recycle") }
          ]
        }
      ]
    },
    {
      id: "system-settings",
      title: "System & Settings",
      icon: "assets/icons/xp/control-panel.png",
      shortDesc: "Control Panel, System Properties, XP System Tray controls, Balloon Tips, and Shutdown / Restart options.",
      intro: "Configure system tools, inspect simulated runtime properties, and use the Windows XP notification area.",
      accent: "#0e7490",
      features: [
        {
          title: "Control Panel",
          icon: "assets/icons/xp/control-panel.png",
          location: "Desktop / Start Menu",
          description: "Central settings hub with left-hand XP Task Pane links to open Display Properties, view System Properties, toggle XP Sounds, launch My Computer, open Command Prompt, or open Power options.",
          actions: [
            { label: "Open Control Panel", primary: true, onClick: () => desk.openWindow("control-panel") }
          ]
        },
        {
          title: "System Properties",
          icon: "assets/icons/xp/my-computer.png",
          location: "Control Panel / All Programs",
          description: "Displays AndrewXP Web Edition details, Service Pack 3 simulation identity, registration summary, and isolated environments/fos-env-luna runtime architecture.",
          actions: [
            { label: "Open System Properties", onClick: () => desk.openWindow("sysprops") }
          ]
        },
        {
          title: "Notification Area & System Tray",
          icon: "assets/icons/xp/folder-network.png",
          location: "Bottom-Right Taskbar",
          description: "Includes Wi-Fi connectivity & simulated adapter toggle, Bluetooth simulated radio popup, Master Volume slider & mute toggle, Battery API / simulated Power Meter, expandable info balloon, and live Clock & Calendar.",
          actions: [
            {
              label: "Open Clock & Calendar",
              onClick: (ev) => {
                ev?.stopPropagation?.();
                globalScope.lunaApps?.toggleTrayPopup?.("clock");
              }
            },
            {
              label: "Open Volume Control",
              onClick: (ev) => {
                ev?.stopPropagation?.();
                globalScope.lunaApps?.toggleTrayPopup?.("volume");
              }
            }
          ]
        },
        {
          title: "Turn Off Computer, Restart & Log Off",
          icon: "assets/icons/poweroff.png",
          location: "Start Menu Footer",
          description: "Opens the authentic color Turn off computer popup over a full-desktop grayscale filter with working Turn Off (boot menu), Restart, and Log Off (Welcome screen) transitions.",
          actions: [
            {
              label: "Open Power Dialog",
              onClick: (ev) => {
                ev?.stopPropagation?.();
                desk.openPowerPopup?.();
              }
            }
          ]
        }
      ]
    },
    {
      id: "appearance-personalization",
      title: "Appearance & Personalization",
      icon: "assets/icons/xp/folder-picture.png",
      shortDesc: "Display Properties desktop preview, 7 XP Luna wallpapers, Luna Classic theme info, XP sounds, and icon sorting.",
      intro: "Personalize the Windows XP desktop background, visual theme details, and system audio feedback.",
      accent: "#b45309",
      features: [
        {
          title: "Display Properties & Wallpaper Selector",
          icon: "assets/icons/xp/folder-picture.png",
          location: "Control Panel / Desktop Right-Click",
          description: "Interactive monitor preview allowing selection from 7 Windows XP-exclusive wallpapers (AndrewXP Bliss, Azure Lock Screen, Windows XP Welcome, and Luna Landscapes 1–4) persisted cleanly via luna.wallpaper.",
          actions: [
            { label: "Open Display Properties", primary: true, onClick: () => desk.openWindow("display") }
          ]
        },
        {
          title: "Windows XP Luna Visual Theme",
          icon: "assets/icons/xp/folder-font.png",
          location: "Display Properties -> Luna Theme",
          description: "Classic Windows XP Luna Blue titlebars, Tahoma typography, beveled buttons, green Start pill, and royal-blue Task Pane styling maintained separately from Monterey.",
          actions: [
            {
              label: "View Luna Theme Tab",
              onClick: () => {
                desk.openWindow("display");
                document.querySelector('#display-props-window [data-dp-tab="appearance"]')?.click();
              }
            }
          ]
        },
        {
          title: "Web Audio XP Sound Feedback",
          icon: "assets/icons/xp/folder-audio.png",
          location: "Tray Volume / Control Panel",
          description: "Synthesized XP window open, close, click, balloon tip chimes, and shutdown audio controls. Toggle XP sounds anytime or adjust volume from the system tray.",
          getActions: () => {
            const soundOn = globalScope.lunaSounds ? globalScope.lunaSounds.isEnabled() : true;
            return [
              {
                label: soundOn ? "Mute XP Sounds" : "Enable XP Sounds",
                onClick: () => {
                  if (globalScope.lunaSounds) {
                    globalScope.lunaSounds.setEnabled(!globalScope.lunaSounds.isEnabled());
                    globalScope.lunaSounds.play("click");
                    render();
                  }
                }
              }
            ];
          }
        },
        {
          title: "Desktop Icon Organization",
          icon: "assets/icons/xp/my-computer.png",
          location: "Desktop Context Menu",
          description: "Sort all icons inside the wrapping XP column alphabetically or refresh the desktop icon surface.",
          actions: [
            { label: "Arrange Icons By Name", onClick: () => desk.arrangeDesktopIcons?.() }
          ]
        }
      ]
    },
    {
      id: "games-entertainment",
      title: "Games & Entertainment",
      icon: "assets/icons/xp/folder-game.png",
      shortDesc: "Command Prompt knock-knock mini-games & easter eggs, Click To Grow Flower, and game development blog notes.",
      intro: "Enjoy interactive mini-games, creative WebGL experiments, and retro terminal easter eggs available in AndrewXP.",
      accent: "#388e3c",
      features: [
        {
          title: "Command Prompt Mini-Games & Easter Eggs",
          icon: "assets/icons/xp/command-prompt.png",
          location: "C:\\WINDOWS\\system32\\cmd.exe",
          description: "Run `game` or `knock` inside Command Prompt to play interactive knock-knock routines, or try `joke`, `flirt`, `matrix`, and `rickroll` commands.",
          actions: [
            { label: "Launch Command Prompt", primary: true, onClick: () => desk.openWindow("cmd") }
          ]
        },
        {
          title: "Click To Grow Flower",
          icon: "../../assets/icons/fos-shared-flower.png",
          location: "Desktop / Start Menu / C:\\Projects",
          description: "Interactive Three.js & GLSL WebGL botanical experiment embedded directly inside a classic Microsoft Internet Explorer-framed XP window.",
          actions: [
            { label: "Open Click To Grow", onClick: () => desk.openWindow("flower") }
          ]
        },
        {
          title: "Projects Folder & Mini-Game Write-Ups",
          icon: "assets/icons/xp/folder-program.png",
          location: "C:\\Projects / AndrewXP Blog",
          description: "Browse project shortcuts in C:\\Projects or open AndrewXP Blog to read \"Playing with JS mini-games\" about how the terminal games came together.",
          actions: [
            { label: "Browse C:\\Projects", onClick: () => globalScope.lunaExplorer?.open?.("C:\\Projects") },
            { label: "Open AndrewXP Blog", onClick: () => desk.openWindow("blog") }
          ]
        }
      ]
    }
  ];

  // State & navigation history inside the single Help & Support window
  let activeCategoryId = null; // null = Welcome page
  const historyStack = [null];
  let historyIdx = 0;

  function getCategory(id) {
    return HELP_CATEGORIES.find(c => c.id === id) || null;
  }

  function updateToolbarState() {
    if (backBtn) backBtn.disabled = historyIdx <= 0;
    if (fwdBtn) fwdBtn.disabled = historyIdx >= historyStack.length - 1;
    if (homeBtn) homeBtn.classList.toggle("is-current", activeCategoryId === null);
    if (statusEl) {
      const cat = activeCategoryId ? getCategory(activeCategoryId) : null;
      statusEl.textContent = cat
        ? `Windows XP Help & Support · ${cat.title}`
        : "Windows XP Help & Support · Welcome Page";
    }
  }

  function renderLeftNav() {
    navListEl.innerHTML = "";
    HELP_CATEGORIES.forEach(cat => {
      const btn = document.createElement("button");
      btn.type = "button";
      const isSelected = activeCategoryId === cat.id;
      btn.className = "luna-help-nav-item" + (isSelected ? " is-active" : "");
      btn.dataset.helpCat = cat.id;
      if (isSelected) btn.setAttribute("aria-current", "page");

      const icon = document.createElement("img");
      icon.src = cat.icon;
      icon.alt = "";

      const text = document.createElement("span");
      text.textContent = cat.title;

      btn.append(icon, text);
      btn.addEventListener("click", () => {
        globalScope.lunaSounds?.play?.("click");
        navigateToCategory(cat.id, true);
      });
      navListEl.appendChild(btn);
    });
  }

  function renderWelcomeView() {
    mainEl.innerHTML = "";

    // Classic XP Blue-and-Green Header Banner
    const banner = document.createElement("div");
    banner.className = "luna-help-banner";

    const emblem = document.createElement("img");
    emblem.src = "assets/icons/xp/help-support.svg";
    emblem.alt = "";
    emblem.className = "luna-help-banner-icon";

    const bannerCopy = document.createElement("div");
    bannerCopy.className = "luna-help-banner-copy";
    const h1 = document.createElement("h1");
    h1.textContent = "Windows XP Help & Support";
    const p = document.createElement("p");
    p.textContent = "Welcome to AndrewXP Help and Support Center. Discover all programs, files, system tools, and customization features included in Luna, this Windows XP-inspired environment.";
    bannerCopy.append(h1, p);
    banner.append(emblem, bannerCopy);

    const columns = document.createElement("div");
    columns.className = "luna-help-welcome-cols";

    // Left column: Pick a Help topic (6 categories)
    const leftCol = document.createElement("section");
    leftCol.className = "luna-help-welcome-topics";
    const leftHeading = document.createElement("h2");
    leftHeading.className = "luna-help-sec-heading";
    leftHeading.textContent = "Pick a Help topic";
    leftCol.appendChild(leftHeading);

    const grid = document.createElement("div");
    grid.className = "luna-help-topic-grid";

    HELP_CATEGORIES.forEach(cat => {
      const card = document.createElement("button");
      card.type = "button";
      card.className = "luna-help-topic-card";
      card.dataset.helpTopic = cat.id;

      const iconBox = document.createElement("div");
      iconBox.className = "luna-help-topic-icon";
      const img = document.createElement("img");
      img.src = cat.icon;
      img.alt = "";
      iconBox.appendChild(img);

      const copy = document.createElement("div");
      copy.className = "luna-help-topic-copy";
      const title = document.createElement("strong");
      title.textContent = cat.title;
      const desc = document.createElement("span");
      desc.textContent = cat.shortDesc;
      const goHint = document.createElement("em");
      goHint.textContent = `${cat.features.length} items · Open topic ›`;
      copy.append(title, desc, goHint);

      card.append(iconBox, copy);
      card.addEventListener("click", () => {
        globalScope.lunaSounds?.play?.("click");
        navigateToCategory(cat.id, true);
      });
      grid.appendChild(card);
    });
    leftCol.appendChild(grid);

    // Right column: Quick Tasks & Did you know?
    const rightCol = document.createElement("aside");
    rightCol.className = "luna-help-welcome-aside";

    const taskPanel = document.createElement("div");
    taskPanel.className = "luna-help-aside-box";
    const taskHead = document.createElement("div");
    taskHead.className = "luna-help-aside-head";
    taskHead.textContent = "Pick a task";
    const taskBody = document.createElement("div");
    taskBody.className = "luna-help-aside-list";

    const quickTasks = [
      { label: "Explore Local Disk (C:) & (D:)", run: () => desk.openWindow("computer") },
      { label: "Open Control Panel", run: () => desk.openWindow("control-panel") },
      { label: "Change Desktop Wallpaper", run: () => desk.openWindow("display") },
      { label: "Open AndrewXP About Me", run: () => desk.openWindow("about") },
      { label: "Launch Command Prompt", run: () => desk.openWindow("cmd") },
      { label: "Inspect Deleted Items (Recycle Bin)", run: () => desk.openWindow("recycle") }
    ];
    quickTasks.forEach(qt => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "luna-help-task-link";
      btn.textContent = qt.label;
      btn.addEventListener("click", () => {
        globalScope.lunaSounds?.play?.("click");
        qt.run();
      });
      taskBody.appendChild(btn);
    });
    taskPanel.append(taskHead, taskBody);

    const tipBox = document.createElement("div");
    tipBox.className = "luna-help-didyouknow";
    const tipTitle = document.createElement("strong");
    tipTitle.textContent = "Did you know?";
    const tipText = document.createElement("p");
    tipText.textContent = "Local Disk (D:) in My Computer connects directly to @Fateless-Shadow public repositories on GitHub, while Local Disk (C:) lets you delete and restore files using the Recycle Bin.";
    tipBox.append(tipTitle, tipText);

    rightCol.append(taskPanel, tipBox);
    columns.append(leftCol, rightCol);
    mainEl.append(banner, columns);
  }

  function renderCategoryView(cat) {
    mainEl.innerHTML = "";

    const header = document.createElement("div");
    header.className = "luna-help-cat-header";

    const left = document.createElement("div");
    left.className = "luna-help-cat-title-wrap";
    const img = document.createElement("img");
    img.src = cat.icon;
    img.alt = "";
    img.className = "luna-help-cat-icon";

    const text = document.createElement("div");
    const h1 = document.createElement("h1");
    h1.id = "luna-help-cat-heading";
    h1.textContent = cat.title;
    const intro = document.createElement("p");
    intro.textContent = cat.intro;
    text.append(h1, intro);
    left.append(img, text);

    const backWelcomeBtn = document.createElement("button");
    backWelcomeBtn.type = "button";
    backWelcomeBtn.id = "luna-help-back-welcome";
    backWelcomeBtn.className = "luna-xp-btn";
    backWelcomeBtn.textContent = "← Back to Welcome";
    backWelcomeBtn.addEventListener("click", () => {
      globalScope.lunaSounds?.play?.("click");
      navigateToCategory(null, true);
    });

    header.append(left, backWelcomeBtn);

    const list = document.createElement("div");
    list.className = "luna-help-feature-list";

    cat.features.forEach(feat => {
      const box = document.createElement("section");
      box.className = "luna-help-feature-box";

      const head = document.createElement("div");
      head.className = "luna-help-feature-head";

      const titleGroup = document.createElement("div");
      titleGroup.className = "luna-help-feature-title-group";
      const fIcon = document.createElement("img");
      fIcon.src = feat.icon || cat.icon;
      fIcon.alt = "";
      const title = document.createElement("h2");
      title.textContent = feat.title;
      titleGroup.append(fIcon, title);

      const loc = document.createElement("span");
      loc.className = "luna-help-feature-loc";
      loc.textContent = feat.location;

      head.append(titleGroup, loc);

      const body = document.createElement("div");
      body.className = "luna-help-feature-body";
      const desc = document.createElement("p");
      desc.textContent = feat.description;
      body.appendChild(desc);

      const actions = typeof feat.getActions === "function"
        ? feat.getActions()
        : (Array.isArray(feat.actions) ? feat.actions : []);

      if (actions.length > 0) {
        const actRow = document.createElement("div");
        actRow.className = "luna-help-feature-actions";
        actions.forEach(act => {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = act.primary ? "luna-xp-btn is-default" : "luna-xp-btn";
          btn.textContent = act.label;
          btn.addEventListener("click", (ev) => {
            globalScope.lunaSounds?.play?.("click");
            act.onClick?.(ev);
          });
          actRow.appendChild(btn);
        });
        body.appendChild(actRow);
      }

      box.append(head, body);
      list.appendChild(box);
    });

    mainEl.append(header, list);
  }

  function render() {
    renderLeftNav();
    const cat = activeCategoryId ? getCategory(activeCategoryId) : null;
    if (cat) {
      renderCategoryView(cat);
    } else {
      renderWelcomeView();
    }
    updateToolbarState();
    mainEl.scrollTop = 0;
  }

  function navigateToCategory(categoryId, pushHistory = true) {
    const normalized = categoryId && getCategory(categoryId) ? categoryId : null;
    if (normalized === activeCategoryId) {
      render();
      return;
    }
    activeCategoryId = normalized;
    if (pushHistory) {
      historyStack.splice(historyIdx + 1);
      historyStack.push(normalized);
      historyIdx = historyStack.length - 1;
    }
    render();
  }

  backBtn?.addEventListener("click", () => {
    if (historyIdx <= 0) return;
    historyIdx -= 1;
    activeCategoryId = historyStack[historyIdx];
    globalScope.lunaSounds?.play?.("click");
    render();
  });

  fwdBtn?.addEventListener("click", () => {
    if (historyIdx >= historyStack.length - 1) return;
    historyIdx += 1;
    activeCategoryId = historyStack[historyIdx];
    globalScope.lunaSounds?.play?.("click");
    render();
  });

  homeBtn?.addEventListener("click", () => {
    globalScope.lunaSounds?.play?.("click");
    navigateToCategory(null, true);
  });

  document.getElementById("luna-help-q-welcome")?.addEventListener("click", () => {
    globalScope.lunaSounds?.play?.("click");
    navigateToCategory(null, true);
  });
  document.getElementById("luna-help-q-computer")?.addEventListener("click", () => desk.openWindow("computer"));
  document.getElementById("luna-help-q-cp")?.addEventListener("click", () => desk.openWindow("control-panel"));
  document.getElementById("luna-help-q-cmd")?.addEventListener("click", () => desk.openWindow("cmd"));

  desk.registerWindow({
    id: "help",
    winEl,
    taskBtn: document.getElementById("task-help"),
    minBtn: document.getElementById("help-minimize"),
    maxBtn: document.getElementById("help-maximize"),
    closeBtn: document.getElementById("help-close"),
    defaultLeft: 140,
    defaultTop: 48,
    onOpen: () => {
      if (!winEl.classList.contains("window-maximized") && window.innerWidth <= 720) {
        const w = winEl.offsetWidth || Math.min(860, window.innerWidth - 16);
        const curLeft = parseFloat(winEl.style.left || "0");
        if (!winEl.style.left || curLeft + w > window.innerWidth - 4) {
          winEl.style.left = `${Math.max(8, Math.round((window.innerWidth - w) / 2))}px`;
        }
        const curTop = parseFloat(winEl.style.top || "0");
        if (!winEl.style.top || curTop > 36) {
          winEl.style.top = "10px";
        }
      }
      render();
    }
  });

  render();

  globalScope.lunaHelp = Object.freeze({
    open: (categoryId = null) => {
      if (categoryId) navigateToCategory(categoryId, true);
      else navigateToCategory(null, activeCategoryId !== null);
      return desk.openWindow("help");
    },
    showCategory: (id) => navigateToCategory(id, true),
    showWelcome: () => navigateToCategory(null, true),
    getActiveCategory: () => activeCategoryId,
    getCategories: () => HELP_CATEGORIES.map(c => ({ id: c.id, title: c.title, featureCount: c.features.length }))
  });
})(window);
