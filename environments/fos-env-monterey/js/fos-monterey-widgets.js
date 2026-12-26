// =============================
// AF-OS MONTEREY — DESKTOP WIDGET SYSTEM
// Extensible widget library, non-overlapping placement, drag/resize,
// persistence (monterey.widgets.*), and Widget Management Panel.
// =============================

(function initMontereyWidgets(globalScope) {
  const STATE_STORAGE_KEY = "monterey.widgets.state.v1";
  const NOTES_WIDGET_KEY = "monterey.widgets.notes";
  const TODO_WIDGET_KEY = "monterey.widgets.todo";

  const layerEl = document.getElementById("monterey-widget-layer");
  const activeListEl = document.getElementById("widgets-active-list");
  const libraryGridEl = document.getElementById("widgets-library-grid");
  const activeCountEl = document.getElementById("widgets-active-count");
  const autoArrangeBtn = document.getElementById("widgets-auto-arrange-btn");
  const resetWidgetsBtn = document.getElementById("widgets-reset-btn");

  const widgetRegistry = new Map();
  let widgetState = {
    initialized: false,
    nextSeq: 1,
    instances: []
  };
  let clockIntervalId = null;

  function clamp(v, min, max) {
    return v < min ? min : (v > max ? max : v);
  }

  function getWorkArea() {
    const vw = document.documentElement.clientWidth || globalScope.innerWidth || 1280;
    const vh = document.documentElement.clientHeight || globalScope.innerHeight || 800;
    const barEl = document.getElementById("afos-system-bar");
    const dockEl = document.getElementById("afos-app-dock");
    const topBarH = barEl ? (barEl.offsetHeight || 36) : 36;
    const dockClearance = dockEl ? Math.max(76, (vh - dockEl.getBoundingClientRect().top) + 12) : 84;
    return {
      left: 12,
      top: topBarH + 12,
      right: Math.max(240, vw - 12),
      bottom: Math.max(topBarH + 180, vh - dockClearance),
      vw,
      vh
    };
  }

  function rectsOverlap(a, b, pad = 10) {
    return !(
      a.x + a.width + pad <= b.x ||
      b.x + b.width + pad <= a.x ||
      a.y + a.height + pad <= b.y ||
      b.y + b.height + pad <= a.y
    );
  }

  function getProtectedIconRects() {
    const rects = [];
    document.querySelectorAll(".desktop .icon-column .icon").forEach(el => {
      if (el.offsetParent === null) return;
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) {
        rects.push({ x: r.left, y: r.top, width: r.width, height: r.height });
      }
    });
    return rects;
  }

  function getOccupiedRects(excludeInstanceId = null) {
    const occupied = getProtectedIconRects();
    widgetState.instances.forEach(inst => {
      if (inst.instanceId !== excludeInstanceId) {
        occupied.push({ x: inst.x, y: inst.y, width: inst.width, height: inst.height });
      }
    });
    return occupied;
  }

  function clampWidgetRect(rect, def) {
    const area = getWorkArea();
    const minW = def?.minWidth || 180;
    const maxW = Math.min(def?.maxWidth || 440, area.right - area.left);
    const minH = def?.minHeight || 110;
    const maxH = Math.min(def?.maxHeight || 420, area.bottom - area.top);
    const width = clamp(Math.round(rect.width || def?.defaultWidth || 230), minW, Math.max(minW, maxW));
    const height = clamp(Math.round(rect.height || def?.defaultHeight || 140), minH, Math.max(minH, maxH));
    const maxX = Math.max(area.left, area.right - width);
    const maxY = Math.max(area.top, area.bottom - height);
    return {
      x: clamp(Math.round(rect.x), area.left, maxX),
      y: clamp(Math.round(rect.y), area.top, maxY),
      width,
      height
    };
  }

  function findNonOverlappingSlot(width, height, excludeInstanceId = null, preferRight = true) {
    const area = getWorkArea();
    const occupied = getOccupiedRects(excludeInstanceId);
    const step = 20;
    const cols = [];
    const maxX = Math.max(area.left, area.right - width);
    if (preferRight) {
      for (let x = maxX; x >= area.left; x -= step) cols.push(x);
    } else {
      for (let x = area.left; x <= maxX; x += step) cols.push(x);
    }
    const maxY = Math.max(area.top, area.bottom - height);
    for (const x of cols) {
      for (let y = area.top; y <= maxY; y += step) {
        const cand = { x, y, width, height };
        if (!occupied.some(o => rectsOverlap(cand, o, 10))) {
          return cand;
        }
      }
    }
    return {
      x: maxX,
      y: area.top,
      width,
      height
    };
  }

  function resolveWidgetOverlap(inst, desiredRect) {
    const def = widgetRegistry.get(inst.typeId);
    const clamped = clampWidgetRect(desiredRect, def);
    const occupied = getOccupiedRects(inst.instanceId);
    if (!occupied.some(o => rectsOverlap(clamped, o, 8))) {
      return clamped;
    }

    const area = getWorkArea();
    const maxX = Math.max(area.left, area.right - clamped.width);
    const maxY = Math.max(area.top, area.bottom - clamped.height);
    let best = null;
    let bestDist = Infinity;

    for (let x = area.left; x <= maxX; x += 18) {
      for (let y = area.top; y <= maxY; y += 18) {
        const cand = { x, y, width: clamped.width, height: clamped.height };
        if (occupied.some(o => rectsOverlap(cand, o, 8))) continue;
        const d = Math.hypot(x - clamped.x, y - clamped.y);
        if (d < bestDist) {
          bestDist = d;
          best = cand;
        }
      }
    }
    return best || clamped;
  }

  function saveState() {
    try {
      localStorage.setItem(STATE_STORAGE_KEY, JSON.stringify(widgetState));
    } catch (_) {}
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STATE_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object" && Array.isArray(parsed.instances)) {
          widgetState = {
            initialized: Boolean(parsed.initialized),
            nextSeq: Number(parsed.nextSeq) || (parsed.instances.length + 1),
            instances: parsed.instances.filter(it => it && widgetRegistry.has(it.typeId))
          };
          return;
        }
      }
    } catch (_) {}

    // Default starter layout on very first visit (right side, clear of desktop icons)
    widgetState = { initialized: true, nextSeq: 1, instances: [] };
    addWidget("clock-date", { silent: true, persist: false });
    addWidget("todo", { silent: true, persist: false });
    saveState();
  }

  function registerWidgetType(def) {
    if (!def || !def.id || typeof def.render !== "function") return;
    widgetRegistry.set(def.id, {
      minWidth: 190,
      minHeight: 110,
      maxWidth: 440,
      maxHeight: 420,
      resizable: true,
      allowMultiple: false,
      ...def
    });
  }

  // -----------------------------
  // BUILT-IN EXTENSIBLE WIDGET LIBRARY
  // -----------------------------

  registerWidgetType({
    id: "clock-date",
    name: "Clock & Date",
    category: "Time",
    description: "Live clock and current date with 12h / 24h format toggle.",
    defaultWidth: 236,
    defaultHeight: 122,
    minWidth: 200,
    minHeight: 108,
    resizable: true,
    allowMultiple: false,
    defaultPrefs: { hour24: false },
    render: (bodyEl, inst, helpers) => {
      const wrap = document.createElement("div");
      wrap.className = "mw-clock-wrap";

      const timeEl = document.createElement("div");
      timeEl.className = "mw-clock-time";
      const dateEl = document.createElement("div");
      dateEl.className = "mw-clock-date";
      const footer = document.createElement("div");
      footer.className = "mw-widget-subrow";

      const toggleBtn = document.createElement("button");
      toggleBtn.type = "button";
      toggleBtn.className = "mw-chip-btn";
      const syncClock = () => {
        const now = new Date();
        const use24 = Boolean(inst.prefs?.hour24);
        let h = now.getHours();
        const m = String(now.getMinutes()).padStart(2, "0");
        const s = String(now.getSeconds()).padStart(2, "0");
        let suffix = "";
        if (!use24) {
          suffix = h >= 12 ? " PM" : " AM";
          h = h % 12 || 12;
        }
        timeEl.textContent = `${String(h).padStart(2, "0")}:${m}:${s}${suffix}`;
        dateEl.textContent = now.toLocaleDateString(undefined, {
          weekday: "long",
          month: "short",
          day: "numeric"
        });
        toggleBtn.textContent = use24 ? "24H" : "12H";
      };

      toggleBtn.addEventListener("click", () => {
        inst.prefs = { ...(inst.prefs || {}), hour24: !inst.prefs?.hour24 };
        helpers.save();
        syncClock();
        globalScope.afosSoundAndMotion?.play("toggle");
      });

      footer.appendChild(toggleBtn);
      wrap.append(timeEl, dateEl, footer);
      bodyEl.appendChild(wrap);
      syncClock();
      return { tick: syncClock };
    }
  });

  registerWidgetType({
    id: "calendar",
    name: "Calendar",
    category: "Productivity",
    description: "Interactive monthly calendar with month navigation.",
    defaultWidth: 248,
    defaultHeight: 246,
    minWidth: 224,
    minHeight: 220,
    resizable: true,
    allowMultiple: false,
    render: (bodyEl) => {
      const now = new Date();
      let viewYear = now.getFullYear();
      let viewMonth = now.getMonth();
      const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

      const nav = document.createElement("div");
      nav.className = "mw-cal-nav";
      const prev = document.createElement("button");
      prev.type = "button";
      prev.className = "mw-chip-btn";
      prev.textContent = "‹";
      prev.setAttribute("aria-label", "Previous month");
      const title = document.createElement("span");
      title.className = "mw-cal-title";
      const next = document.createElement("button");
      next.type = "button";
      next.className = "mw-chip-btn";
      next.textContent = "›";
      next.setAttribute("aria-label", "Next month");
      nav.append(prev, title, next);

      const wk = document.createElement("div");
      wk.className = "mw-cal-grid mw-cal-weekdays";
      ["M", "T", "W", "T", "F", "S", "S"].forEach(d => {
        const sp = document.createElement("span");
        sp.textContent = d;
        wk.appendChild(sp);
      });

      const grid = document.createElement("div");
      grid.className = "mw-cal-grid";

      const draw = () => {
        title.textContent = `${MONTHS[viewMonth]} ${viewYear}`;
        grid.innerHTML = "";
        const firstDay = new Date(viewYear, viewMonth, 1).getDay();
        const offset = (firstDay + 6) % 7;
        const days = new Date(viewYear, viewMonth + 1, 0).getDate();
        const today = new Date();
        const isCurr = today.getFullYear() === viewYear && today.getMonth() === viewMonth;

        for (let i = 0; i < offset; i++) {
          const pad = document.createElement("span");
          pad.className = "mw-cal-cell is-empty";
          grid.appendChild(pad);
        }
        for (let d = 1; d <= days; d++) {
          const cell = document.createElement("span");
          cell.className = "mw-cal-cell" + (isCurr && today.getDate() === d ? " is-today" : "");
          cell.textContent = String(d);
          grid.appendChild(cell);
        }
      };

      prev.addEventListener("click", () => {
        viewMonth--;
        if (viewMonth < 0) { viewMonth = 11; viewYear--; }
        draw();
      });
      next.addEventListener("click", () => {
        viewMonth++;
        if (viewMonth > 11) { viewMonth = 0; viewYear++; }
        draw();
      });

      bodyEl.append(nav, wk, grid);
      draw();
    }
  });

  registerWidgetType({
    id: "weather",
    name: "Weather (Simulated)",
    category: "Information",
    description: "Simulated local weather widget with °C / °F and city presets.",
    defaultWidth: 236,
    defaultHeight: 152,
    minWidth: 210,
    minHeight: 136,
    resizable: true,
    allowMultiple: false,
    defaultPrefs: { city: "Mumbai", unit: "C" },
    render: (bodyEl, inst, helpers) => {
      const PRESETS = {
        Mumbai: { tempC: 29, cond: "Coastal Breeze", icon: "⛅" },
        Tokyo: { tempC: 16, cond: "Clear Sky", icon: "☀️" },
        London: { tempC: 11, cond: "Light Mist", icon: "🌥️" },
        Seattle: { tempC: 9, cond: "Drizzle", icon: "🌧️" }
      };

      const top = document.createElement("div");
      top.className = "mw-weather-top";
      const iconEl = document.createElement("span");
      iconEl.className = "mw-weather-icon";
      const tempEl = document.createElement("span");
      tempEl.className = "mw-weather-temp";
      const unitBtn = document.createElement("button");
      unitBtn.type = "button";
      unitBtn.className = "mw-chip-btn";
      top.append(iconEl, tempEl, unitBtn);

      const condEl = document.createElement("div");
      condEl.className = "mw-weather-cond";

      const controls = document.createElement("div");
      controls.className = "mw-widget-subrow";
      const citySelect = document.createElement("select");
      citySelect.className = "mw-select";
      citySelect.setAttribute("aria-label", "Select simulated weather city");
      Object.keys(PRESETS).forEach(city => {
        const opt = document.createElement("option");
        opt.value = city;
        opt.textContent = city;
        citySelect.appendChild(opt);
      });
      const simTag = document.createElement("span");
      simTag.className = "mw-muted-tag";
      simTag.textContent = "Simulated";
      controls.append(citySelect, simTag);

      const renderWeather = () => {
        const city = PRESETS[inst.prefs?.city] ? inst.prefs.city : "Mumbai";
        const unit = inst.prefs?.unit === "F" ? "F" : "C";
        const data = PRESETS[city];
        const tempVal = unit === "F" ? Math.round((data.tempC * 9) / 5 + 32) : data.tempC;
        citySelect.value = city;
        iconEl.textContent = data.icon;
        tempEl.textContent = `${tempVal}°${unit}`;
        unitBtn.textContent = unit === "C" ? "°F" : "°C";
        condEl.textContent = `${city} · ${data.cond}`;
      };

      citySelect.addEventListener("change", () => {
        inst.prefs = { ...(inst.prefs || {}), city: citySelect.value };
        helpers.save();
        renderWeather();
      });
      unitBtn.addEventListener("click", () => {
        inst.prefs = { ...(inst.prefs || {}), unit: inst.prefs?.unit === "F" ? "C" : "F" };
        helpers.save();
        renderWeather();
        globalScope.afosSoundAndMotion?.play("toggle");
      });

      bodyEl.append(top, condEl, controls);
      renderWeather();
    }
  });

  registerWidgetType({
    id: "notes",
    name: "Quick Notes",
    category: "Productivity",
    description: "Persistent sticky note widget saved locally on Monterey.",
    defaultWidth: 244,
    defaultHeight: 186,
    minWidth: 200,
    minHeight: 140,
    resizable: true,
    allowMultiple: false,
    render: (bodyEl) => {
      const ta = document.createElement("textarea");
      ta.className = "mw-notes-area";
      ta.placeholder = "Jot a quick note...";
      ta.setAttribute("aria-label", "Quick Notes widget");
      try {
        ta.value = localStorage.getItem(NOTES_WIDGET_KEY) || "";
      } catch (_) {}

      const status = document.createElement("div");
      status.className = "mw-muted-tag";
      status.textContent = "Saved locally";

      ta.addEventListener("input", () => {
        try {
          localStorage.setItem(NOTES_WIDGET_KEY, ta.value);
        } catch (_) {}
        status.textContent = `Saved (${ta.value.length} chars)`;
      });

      bodyEl.append(ta, status);
    }
  });

  registerWidgetType({
    id: "todo",
    name: "To-Do List",
    category: "Productivity",
    description: "Manage persistent desktop tasks with check-off and delete.",
    defaultWidth: 250,
    defaultHeight: 224,
    minWidth: 215,
    minHeight: 165,
    resizable: true,
    allowMultiple: false,
    render: (bodyEl) => {
      let items = [];
      try {
        const raw = localStorage.getItem(TODO_WIDGET_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) items = parsed;
        } else {
          items = [
            { id: "t1", text: "Explore File Explorer (Local Disk A:)", done: false },
            { id: "t2", text: "Customize Monterey Studio", done: false }
          ];
          localStorage.setItem(TODO_WIDGET_KEY, JSON.stringify(items));
        }
      } catch (_) {}

      const saveTodos = () => {
        try { localStorage.setItem(TODO_WIDGET_KEY, JSON.stringify(items)); } catch (_) {}
      };

      const form = document.createElement("form");
      form.className = "mw-todo-form";
      const input = document.createElement("input");
      input.type = "text";
      input.className = "mw-todo-input";
      input.placeholder = "Add task...";
      input.setAttribute("aria-label", "New to-do task");
      const addBtn = document.createElement("button");
      addBtn.type = "submit";
      addBtn.className = "mw-chip-btn";
      addBtn.textContent = "+";
      addBtn.setAttribute("aria-label", "Add task");
      form.append(input, addBtn);

      const list = document.createElement("div");
      list.className = "mw-todo-list";

      const renderList = () => {
        list.innerHTML = "";
        if (items.length === 0) {
          const empty = document.createElement("div");
          empty.className = "mw-muted-tag";
          empty.textContent = "All clear — add a task above.";
          list.appendChild(empty);
          return;
        }
        items.forEach(item => {
          const row = document.createElement("div");
          row.className = "mw-todo-row" + (item.done ? " is-done" : "");
          const cb = document.createElement("input");
          cb.type = "checkbox";
          cb.checked = Boolean(item.done);
          cb.setAttribute("aria-label", item.text);
          cb.addEventListener("change", () => {
            item.done = cb.checked;
            saveTodos();
            renderList();
            globalScope.afosSoundAndMotion?.play("toggle");
          });
          const lbl = document.createElement("span");
          lbl.className = "mw-todo-text";
          lbl.textContent = item.text;
          const del = document.createElement("button");
          del.type = "button";
          del.className = "mw-todo-del";
          del.textContent = "×";
          del.setAttribute("aria-label", `Remove ${item.text}`);
          del.addEventListener("click", () => {
            items = items.filter(x => x.id !== item.id);
            saveTodos();
            renderList();
          });
          row.append(cb, lbl, del);
          list.appendChild(row);
        });
      };

      form.addEventListener("submit", (ev) => {
        ev.preventDefault();
        const txt = (input.value || "").trim();
        if (!txt) return;
        items.unshift({ id: `t_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`, text: txt, done: false });
        input.value = "";
        saveTodos();
        renderList();
        globalScope.afosSoundAndMotion?.play("click");
      });

      bodyEl.append(form, list);
      renderList();
    }
  });

  registerWidgetType({
    id: "system-info",
    name: "System Monitor",
    category: "System",
    description: "Live Monterey status, open apps, and simulated controls.",
    defaultWidth: 240,
    defaultHeight: 158,
    minWidth: 205,
    minHeight: 138,
    resizable: true,
    allowMultiple: false,
    render: (bodyEl) => {
      const grid = document.createElement("div");
      grid.className = "mw-sys-grid";

      const updateMetrics = () => {
        const running = globalScope.afosAppManager ? globalScope.afosAppManager.getRunningApps().length : 0;
        const bar = globalScope.afosSystemBar;
        const wifi = bar ? (bar.isWifiEnabled() ? "Connected" : "Off") : "Connected";
        const vol = bar ? `${bar.getVolumeLevel()}%` : "65%";
        const theme = document.body?.dataset.theme || "dark";
        grid.innerHTML = "";
        [
          ["Environment", "Monterey"],
          ["Theme", theme],
          ["Open Apps", String(running)],
          ["Wi-Fi (Sim)", wifi],
          ["Volume", vol]
        ].forEach(([k, v]) => {
          const r = document.createElement("div");
          r.className = "mw-sys-row";
          const ks = document.createElement("span");
          ks.className = "mw-muted-tag";
          ks.textContent = k;
          const vs = document.createElement("strong");
          vs.textContent = v;
          r.append(ks, vs);
          grid.appendChild(r);
        });
      };

      bodyEl.appendChild(grid);
      updateMetrics();
      return { onEvent: updateMetrics };
    }
  });

  registerWidgetType({
    id: "now-playing",
    name: "Now Playing",
    category: "Media",
    description: "Companion YouTube Music controls (requires YouTube Music window visible for playback).",
    defaultWidth: 282,
    defaultHeight: 178,
    minWidth: 244,
    minHeight: 150,
    maxWidth: 420,
    maxHeight: 260,
    resizable: true,
    allowMultiple: false,
    render: (bodyEl) => {
      const wrap = document.createElement("div");
      wrap.className = "mw-now-playing";

      const top = document.createElement("div");
      top.className = "mw-np-top";

      const thumb = document.createElement("img");
      thumb.className = "mw-np-thumb";
      thumb.src = "assets/icons/ytmusic.svg";
      thumb.alt = "";

      const meta = document.createElement("div");
      meta.className = "mw-np-meta";

      const title = document.createElement("div");
      title.className = "mw-np-title";
      const sub = document.createElement("div");
      sub.className = "mw-np-sub";
      const status = document.createElement("span");
      status.className = "mw-np-status";
      meta.append(title, sub, status);

      top.append(thumb, meta);

      const notice = document.createElement("div");
      notice.className = "mw-np-notice hidden";

      const progWrap = document.createElement("div");
      progWrap.className = "mw-np-progress-wrap";
      const progBar = document.createElement("div");
      progBar.className = "mw-np-progress-bar";
      const progFill = document.createElement("div");
      progFill.className = "mw-np-progress-fill";
      progBar.appendChild(progFill);
      const timeText = document.createElement("span");
      timeText.className = "mw-np-time";
      progWrap.append(progBar, timeText);

      const controls = document.createElement("div");
      controls.className = "mw-np-controls";

      const prevBtn = document.createElement("button");
      prevBtn.type = "button";
      prevBtn.className = "mw-chip-btn";
      prevBtn.textContent = "‹";
      prevBtn.title = "Previous track";
      prevBtn.setAttribute("aria-label", "Previous track");

      const playBtn = document.createElement("button");
      playBtn.type = "button";
      playBtn.className = "mw-chip-btn is-primary";
      playBtn.textContent = "Play";

      const nextBtn = document.createElement("button");
      nextBtn.type = "button";
      nextBtn.className = "mw-chip-btn";
      nextBtn.textContent = "›";
      nextBtn.title = "Next track";
      nextBtn.setAttribute("aria-label", "Next track");

      const openAppBtn = document.createElement("button");
      openAppBtn.type = "button";
      openAppBtn.className = "mw-chip-btn mw-np-open-btn";
      openAppBtn.textContent = "Return to App";

      prevBtn.addEventListener("click", () => globalScope.afosYtMusic?.prevTrack?.());
      playBtn.addEventListener("click", () => globalScope.afosYtMusic?.togglePlayPause?.());
      nextBtn.addEventListener("click", () => globalScope.afosYtMusic?.nextTrack?.());
      openAppBtn.addEventListener("click", () => globalScope.afosYtMusic?.openPlayerWindow?.());

      controls.append(prevBtn, playBtn, nextBtn, openAppBtn);
      wrap.append(top, notice, progWrap, controls);
      bodyEl.appendChild(wrap);

      const fmtSec = (sec) => {
        const s = Number.isFinite(sec) && sec > 0 ? Math.floor(sec) : 0;
        const m = Math.floor(s / 60);
        const r = s % 60;
        return `${m}:${String(r).padStart(2, "0")}`;
      };

      const syncNowPlaying = () => {
        const snap = globalScope.afosYtMusic?.getState?.();
        if (!snap) {
          title.textContent = "YouTube Music";
          sub.textContent = "Open YouTube Music to load a playlist.";
          status.textContent = "Idle";
          status.className = "mw-np-status";
          thumb.src = "assets/icons/ytmusic.svg";
          notice.classList.add("hidden");
          progFill.style.width = "0%";
          timeText.textContent = "0:00 / 0:00";
          playBtn.textContent = "Play";
          playBtn.disabled = false;
          prevBtn.disabled = true;
          nextBtn.disabled = true;
          return;
        }

        const isPlaying = snap.playerState === "playing";
        title.textContent = snap.videoTitle || "No track loaded";
        const metaParts = [];
        if (snap.author) metaParts.push(snap.author);
        if (snap.playlistCount > 0 && snap.playlistIndex >= 0) {
          metaParts.push(`${snap.playlistIndex + 1}/${snap.playlistCount}`);
        } else if (snap.playlistId) {
          metaParts.push(`Playlist ${snap.playlistId}`);
        }
        sub.textContent = metaParts.join(" · ") || "Open YouTube Music to pick a playlist.";

        const nextThumb = snap.thumbnailUrl || "assets/icons/ytmusic.svg";
        if (thumb.getAttribute("src") !== nextThumb) {
          thumb.src = nextThumb;
        }

        status.textContent = snap.errorText ? "Error" : (snap.statusText || "Idle");
        status.className = "mw-np-status" + (isPlaying ? " is-playing" : "") + (snap.errorText ? " is-error" : "");

        const warnMsg = snap.errorText || snap.complianceNotice || (!snap.windowVisible && snap.hasSource
          ? "Player window not visible — reopen YouTube Music to play."
          : "");
        if (warnMsg) {
          notice.textContent = warnMsg;
          notice.classList.remove("hidden");
        } else {
          notice.classList.add("hidden");
        }

        const pct = snap.duration > 0 ? Math.min(100, Math.max(0, (snap.currentTime / snap.duration) * 100)) : 0;
        progFill.style.width = `${pct.toFixed(1)}%`;
        timeText.textContent = `${fmtSec(snap.currentTime)} / ${fmtSec(snap.duration)}`;

        playBtn.textContent = isPlaying ? "Pause" : "Play";
        playBtn.disabled = false;
        prevBtn.disabled = !snap.hasSource || !snap.windowVisible;
        nextBtn.disabled = !snap.hasSource || !snap.windowVisible;
        openAppBtn.textContent = snap.windowVisible ? "Show Player" : "Return to App";
      };

      syncNowPlaying();
      return { onEvent: syncNowPlaying };
    }
  });

  // -----------------------------
  // WIDGET RENDERING & INTERACTION
  // -----------------------------

  const tickCallbacks = new Set();
  const eventCallbacks = new Set();

  function renderDesktopWidgets() {
    if (!layerEl) return;
    tickCallbacks.clear();
    eventCallbacks.clear();
    layerEl.innerHTML = "";

    widgetState.instances.forEach(inst => {
      const def = widgetRegistry.get(inst.typeId);
      if (!def) return;

      const clamped = clampWidgetRect(inst, def);
      inst.x = clamped.x;
      inst.y = clamped.y;
      inst.width = clamped.width;
      inst.height = clamped.height;

      const card = document.createElement("section");
      card.className = "monterey-widget-card";
      card.dataset.instanceId = inst.instanceId;
      card.dataset.widgetType = inst.typeId;
      card.setAttribute("aria-label", `${def.name} widget`);
      card.style.left = `${inst.x}px`;
      card.style.top = `${inst.y}px`;
      card.style.width = `${inst.width}px`;
      card.style.height = `${inst.height}px`;

      const header = document.createElement("div");
      header.className = "monterey-widget-header";

      const title = document.createElement("span");
      title.className = "monterey-widget-title";
      title.textContent = def.name;

      const removeBtn = document.createElement("button");
      removeBtn.type = "button";
      removeBtn.className = "monterey-widget-remove";
      removeBtn.textContent = "×";
      removeBtn.title = `Remove ${def.name}`;
      removeBtn.setAttribute("aria-label", `Remove ${def.name} widget`);
      removeBtn.addEventListener("pointerdown", (ev) => ev.stopPropagation());
      removeBtn.addEventListener("click", (ev) => {
        ev.stopPropagation();
        removeWidget(inst.instanceId);
      });

      header.append(title, removeBtn);

      const body = document.createElement("div");
      body.className = "monterey-widget-body";

      const lifecycle = def.render(body, inst, {
        save: saveState
      });
      if (lifecycle && typeof lifecycle.tick === "function") tickCallbacks.add(lifecycle.tick);
      if (lifecycle && typeof lifecycle.onEvent === "function") eventCallbacks.add(lifecycle.onEvent);

      card.append(header, body);

      // Drag widget by header
      let dragPid = null;
      let startX = 0, startY = 0, baseX = 0, baseY = 0;

      header.addEventListener("pointerdown", (ev) => {
        if (ev.button !== 0 || ev.target.closest("button")) return;
        ev.preventDefault();
        ev.stopPropagation();
        dragPid = ev.pointerId;
        startX = ev.clientX;
        startY = ev.clientY;
        baseX = inst.x;
        baseY = inst.y;
        card.classList.add("is-dragging");
        try { header.setPointerCapture(ev.pointerId); } catch (_) {}
      });

      header.addEventListener("pointermove", (ev) => {
        if (dragPid === null || ev.pointerId !== dragPid) return;
        const area = getWorkArea();
        const nx = clamp(baseX + (ev.clientX - startX), area.left, Math.max(area.left, area.right - inst.width));
        const ny = clamp(baseY + (ev.clientY - startY), area.top, Math.max(area.top, area.bottom - inst.height));
        card.style.left = `${nx}px`;
        card.style.top = `${ny}px`;
      });

      const finishDrag = (ev) => {
        if (dragPid === null || (ev.pointerId !== undefined && ev.pointerId !== dragPid)) return;
        dragPid = null;
        card.classList.remove("is-dragging");
        const desired = {
          x: parseInt(card.style.left, 10) || inst.x,
          y: parseInt(card.style.top, 10) || inst.y,
          width: inst.width,
          height: inst.height
        };
        const prevX = inst.x;
        const prevY = inst.y;
        const resolved = resolveWidgetOverlap(inst, desired);
        inst.x = resolved.x;
        inst.y = resolved.y;
        card.style.left = `${inst.x}px`;
        card.style.top = `${inst.y}px`;
        saveState();
        renderWidgetManagerPanel();
        if (inst.x !== prevX || inst.y !== prevY) {
          document.dispatchEvent(new CustomEvent("afos:widgets-change", { detail: { action: "move", instanceId: inst.instanceId } }));
        }
      };
      header.addEventListener("pointerup", finishDrag);
      header.addEventListener("pointercancel", finishDrag);

      // Resize handle
      if (def.resizable !== false) {
        const resizer = document.createElement("div");
        resizer.className = "monterey-widget-resizer";
        resizer.title = "Resize widget";
        let resPid = null;
        let rStartX = 0, rStartY = 0, rStartW = 0, rStartH = 0;

        resizer.addEventListener("pointerdown", (ev) => {
          if (ev.button !== 0) return;
          ev.preventDefault();
          ev.stopPropagation();
          resPid = ev.pointerId;
          rStartX = ev.clientX;
          rStartY = ev.clientY;
          rStartW = inst.width;
          rStartH = inst.height;
          card.classList.add("is-resizing");
          try { resizer.setPointerCapture(ev.pointerId); } catch (_) {}
        });

        resizer.addEventListener("pointermove", (ev) => {
          if (resPid === null || ev.pointerId !== resPid) return;
          const next = clampWidgetRect({
            x: inst.x,
            y: inst.y,
            width: rStartW + (ev.clientX - rStartX),
            height: rStartH + (ev.clientY - rStartY)
          }, def);
          card.style.width = `${next.width}px`;
          card.style.height = `${next.height}px`;
        });

        const finishResize = (ev) => {
          if (resPid === null || (ev.pointerId !== undefined && ev.pointerId !== resPid)) return;
          resPid = null;
          card.classList.remove("is-resizing");
          const desired = {
            x: inst.x,
            y: inst.y,
            width: parseInt(card.style.width, 10) || inst.width,
            height: parseInt(card.style.height, 10) || inst.height
          };
          const prevW = inst.width;
          const prevH = inst.height;
          const resolved = resolveWidgetOverlap(inst, desired);
          inst.x = resolved.x;
          inst.y = resolved.y;
          inst.width = resolved.width;
          inst.height = resolved.height;
          card.style.left = `${inst.x}px`;
          card.style.top = `${inst.y}px`;
          card.style.width = `${inst.width}px`;
          card.style.height = `${inst.height}px`;
          saveState();
          renderWidgetManagerPanel();
          if (inst.width !== prevW || inst.height !== prevH) {
            document.dispatchEvent(new CustomEvent("afos:widgets-change", { detail: { action: "resize", instanceId: inst.instanceId } }));
          }
        };
        resizer.addEventListener("pointerup", finishResize);
        resizer.addEventListener("pointercancel", finishResize);
        card.appendChild(resizer);
      }

      layerEl.appendChild(card);
    });

    if (clockIntervalId === null && tickCallbacks.size > 0) {
      clockIntervalId = setInterval(() => {
        tickCallbacks.forEach(fn => fn());
      }, 1000);
    } else if (clockIntervalId !== null && tickCallbacks.size === 0) {
      clearInterval(clockIntervalId);
      clockIntervalId = null;
    }

    renderWidgetManagerPanel();
  }

  function renderWidgetManagerPanel() {
    if (activeCountEl) {
      activeCountEl.textContent = `${widgetState.instances.length} active`;
    }

    if (activeListEl) {
      activeListEl.innerHTML = "";
      if (widgetState.instances.length === 0) {
        const empty = document.createElement("div");
        empty.className = "widgets-empty-note";
        empty.textContent = "No active widgets on desktop. Add one from the library below.";
        activeListEl.appendChild(empty);
      } else {
        widgetState.instances.forEach(inst => {
          const def = widgetRegistry.get(inst.typeId);
          if (!def) return;
          const row = document.createElement("div");
          row.className = "widgets-active-row";

          const info = document.createElement("div");
          info.className = "widgets-active-info";
          const name = document.createElement("strong");
          name.textContent = def.name;
          const meta = document.createElement("span");
          meta.textContent = `${inst.width}×${inst.height} · (${inst.x}, ${inst.y})`;
          info.append(name, meta);

          const actions = document.createElement("div");
          actions.className = "widgets-active-actions";

          const focusBtn = document.createElement("button");
          focusBtn.type = "button";
          focusBtn.className = "afos-inline-btn";
          focusBtn.textContent = "Highlight";
          focusBtn.addEventListener("click", () => highlightWidget(inst.instanceId));

          const rmBtn = document.createElement("button");
          rmBtn.type = "button";
          rmBtn.className = "afos-inline-btn";
          rmBtn.textContent = "Remove";
          rmBtn.addEventListener("click", () => removeWidget(inst.instanceId));

          actions.append(focusBtn, rmBtn);
          row.append(info, actions);
          activeListEl.appendChild(row);
        });
      }
    }

    if (libraryGridEl) {
      libraryGridEl.innerHTML = "";
      widgetRegistry.forEach(def => {
        const activeMatches = widgetState.instances.filter(i => i.typeId === def.id);
        const alreadyAdded = activeMatches.length > 0 && !def.allowMultiple;

        const card = document.createElement("div");
        card.className = "widgets-lib-card";
        card.dataset.widgetId = def.id;

        const top = document.createElement("div");
        top.className = "widgets-lib-top";
        const name = document.createElement("strong");
        name.textContent = def.name;
        const cat = document.createElement("span");
        cat.className = "project-chip";
        cat.textContent = def.category;
        top.append(name, cat);

        const desc = document.createElement("p");
        desc.className = "widgets-lib-desc";
        desc.textContent = def.description;

        const footer = document.createElement("div");
        footer.className = "widgets-lib-footer";
        const cap = document.createElement("span");
        cap.className = "mw-muted-tag";
        cap.textContent = def.resizable ? "Resizable" : "Fixed size";

        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = alreadyAdded ? "afos-inline-btn" : "afos-inline-btn is-primary";
        btn.textContent = alreadyAdded ? "Remove" : "Add Widget";
        btn.addEventListener("click", () => {
          if (alreadyAdded) {
            removeWidget(activeMatches[0].instanceId);
          } else {
            addWidget(def.id);
          }
        });

        footer.append(cap, btn);
        card.append(top, desc, footer);
        libraryGridEl.appendChild(card);
      });
    }
  }

  function highlightWidget(instanceId) {
    const card = layerEl?.querySelector(`.monterey-widget-card[data-instance-id="${instanceId}"]`);
    if (!card) return;
    card.classList.remove("is-highlighted");
    void card.offsetWidth;
    card.classList.add("is-highlighted");
    setTimeout(() => card.classList.remove("is-highlighted"), 1200);
  }

  function addWidget(typeId, { silent = false, persist = true } = {}) {
    const def = widgetRegistry.get(typeId);
    if (!def) return null;

    const existing = widgetState.instances.find(i => i.typeId === typeId);
    if (existing && !def.allowMultiple) {
      highlightWidget(existing.instanceId);
      return existing;
    }

    const slot = findNonOverlappingSlot(def.defaultWidth, def.defaultHeight, null, true);
    const inst = {
      instanceId: `w_${def.id}_${widgetState.nextSeq++}`,
      typeId: def.id,
      x: slot.x,
      y: slot.y,
      width: def.defaultWidth,
      height: def.defaultHeight,
      prefs: def.defaultPrefs ? { ...def.defaultPrefs } : {}
    };

    widgetState.initialized = true;
    widgetState.instances.push(inst);
    if (persist) saveState();
    renderDesktopWidgets();

    if (!silent) {
      globalScope.afosSoundAndMotion?.play("open");
      globalScope.afosNotifications?.notify({
        title: "Widgets",
        message: `Added ${def.name} widget to desktop.`,
        category: "application",
        log: true
      });
      document.dispatchEvent(new CustomEvent("afos:widgets-change", { detail: { action: "add", widget: { ...inst } } }));
    }
    return inst;
  }

  function removeWidget(instanceId) {
    const target = widgetState.instances.find(i => i.instanceId === instanceId);
    if (!target) return false;
    const def = widgetRegistry.get(target.typeId);
    widgetState.instances = widgetState.instances.filter(i => i.instanceId !== instanceId);
    saveState();
    renderDesktopWidgets();
    globalScope.afosSoundAndMotion?.play("close");
    document.dispatchEvent(new CustomEvent("afos:widgets-change", { detail: { action: "remove", instanceId, typeId: target.typeId } }));
    if (def) {
      globalScope.afosNotifications?.toast(`Removed ${def.name} widget`);
    }
    return true;
  }

  function autoArrangeWidgets() {
    const arranged = [];
    widgetState.instances.forEach(inst => {
      const def = widgetRegistry.get(inst.typeId);
      if (!def) return;
      const area = getWorkArea();
      const occupied = [...getProtectedIconRects(), ...arranged];
      const step = 20;
      const maxX = Math.max(area.left, area.right - inst.width);
      const maxY = Math.max(area.top, area.bottom - inst.height);
      let placed = { x: maxX, y: area.top, width: inst.width, height: inst.height };
      outer: for (let x = maxX; x >= area.left; x -= step) {
        for (let y = area.top; y <= maxY; y += step) {
          const cand = { x, y, width: inst.width, height: inst.height };
          if (!occupied.some(o => rectsOverlap(cand, o, 12))) {
            placed = cand;
            break outer;
          }
        }
      }
      inst.x = placed.x;
      inst.y = placed.y;
      arranged.push(placed);
    });
    saveState();
    renderDesktopWidgets();
    globalScope.afosSoundAndMotion?.play("toggle");
    document.dispatchEvent(new CustomEvent("afos:widgets-change", { detail: { action: "arrange" } }));
  }

  function resetDefaultWidgets() {
    try { localStorage.removeItem(STATE_STORAGE_KEY); } catch (_) {}
    loadState();
    renderDesktopWidgets();
    globalScope.afosSoundAndMotion?.play("toggle");
    globalScope.afosNotifications?.notify({
      title: "Widgets",
      message: "Default Monterey widgets restored.",
      category: "application",
      log: true
    });
  }

  autoArrangeBtn?.addEventListener("click", autoArrangeWidgets);
  resetWidgetsBtn?.addEventListener("click", resetDefaultWidgets);

  globalScope.addEventListener("resize", () => {
    renderDesktopWidgets();
  });

  ["afos:app-state-change", "afos:tray-change"].forEach(evtName => {
    document.addEventListener(evtName, () => {
      eventCallbacks.forEach(fn => fn());
    });
  });

  document.addEventListener("afos:ytmusic-state", () => {
    eventCallbacks.forEach(fn => fn());
  });

  loadState();
  renderDesktopWidgets();

  globalScope.afosWidgets = Object.freeze({
    registerWidgetType,
    getLibrary: () => Array.from(widgetRegistry.values()).map(d => ({
      id: d.id,
      name: d.name,
      category: d.category,
      description: d.description,
      resizable: d.resizable
    })),
    getActiveWidgets: () => widgetState.instances.map(i => ({ ...i })),
    getActiveCount: () => widgetState.instances.length,
    addWidget,
    removeWidget,
    autoArrange: autoArrangeWidgets,
    resetDefaults: resetDefaultWidgets,
    openManager: () => typeof globalScope.launchApp === "function" && globalScope.launchApp("widgets")
  });
})(window);
