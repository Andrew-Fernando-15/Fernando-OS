// =============================
// APP CONFIG / DATA
// Central place for data that used to be scattered inline in homescreen.js.
// Loaded before homescreen.js, so these are plain globals it can use.
// Note: Filesystem data is NOT hardcoded here — Local Disk (A:) is
// dynamically backed by GitHub (`github-fs.js` for owner `Fateless-Shadow`).
// =============================

const wallpapers = [
  "assets/images/img-1.jpg",
  "assets/images/img-2.jpg",
  "assets/images/img-3.jpg",
  "assets/images/img-4.jpg",
  "assets/images/img-5.jpg",
  "assets/images/img-6.jpg",
  "assets/images/img-7.jpg",
  "assets/images/img-8.jpg",
  "assets/images/img-9.jpg",
  "assets/images/img-10.jpeg",
  "assets/images/img-11.jpg",
  "assets/images/atul-vinayak-hZioHCEWSAE-unsplash.jpg"
];

const afosProfile = Object.freeze({
  osName: "AF-OS",
  osSubtitle: "Mr.Fernando OS — Web Desktop Environment",
  version: "AF-OS 1.0",
  name: "Andrew Amirtharaj Fernando",
  shortName: "Andrew Fernando",
  role: "Computer Engineering Student | AI Developer | Web Developer",
  status: "Computer Engineering Student",
  location: "Mumbai, Maharashtra, India",
  email: "andrewafdo@gmail.com",
  githubUser: "andrew-fernando-15",
  githubStats: Object.freeze({ repos: 6, followers: 5, following: 5, joined: "2024" }),
  linkedinHandle: "linkedin.com/in/andrew-fernando",
  instagramHandle: "andrew__263739",
  instagramStats: Object.freeze({ posts: 0, followers: 176, following: 226 }),
  bio: "I turn ideas into intelligent tools. AI developer exploring where code learns and systems think.",
  skills: Object.freeze([
    "HTML5",
    "CSS3",
    "Vanilla JavaScript",
    "WebGL / GLSL / Three.js",
    "UI & Desktop OS Architecture",
    "AI Tooling"
  ]),
  stack: "HTML5, CSS3, Vanilla JavaScript (Zero frameworks)"
});

