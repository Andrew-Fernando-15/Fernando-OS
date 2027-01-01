// =============================
// AF-OS SHARED CHAINGUARD-II LANDING VIEW
// Environment-agnostic content renderer for Chainguard-II reused by
// both Monterey and Luna while preserving independent environment CSS.
// =============================

(function initFosCoreChainguard(globalScope) {
  "use strict";

  const APP_META = Object.freeze({
    id: "chainguard",
    name: "Chainguard-II",
    subtitle: "Digital Evidence Management System",
    statusMessage: "Application integration is coming soon.",
    iconPath: "../assets/icons/Sheild.jfif"
  });

  function mount({ containerEl, iconSrc } = {}) {
    if (!containerEl) return null;

    const resolvedIconSrc = iconSrc || APP_META.iconPath;
    const screen = document.createElement("div");
    screen.className = "fos-cg-screen";

    const card = document.createElement("div");
    card.className = "fos-cg-card";

    const logoWrap = document.createElement("div");
    logoWrap.className = "fos-cg-logo-wrap";

    const logo = document.createElement("img");
    logo.src = resolvedIconSrc;
    logo.alt = `${APP_META.name} logo`;
    logo.className = "fos-cg-logo";
    logoWrap.appendChild(logo);

    const title = document.createElement("h1");
    title.className = "fos-cg-title";
    title.textContent = APP_META.name;

    const subtitle = document.createElement("p");
    subtitle.className = "fos-cg-subtitle";
    subtitle.textContent = APP_META.subtitle;

    const notice = document.createElement("div");
    notice.className = "fos-cg-notice";
    notice.setAttribute("role", "status");

    const dot = document.createElement("span");
    dot.className = "fos-cg-notice-dot";
    dot.setAttribute("aria-hidden", "true");

    const noticeText = document.createElement("span");
    noticeText.className = "fos-cg-notice-text";
    noticeText.textContent = APP_META.statusMessage;

    notice.append(dot, noticeText);
    card.append(logoWrap, title, subtitle, notice);
    screen.appendChild(card);

    containerEl.innerHTML = "";
    containerEl.appendChild(screen);

    return Object.freeze({
      meta: APP_META,
      containerEl
    });
  }

  globalScope.fosCoreChainguard = Object.freeze({
    APP_META,
    mount
  });
})(window);
