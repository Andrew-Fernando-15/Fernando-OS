// =============================
// AF-OS CORE UTILITIES (SHARED ENGINE)
// Environment-agnostic pure helpers shared by Monterey and Luna.
// =============================

(function initFosCoreUtils(globalScope) {
  "use strict";

  function clamp(val, min, max) {
    return Math.min(Math.max(val, min), max);
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatBytes(bytes) {
    if (typeof bytes !== "number" || Number.isNaN(bytes)) return "—";
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }

  globalScope.fosCoreUtils = Object.freeze({
    clamp,
    escapeHtml,
    formatBytes
  });
})(window);
