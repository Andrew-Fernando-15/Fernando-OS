// =============================
// LUNA (WINDOWS XP) — DESKTOP SHELL & CENTRAL WINDOW MANAGER
// Handles desktop icons, Start Menu, All Programs, context menu, taskbar,
// pointer/RAF drag & 8-way resize, focus/maximize, tray, power dialog, About, Blog, Apps, and CMD.
// Strictly isolated to environments/fos-env-luna/ (self-contained environment).
// =============================

(function initLunaDesktop(globalScope) {
  const WALLPAPER_KEY = "luna.wallpaper";
  const TASKBAR_HEIGHT = 32;

  const desktopEl = document.getElementById("desktop");
  const iconColEl = document.getElementById("luna-icon-column");
  const startButton = document.getElementById("start-button");
  const startMenu = document.getElementById("start-menu");
  const allProgramsBtn = document.getElementById("start-all-programs");
  const allProgramsMenu = document.getElementById("start-all-programs-menu");
  const ctxMenuEl = document.getElementById("luna-context-menu");

  const trayDate = document.getElementById("luna-tray-date");
  const trayTime = document.getElementById("luna-tray-time");
  const traySoundBtn = document.getElementById("luna-tray-sound");
  const trayInfoBtn = document.getElementById("luna-tray-info");
  const trayBalloonEl = document.getElementById("luna-tray-balloon");
  const trayBalloonClose = document.getElementById("luna-balloon-close");

  const powerOverlay = document.getElementById("power-overlay");
  const powerDialog = document.getElementById("power-dialog");
  const shutdownScreen = document.getElementById("luna-shutdown-screen");
  const shutdownMsgEl = document.getElementById("luna-shutdown-message");
  const popupCancel = document.getElementById("popup-cancel");
  const popupShutdown = document.getElementById("popup-shutdown");
  const popupRestart = document.getElementById("popup-restart");
  const popupLogoff = document.getElementById("popup-logoff");

  let topZ = 60;
  let focusedWindowId = null;
  const registry = new Map();

  function playSound(kind) {
    globalScope.lunaSounds?.play?.(kind);
  }

  function clamp(v, min, max) {
    return v < min ? min : (v > max ? max : v);
  }

  function getWorkBounds() {
    const vw = document.documentElement.clientWidth || globalScope.innerWidth || 1280;
    const vh = document.documentElement.clientHeight || globalScope.innerHeight || 800;
    return { vw, vh, usableH: Math.max(240, vh - TASKBAR_HEIGHT) };
  }

  function syncActiveStyles() {
    let highestEntry = null;
    let highestZ = -1;

    registry.forEach(entry => {
      const w = entry.winEl;
      if (!w || w.classList.contains("hidden")) {
        entry.taskBtn?.classList.remove("is-active");
        w?.classList.remove("window-active", "window-inactive");
        return;
      }
      const z = parseInt(w.style.zIndex || "50", 10);
      if (z >= highestZ) {
        highestZ = z;
        highestEntry = entry;
      }
    });

    focusedWindowId = highestEntry ? highestEntry.id : null;

    registry.forEach(entry => {
      const w = entry.winEl;
      if (!w || w.classList.contains("hidden")) return;
      const isFocused = entry.id === focusedWindowId;
      w.classList.toggle("window-active", isFocused);
      w.classList.toggle("window-inactive", !isFocused);
      entry.taskBtn?.classList.toggle("is-active", isFocused);
    });
  }

  function focusWindow(winOrId) {
    const id = typeof winOrId === "string" ? winOrId : winOrId?.id;
    const entry = registry.get(id);
    if (!entry || !entry.winEl) return;
    if (focusedWindowId === id && entry.winEl.classList.contains("window-active")) return;
    topZ += 1;
    if (topZ >= 9800) topZ = 60;
    entry.winEl.style.zIndex = String(topZ);
    syncActiveStyles();
  }

  function clampWindowBounds(winEl) {
    if (!winEl || winEl.classList.contains("hidden")) return;
    const { vw, usableH } = getWorkBounds();
    if (winEl.classList.contains("window-maximized")) {
      winEl.style.left = "0px";
      winEl.style.top = "0px";
      winEl.style.width = `${vw}px`;
      winEl.style.height = `${usableH}px`;
      return;
    }
    const w = winEl.offsetWidth || 360;
    const h = winEl.offsetHeight || 240;
    const curLeft = parseInt(winEl.style.left || String(winEl.offsetLeft || 110), 10);
    const curTop = parseInt(winEl.style.top || String(winEl.offsetTop || 52), 10);
    winEl.style.left = `${clamp(curLeft, -(w - 90), Math.max(0, vw - 90))}px`;
    winEl.style.top = `${clamp(curTop, 0, Math.max(0, usableH - Math.min(h, 40)))}px`;
  }

  function openWindow(id, { silent = false } = {}) {
    const entry = registry.get(id);
    if (!entry || !entry.winEl) return false;
    const wasHidden = entry.winEl.classList.contains("hidden");
    entry.winEl.classList.remove("hidden");
    entry.taskBtn?.classList.remove("hidden");

    if (!entry.hasPositionedOnce) {
      entry.hasPositionedOnce = true;
      const offset = (Array.from(registry.values()).filter(e => e.winEl && !e.winEl.classList.contains("hidden")).length - 1) * 18;
      if (!entry.winEl.style.left && entry.defaultLeft !== undefined) {
        entry.winEl.style.left = `${entry.defaultLeft + (offset % 90)}px`;
      }
      if (!entry.winEl.style.top && entry.defaultTop !== undefined) {
        entry.winEl.style.top = `${entry.defaultTop + (offset % 72)}px`;
      }
    }

    clampWindowBounds(entry.winEl);
    focusWindow(id);
    if (typeof entry.onOpen === "function") entry.onOpen();
    if (wasHidden && !silent) playSound("open");
    return true;
  }

  function minimizeWindow(id) {
    const entry = registry.get(id);
    if (!entry || !entry.winEl) return false;
    entry.winEl.classList.add("hidden");
    playSound("click");
    syncActiveStyles();
    return true;
  }

  function closeWindow(id, { force = false } = {}) {
    const entry = registry.get(id);
    if (!entry || !entry.winEl) return false;
    if (!force && typeof entry.onBeforeClose === "function" && entry.onBeforeClose() === false) {
      return false;
    }
    entry.winEl.classList.add("hidden");
    entry.taskBtn?.classList.add("hidden");
    entry.taskBtn?.classList.remove("is-active");
    if (typeof entry.onClose === "function") entry.onClose();
    playSound("close");
    syncActiveStyles();
    return true;
  }

  function toggleMaximizeWindow(id) {
    const entry = registry.get(id);
    if (!entry || !entry.winEl || !entry.maximizable) return false;
    const win = entry.winEl;
    const { vw, usableH } = getWorkBounds();

    if (!entry.maximized) {
      const r = win.getBoundingClientRect();
      entry.storedRect = { left: r.left, top: r.top, width: r.width, height: r.height };
      win.style.left = "0px";
      win.style.top = "0px";
      win.style.width = `${vw}px`;
      win.style.height = `${usableH}px`;
      win.classList.add("window-maximized");
      entry.maximized = true;
      if (entry.maxBtn) entry.maxBtn.textContent = "❐";
    } else if (entry.storedRect) {
      win.style.left = `${entry.storedRect.left}px`;
      win.style.top = `${entry.storedRect.top}px`;
      win.style.width = `${entry.storedRect.width}px`;
      win.style.height = `${entry.storedRect.height}px`;
      win.classList.remove("window-maximized");
      entry.maximized = false;
      if (entry.maxBtn) entry.maxBtn.textContent = "□";
      clampWindowBounds(win);
    }
    focusWindow(id);
    playSound("click");
    return true;
  }

  const MIN_WINDOW_WIDTH = 280;
  const MIN_WINDOW_HEIGHT = 190;
  const RESIZE_DIRECTIONS = ["n", "s", "e", "w", "ne", "nw", "se", "sw"];

  function attachResizeHandles(winEl, entry) {
    if (!winEl || winEl.dataset.resizable !== "true") return;
    RESIZE_DIRECTIONS.forEach(dir => {
      const handle = document.createElement("div");
      handle.className = `luna-resize-handle luna-resize-${dir}`;
      handle.dataset.resizeDir = dir;
      winEl.appendChild(handle);

      handle.addEventListener("pointerdown", (ev) => {
        if (ev.button !== 0 || entry.maximized) return;
        ev.preventDefault();
        ev.stopPropagation();
        focusWindow(entry.id);

        const pointerId = ev.pointerId;
        const startX = ev.clientX;
        const startY = ev.clientY;
        const rect = winEl.getBoundingClientRect();
        const startRight = rect.right;
        const startBottom = rect.bottom;
        const { vw, usableH } = getWorkBounds();
        let lastX = startX;
        let lastY = startY;
        let rafId = null;

        try { handle.setPointerCapture?.(pointerId); } catch (_) {}
        desktopEl?.classList.add("is-window-interacting");
        winEl.classList.add("is-window-interacting");
        document.body.style.userSelect = "none";

        const applyResizeFrame = () => {
          rafId = null;
          const dx = lastX - startX;
          const dy = lastY - startY;

          if (dir.includes("e")) {
            const maxW = Math.max(MIN_WINDOW_WIDTH, vw - rect.left);
            const nextW = clamp(rect.width + dx, MIN_WINDOW_WIDTH, maxW);
            winEl.style.width = `${Math.round(nextW)}px`;
          }
          if (dir.includes("w")) {
            const maxLeft = Math.max(0, startRight - MIN_WINDOW_WIDTH);
            const nextLeft = clamp(rect.left + dx, 0, maxLeft);
            winEl.style.left = `${Math.round(nextLeft)}px`;
            winEl.style.width = `${Math.round(startRight - nextLeft)}px`;
          }
          if (dir.includes("s")) {
            const maxH = Math.max(MIN_WINDOW_HEIGHT, usableH - rect.top);
            const nextH = clamp(rect.height + dy, MIN_WINDOW_HEIGHT, maxH);
            winEl.style.height = `${Math.round(nextH)}px`;
          }
          if (dir.includes("n")) {
            const maxTop = Math.max(0, startBottom - MIN_WINDOW_HEIGHT);
            const nextTop = clamp(rect.top + dy, 0, maxTop);
            winEl.style.top = `${Math.round(nextTop)}px`;
            winEl.style.height = `${Math.round(startBottom - nextTop)}px`;
          }
        };

        const onMove = (mEv) => {
          if (mEv.pointerId !== undefined && pointerId !== undefined && mEv.pointerId !== pointerId) return;
          lastX = mEv.clientX;
          lastY = mEv.clientY;
          if (rafId === null) {
            rafId = globalScope.requestAnimationFrame(applyResizeFrame);
          }
        };

        const cleanup = (uEv) => {
          if (uEv?.pointerId !== undefined && pointerId !== undefined && uEv.pointerId !== pointerId) return;
          if (rafId !== null) {
            globalScope.cancelAnimationFrame(rafId);
            rafId = null;
          }
          applyResizeFrame();
          globalScope.removeEventListener("pointermove", onMove);
          globalScope.removeEventListener("pointerup", cleanup);
          globalScope.removeEventListener("pointercancel", cleanup);
          try { handle.releasePointerCapture?.(pointerId); } catch (_) {}
          desktopEl?.classList.remove("is-window-interacting");
          winEl.classList.remove("is-window-interacting");
          document.body.style.userSelect = "";
        };

        globalScope.addEventListener("pointermove", onMove, { passive: true });
        globalScope.addEventListener("pointerup", cleanup);
        globalScope.addEventListener("pointercancel", cleanup);
        handle.addEventListener("lostpointercapture", cleanup);
      });
    });
  }

  function registerWindow({
    id,
    winEl,
    taskBtn = null,
    minBtn = null,
    maxBtn = null,
    closeBtn = null,
    defaultLeft,
    defaultTop,
    onOpen = null,
    onClose = null,
    onBeforeClose = null
  }) {
    if (!id || !winEl) return null;
    const entry = {
      id,
      winEl,
      taskBtn,
      minBtn,
      maxBtn,
      closeBtn,
      maximizable: Boolean(maxBtn),
      maximized: false,
      storedRect: null,
      hasPositionedOnce: false,
      defaultLeft,
      defaultTop,
      onOpen,
      onClose,
      onBeforeClose
    };
    registry.set(id, entry);

    const titlebar = winEl.querySelector(".window-titlebar");
    winEl.addEventListener("pointerdown", () => focusWindow(id));

    if (titlebar) {
      titlebar.addEventListener("pointerdown", (ev) => {
        if ((ev.pointerType === "mouse" && ev.button !== 0) || ev.target.closest(".window-controls, button, a, input, select, textarea")) return;
        focusWindow(id);
        if (entry.maximized) return;
        ev.preventDefault();

        const pointerId = ev.pointerId;
        const rect = winEl.getBoundingClientRect();
        const { vw, usableH } = getWorkBounds();
        const parsedLeft = parseFloat(winEl.style.left);
        const parsedTop = parseFloat(winEl.style.top);
        const baseLeft = Number.isFinite(parsedLeft) ? parsedLeft : rect.left;
        const baseTop = Number.isFinite(parsedTop) ? parsedTop : rect.top;
        const minLeft = -(rect.width - 90);
        const maxLeft = Math.max(0, vw - 90);
        const minTop = 0;
        const maxTop = Math.max(0, usableH - 30);

        const startX = ev.clientX;
        const startY = ev.clientY;
        let lastX = startX;
        let lastY = startY;
        let rafId = null;
        let finished = false;

        try { titlebar.setPointerCapture?.(pointerId); } catch (_) {}
        desktopEl?.classList.add("is-window-interacting");
        winEl.classList.add("is-window-interacting");
        document.body.style.userSelect = "none";

        const computeClampedTarget = () => ({
          left: clamp(baseLeft + (lastX - startX), minLeft, maxLeft),
          top: clamp(baseTop + (lastY - startY), minTop, maxTop)
        });

        const applyDragFrame = () => {
          rafId = null;
          if (finished) return;
          const next = computeClampedTarget();
          const tx = next.left - baseLeft;
          const ty = next.top - baseTop;
          winEl.style.transform = `translate3d(${tx}px, ${ty}px, 0)`;
        };

        const onMove = (mEv) => {
          if (mEv.pointerId !== undefined && pointerId !== undefined && mEv.pointerId !== pointerId) return;
          lastX = mEv.clientX;
          lastY = mEv.clientY;
          if (rafId === null) {
            rafId = globalScope.requestAnimationFrame(applyDragFrame);
          }
        };

        const cleanup = (uEv) => {
          if (finished) return;
          if (uEv?.pointerId !== undefined && pointerId !== undefined && uEv.pointerId !== pointerId) return;
          finished = true;
          if (rafId !== null) {
            globalScope.cancelAnimationFrame(rafId);
            rafId = null;
          }
          const finalPos = computeClampedTarget();
          winEl.style.transform = "";
          winEl.style.left = `${Math.round(finalPos.left)}px`;
          winEl.style.top = `${Math.round(finalPos.top)}px`;
          globalScope.removeEventListener("pointermove", onMove);
          globalScope.removeEventListener("pointerup", cleanup);
          globalScope.removeEventListener("pointercancel", cleanup);
          titlebar.removeEventListener("lostpointercapture", cleanup);
          try { titlebar.releasePointerCapture?.(pointerId); } catch (_) {}
          desktopEl?.classList.remove("is-window-interacting");
          winEl.classList.remove("is-window-interacting");
          document.body.style.userSelect = "";
        };

        globalScope.addEventListener("pointermove", onMove, { passive: true });
        globalScope.addEventListener("pointerup", cleanup);
        globalScope.addEventListener("pointercancel", cleanup);
        titlebar.addEventListener("lostpointercapture", cleanup);
      });

      if (entry.maximizable) {
        titlebar.addEventListener("dblclick", (ev) => {
          if (ev.target.closest(".window-controls, button, a")) return;
          toggleMaximizeWindow(id);
        });
      }
    }

    minBtn?.addEventListener("click", (e) => { e.stopPropagation(); minimizeWindow(id); });
    maxBtn?.addEventListener("click", (e) => { e.stopPropagation(); toggleMaximizeWindow(id); });
    closeBtn?.addEventListener("click", (e) => { e.stopPropagation(); closeWindow(id); });

    taskBtn?.addEventListener("click", () => {
      const hidden = winEl.classList.contains("hidden");
      if (hidden) {
        openWindow(id);
      } else if (focusedWindowId === id) {
        minimizeWindow(id);
      } else {
        focusWindow(id);
      }
    });

    attachResizeHandles(winEl, entry);
    return entry;
  }

  globalScope.addEventListener("resize", () => {
    registry.forEach(entry => clampWindowBounds(entry.winEl));
  });

  // -----------------------------
  // WALLPAPER PERSISTENCE (LUNA ONLY)
  // -----------------------------
  const LUNA_WALLPAPERS = (globalScope.fosLunaConfig && Array.isArray(globalScope.fosLunaConfig.wallpapers))
    ? globalScope.fosLunaConfig.wallpapers
    : [
      { id: "bliss-andrew", label: "AndrewXP Bliss (Default)", url: "assets/wallpapers/Home_screen.png" }
    ];
  let currentWallpaper = LUNA_WALLPAPERS[0].url;

  function applyWallpaper(url, persist = true) {
    const valid = LUNA_WALLPAPERS.some(w => w.url === url) ? url : LUNA_WALLPAPERS[0].url;
    currentWallpaper = valid;
    if (desktopEl) desktopEl.style.backgroundImage = `url("${valid}")`;
    if (persist) {
      try { localStorage.setItem(WALLPAPER_KEY, valid); } catch (_) {}
    }
    return currentWallpaper;
  }

  try {
    const savedWp = localStorage.getItem(WALLPAPER_KEY);
    if (savedWp) applyWallpaper(savedWp, false);
  } catch (_) {}

  // -----------------------------
  // REGISTER CORE WINDOWS & EMBEDDED LUNA APPS
  // -----------------------------
  registerWindow({
    id: "about",
    winEl: document.getElementById("about-window"),
    taskBtn: document.getElementById("task-about"),
    minBtn: document.getElementById("about-minimize"),
    maxBtn: document.getElementById("about-maximize"),
    closeBtn: document.getElementById("about-close"),
    defaultLeft: 160,
    defaultTop: 56
  });

  registerWindow({
    id: "blog",
    winEl: document.getElementById("blog-window"),
    taskBtn: document.getElementById("task-blog"),
    minBtn: document.getElementById("blog-minimize"),
    maxBtn: document.getElementById("blog-maximize"),
    closeBtn: document.getElementById("blog-close"),
    defaultLeft: 190,
    defaultTop: 76
  });

  registerWindow({
    id: "contact",
    winEl: document.getElementById("contact-confirm-window"),
    taskBtn: document.getElementById("task-contact"),
    minBtn: document.getElementById("contact-confirm-minimize"),
    maxBtn: document.getElementById("contact-confirm-maximize"),
    closeBtn: document.getElementById("contact-confirm-close"),
    defaultLeft: 210,
    defaultTop: 110
  });

  function setupEmbeddedAppWindow({ id, winId, taskId, minId, maxId, closeId, frameId, reloadId, fallbackId, statusId, url, label, defaultLeft, defaultTop }) {
    const winEl = document.getElementById(winId);
    const frameEl = document.getElementById(frameId);
    const reloadBtn = document.getElementById(reloadId);
    const fallbackEl = document.getElementById(fallbackId);
    const statusEl = document.getElementById(statusId);
    let hasLoadedOnce = false;

    function loadAppFrame(forceReload = false) {
      if (!frameEl) return;
      if (typeof navigator !== "undefined" && navigator.onLine === false) {
        fallbackEl?.classList.remove("hidden");
        if (statusEl) statusEl.textContent = `Offline · Unable to load ${label}`;
        return;
      }
      fallbackEl?.classList.add("hidden");
      if (!hasLoadedOnce || forceReload) {
        hasLoadedOnce = true;
        if (statusEl) statusEl.textContent = `Loading ${label}...`;
        frameEl.src = url;
      }
    }

    frameEl?.addEventListener("load", () => {
      if (frameEl.src && frameEl.src !== "about:blank") {
        if (statusEl) statusEl.textContent = `Ready · ${label} inside AndrewXP`;
      }
    });

    reloadBtn?.addEventListener("click", () => {
      playSound("click");
      loadAppFrame(true);
    });

    registerWindow({
      id,
      winEl,
      taskBtn: document.getElementById(taskId),
      minBtn: document.getElementById(minId),
      maxBtn: document.getElementById(maxId),
      closeBtn: document.getElementById(closeId),
      defaultLeft,
      defaultTop,
      onOpen: () => loadAppFrame(false)
    });
  }

  setupEmbeddedAppWindow({
    id: "portfolio",
    winId: "portfolio-window",
    taskId: "task-portfolio",
    minId: "portfolio-minimize",
    maxId: "portfolio-maximize",
    closeId: "portfolio-close",
    frameId: "portfolio-frame",
    reloadId: "portfolio-reload",
    fallbackId: "portfolio-fallback",
    statusId: "portfolio-status",
    url: "https://andrew-fernando-15.github.io/portfolio-practice/index.html",
    label: "Portfolio1",
    defaultLeft: 145,
    defaultTop: 48
  });

  setupEmbeddedAppWindow({
    id: "flower",
    winId: "flower-window",
    taskId: "task-flower",
    minId: "flower-minimize",
    maxId: "flower-maximize",
    closeId: "flower-close",
    frameId: "flower-frame",
    reloadId: "flower-reload",
    fallbackId: "flower-fallback",
    statusId: "flower-status",
    url: "https://andrew-fernando-15.github.io/Click-to-grow-flower/index.html",
    label: "Click To Grow Flower",
    defaultLeft: 180,
    defaultTop: 64
  });

  function setupLinkConfirm({ id, winId, taskId, minId, closeId, cancelId, yesId, url }) {
    const winEl = document.getElementById(winId);
    registerWindow({
      id,
      winEl,
      taskBtn: document.getElementById(taskId),
      minBtn: document.getElementById(minId),
      closeBtn: document.getElementById(closeId),
      defaultLeft: 220,
      defaultTop: 120
    });
    document.getElementById(cancelId)?.addEventListener("click", () => closeWindow(id));
    document.getElementById(yesId)?.addEventListener("click", () => {
      globalScope.open(url, "_blank", "noopener,noreferrer");
      closeWindow(id);
    });
  }

  setupLinkConfirm({
    id: "instagram", winId: "instagram-confirm-window", taskId: "task-instagram", minId: "instagram-confirm-minimize",
    closeId: "instagram-confirm-close", cancelId: "instagram-confirm-cancel", yesId: "instagram-confirm-yes",
    url: "https://instagram.com/andrew__263739"
  });

  // -----------------------------
  // CLASSIC WINDOWS XP PAINT (SHARED CORE ENGINE)
  // -----------------------------
  const lunaPaintWin = document.getElementById("paint-window");
  const lunaPaintHost = document.getElementById("luna-paint-host");
  const lunaPaintCtrl = (lunaPaintWin && lunaPaintHost && globalScope.fosCorePaintUI)
    ? globalScope.fosCorePaintUI.mount({
      containerEl: lunaPaintHost,
      windowEl: lunaPaintWin,
      appTitle: "Paint",
      onRequestClose: () => closeWindow("paint", { force: true })
    })
    : null;

  registerWindow({
    id: "paint",
    winEl: lunaPaintWin,
    taskBtn: document.getElementById("task-paint"),
    minBtn: document.getElementById("paint-minimize"),
    maxBtn: document.getElementById("paint-maximize"),
    closeBtn: document.getElementById("paint-close"),
    defaultLeft: 130,
    defaultTop: 36,
    onOpen: () => lunaPaintCtrl?.syncUI?.(),
    onBeforeClose: () => {
      const st = lunaPaintCtrl?.getEngine?.()?.getState?.();
      if (st?.dirty) {
        lunaPaintCtrl.requestClose();
        return false;
      }
      return true;
    }
  });

  // -----------------------------
  // CHAINGUARD-II (SHARED LANDING VIEW)
  // -----------------------------
  const lunaChainguardWin = document.getElementById("chainguard-window");
  const lunaChainguardHost = document.getElementById("luna-chainguard-host");
  if (lunaChainguardHost && globalScope.fosCoreChainguard) {
    globalScope.fosCoreChainguard.mount({
      containerEl: lunaChainguardHost,
      iconSrc: "../../assets/icons/Sheild.jfif"
    });
  }

  registerWindow({
    id: "chainguard",
    winEl: lunaChainguardWin,
    taskBtn: document.getElementById("task-chainguard"),
    minBtn: document.getElementById("chainguard-minimize"),
    maxBtn: document.getElementById("chainguard-maximize"),
    closeBtn: document.getElementById("chainguard-close"),
    defaultLeft: 170,
    defaultTop: 64
  });

  // -----------------------------
  // BLOG INTERACTIVE READER
  // -----------------------------
  const BLOG_POSTS = [
    {
      title: "Why I built a Windows XP desktop in the browser",
      meta: "Feb 09, 2026 · project",
      paragraphs: [
        "AndrewXP started from wanting a portfolio that feels memorable the moment a visitor lands on it, instead of another static resume page.",
        "Building windows, taskbar tabs, Start Menu panes, and classic XP dialogs with pure HTML, CSS, and Vanilla JavaScript keeps every piece transparent and responsive.",
        "The Luna upgrade preserves that nostalgic 2001 feel while adding authentic royal-blue frames, File Explorer (My Computer), Control Panel, and interactive applications."
      ]
    },
    {
      title: "Playing with JS mini-games",
      meta: "Jan 24, 2026 · thought",
      paragraphs: [
        "Adding playful knock-knock routines, jokes, and classic easter eggs right inside C:\\WINDOWS\\system32\\cmd.exe makes visitors smile while inspecting the terminal.",
        "Try typing `knock`, `joke`, `about`, `dir`, or `open computer` inside Command Prompt, or use Up/Down arrow keys to recall earlier commands!"
      ]
    },
    {
      title: "What I'm learning in CE (2nd year)",
      meta: "Jan 10, 2026 · learning",
      paragraphs: [
        "Balancing Computer Engineering fundamentals with creative front-end engineering builds strong mental models for state management, clean UI layers, and vanilla JS event delegation.",
        "Exploring UI state isolation, modular scripts (`luna-explorer.js`, `luna-sounds.js`), and retro ergonomics taught just how much craft went into classic desktops."
      ]
    }
  ];

  const blogListView = document.getElementById("blog-list-view");
  const blogReaderEl = document.getElementById("luna-blog-reader");
  const blogReaderTitle = document.getElementById("luna-blog-reader-title");
  const blogReaderMeta = document.getElementById("luna-blog-reader-meta");
  const blogReaderBody = document.getElementById("luna-blog-reader-body");
  const blogBackBtn = document.getElementById("luna-blog-back");

  function openBlogPost(idx) {
    const post = BLOG_POSTS[idx];
    if (!post || !blogReaderEl) return;
    blogReaderTitle.textContent = post.title;
    blogReaderMeta.textContent = post.meta;
    blogReaderBody.innerHTML = "";
    post.paragraphs.forEach(txt => {
      const p = document.createElement("p");
      p.textContent = txt;
      blogReaderBody.appendChild(p);
    });
    blogListView?.classList.add("hidden");
    blogReaderEl.classList.remove("hidden");
    playSound("click");
  }

  blogBackBtn?.addEventListener("click", () => {
    blogReaderEl?.classList.add("hidden");
    blogListView?.classList.remove("hidden");
    playSound("click");
  });

  document.querySelectorAll("#blog-window .blog-card").forEach(card => {
    const idx = parseInt(card.dataset.postIdx || "0", 10);
    card.addEventListener("click", () => openBlogPost(idx));
    card.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openBlogPost(idx);
      }
    });
  });

  // -----------------------------
  // ABOUT ME INTERACTIVE LINKS & SEARCH
  // -----------------------------
  const aboutWindowEl = document.getElementById("about-window");
  const aboutSearchInput = document.getElementById("xp-about-search-input");
  const aboutSearchBtn = document.getElementById("xp-about-search-btn");
  const aboutSearchStatus = document.getElementById("about-search-status");
  const xpWhichLink = document.getElementById("xp-which-link");
  const xpWhichBox = document.getElementById("xp-which-box");

  function flashAboutSection(sel) {
    const el = aboutWindowEl?.querySelector(sel);
    if (!el) return;
    el.scrollIntoView({ behavior: "smooth", block: "nearest" });
    el.classList.remove("is-flash");
    void el.offsetWidth;
    el.classList.add("is-flash");
    setTimeout(() => el.classList.remove("is-flash"), 900);
  }

  function setAboutNavActive(navKey) {
    aboutWindowEl?.querySelectorAll(".xp-nav-btn").forEach(btn => {
      btn.classList.toggle("is-active", btn.dataset.aboutNav === navKey);
    });
  }

  aboutWindowEl?.querySelectorAll("[data-about-nav]").forEach(el => {
    el.addEventListener("click", (ev) => {
      ev.preventDefault();
      const target = el.dataset.aboutNav;
      playSound("click");
      if (target === "projects") {
        setAboutNavActive("projects");
        openWindow("computer");
        globalScope.lunaExplorer?.navigate?.("C:\\Projects");
      } else if (target === "games") {
        openWindow("cmd");
      } else if (target === "contact") {
        setAboutNavActive("contact");
        openWindow("contact");
      } else if (target === "drive-d") {
        openWindow("computer");
        globalScope.lunaExplorer?.navigate?.("D:\\");
      } else if (target === "blog") {
        openWindow("blog");
      } else if (target === "flower") {
        openWindow("flower");
      } else if (target === "github") {
        openWindow("git");
      } else if (target === "linkedin") {
        openWindow("linkedin");
      } else if (target === "control-panel") {
        openWindow("control-panel");
      } else if (target === "display") {
        openWindow("display");
      } else if (target === "sysprops") {
        openWindow("sysprops");
      } else if (target === "editions") {
        flashAboutSection("#about-sec-dev");
      } else if (target === "about-section") {
        setAboutNavActive("about-section");
        flashAboutSection("#about-sec-aboutme");
      } else {
        setAboutNavActive("home");
        const scrollBody = document.getElementById("about-scroll-body");
        if (scrollBody) scrollBody.scrollTo({ top: 0, behavior: "smooth" });
        flashAboutSection("#about-sec-home");
      }
    });
  });

  xpWhichLink?.addEventListener("click", (ev) => {
    ev.preventDefault();
    xpWhichBox?.classList.toggle("hidden");
    playSound("click");
  });

  function runAboutSearch() {
    const q = (aboutSearchInput?.value || "").trim().toLowerCase();
    if (!aboutSearchStatus) return;
    if (!q) {
      aboutSearchStatus.classList.add("hidden");
      return;
    }
    aboutSearchStatus.classList.remove("hidden");
    if (q.includes("dev") || q.includes("code") || q.includes("arch") || q.includes("js")) {
      aboutSearchStatus.textContent = `Matched "${q}" in Developer Edition below.`;
      flashAboutSection('[data-edition="dev"]');
    } else if (q.includes("design") || q.includes("ui") || q.includes("css") || q.includes("anim")) {
      aboutSearchStatus.textContent = `Matched "${q}" in Designer Edition below.`;
      flashAboutSection('[data-edition="design"]');
    } else if (q.includes("project") || q.includes("github") || q.includes("repo")) {
      aboutSearchStatus.textContent = `Matched "${q}" in Projects below.`;
      flashAboutSection("#about-sec-projects");
    } else if (q.includes("game") || q.includes("cmd") || q.includes("flower")) {
      aboutSearchStatus.textContent = `Matched "${q}" in Games & Experiments below.`;
      flashAboutSection("#about-sec-games");
    } else if (q.includes("contact") || q.includes("email") || q.includes("linkedin")) {
      aboutSearchStatus.textContent = `Matched "${q}" in Contact below.`;
      flashAboutSection("#about-sec-contact");
    } else {
      const siteTxt = aboutWindowEl?.querySelector(".xp-site-main")?.textContent.toLowerCase() || "";
      if (siteTxt.includes(q)) {
        aboutSearchStatus.textContent = `Found "${q}" in AndrewXP Overview.`;
        flashAboutSection("#about-sec-home");
      } else {
        aboutSearchStatus.textContent = `No exact section matched "${q}" — try "developer", "designer", "projects", or "contact".`;
      }
    }
    playSound("click");
  }

  aboutSearchBtn?.addEventListener("click", runAboutSearch);
  aboutSearchInput?.addEventListener("keydown", (e) => {
    if (e.key === "Enter") { e.preventDefault(); runAboutSearch(); }
  });

  // -----------------------------
  // COMMAND PROMPT (ALL ORIGINAL COMMANDS + HISTORY)
  // -----------------------------
  const cmdWindow = document.getElementById("cmd-window");
  const cmdOutput = document.getElementById("cmd-output");
  const cmdBody = cmdWindow?.querySelector(".cmd-body");

  let gameState = "none";
  let activeGame = null;
  let currentPromptInput = null;
  let cmdHasBooted = false;
  const cmdHistory = [];
  let cmdHistIdx = -1;

  const flirtLines = [
    "Are you gravity? Because every time you walk in, you pull my attention your way.",
    "Are you a sunrise? Because talking to you feels like the start of something bright.",
    "Are you a playlist? Because somehow you match every mood I did not know I had.",
    "Are you a spoiler alert? Because one look at you and my heart already knows the ending.",
    "Are you a good book? Because I keep wanting just one more chapter with you.",
    "Are you WiFi? Because the moment you're near, everything suddenly connects.",
    "Are you a checkpoint? Because when you smile, life feels like it just saved my progress.",
    "Are you a cheat code? Because things feel a little too good when you're around.",
    "Are you a star? Because even from a distance, you're hard not to notice.",
    "Are you a bug fix? Because since you showed up, everything makes a lot more sense."
  ];

  const jokeLines = [
    "Why do programmers prefer dark mode? Because light attracts bugs.",
    "How many programmers does it take to change a light bulb? None - that's a hardware problem.",
    "Why don't programmers like nature? It has too many bugs.",
    "Debugging: being the detective in a crime movie where you are also the murderer.",
    "Why was the computer cold? It left its Windows open.",
    "What do you get when you cross a computer and a lifeguard? A screensaver.",
    "Why don't skeletons fight each other? They don't have the guts.",
    "Why did the scarecrow win an award? He was outstanding in his field.",
    "Why don't eggs tell jokes? They'd crack each other up.",
    "Why did the math book look sad? It had too many problems.",
    "Why can't you trust stairs? They're always up to something.",
    "What do you call fake spaghetti? An impasta.",
    "Why was the broom late? It swept in.",
    "Why don't scientists trust atoms? Because they make up everything."
  ];

  function appendCmdLine(text) {
    if (!cmdOutput) return null;
    const line = document.createElement("div");
    line.textContent = text;
    cmdOutput.appendChild(line);
    cmdOutput.scrollTop = cmdOutput.scrollHeight;
    return line;
  }

  function appendBlankLine() { appendCmdLine(""); }

  function focusCurrentPrompt() {
    if (!currentPromptInput) return;
    currentPromptInput.focus();
    const range = document.createRange();
    const sel = globalScope.getSelection();
    range.selectNodeContents(currentPromptInput);
    range.collapse(false);
    sel.removeAllRanges();
    sel.addRange(range);
  }

  function appendPrompt() {
    if (!cmdOutput) return null;
    const line = document.createElement("div");
    const prefix = document.createElement("span");
    prefix.className = "cmd-prompt-prefix";
    prefix.textContent = "C:\\>";
    const inputSpan = document.createElement("span");
    inputSpan.className = "cmd-prompt-input";
    inputSpan.contentEditable = "true";
    line.append(prefix, inputSpan);
    cmdOutput.appendChild(line);
    cmdOutput.scrollTop = cmdOutput.scrollHeight;

    currentPromptInput = inputSpan;
    focusCurrentPrompt();

    inputSpan.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        submitCurrentCommand();
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        if (cmdHistory.length > 0) {
          if (cmdHistIdx === -1) cmdHistIdx = cmdHistory.length - 1;
          else if (cmdHistIdx > 0) cmdHistIdx--;
          inputSpan.textContent = cmdHistory[cmdHistIdx] || "";
          focusCurrentPrompt();
        }
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        if (cmdHistIdx !== -1) {
          cmdHistIdx++;
          if (cmdHistIdx >= cmdHistory.length) {
            cmdHistIdx = -1;
            inputSpan.textContent = "";
          } else {
            inputSpan.textContent = cmdHistory[cmdHistIdx] || "";
          }
          focusCurrentPrompt();
        }
      }
    });
    return inputSpan;
  }

  function resetCmdBoot() {
    if (!cmdOutput) return;
    cmdOutput.innerHTML = "";
    appendCmdLine("AndrewXP [Version 5.1.2600] (v2.9)");
    appendCmdLine("(C) Andrew Fernando — Luna Classic Desktop");
    appendBlankLine();
    appendCmdLine("Type HELP for list of available commands (Up/Down for history).");
    appendBlankLine();
    appendPrompt();
    gameState = "none";
    activeGame = null;
  }

  function submitCurrentCommand() {
    if (!currentPromptInput) return;
    const commandRaw = currentPromptInput.textContent.trim();
    const lineDiv = currentPromptInput.parentElement;
    currentPromptInput.remove();
    const frozenSpan = document.createElement("span");
    frozenSpan.textContent = commandRaw;
    lineDiv.appendChild(frozenSpan);
    currentPromptInput = null;
    if (commandRaw && activeGame === null) {
      cmdHistory.push(commandRaw);
      cmdHistIdx = -1;
    }
    handleCommand(commandRaw);
  }

  cmdBody?.addEventListener("mousedown", (e) => {
    if (e.target.classList.contains("cmd-prompt-input")) return;
    focusCurrentPrompt();
  });

  function startKnockGame1() {
    activeGame = "knock1"; gameState = "knock1-1";
    appendCmdLine("Knock, knock.");
    appendPrompt();
  }
  function handleKnockGame1Step(lower) {
    if (gameState === "knock1-1") {
      if (lower.includes("who")) { gameState = "knock1-2"; appendCmdLine("ba"); }
      else appendCmdLine("Hint: type \"who's there?\"");
      appendPrompt();
    } else if (gameState === "knock1-2") {
      if (lower.includes("ba") || lower.includes("who")) {
        appendCmdLine("baaa-dum-tsss! Classic.");
        activeGame = null; gameState = "none";
      } else appendCmdLine("Hint: type \"ba who?\"");
      appendPrompt();
    }
  }

  function startKnockGame2() {
    activeGame = "knock2"; gameState = "knock2-1";
    appendCmdLine("Knock, knock.");
    appendPrompt();
  }
  function handleKnockGame2Step(lower) {
    if (gameState === "knock2-1") {
      if (lower.includes("who")) { gameState = "knock2-2"; appendCmdLine("Hawaii."); }
      else appendCmdLine("Hint: type \"who's there?\"");
      appendPrompt();
    } else if (gameState === "knock2-2") {
      if (lower.includes("hawaii") || lower.includes("who")) {
        appendCmdLine("I'm good. Hawaii you?");
        activeGame = null; gameState = "none";
      } else appendCmdLine("Hint: type \"Hawaii who?\"");
      appendPrompt();
    }
  }

  function startKnockGame3() {
    activeGame = "knock3"; gameState = "knock3-1";
    appendCmdLine("Knock, knock.");
    appendPrompt();
  }
  function handleKnockGame3Step(lower) {
    if (gameState === "knock3-1") {
      if (lower.includes("who")) { gameState = "knock3-2"; appendCmdLine("Achu."); }
      else appendCmdLine("Hint: type \"who's there?\"");
      appendPrompt();
    } else if (gameState === "knock3-2") {
      if (lower.includes("achu") || lower.includes("who")) {
        appendCmdLine("Bless you!");
        activeGame = null; gameState = "none";
      } else appendCmdLine("Hint: type \"Achu who?\"");
      appendPrompt();
    }
  }

  const gameStarters = [startKnockGame1, startKnockGame2, startKnockGame3];

  function handleCommand(raw) {
    const input = raw.trim();
    const lower = input.toLowerCase();

    if (activeGame === "knock1") { handleKnockGame1Step(lower); return; }
    if (activeGame === "knock2") { handleKnockGame2Step(lower); return; }
    if (activeGame === "knock3") { handleKnockGame3Step(lower); return; }

    switch (lower) {
      case "":
        appendPrompt();
        break;
      case "help":
        [
          "Available commands:",
          "  help             - Show this help message",
          "  clear / cls      - Clear the screen",
          "  dir              - List My Computer items",
          "  version / ver    - Show AndrewXP version",
          "  whoami           - Show active user profile",
          "  time / date      - Show current system time or date",
          "  about            - About AndrewXP",
          "  joke             - Tell a short joke",
          "  game / knock     - Start a knock-knock mini game",
          "  open computer    - Open My Computer (Explorer)",
          "  open control     - Open Control Panel",
          "  open github      - Open GitHub profile",
          "  open portfolio   - Open portfolio website",
          "  exit             - Close Command Prompt"
        ].forEach(appendCmdLine);
        appendBlankLine();
        appendPrompt();
        break;
      case "clear":
      case "cls":
        if (cmdOutput) cmdOutput.innerHTML = "";
        appendPrompt();
        break;
      case "exit":
        closeWindow("cmd");
        break;
      case "version":
      case "ver":
        appendCmdLine("AndrewXP [Version 5.1.2600] · Command Prompt v2.9");
        appendPrompt();
        break;
      case "whoami":
        appendCmdLine("ANDREWXP\\Administrator (Andrew Fernando)");
        appendPrompt();
        break;
      case "dir":
        appendCmdLine(" Volume in drive C is ANDREWXP");
        appendCmdLine(" Directory of C:\\");
        appendCmdLine("   <DIR>   My Documents");
        appendCmdLine("   <DIR>   Projects");
        appendCmdLine("   <DIR>   Local Disk (D:) [GitHub]");
        appendCmdLine("   <APP>   Control Panel");
        appendPrompt();
        break;
      case "time":
        appendCmdLine("Current time: " + new Date().toLocaleTimeString());
        appendPrompt();
        break;
      case "date":
        appendCmdLine("Current date: " + new Date().toLocaleDateString());
        appendPrompt();
        break;
      case "about":
        appendCmdLine("This Command Prompt is part of AndrewXP (Luna), a Windows XP-style portfolio desktop.");
        appendCmdLine("Built by Andrew Fernando with HTML5, CSS3, and Vanilla JavaScript.");
        appendPrompt();
        break;
      case "joke":
        appendCmdLine(jokeLines[Math.floor(Math.random() * jokeLines.length)]);
        appendPrompt();
        break;
      case "game":
      case "knock":
        gameStarters[Math.floor(Math.random() * gameStarters.length)]();
        break;
      case "open computer":
      case "open explorer":
        appendCmdLine("Launching My Computer...");
        openWindow("computer");
        appendPrompt();
        break;
      case "open control":
      case "control":
        appendCmdLine("Opening Control Panel...");
        openWindow("control-panel");
        appendPrompt();
        break;
      case "open github":
        appendCmdLine("Opening GitHub in a new tab...");
        globalScope.open("https://github.com/Andrew-Fernando-15/Portfolio-Win-Xp-", "_blank", "noopener,noreferrer");
        appendPrompt();
        break;
      case "open portfolio":
        appendCmdLine("Opening Portfolio in a new tab...");
        globalScope.open("https://andrew-fernando-15.github.io/portfolio-practice/index.html", "_blank", "noopener,noreferrer");
        appendPrompt();
        break;
      case "flirt":
        appendCmdLine(flirtLines[Math.floor(Math.random() * flirtLines.length)]);
        appendPrompt();
        break;
      case "rickroll":
        appendCmdLine("Never gonna give you up...");
        globalScope.open("https://www.youtube.com/watch?v=dQw4w9WgXcQ", "_blank", "noopener,noreferrer");
        appendPrompt();
        break;
      case "matrix":
        appendCmdLine("Unfortunately, your GPU is still booting in another universe.");
        appendPrompt();
        break;
      default:
        appendCmdLine(`"${input}" is not recognized as an internal or external command.`);
        appendCmdLine("Type help for the list of available commands.");
        appendPrompt();
        break;
    }
  }

  registerWindow({
    id: "cmd",
    winEl: cmdWindow,
    taskBtn: document.getElementById("task-cmd"),
    minBtn: document.getElementById("cmd-minimize"),
    maxBtn: document.getElementById("cmd-maximize"),
    closeBtn: document.getElementById("cmd-close"),
    defaultLeft: 148,
    defaultTop: 64,
    onOpen: () => {
      if (!cmdHasBooted) {
        cmdHasBooted = true;
        resetCmdBoot();
      } else if (!currentPromptInput) {
        appendPrompt();
      } else {
        focusCurrentPrompt();
      }
    }
  });

  // -----------------------------
  // DESKTOP ICONS & CONTEXT MENU
  // -----------------------------
  const iconBindings = [
    ["icon-computer", () => openWindow("computer")],
    ["icon-documents", () => { openWindow("computer"); globalScope.lunaExplorer?.navigate?.("My Documents"); }],
    ["icon-control-panel", () => openWindow("control-panel")],
    ["icon-recycle", () => openWindow("recycle")],
    ["icon-flower", () => openWindow("flower")],
    ["icon-portfolio", () => openWindow("portfolio")],
    ["icon-git", () => openWindow("git")],
    ["icon-linkedin", () => openWindow("linkedin")],
    ["icon-about", () => openWindow("about")],
    ["icon-blog", () => openWindow("blog")],
    ["icon-paint", () => openWindow("paint")],
    ["icon-help", () => openWindow("help")],
    ["icon-chainguard", () => openWindow("chainguard")]
  ];

  iconBindings.forEach(([elId, handler]) => {
    const el = document.getElementById(elId);
    if (!el) return;
    const activateIcon = (ev) => {
      ev.stopPropagation();
      document.querySelectorAll(".desktop-icon").forEach(i => i.classList.remove("is-selected"));
      el.classList.add("is-selected");
      handler();
    };
    el.addEventListener("click", activateIcon);
    el.addEventListener("dblclick", activateIcon);
  });

  function hideAllMenus() {
    startMenu?.classList.add("hidden");
    startButton?.classList.remove("is-open");
    startButton?.setAttribute("aria-expanded", "false");
    allProgramsMenu?.classList.add("hidden");
    allProgramsBtn?.classList.remove("is-open");
    allProgramsBtn?.setAttribute("aria-expanded", "false");
    accessoriesMenu?.classList.add("hidden");
    accessoriesBtn?.setAttribute("aria-expanded", "false");
    ctxMenuEl?.classList.add("hidden");
  }

  function refreshDesktop() {
    if (!iconColEl) return;
    iconColEl.classList.remove("is-refreshing");
    void iconColEl.offsetWidth;
    iconColEl.classList.add("is-refreshing");
    playSound("click");
    setTimeout(() => iconColEl.classList.remove("is-refreshing"), 240);
  }

  function arrangeDesktopIcons() {
    if (!iconColEl) return;
    const buttons = Array.from(iconColEl.querySelectorAll(".desktop-icon"));
    buttons.sort((a, b) => a.textContent.trim().localeCompare(b.textContent.trim()));
    buttons.forEach(btn => iconColEl.appendChild(btn));
    playSound("click");
  }

  desktopEl?.addEventListener("contextmenu", (ev) => {
    if (ev.target.closest(".window, #taskbar, #start-menu, #luna-context-menu")) return;
    ev.preventDefault();
    hideAllMenus();
    if (!ctxMenuEl) return;
    const { vw, usableH } = getWorkBounds();
    ctxMenuEl.classList.remove("hidden");
    const mw = ctxMenuEl.offsetWidth || 185;
    const mh = ctxMenuEl.offsetHeight || 160;
    ctxMenuEl.style.left = `${clamp(ev.clientX, 4, vw - mw - 4)}px`;
    ctxMenuEl.style.top = `${clamp(ev.clientY, 4, usableH - mh - 4)}px`;
    playSound("click");
  });

  ctxMenuEl?.querySelectorAll("[data-ctx]").forEach(btn => {
    btn.addEventListener("click", (ev) => {
      ev.stopPropagation();
      const action = btn.dataset.ctx;
      hideAllMenus();
      if (action === "arrange") arrangeDesktopIcons();
      else if (action === "refresh") refreshDesktop();
      else if (action === "computer") openWindow("computer");
      else if (action === "cmd") openWindow("cmd");
      else if (action === "display") openWindow("display");
    });
  });

  desktopEl?.addEventListener("click", (ev) => {
    if (!ev.target.closest(".desktop-icon")) {
      document.querySelectorAll(".desktop-icon").forEach(i => i.classList.remove("is-selected"));
    }
  });

  // -----------------------------
  // START MENU & ALL PROGRAMS FLYOUT
  // -----------------------------
  startButton?.addEventListener("click", (ev) => {
    ev.stopPropagation();
    const willOpen = startMenu?.classList.contains("hidden");
    ctxMenuEl?.classList.add("hidden");
    trayBalloonEl?.classList.add("hidden");
    if (willOpen) {
      startMenu?.classList.remove("hidden");
      startButton.classList.add("is-open");
      startButton.setAttribute("aria-expanded", "true");
    } else {
      hideAllMenus();
    }
    playSound("click");
  });

  document.addEventListener("click", hideAllMenus);
  startMenu?.addEventListener("click", (ev) => ev.stopPropagation());
  ctxMenuEl?.addEventListener("click", (ev) => ev.stopPropagation());

  const accessoriesWrap = document.getElementById("luna-prog-accessories-wrap");
  const accessoriesBtn = document.getElementById("luna-prog-accessories");
  const accessoriesMenu = document.getElementById("luna-accessories-submenu");

  function toggleAllPrograms(force) {
    if (!allProgramsMenu || !allProgramsBtn) return;
    const open = typeof force === "boolean" ? force : allProgramsMenu.classList.contains("hidden");
    allProgramsMenu.classList.toggle("hidden", !open);
    allProgramsBtn.classList.toggle("is-open", open);
    allProgramsBtn.setAttribute("aria-expanded", open ? "true" : "false");
    if (!open) {
      accessoriesMenu?.classList.add("hidden");
      accessoriesBtn?.setAttribute("aria-expanded", "false");
    }
  }

  function setAccessoriesOpen(open) {
    if (!accessoriesMenu || !accessoriesBtn) return;
    accessoriesMenu.classList.toggle("hidden", !open);
    accessoriesBtn.setAttribute("aria-expanded", open ? "true" : "false");
  }

  accessoriesWrap?.addEventListener("mouseenter", () => setAccessoriesOpen(true));
  accessoriesWrap?.addEventListener("mouseleave", () => setAccessoriesOpen(false));
  accessoriesBtn?.addEventListener("click", (ev) => {
    ev.stopPropagation();
    setAccessoriesOpen(accessoriesMenu?.classList.contains("hidden"));
    playSound("click");
  });

  allProgramsBtn?.addEventListener("click", (ev) => {
    ev.stopPropagation();
    toggleAllPrograms();
    playSound("click");
  });

  function launchProgramAction(prog) {
    hideAllMenus();
    switch (prog) {
      case "paint": openWindow("paint"); break;
      case "computer": openWindow("computer"); break;
      case "drive-d": openWindow("computer"); globalScope.lunaExplorer?.navigate?.("D:\\"); break;
      case "documents": openWindow("computer"); globalScope.lunaExplorer?.navigate?.("My Documents"); break;
      case "control-panel": openWindow("control-panel"); break;
      case "display": openWindow("display"); break;
      case "sysprops": openWindow("sysprops"); break;
      case "cmd": openWindow("cmd"); break;
      case "about": openWindow("about"); break;
      case "blog": openWindow("blog"); break;
      case "contact": openWindow("contact"); break;
      case "flower": openWindow("flower"); break;
      case "portfolio": openWindow("portfolio"); break;
      case "github": openWindow("git"); break;
      case "linkedin": openWindow("linkedin"); break;
      case "instagram": openWindow("instagram"); break;
      case "help": openWindow("help"); break;
      case "chainguard": openWindow("chainguard"); break;
      default: break;
    }
  }

  allProgramsMenu?.querySelectorAll("[data-prog]").forEach(btn => {
    btn.addEventListener("click", (ev) => {
      ev.stopPropagation();
      launchProgramAction(btn.dataset.prog);
    });
  });

  [
    ["start-blog", "blog"],
    ["start-contact", "contact"],
    ["start-about", "about"],
    ["start-documents", "documents"],
    ["start-computer", "computer"],
    ["start-control-panel", "control-panel"],
    ["start-help", "help"],
    ["start-portfolio1", "portfolio"],
    ["start-github", "github"],
    ["start-linkedin", "linkedin"],
    ["start-instagram", "instagram"],
    ["start-cmd", "cmd"],
    ["start-flower", "flower"]
  ].forEach(([elId, prog]) => {
    document.getElementById(elId)?.addEventListener("click", (ev) => {
      ev.stopPropagation();
      launchProgramAction(prog);
    });
  });

  // -----------------------------
  // QUICK LAUNCH & TRAY (CLOCK, BALLOON, SOUNDS)
  // -----------------------------
  document.getElementById("luna-ql-desktop")?.addEventListener("click", () => {
    registry.forEach(entry => {
      if (entry.winEl && !entry.winEl.classList.contains("hidden")) {
        entry.winEl.classList.add("hidden");
      }
    });
    syncActiveStyles();
    playSound("click");
  });
  document.getElementById("luna-ql-computer")?.addEventListener("click", () => openWindow("computer"));
  document.getElementById("luna-ql-cmd")?.addEventListener("click", () => openWindow("cmd"));

  function syncTraySoundUI() {
    if (!traySoundBtn) return;
    const api = globalScope.lunaSounds;
    const on = api ? api.isEnabled() : true;
    const vol = api && typeof api.getVolume === "function" ? api.getVolume() : 0.75;
    const pct = Math.round(vol * 100);
    const muted = !on || pct === 0;
    traySoundBtn.classList.toggle("is-muted", muted);
    traySoundBtn.classList.toggle("is-low", !muted && pct <= 45);
    traySoundBtn.title = muted ? "Volume: Muted (Click for slider)" : `Volume: ${pct}% (Click for slider)`;
  }

  document.addEventListener("luna:sounds-change", syncTraySoundUI);
  syncTraySoundUI();

  function showTrayBalloon(msgHtml = null) {
    if (!trayBalloonEl) return;
    if (msgHtml) {
      const p = trayBalloonEl.querySelector("p");
      if (p) p.innerHTML = msgHtml;
    }
    trayBalloonEl.classList.remove("hidden");
    playSound("balloon");
  }

  trayInfoBtn?.addEventListener("click", (ev) => {
    ev.stopPropagation();
    if (trayBalloonEl?.classList.contains("hidden")) showTrayBalloon();
    else trayBalloonEl?.classList.add("hidden");
  });
  trayBalloonClose?.addEventListener("click", () => trayBalloonEl?.classList.add("hidden"));

  function updateTray() {
    const now = new Date();
    if (trayTime) {
      trayTime.textContent = now.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
      trayTime.title = now.toLocaleString();
    }
    if (trayDate) {
      trayDate.textContent = now.toLocaleDateString();
    }
  }
  updateTray();
  setInterval(updateTray, 1000);

  // -----------------------------
  // XP POWER DIALOG & SHUTDOWN SCREEN
  // -----------------------------
  function openPowerPopup() {
    hideAllMenus();
    if (powerDialog) powerDialog.classList.remove("hidden");
    if (shutdownScreen) shutdownScreen.classList.add("hidden");
    desktopEl?.classList.add("is-power-grayscale");
    powerOverlay?.classList.remove("hidden");
    playSound("open");
  }

  function closePowerPopup() {
    powerOverlay?.classList.add("hidden");
    desktopEl?.classList.remove("is-power-grayscale");
  }

  function runPowerTransition(message, targetUrl, withShutdownSound = false) {
    if (powerDialog) powerDialog.classList.add("hidden");
    if (shutdownMsgEl) shutdownMsgEl.textContent = message;
    if (shutdownScreen) shutdownScreen.classList.remove("hidden");
    const finish = () => { globalScope.location.href = targetUrl; };
    if (withShutdownSound && globalScope.lunaSounds) {
      globalScope.lunaSounds.playShutdown(finish);
    } else {
      setTimeout(finish, 1100);
    }
  }

  document.getElementById("start-logoff")?.addEventListener("click", (e) => { e.stopPropagation(); openPowerPopup(); });
  document.getElementById("start-restart")?.addEventListener("click", (e) => { e.stopPropagation(); openPowerPopup(); });
  document.getElementById("start-shutdown")?.addEventListener("click", (e) => { e.stopPropagation(); openPowerPopup(); });

  popupCancel?.addEventListener("click", () => {
    closePowerPopup();
    playSound("click");
  });
  popupShutdown?.addEventListener("click", () => runPowerTransition("AndrewXP is shutting down...", "../../boot-menu.html", true));
  popupRestart?.addEventListener("click", () => runPowerTransition("AndrewXP is restarting...", "desktop.html", false));
  popupLogoff?.addEventListener("click", () => runPowerTransition("Logging off Administrator...", "lockscreen.html", false));

  document.addEventListener("keydown", (ev) => {
    if (ev.key === "Escape") {
      hideAllMenus();
      trayBalloonEl?.classList.add("hidden");
      if (powerOverlay && !powerOverlay.classList.contains("hidden") && powerDialog && !powerDialog.classList.contains("hidden")) {
        closePowerPopup();
      }
    }
  });

  // Expose centralized bridge cleanly for luna-explorer.js
  globalScope.lunaDesktop = Object.freeze({
    registerWindow,
    openWindow,
    closeWindow,
    minimizeWindow,
    focusWindow,
    getWallpapers: () => LUNA_WALLPAPERS.map(w => ({ ...w })),
    getCurrentWallpaper: () => currentWallpaper,
    setWallpaper: applyWallpaper,
    refreshDesktop,
    arrangeDesktopIcons,
    openPowerPopup,
    showTrayBalloon
  });
})(window);
