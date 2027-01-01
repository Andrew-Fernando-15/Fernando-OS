// =============================
// AF-OS MONTEREY CONFIGURATION
// Non-UI registries for Monterey desktop (wallpapers, games catalog, apps, settings index).
// Broken non-existent img-6/7/8/11 paths removed so Settings thumbnails never 404.
// =============================

(function initFosMontereyConfig(globalScope) {
  "use strict";

  const wallpapers = Object.freeze([
    "assets/images/img-1.jpg",
    "assets/images/img-2.jpg",
    "assets/images/img-3.jpg",
    "assets/images/img-4.jpg",
    "assets/images/img-5.jpg",
    "assets/images/img-9.jpg",
    "assets/images/img-10.jpeg",
    "assets/images/atul-vinayak-hZioHCEWSAE-unsplash.jpg"
  ]);

  const afosGamesCatalog = Object.freeze([
    Object.freeze({
      id: "tetris",
      title: "Tetris",
      category: "Puzzle",
      runner: "iframe",
      description: "Classic block stacking puzzle game. Stack and clear lines to score!",
      preview: "assets/images/tetris.jfif",
      icon: "assets/icons/Tetris.jfif",
      liveUrl: "https://Andrew-Fernando-15.github.io/Projects/tetris-game/index.html",
      repoUrl: "https://github.com/Andrew-Fernando-15/Projects",
      accent: "#3b82f6",
      tags: ["blocks", "arcade", "classic", "stack"]
    }),
    Object.freeze({
      id: "snake",
      title: "Snake",
      category: "Arcade",
      runner: "iframe",
      description: "Guide the snake, eat the food, don't hit the walls!",
      preview: "assets/images/snake.jfif",
      icon: "assets/icons/snake.jpg",
      liveUrl: "https://Andrew-Fernando-15.github.io/Projects/snake-game/index.html",
      repoUrl: "https://github.com/Andrew-Fernando-15/Projects",
      accent: "#22c55e",
      tags: ["retro", "classic", "reflex"]
    }),
    Object.freeze({
      id: "connect4",
      title: "Connect 4",
      category: "Strategy",
      runner: "iframe",
      description: "Drop your discs, connect four in a row to win!",
      preview: "assets/images/connect4.jfif",
      icon: "assets/icons/connect4.jfif",
      liveUrl: "https://Andrew-Fernando-15.github.io/Projects/connect4-game/index.html",
      repoUrl: "https://github.com/Andrew-Fernando-15/Projects",
      accent: "#ef4444",
      tags: ["board", "two-player", "discs"]
    }),
    Object.freeze({
      id: "wordattack",
      title: "Word Attack",
      category: "Word",
      runner: "iframe",
      description: "Form words from letters to score points!",
      preview: "assets/images/type.jfif",
      icon: "assets/icons/word.png",
      liveUrl: "https://Andrew-Fernando-15.github.io/Projects/wordattack-game/index.html",
      repoUrl: "https://github.com/Andrew-Fernando-15/Projects",
      accent: "#a855f7",
      tags: ["typing", "letters", "vocabulary"]
    }),
    Object.freeze({
      id: "tic-tac-toe",
      title: "Tic-Tac-Toe",
      category: "Strategy",
      runner: "builtin",
      engine: "tic-tac-toe",
      description: "Outsmart the CPU or play locally on a clean 3×3 strategy board.",
      icon: "assets/icons/games.jfif",
      accent: "#0ea5e9",
      tags: ["board", "cpu", "xo", "classic"]
    }),
    Object.freeze({
      id: "memory-match",
      title: "Memory Match",
      category: "Memory",
      runner: "builtin",
      engine: "memory-match",
      description: "Flip cards and match all 8 hidden Monterey symbol pairs in fewest moves.",
      icon: "assets/icons/games.jfif",
      accent: "#8b5cf6",
      tags: ["cards", "pairs", "focus"]
    }),
    Object.freeze({
      id: "simon-memory",
      title: "Pulse Sequence",
      category: "Memory",
      runner: "builtin",
      engine: "simon-sequence",
      description: "Watch the glowing pad sequence and repeat it without missing a step.",
      icon: "assets/icons/games.jfif",
      accent: "#ec4899",
      tags: ["simon", "sequence", "pattern"]
    }),
    Object.freeze({
      id: "minesweeper",
      title: "Minesweeper Mini",
      category: "Strategy",
      runner: "builtin",
      engine: "minesweeper",
      description: "Clear safe tiles across an 8×8 minefield. Flag suspected hazards carefully.",
      icon: "assets/icons/games.jfif",
      accent: "#f59e0b",
      tags: ["mines", "logic", "deduction"]
    }),
    Object.freeze({
      id: "lights-out",
      title: "Lights Out",
      category: "Puzzle",
      runner: "builtin",
      engine: "lights-out",
      description: "Toggle any cell and its orthogonal neighbors until every light goes dark.",
      icon: "assets/icons/games.jfif",
      accent: "#eab308",
      tags: ["grid", "toggle", "logic"]
    }),
    Object.freeze({
      id: "fifteen-puzzle",
      title: "15-Slide Puzzle",
      category: "Puzzle",
      runner: "builtin",
      engine: "sliding-puzzle",
      description: "Slide numbered tiles on a solvable 4×4 board back into order from 1 to 15.",
      icon: "assets/icons/games.jfif",
      accent: "#14b8a6",
      tags: ["tiles", "numbers", "classic"]
    }),
    Object.freeze({
      id: "game-2048",
      title: "2048 Merge",
      category: "Puzzle",
      runner: "builtin",
      engine: "slide-2048",
      description: "Slide and merge matching powers of 2 with arrow keys until you reach 2048.",
      icon: "assets/icons/games.jfif",
      accent: "#f97316",
      tags: ["numbers", "merge", "2048"]
    }),
    Object.freeze({
      id: "sudoku-mini",
      title: "Sudoku 4×4",
      category: "Brain",
      runner: "builtin",
      engine: "sudoku-mini",
      description: "Complete mini 4×4 Latin squares using digits 1–4 with instant row & box validation.",
      icon: "assets/icons/games.jfif",
      accent: "#6366f1",
      tags: ["numbers", "sudoku", "logic"]
    }),
    Object.freeze({
      id: "neon-pong",
      title: "Neon Pong",
      category: "Arcade",
      runner: "builtin",
      engine: "canvas-pong",
      description: "Fast-paced paddle rally against a responsive CPU opponent to 7 points.",
      icon: "assets/icons/games.jfif",
      accent: "#06b6d4",
      tags: ["paddle", "rally", "canvas"]
    }),
    Object.freeze({
      id: "brick-breaker",
      title: "Brick Breaker",
      category: "Arcade",
      runner: "builtin",
      engine: "canvas-breakout",
      description: "Deflect the energy ball to shatter every brick layer with your paddle.",
      icon: "assets/icons/games.jfif",
      accent: "#e11d48",
      tags: ["breakout", "paddle", "canvas"]
    }),
    Object.freeze({
      id: "sky-hopper",
      title: "Sky Hopper",
      category: "Arcade",
      runner: "builtin",
      engine: "canvas-hopper",
      description: "Tap or press Spacebar to glide through scrolling altitude gates.",
      icon: "assets/icons/games.jfif",
      accent: "#10b981",
      tags: ["runner", "reflex", "canvas"]
    }),
    Object.freeze({
      id: "whack-a-pixel",
      title: "Whack-a-Pixel",
      category: "Arcade",
      runner: "builtin",
      engine: "whack-grid",
      description: "Tap highlighted pixels across a 3×3 grid before the 25-second clock runs down.",
      icon: "assets/icons/games.jfif",
      accent: "#84cc16",
      tags: ["speed", "clicker", "reflex"]
    }),
    Object.freeze({
      id: "reaction-test",
      title: "Reflex Bench",
      category: "Arcade",
      runner: "builtin",
      engine: "reaction-timer",
      description: "Wait for the beacon to turn emerald and measure your millisecond reaction speed.",
      icon: "assets/icons/games.jfif",
      accent: "#10b981",
      tags: ["timing", "reflex", "benchmark"]
    }),
    Object.freeze({
      id: "word-scramble",
      title: "Word Scramble",
      category: "Word",
      runner: "builtin",
      engine: "word-scramble",
      description: "Unscramble developer and Monterey vocabulary terms with optional hints.",
      icon: "assets/icons/games.jfif",
      accent: "#c084fc",
      tags: ["anagram", "spelling", "vocabulary"]
    }),
    Object.freeze({
      id: "hangman-classic",
      title: "Word Rescue",
      category: "Word",
      runner: "builtin",
      engine: "hangman-word",
      description: "Deduce hidden words letter by letter before running out of attempts.",
      icon: "assets/icons/games.jfif",
      accent: "#fb7185",
      tags: ["letters", "guessing", "word"]
    }),
    Object.freeze({
      id: "math-sprint",
      title: "Math Sprint",
      category: "Brain",
      runner: "builtin",
      engine: "math-sprint",
      description: "Solve rapid arithmetic prompts inside a 30-second mental sprint.",
      icon: "assets/icons/games.jfif",
      accent: "#38bdf8",
      tags: ["arithmetic", "speed", "numbers"]
    })
  ]);

  const appCategories = Object.freeze([
    { id: "all", label: "All Applications" },
    { id: "applications", label: "Applications" },
    { id: "projects", label: "Projects" },
    { id: "system", label: "System" },
    { id: "social", label: "Social" }
  ]);

  const AFOS_APP_LIFECYCLE = Object.freeze({
    AVAILABLE: "AVAILABLE",
    LAUNCHED: "LAUNCHED",
    OPEN: "OPEN",
    FOCUSED: "FOCUSED",
    MINIMIZED: "MINIMIZED",
    RESTORED: "RESTORED",
    CLOSED: "CLOSED"
  });

  // =============================
  // YOUTUBE MUSIC PLAYLIST CONFIGURATION
  // Paste your YouTube Playlist URL or Playlist ID into defaultPlaylistInput
  // (for example: "PL..." or "https://www.youtube.com/playlist?list=PL...").
  // Leave empty ("") until you insert your curated playlist.
  // =============================
  const montereyYtMusicConfig = Object.freeze({
    defaultPlaylistInput: "",
    allowVisitorPlaylistInput: true,
    playerMinWidth: 480,
    playerMinHeight: 270
  });

  const appRegistry = [
    {
      id: "files",
      name: "File Explorer",
      title: "File Explorer",
      windowId: "explorer-window",
      icon: "assets/icons/File.png",
      type: "app",
      category: "applications",
      launchable: true,
      multiInstance: false,
      defaultState: "normal",
      defaultPinned: true,
      keywords: ["files", "explorer", "local disk", "github", "repositories", "readme"]
    },
    {
      id: "terminal",
      name: "Terminal",
      title: "Terminal",
      windowId: "cmd-window",
      icon: "assets/icons/arch.png",
      type: "app",
      category: "system",
      launchable: true,
      multiInstance: false,
      defaultState: "normal",
      defaultPinned: true,
      keywords: ["cmd", "command prompt", "shell", "cli", "console"]
    },
    {
      id: "projects",
      name: "Projects",
      title: "Projects",
      windowId: "portfolio-window",
      icon: "assets/icons/project.png",
      type: "social",
      category: "projects",
      launchable: true,
      multiInstance: false,
      defaultState: "normal",
      defaultPinned: true,
      keywords: ["portfolio", "work", "showcase", "github projects", "samurai os"]
    },
    {
      id: "settings",
      name: "Personalization & Settings",
      title: "Settings",
      windowId: "settings-window",
      icon: "assets/images/Settings.png",
      type: "app",
      category: "system",
      launchable: true,
      multiInstance: false,
      defaultState: "normal",
      defaultPinned: true,
      keywords: ["appearance", "wallpaper", "theme", "accent", "system", "preferences", "personalization", "studio"]
    },
    {
      id: "widgets",
      name: "Widgets",
      title: "Widgets",
      windowId: "widgets-window",
      icon: "assets/icons/widgets.svg",
      type: "app",
      category: "system",
      launchable: true,
      multiInstance: false,
      defaultState: "normal",
      defaultPinned: false,
      keywords: ["widget", "clock", "weather", "calendar", "notes", "todo", "desktop widgets"]
    },
    {
      id: "about",
      name: "About Me",
      title: "About Me",
      windowId: "about-window",
      icon: "assets/icons/fos-monterey-icon-about-hoodie.png",
      type: "card",
      category: "system",
      launchable: true,
      multiInstance: false,
      defaultState: "normal",
      allowMaximize: false,
      defaultPinned: false,
      keywords: ["about", "andrew", "fernando", "bio", "contact", "card"]
    },
    {
      id: "help",
      name: "Help",
      title: "Help",
      windowId: "help-window",
      icon: "assets/icons/help.svg",
      type: "app",
      category: "system",
      launchable: true,
      multiInstance: false,
      defaultState: "normal",
      defaultPinned: false,
      keywords: ["help", "guide", "controls", "shortcuts", "support", "manual"]
    },
    {
      id: "games",
      name: "Games",
      title: "Games",
      windowId: "games-window",
      icon: "assets/icons/games.jfif",
      type: "app",
      category: "applications",
      launchable: true,
      multiInstance: false,
      defaultState: "normal",
      defaultPinned: true,
      keywords: ["arcade", "play", "mini games"]
    },
    {
      id: "click-to-grow",
      name: "Click To Grow",
      title: "Click To Grow",
      windowId: "grow-window",
      icon: "../../assets/icons/fos-shared-flower.png",
      type: "app",
      category: "applications",
      launchable: true,
      multiInstance: false,
      defaultState: "normal",
      defaultPinned: false,
      keywords: ["flower", "webgl", "interactive", "canvas", "garden"]
    },
    {
      id: "github",
      name: "GitHub",
      title: "GitHub",
      windowId: "git-window",
      icon: "../../assets/icons/fos-shared-github.png",
      type: "social",
      category: "social",
      launchable: true,
      multiInstance: false,
      defaultState: "normal",
      defaultPinned: true,
      keywords: ["git", "repositories", "repos", "code", "github projects"]
    },
    {
      id: "linkedin",
      name: "LinkedIn",
      title: "LinkedIn",
      windowId: "linkedin-window",
      icon: "../../assets/icons/fos-shared-linkedin.png",
      type: "social",
      category: "social",
      launchable: true,
      multiInstance: false,
      defaultState: "normal",
      defaultPinned: false,
      keywords: ["network", "career", "profile", "connect"]
    },
    {
      id: "instagram",
      name: "Instagram",
      title: "Instagram",
      windowId: "instagram-window",
      icon: "../../assets/icons/fos-shared-instagram.png",
      type: "social",
      category: "social",
      launchable: true,
      multiInstance: false,
      defaultState: "normal",
      defaultPinned: false,
      keywords: ["ig", "social", "photos"]
    },
    {
      id: "project-andrew-os",
      name: "Andrew OS (Samurai OS)",
      title: "Andrew OS (Samurai OS)",
      windowId: "portfolio-window",
      parentAppId: "projects",
      isShortcut: true,
      icon: "assets/icons/project.png",
      type: "social",
      category: "projects",
      launchable: true,
      multiInstance: false,
      defaultState: "normal",
      defaultPinned: false,
      projectTitle: "Andrew OS",
      keywords: ["portfolio", "samurai os", "desktop os", "github projects"]
    },
    {
      id: "project-andrew-xp",
      name: "AndrewXP — Windows XP Desktop",
      title: "AndrewXP — Windows XP Desktop",
      windowId: "portfolio-window",
      parentAppId: "projects",
      isShortcut: true,
      icon: "assets/images/WinXP.png",
      type: "social",
      category: "projects",
      launchable: true,
      multiInstance: false,
      defaultState: "normal",
      defaultPinned: false,
      projectTitle: "AndrewXP - Windows XP Web Desktop",
      keywords: ["portfolio", "winxp", "windows xp", "desktop os", "github projects"]
    },
    {
      id: "project-click-to-grow",
      name: "Click to Grow Flower (WebGL)",
      title: "Click to Grow Flower (WebGL)",
      windowId: "portfolio-window",
      parentAppId: "projects",
      isShortcut: true,
      icon: "../../assets/icons/fos-shared-flower.png",
      type: "social",
      category: "projects",
      launchable: true,
      multiInstance: false,
      defaultState: "normal",
      defaultPinned: false,
      projectTitle: "Click to Grow Flower",
      keywords: ["portfolio", "three.js", "glsl", "experiments", "github projects"]
    },
    {
      id: "calculator",
      name: "Calculator",
      title: "Calculator",
      windowId: "calc-window",
      icon: "assets/icons/calculator.svg",
      type: "app",
      category: "applications",
      launchable: true,
      multiInstance: false,
      defaultState: "normal",
      defaultPinned: false,
      keywords: ["calc", "math", "arithmetic", "numbers", "utility"]
    },
    {
      id: "notepad",
      name: "Notepad",
      title: "Notepad",
      windowId: "notepad-window",
      icon: "assets/icons/notepad.svg",
      type: "app",
      category: "applications",
      launchable: true,
      multiInstance: false,
      defaultState: "normal",
      defaultPinned: false,
      keywords: ["notes", "editor", "text", "write", "draft"]
    },
    {
      id: "sysinfo",
      name: "System Information",
      title: "System Information",
      windowId: "sysinfo-window",
      icon: "assets/icons/sysinfo.svg",
      type: "app",
      category: "system",
      launchable: true,
      multiInstance: false,
      defaultState: "normal",
      defaultPinned: false,
      keywords: ["system", "info", "version", "browser", "environment", "specs"]
    },
    {
      id: "viewer",
      name: "Project Viewer",
      title: "Project Viewer",
      windowId: "viewer-window",
      icon: "assets/icons/project-viewer.svg",
      type: "app",
      category: "projects",
      launchable: true,
      multiInstance: false,
      defaultState: "normal",
      defaultPinned: false,
      keywords: ["browser", "preview", "live", "demo", "iframe", "viewer"]
    },
    {
      id: "readme-viewer",
      name: "README Viewer",
      title: "README.md",
      windowId: "readme-viewer-window",
      icon: "assets/icons/readme-viewer.svg",
      type: "app",
      category: "projects",
      launchable: true,
      multiInstance: false,
      defaultState: "normal",
      defaultPinned: false,
      keywords: ["readme", "markdown", "docs", "documentation"]
    },
    {
      id: "image-viewer",
      name: "Image Viewer",
      title: "AF-OS Image Viewer",
      windowId: "image-viewer-window",
      icon: "assets/icons/image-viewer.svg",
      type: "app",
      category: "applications",
      launchable: true,
      multiInstance: false,
      defaultState: "normal",
      defaultPinned: false,
      keywords: ["image", "photo", "picture", "preview", "viewer"]
    },
    {
      id: "guide",
      name: "Fernando-OS Guide",
      title: "Fernando-OS Guide",
      windowId: "guide-window",
      icon: "assets/icons/guide.png",
      type: "app",
      category: "system",
      launchable: true,
      multiInstance: false,
      defaultState: "normal",
      defaultPinned: true,
      keywords: ["guide", "directory", "map", "overview", "explore", "fernando-os", "features"]
    },
    {
      id: "ytmusic",
      name: "YouTube Music",
      title: "YouTube Music",
      windowId: "ytmusic-window",
      icon: "assets/icons/ytmusic.svg",
      type: "app",
      category: "applications",
      launchable: true,
      multiInstance: false,
      defaultState: "normal",
      defaultPinned: false,
      keywords: ["youtube", "music", "yt music", "playlist", "video", "player", "songs", "media"]
    },
    {
      id: "paint",
      name: "Paint [WinXP]",
      title: "Paint [WinXP]",
      windowId: "paint-window",
      icon: "../../assets/icons/fos-shared-paint.svg",
      type: "app",
      category: "applications",
      launchable: true,
      multiInstance: false,
      defaultState: "normal",
      defaultPinned: false,
      keywords: ["paint", "mspaint", "draw", "canvas", "sketch", "xp", "winxp", "image", "editor"]
    },
    {
      id: "chainguard",
      name: "Chainguard-II",
      title: "Chainguard-II",
      windowId: "chainguard-window",
      icon: "../../assets/icons/Sheild.jfif",
      type: "app",
      category: "applications",
      launchable: true,
      multiInstance: false,
      defaultState: "normal",
      defaultPinned: false,
      keywords: ["chainguard", "chainguard-ii", "digital evidence", "evidence", "management", "security", "shield"]
    }
  ];

  const afosSettingsIndex = Object.freeze([
    Object.freeze({ pane: "appearance", title: "Personalization Studio", keywords: ["appearance", "wallpaper", "theme", "dark", "light", "accent", "color", "tint"] }),
    Object.freeze({ pane: "desktop", title: "Desktop, Dock & Snap Layouts", keywords: ["desktop", "dock", "icons", "size", "widgets", "snap", "windows"] }),
    Object.freeze({ pane: "sound", title: "Sound & Animation Settings", keywords: ["sound", "audio", "transitions", "animations", "motion", "effects"] }),
    Object.freeze({ pane: "accessibility", title: "Accessibility Settings", keywords: ["reduced motion", "accessibility", "shortcuts"] }),
    Object.freeze({ pane: "wifi", title: "Wi-Fi Settings (Simulated)", keywords: ["wifi", "wireless", "network", "internet"] }),
    Object.freeze({ pane: "bluetooth", title: "Bluetooth Settings (Simulated)", keywords: ["bluetooth", "radio", "devices"] }),
    Object.freeze({ pane: "network", title: "Network Status", keywords: ["network", "online", "offline"] }),
    Object.freeze({ pane: "energy", title: "Energy & Power Settings", keywords: ["energy", "battery", "power", "sleep", "lock", "restart"] }),
    Object.freeze({ pane: "general", title: "General & Reset Settings", keywords: ["general", "about", "reset", "preferences"] }),
    Object.freeze({ pane: "displays", title: "Display & Brightness Settings", keywords: ["display", "resolution", "brightness", "screen"] }),
    Object.freeze({ pane: "menubar", title: "System Bar & Notifications", keywords: ["menubar", "system bar", "notifications", "volume"] }),
    Object.freeze({ pane: "spotlight", title: "Universal Search & Quick Switch", keywords: ["search", "spotlight", "quick switch"] })
  ]);

  const gameIcons = Object.fromEntries(
    appRegistry
      .filter(app => ["tetris", "snake", "connect4", "wordattack"].includes(app.id))
      .map(app => [app.windowId, app.icon])
  );

  globalScope.fosMontereyConfig = Object.freeze({
    wallpapers,
    afosGamesCatalog,
    appCategories,
    AFOS_APP_LIFECYCLE,
    appRegistry,
    afosSettingsIndex,
    gameIcons,
    ytMusicConfig: montereyYtMusicConfig
  });

  // Compatibility globals for existing consumers
  globalScope.wallpapers = wallpapers;
  globalScope.afosGamesCatalog = afosGamesCatalog;
  globalScope.appCategories = appCategories;
  globalScope.AFOS_APP_LIFECYCLE = AFOS_APP_LIFECYCLE;
  globalScope.appRegistry = appRegistry;
  globalScope.afosSettingsIndex = afosSettingsIndex;
  globalScope.gameIcons = gameIcons;
  globalScope.montereyYtMusicConfig = montereyYtMusicConfig;
})(window);
