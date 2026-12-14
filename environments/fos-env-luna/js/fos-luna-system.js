// =============================
// LUNA (WINDOWS XP) — CONTROL PANEL, DISPLAY PROPERTIES, SYSTEM PROPERTIES & RECYCLE BIN
// Modularized from fos-luna-explorer.js; reuses window.lunaDesktop, window.lunaExplorer, window.lunaVFS.
// =============================

(function initLunaSystemModules(globalScope) {
  "use strict";

  const desk = globalScope.lunaDesktop;
  const exp = globalScope.lunaExplorer;
  if (!desk) return;

  const XP_ICONS = (exp && exp.icons) ? exp.icons : {
    pictures: "assets/icons/xp/folder-picture.png",
    audio: "assets/icons/xp/folder-audio.png",
    computer: "assets/icons/xp/my-computer.png",
    search: "assets/icons/xp/folder-search.png",
    cmd: "assets/icons/xp/command-prompt.png",
    controlPanel: "assets/icons/xp/control-panel.png",
    folder: "assets/icons/xp/closed-folder.png",
    defaultDoc: "assets/icons/xp/default-document.png"
  };

  function formatSize(bytes) {
    if (exp && typeof exp.formatSize === "function") return exp.formatSize(bytes);
    const n = Number(bytes || 0);
    if (n >= 1048576) return `${(n / 1048576).toFixed(2)} MB`;
    if (n >= 1024) return `${Math.max(1, Math.round(n / 1024))} KB`;
    return `${n} B`;
  }

  // -----------------------------
  // CONTROL PANEL
  // -----------------------------
  const cpWindow = document.getElementById("control-panel-window");
  const cpGridEl = document.getElementById("luna-cp-grid");

  function renderControlPanel() {
    if (!cpGridEl) return;
    cpGridEl.innerHTML = "";
    const grid = document.createElement("div");
    grid.className = "luna-cp-grid";

    const soundOn = globalScope.lunaSounds ? globalScope.lunaSounds.isEnabled() : true;
    const tools = [
      { id: "cp-display", icon: XP_ICONS.pictures, title: "Display", desc: "Change desktop wallpaper and Luna appearance.", run: () => desk.openWindow("display") },
      { id: "cp-sounds", icon: XP_ICONS.audio, title: "Sounds & Audio", desc: `XP sounds are currently ${soundOn ? "On" : "Muted"}. Click to toggle.`, run: () => {
        if (globalScope.lunaSounds) {
          globalScope.lunaSounds.setEnabled(!globalScope.lunaSounds.isEnabled());
          globalScope.lunaSounds.play("click");
          renderControlPanel();
        }
      }},
      { id: "cp-system", icon: XP_ICONS.computer, title: "System", desc: "View AndrewXP version and environment details.", run: () => desk.openWindow("sysprops") },
      { id: "cp-explorer", icon: XP_ICONS.search, title: "Folder Options & Files", desc: "Browse My Computer, Local Disk (C:), and GitHub Drive (D:).", run: () => desk.openWindow("computer") },
      { id: "cp-cmd", icon: XP_ICONS.cmd, title: "Command Prompt", desc: "Open interactive C:\\> terminal.", run: () => desk.openWindow("cmd") },
      { id: "cp-power", icon: XP_ICONS.controlPanel, title: "User & Power", desc: "Log off, restart, or shut down AndrewXP.", run: () => desk.openPowerPopup() }
    ];

    tools.forEach(item => {
      const card = document.createElement("button");
      card.type = "button";
      card.className = "luna-cp-card";
      card.dataset.cpTool = item.id;
      const iconImg = document.createElement("img");
      iconImg.src = item.icon;
      iconImg.alt = "";
      iconImg.className = "luna-cp-card-icon";
      const textWrap = document.createElement("span");
      const strong = document.createElement("strong");
      strong.textContent = item.title;
      const span = document.createElement("span");
      span.textContent = item.desc;
      textWrap.append(strong, span);
      card.append(iconImg, textWrap);
      card.addEventListener("click", () => {
        globalScope.lunaSounds?.play?.("click");
        item.run();
      });
      grid.appendChild(card);
    });
    cpGridEl.appendChild(grid);
  }

  document.getElementById("cp-open-display")?.addEventListener("click", () => desk.openWindow("display"));
  document.getElementById("cp-open-sysprops")?.addEventListener("click", () => desk.openWindow("sysprops"));
  document.getElementById("cp-toggle-sounds")?.addEventListener("click", () => {
    if (globalScope.lunaSounds) {
      globalScope.lunaSounds.setEnabled(!globalScope.lunaSounds.isEnabled());
      renderControlPanel();
    }
  });
  document.getElementById("cp-open-computer")?.addEventListener("click", () => desk.openWindow("computer"));
  document.getElementById("cp-open-cmd")?.addEventListener("click", () => desk.openWindow("cmd"));

  desk.registerWindow({
    id: "control-panel",
    winEl: cpWindow,
    taskBtn: document.getElementById("task-control-panel"),
    minBtn: document.getElementById("cp-minimize"),
    maxBtn: document.getElementById("cp-maximize"),
    closeBtn: document.getElementById("cp-close"),
    defaultLeft: 170,
    defaultTop: 68,
    onOpen: renderControlPanel
  });

  // -----------------------------
  // DISPLAY PROPERTIES (LUNA WALLPAPERS ONLY)
  // -----------------------------
  const dpWindow = document.getElementById("display-props-window");
  const dpPanelEl = document.getElementById("luna-dp-panel");
  const dpOkBtn = document.getElementById("dp-ok-btn");
  const dpCancelBtn = document.getElementById("dp-cancel-btn");
  const dpApplyBtn = document.getElementById("dp-apply-btn");

  let activeDpTab = "desktop";
  let draftWallpaper = desk.getCurrentWallpaper();

  function renderDisplayProps() {
    if (!dpPanelEl) return;
    dpWindow?.querySelectorAll("[data-dp-tab]").forEach(tab => {
      tab.classList.toggle("active", tab.dataset.dpTab === activeDpTab);
    });
    dpPanelEl.innerHTML = "";

    if (activeDpTab === "appearance") {
      dpPanelEl.innerHTML = `
        <p style="font-size:12px;margin-bottom:8px;"><strong>Windows and buttons:</strong> Windows XP Luna (Blue)</p>
        <p style="font-size:12px;margin-bottom:8px;"><strong>Font size:</strong> Normal (Tahoma 11–12px)</p>
        <p style="font-size:11.5px;color:#475569;">Luna appearance preferences are self-contained inside AndrewXP (<code>environments/fos-env-luna/</code>) and persist independently for this environment.</p>
      `;
      return;
    }

    const previewWrap = document.createElement("div");
    previewWrap.className = "luna-dp-monitor-wrap";
    previewWrap.innerHTML = `
      <div class="luna-dp-monitor">
        <div class="luna-dp-screen" style="background-image:url('${draftWallpaper}')">
          <div class="luna-dp-mini-win"></div>
        </div>
      </div>
    `;

    const label = document.createElement("div");
    label.style.fontSize = "11.5px";
    label.style.fontWeight = "700";
    label.style.marginBottom = "4px";
    label.textContent = "Background:";

    const list = document.createElement("div");
    list.className = "luna-dp-list";
    desk.getWallpapers().forEach(wp => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "luna-dp-wp-btn" + (wp.url === draftWallpaper ? " active" : "");
      btn.dataset.wpUrl = wp.url;
      btn.textContent = wp.label;
      btn.addEventListener("click", () => {
        draftWallpaper = wp.url;
        globalScope.lunaSounds?.play?.("click");
        renderDisplayProps();
      });
      list.appendChild(btn);
    });

    dpPanelEl.append(previewWrap, label, list);
  }

  dpWindow?.querySelectorAll("[data-dp-tab]").forEach(tab => {
    tab.addEventListener("click", () => {
      activeDpTab = tab.dataset.dpTab || "desktop";
      renderDisplayProps();
    });
  });

  dpApplyBtn?.addEventListener("click", () => {
    desk.setWallpaper(draftWallpaper, true);
    globalScope.lunaSounds?.play?.("open");
  });
  dpOkBtn?.addEventListener("click", () => {
    desk.setWallpaper(draftWallpaper, true);
    desk.closeWindow("display");
  });
  dpCancelBtn?.addEventListener("click", () => {
    draftWallpaper = desk.getCurrentWallpaper();
    desk.closeWindow("display");
  });

  desk.registerWindow({
    id: "display",
    winEl: dpWindow,
    taskBtn: document.getElementById("task-display"),
    minBtn: document.getElementById("display-props-minimize"),
    closeBtn: document.getElementById("display-props-close"),
    defaultLeft: 230,
    defaultTop: 84,
    onOpen: () => {
      draftWallpaper = desk.getCurrentWallpaper();
      renderDisplayProps();
    }
  });

  // -----------------------------
  // SYSTEM PROPERTIES & RECYCLE BIN
  // -----------------------------
  document.getElementById("sysprops-ok-btn")?.addEventListener("click", () => desk.closeWindow("sysprops"));

  desk.registerWindow({
    id: "sysprops",
    winEl: document.getElementById("sysprops-window"),
    taskBtn: document.getElementById("task-sysprops"),
    minBtn: document.getElementById("sysprops-minimize"),
    closeBtn: document.getElementById("sysprops-close"),
    defaultLeft: 250,
    defaultTop: 96
  });

  // -----------------------------
  // XP CONFIRMATION DIALOG & FUNCTIONAL RECYCLE BIN
  // -----------------------------
  const confirmTitleEl = document.getElementById("luna-confirm-title");
  const confirmHeadEl = document.getElementById("luna-confirm-heading");
  const confirmBodyEl = document.getElementById("luna-confirm-body");
  const confirmYesBtn = document.getElementById("luna-confirm-yes");
  const confirmNoBtn = document.getElementById("luna-confirm-no");
  let pendingConfirmCb = null;

  desk.registerWindow({
    id: "luna-confirm",
    winEl: document.getElementById("luna-confirm-dialog"),
    closeBtn: document.getElementById("luna-confirm-close"),
    defaultLeft: 290,
    defaultTop: 170
  });

  function openXpConfirm({ title, heading, body, onConfirm }) {
    pendingConfirmCb = typeof onConfirm === "function" ? onConfirm : null;
    if (confirmTitleEl) confirmTitleEl.textContent = title || "Confirm";
    if (confirmHeadEl) confirmHeadEl.textContent = heading || "Are you sure?";
    if (confirmBodyEl) confirmBodyEl.textContent = body || "";
    desk.openWindow("luna-confirm");
  }

  confirmYesBtn?.addEventListener("click", () => {
    const cb = pendingConfirmCb;
    pendingConfirmCb = null;
    desk.closeWindow("luna-confirm");
    cb?.();
  });

  confirmNoBtn?.addEventListener("click", () => {
    pendingConfirmCb = null;
    desk.closeWindow("luna-confirm");
  });

  const recycleMain = document.getElementById("luna-recycle-main");
  const recycleStatus = document.getElementById("luna-recycle-status");
  const recycleDetails = document.getElementById("luna-recycle-details");
  const recycleEmptyBtn = document.getElementById("luna-recycle-empty-btn");
  const recycleRestoreBtn = document.getElementById("luna-recycle-restore-btn");
  const recyclePermBtn = document.getElementById("luna-recycle-perm-btn");
  const deskRecycleBtn = document.getElementById("icon-recycle");
  let selectedRecycleId = null;

  function renderRecycleBin() {
    const vfs = globalScope.lunaVFS;
    const items = vfs ? vfs.getRecycleBinItems() : [];
    const summary = vfs ? vfs.getRecycleSummary() : { count: 0, totalBytes: 0 };

    if (selectedRecycleId && !items.some(i => i.recycleId === selectedRecycleId)) {
      selectedRecycleId = null;
    }

    if (deskRecycleBtn) {
      deskRecycleBtn.title = summary.count > 0
        ? `Recycle Bin (${summary.count} item${summary.count === 1 ? "" : "s"})`
        : "Recycle Bin (Empty)";
    }
    if (recycleEmptyBtn) recycleEmptyBtn.disabled = summary.count === 0;
    if (recycleRestoreBtn) recycleRestoreBtn.disabled = !selectedRecycleId;
    if (recyclePermBtn) recyclePermBtn.disabled = !selectedRecycleId;

    const selectedEntry = items.find(i => i.recycleId === selectedRecycleId) || null;
    if (recycleDetails) {
      recycleDetails.innerHTML = "";
      if (selectedEntry) {
        const strong = document.createElement("strong");
        strong.textContent = selectedEntry.name;
        const loc = document.createElement("span");
        loc.textContent = `From: ${selectedEntry.originalPath}`;
        const sz = document.createElement("span");
        sz.textContent = `Size: ${formatSize(selectedEntry.size)}${selectedEntry.kind === "folder" ? ` (${selectedEntry.childCount} child items)` : ""}`;
        recycleDetails.append(strong, loc, sz);
      } else {
        const strong = document.createElement("strong");
        strong.textContent = "Recycle Bin";
        const cnt = document.createElement("span");
        cnt.textContent = `${summary.count} deleted item${summary.count === 1 ? "" : "s"}`;
        const tot = document.createElement("span");
        tot.textContent = `Total size: ${formatSize(summary.totalBytes)}`;
        recycleDetails.append(strong, cnt, tot);
      }
    }

    if (recycleStatus) {
      recycleStatus.textContent = summary.count > 0
        ? `${summary.count} object${summary.count === 1 ? "" : "s"} in Recycle Bin · Total deleted size: ${formatSize(summary.totalBytes)}`
        : "0 objects · Recycle Bin is empty";
    }

    if (!recycleMain) return;
    recycleMain.innerHTML = "";
    if (items.length === 0) {
      recycleMain.innerHTML = `<p class="luna-empty-folder-note">The Recycle Bin is empty. Zero deleted items.</p>`;
      return;
    }

    const table = document.createElement("table");
    table.className = "luna-rb-table";
    table.innerHTML = `
      <thead>
        <tr>
          <th>Name</th>
          <th>Original Location</th>
          <th>Size</th>
          <th>Type</th>
          <th>Date Deleted</th>
          <th>Actions</th>
        </tr>
      </thead>
      <tbody></tbody>
    `;
    const tbody = table.querySelector("tbody");
    items.forEach(entry => {
      const tr = document.createElement("tr");
      tr.className = "luna-rb-row" + (entry.recycleId === selectedRecycleId ? " is-selected" : "");
      tr.dataset.recycleId = entry.recycleId;

      const tdName = document.createElement("td");
      const nameWrap = document.createElement("span");
      nameWrap.className = "luna-rb-name-cell";
      const icon = document.createElement("img");
      icon.src = entry.item?.iconSrc || (entry.kind === "folder" ? XP_ICONS.folder : XP_ICONS.defaultDoc);
      icon.alt = "";
      const txt = document.createElement("span");
      txt.textContent = entry.kind === "folder" && entry.childCount > 0
        ? `${entry.name} (${entry.childCount})`
        : entry.name;
      nameWrap.append(icon, txt);
      tdName.appendChild(nameWrap);

      const tdOrig = document.createElement("td");
      tdOrig.textContent = entry.originalPath;

      const tdSize = document.createElement("td");
      tdSize.textContent = formatSize(entry.size);

      const tdType = document.createElement("td");
      tdType.textContent = entry.typeLabel || entry.kind;

      const tdDate = document.createElement("td");
      tdDate.textContent = new Date(entry.deletedAt).toLocaleString();

      const tdAct = document.createElement("td");
      const acts = document.createElement("span");
      acts.className = "luna-rb-actions";
      const btnRestore = document.createElement("button");
      btnRestore.type = "button";
      btnRestore.className = "luna-rb-mini-btn";
      btnRestore.dataset.rbRestore = entry.recycleId;
      btnRestore.textContent = "Restore";
      btnRestore.addEventListener("click", (ev) => {
        ev.stopPropagation();
        const r = globalScope.lunaVFS?.restoreItem(entry.recycleId);
        if (r?.ok) {
          globalScope.lunaSounds?.play?.("open");
        }
      });

      const btnDel = document.createElement("button");
      btnDel.type = "button";
      btnDel.className = "luna-rb-mini-btn";
      btnDel.dataset.rbDelete = entry.recycleId;
      btnDel.textContent = "Delete";
      btnDel.addEventListener("click", (ev) => {
        ev.stopPropagation();
        requestPermanentDelete(entry);
      });

      acts.append(btnRestore, btnDel);
      tdAct.appendChild(acts);

      tr.append(tdName, tdOrig, tdSize, tdType, tdDate, tdAct);
      tr.addEventListener("click", () => {
        selectedRecycleId = entry.recycleId;
        renderRecycleBin();
      });
      tbody.appendChild(tr);
    });

    recycleMain.appendChild(table);
  }

  function requestPermanentDelete(entry) {
    if (!entry) return;
    openXpConfirm({
      title: "Confirm File Delete",
      heading: `Permanently delete "${entry.name}"?`,
      body: `This will permanently remove "${entry.name}" (${entry.kind === "folder" ? `folder and ${entry.childCount} item(s)` : formatSize(entry.size)}) from your virtual filesystem. It cannot be restored afterward.`,
      onConfirm: () => {
        globalScope.lunaVFS?.permanentDelete(entry.recycleId);
        globalScope.lunaSounds?.play?.("close");
      }
    });
  }

  function requestEmptyRecycleBin() {
    const summary = globalScope.lunaVFS?.getRecycleSummary() || { count: 0 };
    if (summary.count === 0) return;
    openXpConfirm({
      title: "Confirm Multiple File Delete",
      heading: `Empty all ${summary.count} item(s) permanently?`,
      body: `This will permanently delete all ${summary.count} item(s) (${formatSize(summary.totalBytes)}) from the Recycle Bin.`,
      onConfirm: () => {
        globalScope.lunaVFS?.emptyRecycleBin();
        globalScope.lunaSounds?.play?.("close");
      }
    });
  }

  recycleEmptyBtn?.addEventListener("click", requestEmptyRecycleBin);
  document.getElementById("luna-recycle-empty-link")?.addEventListener("click", requestEmptyRecycleBin);
  document.getElementById("luna-recycle-comp-btn")?.addEventListener("click", () => desk.openWindow("computer"));
  document.getElementById("luna-recycle-open-comp")?.addEventListener("click", () => desk.openWindow("computer"));
  recycleRestoreBtn?.addEventListener("click", () => {
    if (!selectedRecycleId) return;
    const r = globalScope.lunaVFS?.restoreItem(selectedRecycleId);
    if (r?.ok) globalScope.lunaSounds?.play?.("open");
  });
  document.getElementById("luna-recycle-restore-selected-link")?.addEventListener("click", () => {
    if (!selectedRecycleId) return;
    const r = globalScope.lunaVFS?.restoreItem(selectedRecycleId);
    if (r?.ok) globalScope.lunaSounds?.play?.("open");
  });
  recyclePermBtn?.addEventListener("click", () => {
    if (!selectedRecycleId) return;
    const entry = globalScope.lunaVFS?.getRecycleBinItems().find(i => i.recycleId === selectedRecycleId);
    if (entry) requestPermanentDelete(entry);
  });

  document.addEventListener("luna:vfs-changed", renderRecycleBin);

  desk.registerWindow({
    id: "recycle",
    winEl: document.getElementById("recycle-window"),
    taskBtn: document.getElementById("task-recycle"),
    minBtn: document.getElementById("recycle-minimize"),
    maxBtn: document.getElementById("recycle-maximize"),
    closeBtn: document.getElementById("recycle-close"),
    defaultLeft: 185,
    defaultTop: 78,
    onOpen: renderRecycleBin
  });

  renderRecycleBin();

  globalScope.lunaControlPanel = Object.freeze({
    open: () => desk.openWindow("control-panel"),
    openDisplay: () => desk.openWindow("display"),
    openSystem: () => desk.openWindow("sysprops"),
    renderRecycleBin,
    openConfirm: openXpConfirm
  });
})(window);
