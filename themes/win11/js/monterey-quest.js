// =============================
// AF-OS MONTEREY — DISCOVERY QUEST & ACHIEVEMENTS ENGINE
// Configurable one-time guided exploration engine powering Discovery Beacon.
// Enforces deduplicated point awards, persistent progress, pause/resume, skip, and
// configurable final reward unlocking.
// =============================

(function initMontereyQuestEngine(globalScope) {
  const STORAGE_KEY = "monterey.quest.state.v1";

  const windowBodyEl = document.getElementById("monterey-quest-window-body");

  let activeQuestConfig = normalizeQuestConfig(
    typeof afosQuestConfig !== "undefined" ? afosQuestConfig : {}
  );
  let activeAchievementsConfig = normalizeAchievements(
    typeof afosAchievementsConfig !== "undefined" ? afosAchievementsConfig : []
  );

  let state = createDefaultState();
  let registeredEvents = new Set();
  const eventHandlerMap = new Map();

  function normalizeAchievements(list) {
    if (!Array.isArray(list)) return [];
    return list
      .filter(a => a && a.id)
      .map(a => ({
        id: String(a.id),
        title: String(a.title || a.id),
        description: String(a.description || ""),
        icon: String(a.icon || "trophy")
      }));
  }

  function normalizeQuestConfig(raw) {
    const objs = Array.isArray(raw?.objectives) ? raw.objectives : [];
    return {
      questId: String(raw?.questId || "monterey-discovery-v1"),
      title: String(raw?.title || "AF-OS Discovery Quest"),
      subtitle: String(raw?.subtitle || "Guided exploration of AF-OS Monterey."),
      allowRestartAfterSkip: raw?.allowRestartAfterSkip !== false,
      allowReplayAfterCompletion: Boolean(raw?.allowReplayAfterCompletion),
      finalReward: raw?.finalReward && typeof raw.finalReward === "object"
        ? {
            id: String(raw.finalReward.id || "monterey-reward"),
            type: String(raw.finalReward.type || "wallpaper+badge"),
            title: String(raw.finalReward.title || "Discovery Master Reward"),
            description: String(raw.finalReward.description || ""),
            wallpaperKey: String(raw.finalReward.wallpaperKey || "monterey-aurora-reward"),
            achievementId: String(raw.finalReward.achievementId || "monterey-discovery-master")
          }
        : null,
      objectives: objs
        .filter(o => o && o.id)
        .map((o, idx) => ({
          id: String(o.id),
          order: Number.isFinite(Number(o.order)) ? Number(o.order) : idx + 1,
          title: String(o.title || o.id),
          description: String(o.description || ""),
          instructions: String(o.instructions || ""),
          targetFeature: String(o.targetFeature || "Monterey"),
          targetAction: String(o.targetAction || ""),
          completionCondition: String(o.completionCondition || ""),
          points: Math.max(0, Math.round(Number(o.points) || 0)),
          available: o.available !== false,
          isAvailable: typeof o.isAvailable === "function" ? o.isAvailable : null,
          achievementId: o.achievementId ? String(o.achievementId) : null,
          eventNames: Array.isArray(o.eventNames) ? o.eventNames.map(String) : [],
          validate: typeof o.validate === "function" ? o.validate : null
        }))
        .sort((a, b) => a.order - b.order)
    };
  }

  function createDefaultState() {
    return {
      questId: activeQuestConfig.questId,
      status: "active", // active | paused | skipped | completed
      completedIds: [],
      awardedPointIds: [],
      earnedPoints: 0,
      skippedAt: null,
      completedAt: null,
      rewardUnlocked: false,
      rewardApplied: false,
      achievementsUnlocked: [] // [{ id, unlockedAt }]
    };
  }

  function getAvailableObjectives() {
    return activeQuestConfig.objectives.filter(obj => {
      if (obj.available === false) return false;
      if (typeof obj.isAvailable === "function") {
        try { return Boolean(obj.isAvailable()); } catch (_) { return false; }
      }
      return true;
    });
  }

  function recomputeEarnedPoints() {
    const objMap = new Map(activeQuestConfig.objectives.map(o => [o.id, o]));
    const uniqueAwarded = Array.from(new Set(state.awardedPointIds || []));
    state.awardedPointIds = uniqueAwarded;
    let total = 0;
    uniqueAwarded.forEach(id => {
      const def = objMap.get(id);
      if (def) total += def.points;
    });
    state.earnedPoints = total;
  }

  function getStorageKey() {
    const qid = activeQuestConfig?.questId || "monterey-discovery-v1";
    return qid === "monterey-discovery-v1" ? STORAGE_KEY : `${STORAGE_KEY}.${qid}`;
  }

  function saveState() {
    recomputeEarnedPoints();
    try {
      localStorage.setItem(getStorageKey(), JSON.stringify(state));
    } catch (_) {}
  }

  function loadState() {
    const base = createDefaultState();
    try {
      const raw = localStorage.getItem(getStorageKey());
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object" && (!parsed.questId || parsed.questId === activeQuestConfig.questId)) {
          const validIds = new Set(activeQuestConfig.objectives.map(o => o.id));
          const achIds = new Set(activeAchievementsConfig.map(a => a.id));
          base.status = ["active", "paused", "skipped", "completed"].includes(parsed.status)
            ? parsed.status
            : "active";
          base.completedIds = Array.isArray(parsed.completedIds)
            ? Array.from(new Set(parsed.completedIds.filter(id => validIds.has(id))))
            : [];
          base.awardedPointIds = Array.isArray(parsed.awardedPointIds)
            ? Array.from(new Set(parsed.awardedPointIds.filter(id => validIds.has(id))))
            : [];
          base.skippedAt = parsed.skippedAt || null;
          base.completedAt = parsed.completedAt || null;
          base.rewardUnlocked = Boolean(parsed.rewardUnlocked || base.status === "completed");
          base.rewardApplied = Boolean(parsed.rewardApplied);
          if (Array.isArray(parsed.achievementsUnlocked)) {
            const seenAch = new Set();
            base.achievementsUnlocked = parsed.achievementsUnlocked
              .filter(a => a && a.id && achIds.has(a.id) && !seenAch.has(a.id) && seenAch.add(a.id))
              .map(a => ({ id: a.id, unlockedAt: a.unlockedAt || Date.now() }));
          }
        }
      }
    } catch (_) {}

    state = base;
    recomputeEarnedPoints();
    reconcileCompletionStatus(false);
    saveState();
  }

  function getCompletedSet() {
    return new Set(state.completedIds);
  }

  function getCurrentObjective() {
    if (state.status === "completed") return null;
    const avail = getAvailableObjectives();
    const done = getCompletedSet();
    return avail.find(o => !done.has(o.id)) || null;
  }

  function getProgress() {
    const avail = getAvailableObjectives();
    const done = getCompletedSet();
    const completedList = avail.filter(o => done.has(o.id));
    const remainingList = avail.filter(o => !done.has(o.id));
    const maxPoints = avail.reduce((sum, o) => sum + o.points, 0);
    const total = avail.length;
    const completedCount = completedList.length;
    const percent = total > 0 ? Math.round((completedCount / total) * 100) : 0;

    return {
      questId: activeQuestConfig.questId,
      title: activeQuestConfig.title,
      subtitle: activeQuestConfig.subtitle,
      status: state.status,
      completedCount,
      totalCount: total,
      percent,
      earnedPoints: state.earnedPoints,
      maxPoints,
      currentObjective: getCurrentObjective(),
      completedObjectives: completedList,
      remainingObjectives: remainingList,
      rewardUnlocked: state.rewardUnlocked,
      rewardApplied: state.rewardApplied,
      finalReward: activeQuestConfig.finalReward,
      allowRestartAfterSkip: activeQuestConfig.allowRestartAfterSkip
    };
  }

  function getAchievements() {
    const unlockedMap = new Map(state.achievementsUnlocked.map(a => [a.id, a.unlockedAt]));
    return activeAchievementsConfig.map(a => ({
      ...a,
      unlocked: unlockedMap.has(a.id),
      unlockedAt: unlockedMap.get(a.id) || null
    }));
  }

  function unlockAchievement(achievementId, { silent = false } = {}) {
    if (!achievementId) return false;
    const def = activeAchievementsConfig.find(a => a.id === achievementId);
    if (!def) return false;
    if (state.achievementsUnlocked.some(a => a.id === achievementId)) return false;

    state.achievementsUnlocked.push({ id: def.id, unlockedAt: Date.now() });
    if (!silent) {
      globalScope.afosNotifications?.notify({
        title: `Achievement Unlocked: ${def.title}`,
        message: def.description,
        category: "quest",
        actionLabel: "View Badges",
        actionType: "open-quest",
        log: true
      });
    }
    return true;
  }

  function emitQuestChange(reason = "update") {
    renderAllViews();
    document.dispatchEvent(new CustomEvent("afos:quest-change", {
      detail: {
        reason,
        progress: getProgress(),
        achievements: getAchievements()
      }
    }));
  }

  function reconcileCompletionStatus(notifyCompletion = true) {
    if (state.status === "completed") {
      state.rewardUnlocked = true;
      return true;
    }
    const avail = getAvailableObjectives();
    const done = getCompletedSet();
    if (avail.length > 0 && avail.every(o => done.has(o.id))) {
      const wasCompleted = state.status === "completed";
      state.status = "completed";
      if (!state.completedAt) state.completedAt = Date.now();
      state.rewardUnlocked = true;
      if (activeQuestConfig.finalReward?.achievementId) {
        unlockAchievement(activeQuestConfig.finalReward.achievementId, { silent: !notifyCompletion || wasCompleted });
      }
      if (!wasCompleted && notifyCompletion) {
        globalScope.afosSoundAndMotion?.play("notify");
        globalScope.afosNotifications?.notify({
          title: "Discovery Quest Complete!",
          message: `All ${avail.length} objectives cleared (${state.earnedPoints} pts). Reward unlocked: ${activeQuestConfig.finalReward?.title || "Monterey Aurora Wallpaper"}.`,
          category: "quest",
          actionLabel: "Claim Reward",
          actionType: "open-quest",
          log: true
        });
        globalScope.afosPersonalization?.refreshWallpaperPicker?.();
      }
      return true;
    }
    return false;
  }

  function completeCurrentObjectiveIfMatching(eventName, detail) {
    if (state.status !== "active") return false;
    const current = getCurrentObjective();
    if (!current) return false;
    if (!current.eventNames.includes(eventName)) return false;

    if (typeof current.validate === "function") {
      try {
        if (!current.validate(detail, getProgress())) return false;
      } catch (_) {
        return false;
      }
    }

    if (state.completedIds.includes(current.id)) return false;

    state.completedIds.push(current.id);

    // Strictly prevent duplicate point farming
    let pointsAwardedNow = 0;
    if (!state.awardedPointIds.includes(current.id)) {
      state.awardedPointIds.push(current.id);
      pointsAwardedNow = current.points;
    }
    recomputeEarnedPoints();

    if (state.completedIds.length >= 1) {
      unlockAchievement("first-step", { silent: false });
    }
    if (current.achievementId) {
      unlockAchievement(current.achievementId, { silent: false });
    }

    const finishedAll = reconcileCompletionStatus(true);
    saveState();

    if (!finishedAll) {
      globalScope.afosSoundAndMotion?.play("notify");
      const ptsCopy = pointsAwardedNow > 0 ? `+${pointsAwardedNow} pts` : "Previously earned points retained";
      globalScope.afosNotifications?.notify({
        title: `Quest Step Complete: ${current.title}`,
        message: `${ptsCopy} · Total: ${state.earnedPoints} pts`,
        category: "quest",
        actionLabel: "Next Step",
        actionType: "open-quest",
        log: true
      });
    }

    emitQuestChange("objective-completed");
    return true;
  }

  function bindEventListeners() {
    // Detach previous listeners if reconfigured
    eventHandlerMap.forEach((fn, evtName) => {
      document.removeEventListener(evtName, fn);
    });
    eventHandlerMap.clear();
    registeredEvents.clear();

    activeQuestConfig.objectives.forEach(obj => {
      obj.eventNames.forEach(evtName => registeredEvents.add(evtName));
    });

    registeredEvents.forEach(evtName => {
      const listener = (ev) => {
        completeCurrentObjectiveIfMatching(evtName, ev?.detail || null);
      };
      eventHandlerMap.set(evtName, listener);
      document.addEventListener(evtName, listener);
    });
  }

  function pause() {
    if (state.status !== "active") return false;
    state.status = "paused";
    saveState();
    emitQuestChange("paused");
    globalScope.afosNotifications?.toast("Discovery Quest paused. Your progress is saved.");
    return true;
  }

  function resume() {
    if (state.status === "completed") return false;
    if (state.status === "active") return true;
    state.status = "active";
    reconcileCompletionStatus(false);
    saveState();
    emitQuestChange("resumed");
    globalScope.afosNotifications?.notify({
      title: "Discovery Quest Resumed",
      message: `Resuming at ${getCurrentObjective()?.title || "current objective"} (${state.earnedPoints} pts saved).`,
      category: "quest",
      log: true
    });
    return true;
  }

  function skip() {
    if (state.status === "completed") return false;
    if (state.status === "skipped") return true;
    // Skipping must never award points
    state.status = "skipped";
    state.skippedAt = Date.now();
    saveState();
    emitQuestChange("skipped");
    globalScope.afosNotifications?.notify({
      title: "Discovery Quest Skipped",
      message: "Skipped without awarding points. Your earned progress remains saved.",
      category: "quest",
      log: true
    });
    return true;
  }

  function restart() {
    if (state.status === "completed" && !activeQuestConfig.allowReplayAfterCompletion) {
      return false;
    }
    if (!activeQuestConfig.allowRestartAfterSkip && state.status === "skipped") {
      return false;
    }
    // Reset step progress so skipped journey can be walked again,
    // while keeping awardedPointIds intact so points are NEVER duplicated.
    state.status = "active";
    state.completedIds = [];
    saveState();
    emitQuestChange("restarted");
    globalScope.afosNotifications?.notify({
      title: "Discovery Quest Restarted",
      message: `Starting from Objective 1 (${state.earnedPoints} previously earned pts kept; no duplicate points will be awarded).`,
      category: "quest",
      log: true
    });
    return true;
  }

  function applyFinalReward() {
    if (!state.rewardUnlocked) return false;
    const wpKey = activeQuestConfig.finalReward?.wallpaperKey || "monterey-aurora-reward";
    if (globalScope.afosPersonalization && typeof globalScope.afosPersonalization.applyRewardWallpaper === "function") {
      globalScope.afosPersonalization.applyRewardWallpaper(wpKey);
    }
    state.rewardApplied = true;
    saveState();
    emitQuestChange("reward-applied");
    globalScope.afosSoundAndMotion?.play("open");
    globalScope.afosNotifications?.toast("Applied Monterey Aurora Discovery Reward wallpaper!");
    return true;
  }

  function openObjectiveTarget(obj) {
    if (!obj) return;
    globalScope.afosSystemBar?.closeAllPopups?.();
    switch (obj.targetAction) {
      case "desktop-context":
        globalScope.afosNotifications?.toast("Tip: Right-click any empty area of the Monterey desktop.");
        break;
      case "universal-search": {
        const trigger = document.getElementById("afos-search-trigger");
        if (trigger) {
          trigger.click();
          document.getElementById("afos-bar-search-input")?.focus();
        }
        break;
      }
      case "files":
        globalScope.launchApp?.("files");
        break;
      case "widgets":
        globalScope.launchApp?.("widgets");
        break;
      case "quick-settings":
        globalScope.afosSystemBar?.openQuickSettings?.();
        break;
      case "notifications":
        document.getElementById("afos-notif-btn")?.click();
        break;
      case "personalize":
        if (globalScope.afosPortfolioApps?.openSettingsPane) {
          globalScope.afosPortfolioApps.openSettingsPane("appearance");
        } else {
          globalScope.launchApp?.("settings");
        }
        break;
      case "games":
        globalScope.launchApp?.("games");
        break;
      case "terminal":
        globalScope.launchApp?.("terminal");
        break;
      case "snap-layouts":
        if (globalScope.afosSnapLayouts && typeof globalScope.afosSnapLayouts.openForFocusedWindow === "function") {
          if (!globalScope.afosSnapLayouts.openForFocusedWindow()) {
            globalScope.launchApp?.("files");
            globalScope.afosSnapLayouts.openForFocusedWindow();
          }
        }
        break;
      default:
        openBeacon();
        break;
    }
  }

  function openBeacon() {
    globalScope.afosSystemBar?.closeAllPopups?.();
    if (globalScope.afosBeacon && typeof globalScope.afosBeacon.open === "function") {
      globalScope.afosBeacon.open();
      return true;
    }
    return openWindow();
  }

  function openWindow() {
    globalScope.afosSystemBar?.closeAllPopups?.();
    renderFullWindow();
    globalScope.launchApp?.("quest");
    return true;
  }

  // -----------------------------
  // UI RENDERERS (NOTIFICATION CENTER + DEDICATED WINDOW)
  // -----------------------------

  function makeBtn(label, { primary = false, onClick } = {}) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = primary ? "afos-inline-btn is-primary" : "afos-inline-btn";
    btn.textContent = label;
    if (typeof onClick === "function") btn.addEventListener("click", onClick);
    return btn;
  }

  function buildCompletionBanner(prog, compact = false) {
    const box = document.createElement("div");
    box.className = compact ? "monterey-quest-card is-complete is-compact" : "monterey-quest-card is-complete";

    const badge = document.createElement("span");
    badge.className = "monterey-quest-status-pill is-completed";
    badge.textContent = "Journey Complete · Permanent Badge Earned";

    const title = document.createElement("div");
    title.className = "monterey-quest-obj-title";
    title.textContent = prog.finalReward?.title || "Discovery Master Reward Unlocked";

    const desc = document.createElement("p");
    desc.className = "monterey-quest-copy";
    desc.textContent = `${prog.finalReward?.description || "All objectives completed."} (${prog.earnedPoints} / ${prog.maxPoints} pts earned once per profile.)`;

    const actions = document.createElement("div");
    actions.className = "monterey-quest-actions";
    actions.appendChild(
      makeBtn(state.rewardApplied ? "Re-Apply Reward Wallpaper" : "Apply Reward Wallpaper", {
        primary: true,
        onClick: () => applyFinalReward()
      })
    );
    if (compact) {
      actions.appendChild(makeBtn("Open Full View", { onClick: openWindow }));
    }

    box.append(badge, title, desc, actions);
    return box;
  }

  function renderNotificationPanel(container) {
    if (!container) return;
    const prog = getProgress();
    container.innerHTML = "";

    const header = document.createElement("div");
    header.className = "monterey-quest-notif-summary";

    const topRow = document.createElement("div");
    topRow.className = "monterey-quest-toprow";
    const nameEl = document.createElement("strong");
    nameEl.textContent = prog.title;
    const ptsEl = document.createElement("span");
    ptsEl.className = "monterey-quest-pts-pill";
    ptsEl.textContent = `${prog.earnedPoints} / ${prog.maxPoints} pts`;
    topRow.append(nameEl, ptsEl);

    const barTrack = document.createElement("div");
    barTrack.className = "monterey-quest-bar";
    const barFill = document.createElement("div");
    barFill.className = "monterey-quest-bar-fill";
    barFill.style.width = `${prog.percent}%`;
    barTrack.appendChild(barFill);

    const metaRow = document.createElement("div");
    metaRow.className = "monterey-quest-metarow";
    metaRow.textContent = `${prog.completedCount} of ${prog.totalCount} completed · ${prog.percent}% · ${prog.status.toUpperCase()}`;

    header.append(topRow, barTrack, metaRow);
    container.appendChild(header);

    if (prog.status === "completed") {
      container.appendChild(buildCompletionBanner(prog, true));
      return;
    }

    if (prog.status === "paused" || prog.status === "skipped") {
      const notice = document.createElement("div");
      notice.className = "monterey-quest-card is-compact";
      const t = document.createElement("div");
      t.className = "monterey-quest-obj-title";
      t.textContent = prog.status === "paused" ? "Discovery Quest Paused" : "Discovery Quest Skipped";
      const p = document.createElement("p");
      p.className = "monterey-quest-copy";
      p.textContent = prog.status === "skipped"
        ? "No points were awarded for skipping. Saved progress remains intact."
        : `Paused with ${prog.completedCount}/${prog.totalCount} steps complete (${prog.earnedPoints} pts).`;
      const row = document.createElement("div");
      row.className = "monterey-quest-actions";
      row.appendChild(makeBtn("Resume Journey", { primary: true, onClick: resume }));
      if (prog.status === "skipped" && prog.allowRestartAfterSkip) {
        row.appendChild(makeBtn("Restart Journey", { onClick: restart }));
      }
      row.appendChild(makeBtn("Full Quest View", { onClick: openWindow }));
      notice.append(t, p, row);
      container.appendChild(notice);
      return;
    }

    const cur = prog.currentObjective;
    if (cur) {
      const card = document.createElement("div");
      card.className = "monterey-quest-card is-compact";

      const eyebrow = document.createElement("div");
      eyebrow.className = "monterey-quest-eyebrow";
      eyebrow.textContent = `Current Objective (${prog.completedCount + 1}/${prog.totalCount}) · +${cur.points} pts`;

      const title = document.createElement("div");
      title.className = "monterey-quest-obj-title";
      title.textContent = cur.title;

      const instr = document.createElement("p");
      instr.className = "monterey-quest-copy";
      instr.textContent = cur.instructions;

      const actions = document.createElement("div");
      actions.className = "monterey-quest-actions";
      actions.append(
        makeBtn(`Open ${cur.targetFeature}`, { primary: true, onClick: () => openObjectiveTarget(cur) }),
        makeBtn("Full View", { onClick: openWindow }),
        makeBtn("Pause", { onClick: pause }),
        makeBtn("Skip", { onClick: skip })
      );

      card.append(eyebrow, title, instr, actions);
      container.appendChild(card);
    }
  }

  function renderFullWindow(container = windowBodyEl) {
    if (!container) return;
    const prog = getProgress();
    const doneSet = getCompletedSet();
    const achievements = getAchievements();
    container.innerHTML = "";

    // Overview Header
    const hero = document.createElement("section");
    hero.className = "monterey-quest-hero";

    const heroTop = document.createElement("div");
    heroTop.className = "monterey-quest-toprow";
    const titleWrap = document.createElement("div");
    const h2 = document.createElement("h2");
    h2.className = "monterey-quest-title";
    h2.textContent = prog.title;
    const sub = document.createElement("p");
    sub.className = "monterey-quest-copy";
    sub.textContent = prog.subtitle;
    titleWrap.append(h2, sub);

    const stats = document.createElement("div");
    stats.className = "monterey-quest-stats";
    const ptsBadge = document.createElement("span");
    ptsBadge.className = "monterey-quest-pts-pill";
    ptsBadge.textContent = `${prog.earnedPoints} / ${prog.maxPoints} pts`;
    const statusBadge = document.createElement("span");
    statusBadge.className = `monterey-quest-status-pill is-${prog.status}`;
    statusBadge.textContent = prog.status.charAt(0).toUpperCase() + prog.status.slice(1);
    stats.append(ptsBadge, statusBadge);
    heroTop.append(titleWrap, stats);

    const barTrack = document.createElement("div");
    barTrack.className = "monterey-quest-bar";
    const barFill = document.createElement("div");
    barFill.className = "monterey-quest-bar-fill";
    barFill.style.width = `${prog.percent}%`;
    barTrack.appendChild(barFill);

    const ctrlRow = document.createElement("div");
    ctrlRow.className = "monterey-quest-metarow";
    ctrlRow.textContent = `${prog.completedCount} completed · ${prog.remainingObjectives.length} remaining · ${prog.percent}% complete`;

    const topActions = document.createElement("div");
    topActions.className = "monterey-quest-actions";
    if (prog.status === "active") {
      topActions.append(makeBtn("Pause Quest", { onClick: pause }), makeBtn("Skip Journey (0 pts)", { onClick: skip }));
    } else if (prog.status === "paused") {
      topActions.append(makeBtn("Resume Quest", { primary: true, onClick: resume }), makeBtn("Skip Journey (0 pts)", { onClick: skip }));
    } else if (prog.status === "skipped") {
      topActions.appendChild(makeBtn("Resume Saved Progress", { primary: true, onClick: resume }));
      if (prog.allowRestartAfterSkip) {
        topActions.appendChild(makeBtn("Restart Journey", { onClick: restart }));
      }
    }

    hero.append(heroTop, barTrack, ctrlRow, topActions);
    container.appendChild(hero);

    // Current Objective or Completion Banner
    if (prog.status === "completed") {
      container.appendChild(buildCompletionBanner(prog, false));
    } else if (prog.currentObjective) {
      const cur = prog.currentObjective;
      const card = document.createElement("section");
      card.className = "monterey-quest-card";

      const eyebrow = document.createElement("div");
      eyebrow.className = "monterey-quest-eyebrow";
      eyebrow.textContent = `Current Objective · +${cur.points} points`;

      const title = document.createElement("h3");
      title.className = "monterey-quest-obj-title";
      title.textContent = cur.title;

      const desc = document.createElement("p");
      desc.className = "monterey-quest-copy";
      desc.textContent = cur.description;

      const details = document.createElement("div");
      details.className = "monterey-quest-details";
      details.innerHTML = "";
      [
        ["Feature", cur.targetFeature],
        ["Instructions", cur.instructions],
        ["Completion Condition", cur.completionCondition]
      ].forEach(([k, v]) => {
        const line = document.createElement("div");
        line.className = "monterey-quest-detail-line";
        const strong = document.createElement("strong");
        strong.textContent = `${k}: `;
        const span = document.createElement("span");
        span.textContent = v;
        line.append(strong, span);
        details.appendChild(line);
      });

      const act = document.createElement("div");
      act.className = "monterey-quest-actions";
      act.appendChild(makeBtn(`Go to ${cur.targetFeature}`, { primary: true, onClick: () => openObjectiveTarget(cur) }));

      card.append(eyebrow, title, desc, details, act);
      container.appendChild(card);
    }

    // Objectives Sequence List (Completed + Remaining)
    const seqSec = document.createElement("section");
    seqSec.className = "monterey-quest-section";
    const seqHead = document.createElement("h3");
    seqHead.className = "monterey-quest-sec-title";
    seqHead.textContent = "Discovery Sequence";
    seqSec.appendChild(seqHead);

    const list = document.createElement("div");
    list.className = "monterey-quest-list";
    getAvailableObjectives().forEach((obj, idx) => {
      const isDone = doneSet.has(obj.id);
      const isCurrent = prog.currentObjective && prog.currentObjective.id === obj.id;
      const row = document.createElement("div");
      row.className = "monterey-quest-row" + (isDone ? " is-done" : (isCurrent ? " is-current" : ""));
      row.dataset.objectiveId = obj.id;

      const left = document.createElement("div");
      left.className = "monterey-quest-row-main";
      const t = document.createElement("div");
      t.className = "monterey-quest-row-title";
      t.textContent = `${idx + 1}. ${obj.title}`;
      const d = document.createElement("div");
      d.className = "monterey-quest-row-sub";
      d.textContent = obj.completionCondition || obj.instructions;
      left.append(t, d);

      const right = document.createElement("div");
      right.className = "monterey-quest-row-meta";
      const pt = document.createElement("span");
      pt.className = "monterey-quest-row-pts";
      const alreadyEarned = state.awardedPointIds.includes(obj.id);
      pt.textContent = isDone
        ? `Done (+${obj.points} pts)`
        : (alreadyEarned ? `${obj.points} pts (earned)` : `+${obj.points} pts`);
      right.appendChild(pt);

      row.append(left, right);
      list.appendChild(row);
    });
    seqSec.appendChild(list);
    container.appendChild(seqSec);

    // Achievements Gallery
    const achSec = document.createElement("section");
    achSec.className = "monterey-quest-section";
    const unlockedTotal = achievements.filter(a => a.unlocked).length;
    const achHead = document.createElement("h3");
    achHead.className = "monterey-quest-sec-title";
    achHead.textContent = `Achievements (${unlockedTotal} / ${achievements.length})`;
    achSec.appendChild(achHead);

    const achGrid = document.createElement("div");
    achGrid.className = "monterey-ach-grid";
    achievements.forEach(ach => {
      const card = document.createElement("div");
      card.className = "monterey-ach-card " + (ach.unlocked ? "is-unlocked" : "is-locked");
      card.dataset.achievementId = ach.id;

      const t = document.createElement("div");
      t.className = "monterey-ach-title";
      t.textContent = ach.title;

      const desc = document.createElement("div");
      desc.className = "monterey-ach-desc";
      desc.textContent = ach.description;

      const tag = document.createElement("span");
      tag.className = "monterey-ach-tag";
      tag.textContent = ach.unlocked ? "Unlocked" : "Locked";

      card.append(t, desc, tag);
      achGrid.appendChild(card);
    });
    achSec.appendChild(achGrid);
    container.appendChild(achSec);
  }

  function renderAllViews() {
    renderFullWindow(windowBodyEl);
  }

  function configure({ questConfig, achievementsConfig, preserveProgress = true } = {}) {
    if (questConfig) activeQuestConfig = normalizeQuestConfig(questConfig);
    if (achievementsConfig) activeAchievementsConfig = normalizeAchievements(achievementsConfig);
    bindEventListeners();
    if (!preserveProgress) {
      try { localStorage.removeItem(getStorageKey()); } catch (_) {}
      state = createDefaultState();
      reconcileCompletionStatus(false);
      saveState();
    } else {
      loadState();
    }
    emitQuestChange("configured");
  }

  // Handle actionable notifications (View Reward, Next Step, Apply Reward Wallpaper)
  document.addEventListener("afos:notification-action", (ev) => {
    const actionType = ev?.detail?.actionType;
    if (actionType === "open-beacon" || actionType === "open-quest") {
      openBeacon();
    } else if (actionType === "apply-reward-wallpaper") {
      applyFinalReward();
    }
  });

  bindEventListeners();
  loadState();
  emitQuestChange("init");

  globalScope.afosQuest = Object.freeze({
    getState: () => ({
      ...state,
      completedIds: [...state.completedIds],
      awardedPointIds: [...state.awardedPointIds],
      achievementsUnlocked: state.achievementsUnlocked.map(a => ({ ...a }))
    }),
    getProgress,
    getCurrentObjective,
    getObjectives: () => getAvailableObjectives().map(o => ({ ...o })),
    getAllConfiguredObjectives: () => activeQuestConfig.objectives.map(o => ({ ...o })),
    getAchievements,
    getConfig: () => activeQuestConfig,
    isFinalRewardUnlocked: () => Boolean(state.rewardUnlocked),
    configure,
    pause,
    resume,
    skip,
    restart,
    applyFinalReward,
    openObjectiveTarget,
    openBeacon,
    openWindow,
    renderNotificationPanel,
    renderFullWindow
  });
})(window);
