// =============================
// AF-OS LUNA (WINDOWS XP-INSPIRED) CONFIGURATION
// Non-UI wallpaper registry isolated strictly for environments/fos-env-luna/.
// =============================

(function initFosLunaConfig(globalScope) {
  "use strict";

  const wallpapers = Object.freeze([
    Object.freeze({ id: "bliss-andrew", label: "AndrewXP Bliss (Default)", url: "assets/wallpapers/Home_screen.png" }),
    Object.freeze({ id: "xp-lock", label: "Azure Lock Screen", url: "assets/wallpapers/Lock_Screen.png" }),
    Object.freeze({ id: "xp-welcome", label: "Windows XP Welcome", url: "assets/wallpapers/welcome-xp.png" }),
    Object.freeze({ id: "wp-1", label: "Luna Landscape 1", url: "assets/wallpapers/wallpaper-1.jpg" }),
    Object.freeze({ id: "wp-2", label: "Luna Landscape 2", url: "assets/wallpapers/wallpaper-2.jpg" }),
    Object.freeze({ id: "wp-3", label: "Luna Landscape 3", url: "assets/wallpapers/wallpaper-3.jpg" }),
    Object.freeze({ id: "wp-4", label: "Luna Landscape 4", url: "assets/wallpapers/wallpaper-4.jpg" })
  ]);

  globalScope.fosLunaConfig = Object.freeze({
    wallpapers
  });
})(window);
