// =============================
// AF-OS SHARED PROJECTS CONFIG
// =============================

(function initFosConfigProjects(globalScope) {
  "use strict";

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
      repoUrl: "https://github.com/Andrew-Fernando-15/Fernando-OS",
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

  globalScope.fosConfigProjects = Object.freeze({
    projects: afosProjects
  });

  globalScope.afosProjects = afosProjects;
})(window);
