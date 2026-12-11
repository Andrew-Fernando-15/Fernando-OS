// =============================
// AF-OS MONTEREY — DISCOVERY BEACON UI
// Dedicated floating side-edge interface for the one-time AF-OS Discovery Quest.
// Supports Left/Right persisted screen edges, click & drag-towards-center opening,
// smooth slide animations, live progress indicators, and point-award feedback.
// Powered directly by window.afosQuest (single source of truth).
// =============================

(function initMontereyBeacon(globalScope) {
  const EDGE_STORAGE_KEY = "monterey.beacon.edge.v1";
  const CLICK_MAX_DIST = 8;
  const DRAG_DEADZONE = 10;
  const DRAG_COMMIT_PX = 42;

  const rootEl = document.getElementById("monterey-beacon");
  const tabEl = document.getElementById("monterey-beacon-tab");
  const tabFillEl = document.getElementById("monterey-beacon-tab-fill");
  const tabCountEl = document.getElementById("monterey-beacon-tab-count");
  const tabLabelEl = document.getElementById("monterey-beacon-tab-label");
  const drawerEl = document.getElementById("monterey-beacon-drawer");
  const bodyEl = document.getElementById("monterey-beacon-body");
  const dragGripEl = document.getElementById("monterey-beacon-drag-grip");
  const ptsEl = document.getElementById("monterey-beacon-pts");
  const ptsDeltaEl = document.getElementById("monterey-beacon-pts-delta");
  const edgeLeftBtn = document.getElementById("monterey-beacon-edge-left");
  const edgeRightBtn = document.getElementById("monterey-beacon-edge-right");
  const closeBtn = document.getElementById("monterey-beacon-close-btn");

  if (!rootEl || !tabEl || !drawerEl || !bodyEl) return;

  let currentEdge = loadSavedEdge();
  let expanded = false;
  let lastKnownPoints = null;
  let celebrateTimer = null;
  let deltaTimer = null;
  let suppressNextClick = false;

  function loadSavedEdge() {
    try {
      const saved = localStorage.getItem(EDGE_STORAGE_KEY);
      if (saved === "left" || saved === "right") return saved;
    } catch (_) {}
    return "right";
  }

  function saveEdge(edge) {
    try {
      localStorage.setItem(EDGE_STORAGE_KEY, edge);
    } catch (_) {}
  }

  function getQuestApi() {
    return globalScope.afosQuest || null;
  }

  function animationsAllowed() {
    if (!document.body) return true;
    if (
      document.body.classList.contains("monterey-no-animations") ||
      document.body.classList.contains("reduce-motion")
    ) {
      return false;
    }
    try {
      if (globalScope.matchMedia && globalScope.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        return false;
      }
    } catch (_) {}
    return true;
  }

  function updateSafeBounds() {
    const vw = document.documentElement.clientWidth || globalScope.innerWidth || 1280;
    const vh = document.documentElement.clientHeight || globalScope.innerHeight || 800;
    const barEl = document.getElementById("afos-system-bar");
    const dockEl = document.getElementById("afos-app-dock");

    const topBarBottom = barEl ? Math.max(36, Math.round(barEl.getBoundingClientRect().bottom)) : 36;
    const dockTop = dockEl ? Math.round(dockEl.getBoundingClientRect().top) : vh - 76;
    const safeTop = topBarBottom + 10;
    const safeBottom = Math.min(vh - 10, Math.max(safeTop + 200, dockTop - 10));
    const availableH = Math.max(200, safeBottom - safeTop);
    const centerY = Math.round(safeTop + availableH / 2);

    rootEl.style.setProperty("--monterey-beacon-center-y", `${centerY}px`);
    rootEl.style.setProperty("--monterey-beacon-max-h", `${availableH}px`);
    rootEl.style.setProperty("--monterey-beacon-drawer-max-w", `${Math.max(220, Math.min(368, vw - 46))}px`);
  }

  function syncEdgeClasses() {
    const isLeft = currentEdge === "left";
    rootEl.classList.toggle("is-edge-left", isLeft);
    rootEl.classList.toggle("is-edge-right", !isLeft);
    rootEl.dataset.edge = currentEdge;

    if (edgeLeftBtn) {
      edgeLeftBtn.classList.toggle("is-active", isLeft);
      edgeLeftBtn.setAttribute("aria-pressed", isLeft ? "true" : "false");
    }
    if (edgeRightBtn) {
      edgeRightBtn.classList.toggle("is-active", !isLeft);
      edgeRightBtn.setAttribute("aria-pressed", !isLeft ? "true" : "false");
    }
    if (closeBtn) {
      closeBtn.textContent = isLeft ? "‹ Collapse" : "Collapse ›";
    }
    updateSafeBounds();
  }

  function applyOpenState(shouldOpen, { silent = false } = {}) {
    expanded = Boolean(shouldOpen);
    rootEl.style.transform = "";
    rootEl.classList.remove("is-dragging");
    rootEl.classList.toggle("is-open", expanded);
    rootEl.classList.toggle("is-collapsed", !expanded);

    tabEl.setAttribute("aria-expanded", expanded ? "true" : "false");
    tabEl.setAttribute(
      "aria-label",
      expanded
        ? "Collapse AF-OS Discovery Beacon"
        : "Open AF-OS Discovery Beacon (Click or drag toward center)"
    );
    drawerEl.setAttribute("aria-hidden", expanded ? "false" : "true");

    if (expanded) {
      updateSafeBounds();
      render();
    }
    if (!silent) {
      globalScope.afosSoundAndMotion?.play(expanded ? "open" : "toggle");
    }
    document.dispatchEvent(new CustomEvent("afos:beacon-toggle", {
      detail: { open: expanded, edge: currentEdge }
    }));
  }

  function open(opts) {
    applyOpenState(true, opts);
    return true;
  }

  function close(opts) {
    applyOpenState(false, opts);
    return true;
  }

  function toggle(opts) {
    applyOpenState(!expanded, opts);
    return expanded;
  }

  function setEdge(nextEdge, persist = true) {
    const normalized = nextEdge === "left" ? "left" : "right";
    if (currentEdge === normalized) {
      if (persist) saveEdge(normalized);
      return currentEdge;
    }
    currentEdge = normalized;
    if (persist) saveEdge(normalized);
    rootEl.classList.remove("is-ready");
    syncEdgeClasses();
    void rootEl.offsetWidth;
    globalScope.requestAnimationFrame?.(() => rootEl.classList.add("is-ready"));
    globalScope.afosSoundAndMotion?.play("toggle");
    document.dispatchEvent(new CustomEvent("afos:beacon-edge-change", {
      detail: { edge: currentEdge }
    }));
    return currentEdge;
  }

  function makeBtn(label, { primary = false, danger = false, onClick } = {}) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "afos-inline-btn" + (primary ? " is-primary" : "") + (danger ? " is-subtle" : "");
    btn.textContent = label;
    if (typeof onClick === "function") btn.addEventListener("click", onClick);
    return btn;
  }

  function triggerPointCelebration(deltaPts) {
    if (celebrateTimer) {
      clearTimeout(celebrateTimer);
      celebrateTimer = null;
    }
    if (deltaTimer) {
      clearTimeout(deltaTimer);
      deltaTimer = null;
    }

    rootEl.classList.remove("is-celebrating");
    void rootEl.offsetWidth;
    rootEl.classList.add("is-celebrating");
    celebrateTimer = setTimeout(() => {
      rootEl.classList.remove("is-celebrating");
      celebrateTimer = null;
    }, animationsAllowed() ? 1600 : 350);

    if (ptsDeltaEl && deltaPts > 0) {
      ptsDeltaEl.textContent = `+${deltaPts} pts`;
      ptsDeltaEl.classList.remove("hidden", "is-animating");
      void ptsDeltaEl.offsetWidth;
      ptsDeltaEl.classList.add("is-animating");
      deltaTimer = setTimeout(() => {
        ptsDeltaEl.classList.add("hidden");
        ptsDeltaEl.classList.remove("is-animating");
        deltaTimer = null;
      }, animationsAllowed() ? 1900 : 500);
    }
  }

  function renderCollapsedTab(prog) {
    const pct = Math.max(0, Math.min(100, prog ? prog.percent : 0));
    const isComplete = prog?.status === "completed";
    const isPaused = prog?.status === "paused";
    const isSkipped = prog?.status === "skipped";

    rootEl.classList.toggle("is-completed", isComplete);
    rootEl.classList.toggle("is-paused", isPaused);
    rootEl.classList.toggle("is-skipped", isSkipped);

    if (tabFillEl) {
      tabFillEl.style.height = `${pct}%`;
    }
    if (tabCountEl) {
      tabCountEl.textContent = isComplete
        ? "✓"
        : (prog ? `${prog.completedCount}/${prog.totalCount}` : "0/0");
    }
    if (tabLabelEl) {
      tabLabelEl.textContent = isComplete ? "Done" : (isPaused ? "Paused" : "Quest");
    }

    const tip = prog
      ? `Discovery Beacon · ${prog.completedCount}/${prog.totalCount} (${prog.earnedPoints} pts) · Click or drag toward center`
      : "Discovery Beacon · Click or drag toward center";
    tabEl.title = tip;
  }

  function buildCompletionCard(questApi, prog) {
    const box = document.createElement("section");
    box.className = "monterey-quest-card is-complete is-compact";

    const badge = document.createElement("span");
    badge.className = "monterey-quest-status-pill is-completed";
    badge.textContent = "Journey Complete · Permanent Badge";

    const title = document.createElement("h4");
    title.className = "monterey-quest-obj-title";
    title.textContent = prog.finalReward?.title || "Discovery Master Reward Unlocked";

    const desc = document.createElement("p");
    desc.className = "monterey-quest-copy";
    desc.textContent = `${prog.finalReward?.description || "All Monterey objectives completed."} (${prog.earnedPoints} / ${prog.maxPoints} pts awarded once per profile.)`;

    const row = document.createElement("div");
    row.className = "monterey-quest-actions";
    row.appendChild(
      makeBtn(prog.rewardApplied ? "Re-Apply Reward Wallpaper" : "Apply Reward Wallpaper", {
        primary: true,
        onClick: () => questApi.applyFinalReward()
      })
    );

    box.append(badge, title, desc, row);
    return box;
  }

  function render() {
    const questApi = getQuestApi();
    if (!questApi) return;

    const prog = questApi.getProgress();
    const achievements = questApi.getAchievements();
    const allObjs = questApi.getObjectives();
    const doneSet = new Set(prog.completedObjectives.map(o => o.id));

    if (lastKnownPoints === null) {
      lastKnownPoints = prog.earnedPoints;
    }

    renderCollapsedTab(prog);

    if (ptsEl) {
      ptsEl.textContent = `${prog.earnedPoints} / ${prog.maxPoints} pts`;
    }

    bodyEl.innerHTML = "";

    // Intro + Progress Overview
    const overview = document.createElement("section");
    overview.className = "monterey-beacon-overview";

    const intro = document.createElement("p");
    intro.className = "monterey-quest-copy";
    intro.textContent = prog.subtitle;

    const statusRow = document.createElement("div");
    statusRow.className = "monterey-beacon-status-row";
    const statusPill = document.createElement("span");
    statusPill.className = `monterey-quest-status-pill is-${prog.status}`;
    statusPill.textContent = prog.status.charAt(0).toUpperCase() + prog.status.slice(1);
    const counts = document.createElement("span");
    counts.className = "monterey-quest-metarow";
    counts.textContent = `${prog.completedCount} done · ${prog.remainingObjectives.length} left · ${prog.percent}%`;
    statusRow.append(statusPill, counts);

    const bar = document.createElement("div");
    bar.className = "monterey-quest-bar";
    const fill = document.createElement("div");
    fill.className = "monterey-quest-bar-fill";
    fill.style.width = `${prog.percent}%`;
    bar.appendChild(fill);

    const ctrlRow = document.createElement("div");
    ctrlRow.className = "monterey-quest-actions";
    if (prog.status === "active") {
      ctrlRow.append(
        makeBtn("Pause Quest", { onClick: () => questApi.pause() }),
        makeBtn("Skip (0 pts)", { onClick: () => questApi.skip() })
      );
    } else if (prog.status === "paused") {
      ctrlRow.append(
        makeBtn("Resume Quest", { primary: true, onClick: () => questApi.resume() }),
        makeBtn("Skip (0 pts)", { onClick: () => questApi.skip() })
      );
    } else if (prog.status === "skipped") {
      ctrlRow.append(makeBtn("Resume Progress", { primary: true, onClick: () => questApi.resume() }));
      if (prog.allowRestartAfterSkip) {
        ctrlRow.append(makeBtn("Restart Journey", { onClick: () => questApi.restart() }));
      }
    }

    overview.append(intro, statusRow, bar);
    if (ctrlRow.childElementCount > 0) overview.appendChild(ctrlRow);
    bodyEl.appendChild(overview);

    // Current Objective or Completion Reward
    if (prog.status === "completed") {
      bodyEl.appendChild(buildCompletionCard(questApi, prog));
    } else if (prog.currentObjective) {
      const cur = prog.currentObjective;
      const curCard = document.createElement("section");
      curCard.className = "monterey-quest-card is-compact monterey-beacon-current-card";

      const eyebrow = document.createElement("div");
      eyebrow.className = "monterey-quest-eyebrow";
      eyebrow.textContent = `Current Objective · +${cur.points} pts`;

      const title = document.createElement("h4");
      title.className = "monterey-quest-obj-title";
      title.textContent = cur.title;

      const instr = document.createElement("p");
      instr.className = "monterey-quest-copy";
      instr.textContent = cur.instructions;

      const meta = document.createElement("div");
      meta.className = "monterey-quest-details";
      [
        ["Feature", cur.targetFeature],
        ["Requirement", cur.completionCondition]
      ].forEach(([label, val]) => {
        const line = document.createElement("div");
        line.className = "monterey-quest-detail-line";
        const strong = document.createElement("strong");
        strong.textContent = `${label}: `;
        const span = document.createElement("span");
        span.textContent = val;
        line.append(strong, span);
        meta.appendChild(line);
      });

      const act = document.createElement("div");
      act.className = "monterey-quest-actions";
      act.appendChild(
        makeBtn(`Go to ${cur.targetFeature}`, {
          primary: true,
          onClick: () => {
            if ((document.documentElement.clientWidth || globalScope.innerWidth || 1280) <= 560) {
              close({ silent: true });
            }
            questApi.openObjectiveTarget(cur);
          }
        })
      );

      curCard.append(eyebrow, title, instr, meta, act);
      bodyEl.appendChild(curCard);
    }

    // Completed & Remaining Objectives List
    const objSec = document.createElement("section");
    objSec.className = "monterey-quest-section";
    const objHead = document.createElement("h4");
    objHead.className = "monterey-quest-sec-title";
    objHead.textContent = `Objectives (${prog.completedCount} completed · ${prog.remainingObjectives.length} remaining)`;
    objSec.appendChild(objHead);

    const list = document.createElement("div");
    list.className = "monterey-beacon-obj-list";
    allObjs.forEach((obj, idx) => {
      const isDone = doneSet.has(obj.id);
      const isCur = prog.currentObjective?.id === obj.id;
      const row = document.createElement("div");
      row.className = "monterey-quest-row" + (isDone ? " is-done" : (isCur ? " is-current" : ""));
      row.dataset.objectiveId = obj.id;

      const main = document.createElement("div");
      main.className = "monterey-quest-row-main";
      const t = document.createElement("div");
      t.className = "monterey-quest-row-title";
      t.textContent = `${idx + 1}. ${obj.title}`;
      const sub = document.createElement("div");
      sub.className = "monterey-quest-row-sub";
      sub.textContent = isDone ? `${obj.targetFeature} · Completed` : obj.targetFeature;
      main.append(t, sub);

      const pts = document.createElement("span");
      pts.className = "monterey-quest-row-pts";
      pts.textContent = isDone ? `✓ +${obj.points}` : `+${obj.points} pts`;

      row.append(main, pts);
      list.appendChild(row);
    });
    objSec.appendChild(list);
    bodyEl.appendChild(objSec);

    // Compact Milestones / Achievements
    if (achievements.length > 0) {
      const achSec = document.createElement("section");
      achSec.className = "monterey-quest-section";
      const unlocked = achievements.filter(a => a.unlocked).length;
      const achHead = document.createElement("h4");
      achHead.className = "monterey-quest-sec-title";
      achHead.textContent = `Milestones (${unlocked}/${achievements.length})`;
      achSec.appendChild(achHead);

      const achList = document.createElement("div");
      achList.className = "monterey-beacon-ach-strip";
      achievements.forEach(a => {
        const chip = document.createElement("span");
        chip.className = "monterey-beacon-ach-chip" + (a.unlocked ? " is-unlocked" : "");
        chip.title = a.description;
        chip.textContent = a.unlocked ? `★ ${a.title}` : a.title;
        achList.appendChild(chip);
      });
      achSec.appendChild(achList);
      bodyEl.appendChild(achSec);
    }
  }

  // -----------------------------
  // POINTER CLICK & DRAG-TOWARDS-CENTER INTERACTIONS
  // -----------------------------
  function computeDragShift(edge, startOpen, drawerW, dx) {
    const towardsCenter = edge === "right" ? -dx : dx;
    if (!startOpen) {
      const clamped = Math.max(0, Math.min(drawerW, towardsCenter));
      return edge === "right" ? (drawerW - clamped) : (-drawerW + clamped);
    }
    const pullToClose = Math.max(0, Math.min(drawerW, -towardsCenter));
    return edge === "right" ? pullToClose : -pullToClose;
  }

  function attachSwipeHandle(handleEl, { allowClickToggle = false } = {}) {
    if (!handleEl) return;

    handleEl.addEventListener("pointerdown", (ev) => {
      if (ev.button !== undefined && ev.button !== 0 && ev.pointerType === "mouse") return;
      if (ev.target && ev.target.closest("button") && ev.target.closest("button") !== tabEl) return;

      const pointerId = ev.pointerId;
      const startX = ev.clientX;
      const startY = ev.clientY;
      const startOpen = expanded;
      const edgeAtStart = currentEdge;
      const drawerW = Math.max(220, drawerEl.offsetWidth || 348);
      let dragging = false;
      let maxMoved = 0;
      let lastDx = 0;

      if (typeof handleEl.setPointerCapture === "function" && pointerId !== undefined) {
        try { handleEl.setPointerCapture(pointerId); } catch (_) {}
      }

      const onMove = (moveEv) => {
        if (pointerId !== undefined && moveEv.pointerId !== undefined && moveEv.pointerId !== pointerId) return;
        const dx = moveEv.clientX - startX;
        const dy = moveEv.clientY - startY;
        const dist = Math.hypot(dx, dy);
        if (dist > maxMoved) maxMoved = dist;
        lastDx = dx;

        if (!dragging && dist >= DRAG_DEADZONE && Math.abs(dx) >= Math.abs(dy) * 0.75) {
          dragging = true;
          rootEl.classList.add("is-dragging");
        }

        if (dragging) {
          const shiftX = computeDragShift(edgeAtStart, startOpen, drawerW, dx);
          rootEl.style.transform = `translate3d(${Math.round(shiftX)}px, -50%, 0)`;
        }
      };

      const onEnd = (endEv) => {
        if (pointerId !== undefined && endEv.pointerId !== undefined && endEv.pointerId !== pointerId) return;
        globalScope.removeEventListener("pointermove", onMove);
        globalScope.removeEventListener("pointerup", onEnd);
        globalScope.removeEventListener("pointercancel", onEnd);

        const finalDx = (typeof endEv.clientX === "number" ? endEv.clientX - startX : lastDx);
        const finalDy = (typeof endEv.clientY === "number" ? endEv.clientY - startY : 0);
        const totalDist = Math.max(maxMoved, Math.hypot(finalDx, finalDy));
        const towardsCenter = edgeAtStart === "right" ? -finalDx : finalDx;

        rootEl.style.transform = "";
        rootEl.classList.remove("is-dragging");

        if (totalDist <= CLICK_MAX_DIST && allowClickToggle) {
          suppressNextClick = true;
          setTimeout(() => { suppressNextClick = false; }, 120);
          toggle();
          return;
        }

        if (dragging) {
          suppressNextClick = true;
          setTimeout(() => { suppressNextClick = false; }, 120);
          if (!startOpen) {
            if (towardsCenter >= DRAG_COMMIT_PX) {
              open();
            } else {
              close({ silent: true });
            }
          } else {
            if (-towardsCenter >= DRAG_COMMIT_PX) {
              close();
            } else {
              open({ silent: true });
            }
          }
        }
      };

      globalScope.addEventListener("pointermove", onMove);
      globalScope.addEventListener("pointerup", onEnd);
      globalScope.addEventListener("pointercancel", onEnd);
    });
  }

  attachSwipeHandle(tabEl, { allowClickToggle: true });
  attachSwipeHandle(dragGripEl, { allowClickToggle: false });

  // Keyboard or direct programmatic .click() support on #monterey-beacon-tab
  tabEl.addEventListener("click", (ev) => {
    if (suppressNextClick) {
      ev.preventDefault();
      return;
    }
    toggle();
  });

  tabEl.addEventListener("keydown", (ev) => {
    if (ev.key === "Enter" || ev.key === " ") {
      ev.preventDefault();
      toggle();
    }
  });

  document.addEventListener("keydown", (ev) => {
    if (ev.key === "Escape" && expanded) {
      close();
    }
  });

  closeBtn?.addEventListener("click", () => close());
  edgeLeftBtn?.addEventListener("click", () => setEdge("left", true));
  edgeRightBtn?.addEventListener("click", () => setEdge("right", true));

  document.addEventListener("afos:quest-change", (ev) => {
    const reason = ev?.detail?.reason || "";
    const prog = ev?.detail?.progress || getQuestApi()?.getProgress?.();
    const nextPts = prog ? prog.earnedPoints : lastKnownPoints;
    const deltaPts = (lastKnownPoints !== null && typeof nextPts === "number")
      ? Math.max(0, nextPts - lastKnownPoints)
      : 0;
    lastKnownPoints = typeof nextPts === "number" ? nextPts : lastKnownPoints;

    render();

    if (reason === "objective-completed") {
      triggerPointCelebration(deltaPts);
    }
  });

  document.addEventListener("afos:user-personalization-action", updateSafeBounds);
  document.addEventListener("afos:sound-motion-change", render);
  globalScope.addEventListener("resize", updateSafeBounds);

  syncEdgeClasses();
  applyOpenState(false, { silent: true });
  render();
  void rootEl.offsetWidth;
  if (typeof globalScope.requestAnimationFrame === "function") {
    globalScope.requestAnimationFrame(() => {
      globalScope.requestAnimationFrame(() => rootEl.classList.add("is-ready"));
    });
  } else {
    rootEl.classList.add("is-ready");
  }

  globalScope.afosBeacon = Object.freeze({
    el: rootEl,
    tabEl,
    drawerEl,
    open,
    close,
    toggle,
    isOpen: () => expanded,
    getEdge: () => currentEdge,
    setEdge,
    render
  });
})(window);
