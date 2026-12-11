// =============================
// AF-OS MONTEREY — SNAP LAYOUTS UI
// Windows 11-inspired predefined layout selector integrated with window.afosAppManager.
// Does not duplicate window management; all bounds/snapping/restore remain centralized.
// =============================

(function initMontereySnapLayouts(globalScope) {
  const popoverEl = document.getElementById("monterey-snap-popover");
  if (!popoverEl) return;

  const SNAP_LAYOUTS = Object.freeze([
    Object.freeze({
      id: "split-50-50",
      name: "50 / 50 Split",
      zones: Object.freeze([
        { zone: "left", label: "Left half", style: "grid-column: 1 / 2; grid-row: 1 / 3;" },
        { zone: "right", label: "Right half", style: "grid-column: 2 / 3; grid-row: 1 / 3;" }
      ]),
      cols: "1fr 1fr",
      rows: "1fr 1fr"
    }),
    Object.freeze({
      id: "focus-66-33",
      name: "66 / 33 Focus",
      zones: Object.freeze([
        { zone: "left-two-thirds", label: "Left 66%", style: "grid-column: 1 / 2; grid-row: 1 / 3;" },
        { zone: "right-one-third", label: "Right 33%", style: "grid-column: 2 / 3; grid-row: 1 / 3;" }
      ]),
      cols: "2fr 1fr",
      rows: "1fr 1fr"
    }),
    Object.freeze({
      id: "three-columns",
      name: "Three Columns",
      zones: Object.freeze([
        { zone: "col-left", label: "Left column", style: "grid-column: 1 / 2; grid-row: 1 / 3;" },
        { zone: "col-center", label: "Center column", style: "grid-column: 2 / 3; grid-row: 1 / 3;" },
        { zone: "col-right", label: "Right column", style: "grid-column: 3 / 4; grid-row: 1 / 3;" }
      ]),
      cols: "1fr 1fr 1fr",
      rows: "1fr 1fr"
    }),
    Object.freeze({
      id: "main-plus-stack",
      name: "Main + Stack",
      zones: Object.freeze([
        { zone: "left", label: "Main left half", style: "grid-column: 1 / 2; grid-row: 1 / 3;" },
        { zone: "top-right", label: "Top-right quarter", style: "grid-column: 2 / 3; grid-row: 1 / 2;" },
        { zone: "bottom-right", label: "Bottom-right quarter", style: "grid-column: 2 / 3; grid-row: 2 / 3;" }
      ]),
      cols: "1fr 1fr",
      rows: "1fr 1fr"
    }),
    Object.freeze({
      id: "quadrants",
      name: "Four Quadrants",
      zones: Object.freeze([
        { zone: "top-left", label: "Top-left", style: "grid-column: 1 / 2; grid-row: 1 / 2;" },
        { zone: "top-right", label: "Top-right", style: "grid-column: 2 / 3; grid-row: 1 / 2;" },
        { zone: "bottom-left", label: "Bottom-left", style: "grid-column: 1 / 2; grid-row: 2 / 3;" },
        { zone: "bottom-right", label: "Bottom-right", style: "grid-column: 2 / 3; grid-row: 2 / 3;" }
      ]),
      cols: "1fr 1fr",
      rows: "1fr 1fr"
    })
  ]);

  let targetWindowEl = null;
  let hoverOpenTimer = null;
  let hoverCloseTimer = null;

  function clearTimers() {
    if (hoverOpenTimer) { clearTimeout(hoverOpenTimer); hoverOpenTimer = null; }
    if (hoverCloseTimer) { clearTimeout(hoverCloseTimer); hoverCloseTimer = null; }
  }

  function isOpen() {
    return !popoverEl.classList.contains("hidden");
  }

  function close() {
    clearTimers();
    popoverEl.classList.add("hidden");
    popoverEl.setAttribute("aria-hidden", "true");
    targetWindowEl = null;
    globalScope.afosAppManager?.hideSnapPreview?.();
  }

  function renderPopoverContent(win) {
    const mgr = globalScope.afosAppManager;
    const currentSnap = win && mgr?.getSnapZone ? mgr.getSnapZone(win.id) : null;
    const titleTxt = win?.querySelector(".window-header span")?.textContent?.trim() || "Window";

    popoverEl.innerHTML = "";

    const header = document.createElement("div");
    header.className = "monterey-snap-header";
    const hTitle = document.createElement("span");
    hTitle.textContent = `Snap Layouts · ${titleTxt}`;
    const closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "monterey-snap-close";
    closeBtn.textContent = "×";
    closeBtn.setAttribute("aria-label", "Close Snap Layouts");
    closeBtn.addEventListener("click", close);
    header.append(hTitle, closeBtn);

    const grid = document.createElement("div");
    grid.className = "monterey-snap-layouts-grid";

    SNAP_LAYOUTS.forEach(layout => {
      const box = document.createElement("div");
      box.className = "monterey-snap-layout";
      box.title = layout.name;
      box.style.gridTemplateColumns = layout.cols;
      box.style.gridTemplateRows = layout.rows;

      layout.zones.forEach(z => {
        const zoneBtn = document.createElement("button");
        zoneBtn.type = "button";
        zoneBtn.className = "monterey-snap-zone" + (currentSnap === z.zone ? " is-active" : "");
        zoneBtn.dataset.snapZone = z.zone;
        zoneBtn.style.cssText = z.style;
        zoneBtn.setAttribute("aria-label", `${layout.name}: ${z.label}`);
        zoneBtn.title = z.label;

        zoneBtn.addEventListener("pointerenter", () => mgr?.previewSnapZone?.(z.zone));
        zoneBtn.addEventListener("focus", () => mgr?.previewSnapZone?.(z.zone));
        zoneBtn.addEventListener("click", (ev) => {
          ev.stopPropagation();
          if (win && mgr?.snapApp) {
            mgr.snapApp(win.id, z.zone);
            globalScope.afosSoundAndMotion?.play("toggle");
          }
          close();
        });

        box.appendChild(zoneBtn);
      });

      grid.appendChild(box);
    });

    const footer = document.createElement("div");
    footer.className = "monterey-snap-footer";

    if (win && (win.classList.contains("maximized") || currentSnap)) {
      const restoreBtn = document.createElement("button");
      restoreBtn.type = "button";
      restoreBtn.className = "afos-inline-btn";
      restoreBtn.textContent = "Restore Size";
      restoreBtn.addEventListener("click", (ev) => {
        ev.stopPropagation();
        mgr?.restoreApp?.(win.id);
        close();
      });
      footer.appendChild(restoreBtn);
    }

    const tileBtn = document.createElement("button");
    tileBtn.type = "button";
    tileBtn.className = "afos-inline-btn is-primary";
    tileBtn.textContent = "Tile Open Windows";
    tileBtn.addEventListener("click", (ev) => {
      ev.stopPropagation();
      mgr?.tileOpenWindows?.();
      globalScope.afosSoundAndMotion?.play("toggle");
      close();
    });
    footer.appendChild(tileBtn);

    popoverEl.append(header, grid, footer);
  }

  function openForWindow(win, anchorEl = null) {
    if (!win || win.classList.contains("hidden")) return false;
    const maxBtn = anchorEl || win.querySelector(".max-btn");
    if (!maxBtn || maxBtn.style.display === "none" || win.id === "about-window") return false;

    clearTimers();
    targetWindowEl = win;
    renderPopoverContent(win);

    popoverEl.classList.remove("hidden");
    popoverEl.setAttribute("aria-hidden", "false");

    const anchorRect = maxBtn.getBoundingClientRect();
    const vw = document.documentElement.clientWidth || globalScope.innerWidth || 1280;
    const vh = document.documentElement.clientHeight || globalScope.innerHeight || 800;
    const popW = popoverEl.offsetWidth || 310;
    const popH = popoverEl.offsetHeight || 195;

    const left = Math.max(8, Math.min(vw - popW - 8, anchorRect.left - 18));
    const top = Math.max(40, Math.min(vh - popH - 12, anchorRect.bottom + 8));
    popoverEl.style.left = `${Math.round(left)}px`;
    popoverEl.style.top = `${Math.round(top)}px`;
    return true;
  }

  function openForFocusedWindow() {
    const mgr = globalScope.afosAppManager;
    const focused = mgr?.getFocusedWindow?.();
    if (focused && openForWindow(focused)) return true;

    const anyOpen = Array.from(document.querySelectorAll(".window:not(.hidden)"))
      .find(w => {
        const b = w.querySelector(".max-btn");
        return w.id !== "about-window" && b && b.style.display !== "none";
      });
    return anyOpen ? openForWindow(anyOpen) : false;
  }

  function scheduleClose() {
    if (hoverCloseTimer) clearTimeout(hoverCloseTimer);
    hoverCloseTimer = setTimeout(() => {
      close();
    }, 240);
  }

  // Bind hover & context-menu Snap Layouts triggers to all maximizable window maximize buttons
  document.querySelectorAll(".window").forEach(win => {
    const maxBtn = win.querySelector(".max-btn");
    if (!maxBtn || win.id === "about-window") return;

    maxBtn.addEventListener("pointerenter", () => {
      if (maxBtn.style.display === "none") return;
      clearTimers();
      hoverOpenTimer = setTimeout(() => {
        openForWindow(win, maxBtn);
      }, 260);
    });

    maxBtn.addEventListener("pointerleave", () => {
      if (hoverOpenTimer) { clearTimeout(hoverOpenTimer); hoverOpenTimer = null; }
      if (isOpen()) scheduleClose();
    });

    maxBtn.addEventListener("contextmenu", (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      openForWindow(win, maxBtn);
    });
  });

  popoverEl.addEventListener("pointerenter", () => {
    if (hoverCloseTimer) { clearTimeout(hoverCloseTimer); hoverCloseTimer = null; }
  });

  popoverEl.addEventListener("pointerleave", () => {
    globalScope.afosAppManager?.hideSnapPreview?.();
    scheduleClose();
  });

  document.addEventListener("pointerdown", (ev) => {
    if (!isOpen()) return;
    if (ev.target.closest("#monterey-snap-popover") || ev.target.closest(".max-btn")) return;
    close();
  }, true);

  document.addEventListener("keydown", (ev) => {
    if (ev.key === "Escape" && isOpen()) {
      ev.stopPropagation();
      close();
    }
  });

  document.addEventListener("afos:app-state-change", (ev) => {
    if (!isOpen() || !targetWindowEl) return;
    if (ev.detail && ev.detail.windowId === targetWindowEl.id && (ev.detail.closed || ev.detail.minimized)) {
      close();
    }
  });

  globalScope.afosSnapLayouts = Object.freeze({
    openForWindow,
    openForFocusedWindow,
    close,
    isOpen,
    getLayouts: () => SNAP_LAYOUTS.map(l => ({ ...l }))
  });
})(window);