const afosProjects = Object.freeze([
  Object.freeze({
    id: "andrew-os",
    name: "Andrew OS (Samurai OS)",
    category: "desktop-os",
    categoryLabel: "Desktop OS",
    tech: ["HTML5", "CSS3", "JavaScript"],
    status: "Active Portfolio Shell",
    description: "Browser-based desktop operating system simulation with lockscreen, system bar, bottom dock, Start Menu, draggable/snapping windows, terminal, and portfolio apps.",
    preview: "assets/images/homescreen.png",
    liveUrl: "https://andrew-fernando-15.github.io/Portfolio-3/",
    repoUrl: "https://github.com/Fateless-Shadow/Fernando-OS",
    repoName: "Fernando-OS"
  }),
  Object.freeze({
    id: "andrew-xp",
    name: "AndrewXP - Windows XP Web Desktop",
    category: "desktop-os",
    categoryLabel: "Desktop OS",
    tech: ["HTML5", "CSS3", "JavaScript"],
    status: "Published",
    description: "Nostalgic Windows XP style web desktop recreated in the browser featuring Start Menu, draggable windows, classic UI chrome, and command prompt.",
    preview: "assets/images/WinXP.png",
    liveUrl: "https://Andrew-Fernando-15.github.io/Portfolio-Win-Xp/intro.html",
    repoUrl: "https://github.com/Andrew-Fernando-15/Portfolio-Win-Xp-",
    repoName: "Portfolio-Win-Xp-"
  }),
  Object.freeze({
    id: "click-to-grow",
    name: "Click to Grow Flower",
    category: "experiments",
    categoryLabel: "WebGL Experiment",
    tech: ["HTML5", "CSS3", "JavaScript", "Three.js", "GLSL"],
    status: "Published",
    description: "Interactive WebGL sketch drawing procedural flowers with custom GLSL fragment shaders and Three.js.",
    preview: "assets/images/Grow.png",
    liveUrl: "https://Andrew-Fernando-15.github.io/Click-to-grow-flower/",
    repoUrl: "https://github.com/Andrew-Fernando-15/Click-to-grow-flower",
    repoName: "Click-to-grow-flower",
    appId: "click-to-grow"
  }),
  Object.freeze({
    id: "game-tetris",
    name: "Tetris",
    category: "games",
    categoryLabel: "Mini Game",
    tech: ["HTML5", "CSS3", "JavaScript"],
    status: "Published",
    description: "Classic block stacking puzzle game hosted in Projects.",
    preview: "assets/images/tetris.jfif",
    liveUrl: "https://Andrew-Fernando-15.github.io/Projects/tetris-game/index.html",
    repoUrl: "https://github.com/Andrew-Fernando-15/Projects",
    repoName: "Projects (tetris-game)",
    appId: "games",
    gameId: "tetris"
  }),
  Object.freeze({
    id: "game-snake",
    name: "Snake",
    category: "games",
    categoryLabel: "Mini Game",
    tech: ["HTML5", "CSS3", "JavaScript"],
    status: "Published",
    description: "Classic arcade Snake game hosted in Projects.",
    preview: "assets/images/snake.jfif",
    liveUrl: "https://Andrew-Fernando-15.github.io/Projects/snake-game/index.html",
    repoUrl: "https://github.com/Andrew-Fernando-15/Projects",
    repoName: "Projects (snake-game)",
    appId: "games",
    gameId: "snake"
  }),
  Object.freeze({
    id: "game-connect4",
    name: "Connect 4",
    category: "games",
    categoryLabel: "Mini Game",
    tech: ["HTML5", "CSS3", "JavaScript"],
    status: "Published",
    description: "Classic 2-player Connect 4 disc drop board game hosted in Projects.",
    preview: "assets/images/connect4.jfif",
    liveUrl: "https://Andrew-Fernando-15.github.io/Projects/connect4-game/index.html",
    repoUrl: "https://github.com/Andrew-Fernando-15/Projects",
    repoName: "Projects (connect4-game)",
    appId: "games",
    gameId: "connect4"
  }),
  Object.freeze({
    id: "game-wordattack",
    name: "Word Attack",
    category: "games",
    categoryLabel: "Mini Game",
    tech: ["HTML5", "CSS3", "JavaScript"],
    status: "Published",
    description: "Letter-matching word game hosted in Projects.",
    preview: "assets/images/type.jfif",
    liveUrl: "https://Andrew-Fernando-15.github.io/Projects/wordattack-game/index.html",
    repoUrl: "https://github.com/Andrew-Fernando-15/Projects",
    repoName: "Projects (wordattack-game)",
    appId: "games",
    gameId: "wordattack"
  })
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

const afosExternalLinks = {
  github: "https://github.com/andrew-fernando-15",
  linkedin: "https://www.linkedin.com/in/andrew-fernando"
};

const appCategories = [
  { id: "all", label: "All Applications" },
  { id: "applications", label: "Applications" },
  { id: "projects", label: "Projects" },
  { id: "system", label: "System" },
  { id: "social", label: "Social" }
];

const AFOS_APP_LIFECYCLE = Object.freeze({
  AVAILABLE: "AVAILABLE",
  LAUNCHED: "LAUNCHED",
  OPEN: "OPEN",
  FOCUSED: "FOCUSED",
  MINIMIZED: "MINIMIZED",
  RESTORED: "RESTORED",
  CLOSED: "CLOSED"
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
    icon: "assets/images/logo.png",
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
    icon: "assets/icons/Aboutme.png",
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
    icon: "assets/images/logo.png",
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
    icon: "assets/icons/flower.png",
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
    icon: "assets/icons/git.png",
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
    icon: "assets/icons/linkedin.png",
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
    icon: "assets/icons/Instagram.png",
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
    icon: "assets/icons/project.png",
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
    icon: "assets/icons/flower.png",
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
    icon: "assets/images/logo.png",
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
    icon: "assets/icons/word.png",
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
    icon: "assets/images/Settings.png",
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
    icon: "assets/icons/project.png",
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
    icon: "assets/icons/File.png",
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
    icon: "assets/icons/File.png",
    type: "app",
    category: "applications",
    launchable: true,
    multiInstance: false,
    defaultState: "normal",
    defaultPinned: false,
    keywords: ["image", "photo", "picture", "preview", "viewer"]
  },
  {
    id: "quest",
    name: "Discovery Quest",
    title: "AF-OS Discovery Quest",
    windowId: "quest-window",
    icon: "assets/images/logo.png",
    type: "app",
    category: "system",
    launchable: true,
    multiInstance: false,
    defaultState: "normal",
    defaultPinned: false,
    keywords: ["quest", "discovery", "tour", "guide", "achievements", "badges", "reward"]
  }
];

const afosAchievementsConfig = Object.freeze([
  Object.freeze({
    id: "first-step",
    title: "First Footprint",
    description: "Complete your first Monterey Discovery Quest objective.",
    icon: "compass"
  }),
  Object.freeze({
    id: "explorer-navigator",
    title: "Cartographer",
    description: "Browse GitHub repositories inside Local Disk (A:).",
    icon: "folder"
  }),
  Object.freeze({
    id: "workspace-architect",
    title: "Workspace Architect",
    description: "Customize Monterey's look, dock, or sound & motion preferences.",
    icon: "palette"
  }),
  Object.freeze({
    id: "secret-seeker",
    title: "Secret Seeker",
    description: "Uncover hidden interactive features in AF-OS Monterey.",
    icon: "spark"
  }),
  Object.freeze({
    id: "monterey-discovery-master",
    title: "Monterey Discovery Master",
    description: "Complete the entire one-time AF-OS Discovery Quest journey.",
    icon: "trophy"
  })
]);

const afosQuestConfig = Object.freeze({
  questId: "monterey-discovery-v1",
  title: "AF-OS Discovery Quest",
  subtitle: "Guided one-time tour through Monterey's desktop features & secrets.",
  allowRestartAfterSkip: true,
  allowReplayAfterCompletion: false,
  finalReward: Object.freeze({
    id: "monterey-aurora-bundle",
    type: "wallpaper+badge",
    title: "Monterey Aurora Wallpaper & Master Badge",
    description: "Unlocks the exclusive layered Monterey Aurora wallpaper in Personalization Studio and awards the permanent Discovery Master badge.",
    wallpaperKey: "monterey-aurora-reward",
    achievementId: "monterey-discovery-master"
  }),
  objectives: Object.freeze([
    Object.freeze({
      id: "meet-desktop",
      order: 1,
      title: "Meet the Monterey Desktop",
      description: "Inspect the desktop environment and quick actions on the Monterey workspace.",
      instructions: "Right-click any empty space on the desktop to open its Context Menu.",
      targetFeature: "Desktop Context Menu",
      targetAction: "desktop-context",
      completionCondition: "Open the desktop right-click menu",
      points: 20,
      available: true,
      eventNames: Object.freeze(["afos:desktop-contextmenu"])
    }),
    Object.freeze({
      id: "explore-search",
      order: 2,
      title: "Explore Start Menu & Universal Search",
      description: "Jump straight to apps, settings panes, games, widgets, or repositories from the bar.",
      instructions: "Search in the top bar (or Start Menu) and launch any result.",
      targetFeature: "Universal Search",
      targetAction: "universal-search",
      completionCondition: "Select and launch a result via Universal Search or Start Menu",
      points: 25,
      available: true,
      eventNames: Object.freeze(["afos:universal-search-run", "afos:start-launch"])
    }),
    Object.freeze({
      id: "discover-explorer",
      order: 3,
      title: "Browse Local Disk (A:) in File Explorer",
      description: "Explore Andrew's public GitHub repositories dynamically in Icon View.",
      instructions: "Open File Explorer and browse a repository, switch view mode, or view a README.md.",
      targetFeature: "File Explorer",
      targetAction: "files",
      completionCondition: "Navigate inside File Explorer, switch views, or open a README",
      points: 30,
      available: true,
      achievementId: "explorer-navigator",
      eventNames: Object.freeze(["afos:explorer-navigate", "afos:explorer-readme"])
    }),
    Object.freeze({
      id: "explore-widgets",
      order: 4,
      title: "Customize Desktop Widgets",
      description: "Pin and arrange live Clock, Calendar, Weather, Notes, To-Do, and System widgets.",
      instructions: "Open Widget Management and add, remove, drag, resize, or auto-arrange any widget.",
      targetFeature: "Desktop Widgets",
      targetAction: "widgets",
      completionCondition: "Modify, move, resize, add, or remove a widget",
      points: 30,
      available: true,
      eventNames: Object.freeze(["afos:widgets-change"])
    }),
    Object.freeze({
      id: "explore-quick-settings",
      order: 5,
      title: "Tune Quick Settings Controls",
      description: "Toggle simulated Wi-Fi, Bluetooth, Dark Mode, Sounds, Brightness, or Volume.",
      instructions: "Open Quick Settings from the top-right bar and change any toggle or slider.",
      targetFeature: "Quick Settings",
      targetAction: "quick-settings",
      completionCondition: "Interact with any tile or slider in Quick Settings",
      points: 25,
      available: true,
      eventNames: Object.freeze(["afos:quick-settings-action"])
    }),
    Object.freeze({
      id: "discover-notifications",
      order: 6,
      title: "Try Notification Center & Reminders",
      description: "Organize System alerts, App messages, Quest updates, and quick Reminders.",
      instructions: "Switch between Notification Center category tabs or create a Reminder.",
      targetFeature: "Notification Center",
      targetAction: "notifications",
      completionCondition: "Filter notification categories or add a custom Reminder",
      points: 20,
      available: true,
      eventNames: Object.freeze(["afos:notif-category-change", "afos:reminder-added"])
    }),
    Object.freeze({
      id: "personalize-monterey",
      order: 7,
      title: "Personalize Your Desktop",
      description: "Tailor Monterey's theme, accent swatch, wallpaper, dock size, or Sound & Motion.",
      instructions: "Change any option in Personalization Studio or Sound & Motion Settings.",
      targetFeature: "Personalization Studio",
      targetAction: "personalize",
      completionCondition: "Update a Monterey theme, accent, wallpaper, dock, tint, or motion setting",
      points: 30,
      available: true,
      achievementId: "workspace-architect",
      eventNames: Object.freeze(["afos:user-personalization-action", "afos:sound-motion-change"])
    }),
    Object.freeze({
      id: "visit-games",
      order: 8,
      title: "Launch a Title in Games",
      description: "Monterey unites 20 built-in and web arcade games inside one central Games hub.",
      instructions: "Open Games and launch any title from the 20-game library.",
      targetFeature: "Games Library",
      targetAction: "games",
      completionCondition: "Launch any game inside the Games application",
      points: 25,
      available: true,
      eventNames: Object.freeze(["afos:game-launched"])
    }),
    Object.freeze({
      id: "discover-secrets",
      order: 9,
      title: "Uncover Monterey Secrets & Terminal",
      description: "Discover AF-OS Terminal commands (try 'monterey' or 'help') and Easter eggs.",
      instructions: "Open Terminal and run a command, or bloom the flower in Click To Grow.",
      targetFeature: "Terminal & Easter Eggs",
      targetAction: "terminal",
      completionCondition: "Run a Terminal command or bloom Click To Grow",
      points: 35,
      available: true,
      achievementId: "secret-seeker",
      eventNames: Object.freeze(["afos:terminal-command", "afos:easter-egg-found"])
    }),
    Object.freeze({
      id: "snap-layouts-preview",
      order: 10,
      title: "Arrange Windows with Snap Layouts",
      description: "Arrange open Monterey windows into halves, columns, stacks, or quadrants cleanly.",
      instructions: "Hover or right-click a window's Maximize button (or press Ctrl+Alt+Z) and pick any Snap Layout zone.",
      targetFeature: "Snap Layouts",
      targetAction: "snap-layouts",
      completionCondition: "Snap an open application window into a Snap Layout",
      points: 20,
      available: true,
      eventNames: Object.freeze(["afos:snap-layout-applied"])
    })
  ])
});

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

// Derive gameIcons from appRegistry so icon definitions stay single-source
const gameIcons = Object.fromEntries(
  appRegistry
    .filter(app => ["tetris", "snake", "connect4", "wordattack"].includes(app.id))
    .map(app => [app.windowId, app.icon])
);
