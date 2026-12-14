// =============================
// AF-OS MONTEREY — UNIFIED NOTIFICATION & ERROR SYSTEM
// Modularized from fos-monterey-shell.js; zero shell/window coupling.
// =============================

(function initMontereyNotifications(globalScope) {
  "use strict";

  const afosNotificationStore = [];
  let afosNotifSeq = 0;
  const VALID_NOTIF_CATEGORIES = new Set(["system", "application", "reminder"]);

  function normalizeNotifCategory(rawCat, type) {
    if (rawCat && VALID_NOTIF_CATEGORIES.has(String(rawCat))) {
      return String(rawCat);
    }
    return type === "error" ? "system" : "application";
  }

  function formatNotificationTime(date) {
    const h = String(date.getHours()).padStart(2, "0");
    const m = String(date.getMinutes()).padStart(2, "0");
    return `${h}:${m}`;
  }

  function emitNotificationsChanged() {
    if (typeof document !== "undefined" && typeof CustomEvent === "function") {
      document.dispatchEvent(new CustomEvent("afos:notifications-change", {
        detail: { items: afosNotificationStore.map(n => ({ ...n })) }
      }));
    }
  }

  function notifyUser(messageOrOpts, duration = 3000) {
    const opts = typeof messageOrOpts === "string"
      ? { message: messageOrOpts, duration }
      : (messageOrOpts || {});

    const title = opts.title ? String(opts.title) : "";
    const message = opts.message !== undefined ? String(opts.message) : "";
    const type = opts.type === "error" ? "error" : "info";
    const category = normalizeNotifCategory(opts.category, type);
    const lifeMs = typeof opts.duration === "number" ? opts.duration : duration;
    const shouldLog = Boolean(opts.log || type === "error" || title || category === "reminder");

    if (shouldLog) {
      afosNotificationStore.unshift({
        id: ++afosNotifSeq,
        title: title || (type === "error" ? "AF-OS Error" : (category === "reminder" ? "Reminder" : "AF-OS Notice")),
        message,
        type,
        category,
        actionLabel: opts.actionLabel ? String(opts.actionLabel) : "",
        actionType: opts.actionType ? String(opts.actionType) : "",
        actionPayload: opts.actionPayload || null,
        unread: true,
        timestamp: formatNotificationTime(new Date())
      });
      if (afosNotificationStore.length > 40) afosNotificationStore.length = 40;
      emitNotificationsChanged();
      if (!opts.silentSound && globalScope.afosSoundAndMotion) {
        globalScope.afosSoundAndMotion.play(type === "error" ? "error" : "notify");
      }
    }

    const container = document.getElementById("toast-container");
    if (!container) return null;

    const toast = document.createElement("div");
    toast.className = "toast" + (type === "error" ? " is-error" : "");
    toast.setAttribute("role", "status");

    const body = document.createElement("div");
    body.className = "toast-body";
    if (title) {
      const titleEl = document.createElement("div");
      titleEl.className = "toast-title";
      titleEl.textContent = title;
      body.appendChild(titleEl);
    }
    const msgEl = document.createElement("div");
    msgEl.className = "toast-message";
    msgEl.textContent = message;
    body.appendChild(msgEl);
    toast.appendChild(body);

    const dismissBtn = document.createElement("button");
    dismissBtn.type = "button";
    dismissBtn.className = "toast-close";
    dismissBtn.setAttribute("aria-label", "Dismiss notification");
    dismissBtn.textContent = "×";
    toast.appendChild(dismissBtn);

    const closeToast = () => {
      toast.classList.remove("toast-show");
      toast.classList.add("toast-hide");
      setTimeout(() => toast.remove(), 220);
    };
    dismissBtn.addEventListener("click", closeToast);

    container.appendChild(toast);
    requestAnimationFrame(() => toast.classList.add("toast-show"));

    const timer = setTimeout(closeToast, lifeMs);
    dismissBtn.addEventListener("click", () => clearTimeout(timer), { once: true });
    return toast;
  }

  function showToast(message, duration = 3000) {
    return notifyUser(message, duration);
  }

  globalScope.showToast = showToast;

  globalScope.afosNotifications = Object.freeze({
    notify: notifyUser,
    toast: showToast,
    error: (title, message) => notifyUser({ title, message, type: "error", category: "system", duration: 4200, log: true }),
    addReminder: (message, title = "Reminder") => notifyUser({ title, message, category: "reminder", log: true }),
    getAll: () => afosNotificationStore.map(n => ({ ...n })),
    getByCategory: (cat) => {
      if (!cat || cat === "all") return afosNotificationStore.map(n => ({ ...n }));
      return afosNotificationStore.filter(n => n.category === cat).map(n => ({ ...n }));
    },
    getUnreadCount: (cat = "all") => afosNotificationStore.filter(n => n.unread && (cat === "all" || n.category === cat)).length,
    markAllRead: (cat = "all") => {
      let changed = false;
      afosNotificationStore.forEach(n => {
        if (n.unread && (cat === "all" || n.category === cat)) { n.unread = false; changed = true; }
      });
      if (changed) emitNotificationsChanged();
    },
    dismiss: (id) => {
      const idx = afosNotificationStore.findIndex(n => n.id === id);
      if (idx !== -1) {
        afosNotificationStore.splice(idx, 1);
        emitNotificationsChanged();
      }
    },
    clearAll: (cat = "all") => {
      if (!cat || cat === "all") {
        afosNotificationStore.length = 0;
      } else {
        for (let i = afosNotificationStore.length - 1; i >= 0; i--) {
          if (afosNotificationStore[i].category === cat) afosNotificationStore.splice(i, 1);
        }
      }
      emitNotificationsChanged();
    }
  });

  globalScope.afosErrorSystem = Object.freeze({
    report: (source, message, recoverableHint = "") => {
      const fullMsg = recoverableHint ? `${message} (${recoverableHint})` : message;
      globalScope.afosNotifications.error(source || "AF-OS Error", fullMsg);
      return { ok: false, source, message: fullMsg };
    }
  });
})(window);
