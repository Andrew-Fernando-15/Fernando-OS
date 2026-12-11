// =============================
// AF-OS MONTEREY — CENTRALIZED GAMES APPLICATION & EXTENSIBLE ENGINE RUNNER
// Single Games application entry (#games-window) housing categories, search,
// favorites, recently played, external web embeds, and reusable native adapters.
// No in-game progress is saved per master specification.
// =============================

(function initMontereyGamesApp(globalScope) {
  const FAVORITES_KEY = "monterey.games.favorites.v1";
  const RECENT_KEY = "monterey.games.recent.v1";
  const MAX_RECENT = 6;

  const gamesWindowEl = document.getElementById("games-window");
  const gamesWindowTitleEl = document.getElementById("games-window-title");
  const gamesLibraryViewEl = document.getElementById("games-library-view");
  const gamesSearchInput = document.getElementById("games-search-input");
  const gamesCountPill = document.getElementById("games-count-pill");
  const gamesCategoryTabs = document.getElementById("games-category-tabs");
  const gamesRecentBar = document.getElementById("games-recent-bar");
  const gamesRecentChips = document.getElementById("games-recent-chips");
  const gamesGridEl = document.getElementById("games-grid");
  const gamesEmptyState = document.getElementById("games-empty-state");

  const gamesStageViewEl = document.getElementById("games-stage-view");
  const gamesBackBtn = document.getElementById("games-back-btn");
  const gamesActiveTitleEl = document.getElementById("games-active-title");
  const gamesStageFavBtn = document.getElementById("games-stage-fav-btn");
  const gamesReloadBtn = document.getElementById("games-reload-btn");
  const gamesExtLinkEl = document.getElementById("games-external-link");
  const gamesIframeHost = document.getElementById("games-iframe-host");
  const gamesStageIframe = document.getElementById("games-stage-iframe");
  const gamesBuiltinStage = document.getElementById("games-builtin-stage");

  const registeredGames = [];
  const engineRegistry = new Map();
  let cleanupHandlers = [];

  let activeGameId = null;
  let activeCategory = "all";
  let searchQuery = "";
  let favoritesSet = new Set();
  let recentIds = [];

  function registerGame(def) {
    if (!def || !def.id) return false;
    if (registeredGames.some(g => g.id === def.id)) return false;
    registeredGames.push({ ...def });
    return true;
  }

  function registerEngine(engineId, factory) {
    if (!engineId || typeof factory !== "function") return;
    engineRegistry.set(String(engineId), factory);
  }

  function seedFromConfigCatalog() {
    const base = typeof afosGamesCatalog !== "undefined" && Array.isArray(afosGamesCatalog)
      ? afosGamesCatalog
      : [];
    base.forEach(item => registerGame(item));
  }

  function loadLibraryPrefs() {
    try {
      const favRaw = localStorage.getItem(FAVORITES_KEY);
      if (favRaw) {
        const parsed = JSON.parse(favRaw);
        if (Array.isArray(parsed)) {
          const validIds = new Set(registeredGames.map(g => g.id));
          favoritesSet = new Set(parsed.filter(id => validIds.has(id)));
        }
      }
    } catch (_) {}
    try {
      const recRaw = localStorage.getItem(RECENT_KEY);
      if (recRaw) {
        const parsed = JSON.parse(recRaw);
        if (Array.isArray(parsed)) {
          const validIds = new Set(registeredGames.map(g => g.id));
          recentIds = parsed.filter(id => validIds.has(id)).slice(0, MAX_RECENT);
        }
      }
    } catch (_) {}
  }

  function saveFavorites() {
    try {
      localStorage.setItem(FAVORITES_KEY, JSON.stringify(Array.from(favoritesSet)));
    } catch (_) {}
  }

  function saveRecent() {
    try {
      localStorage.setItem(RECENT_KEY, JSON.stringify(recentIds));
    } catch (_) {}
  }

  function pushRecentlyPlayed(gameId) {
    recentIds = [gameId, ...recentIds.filter(id => id !== gameId)].slice(0, MAX_RECENT);
    saveRecent();
  }

  function toggleFavorite(gameId) {
    if (!registeredGames.some(g => g.id === gameId)) return false;
    if (favoritesSet.has(gameId)) {
      favoritesSet.delete(gameId);
    } else {
      favoritesSet.add(gameId);
    }
    saveFavorites();
    globalScope.afosSoundAndMotion?.play("toggle");
    syncStageFavBtn();
    renderLibrary();
    return favoritesSet.has(gameId);
  }

  function syncStageFavBtn() {
    if (!gamesStageFavBtn) return;
    const isFav = activeGameId ? favoritesSet.has(activeGameId) : false;
    gamesStageFavBtn.textContent = isFav ? "★ Favorited" : "☆ Favorite";
    gamesStageFavBtn.setAttribute("aria-pressed", isFav ? "true" : "false");
  }

  function registerCleanup(fn) {
    if (typeof fn === "function") cleanupHandlers.push(fn);
  }

  function cleanupActiveStage() {
    while (cleanupHandlers.length > 0) {
      const fn = cleanupHandlers.pop();
      try { fn(); } catch (_) {}
    }
    if (gamesStageIframe) {
      if (gamesStageIframe._loadTimer) {
        clearTimeout(gamesStageIframe._loadTimer);
        gamesStageIframe._loadTimer = null;
      }
      if (typeof globalScope.showManagedFrameLoading === "function") {
        globalScope.showManagedFrameLoading(gamesStageIframe, false);
      }
      const oldFallback = gamesStageIframe.parentElement?.querySelector(".afos-frame-fallback");
      if (oldFallback) oldFallback.remove();
      gamesStageIframe.dataset.src = "";
      gamesStageIframe.src = "about:blank";
    }
    if (gamesBuiltinStage) {
      gamesBuiltinStage.innerHTML = "";
    }
  }

  function isStageKeyActive() {
    if (!gamesWindowEl || gamesWindowEl.classList.contains("hidden")) return false;
    if (!gamesStageViewEl || gamesStageViewEl.classList.contains("hidden")) return false;
    const act = document.activeElement;
    if (act && (act.tagName === "INPUT" || act.tagName === "TEXTAREA" || act.isContentEditable)) {
      if (!gamesBuiltinStage?.contains(act)) return false;
    }
    return true;
  }

  function createGameHud(stageEl, game, initialStatus = "Ready to play", onRestart = null) {
    const wrap = document.createElement("div");
    wrap.className = "mgame-shell";

    const bar = document.createElement("div");
    bar.className = "mgame-hud";
    const statusEl = document.createElement("div");
    statusEl.className = "mgame-status";
    statusEl.textContent = initialStatus;

    const rightControls = document.createElement("div");
    rightControls.className = "mgame-hud-controls";
    if (typeof onRestart === "function") {
      const rst = document.createElement("button");
      rst.type = "button";
      rst.className = "afos-inline-btn";
      rst.textContent = "New Round";
      rst.addEventListener("click", onRestart);
      rightControls.appendChild(rst);
    }

    bar.append(statusEl, rightControls);
    const board = document.createElement("div");
    board.className = "mgame-board";
    wrap.append(bar, board);
    stageEl.appendChild(wrap);

    return {
      wrap,
      board,
      rightControls,
      setStatus: (txt) => { statusEl.textContent = txt; }
    };
  }

  // -----------------------------
  // BUILT-IN REUSABLE GAME ENGINES (16 TITLES)
  // -----------------------------

  // 1. Tic-Tac-Toe
  registerEngine("tic-tac-toe", (stageEl, game) => {
    let vsCpu = true;
    let boardState = Array(9).fill("");
    let turn = "X";
    let winner = null;

    const WINS = [
      [0, 1, 2], [3, 4, 5], [6, 7, 8],
      [0, 3, 6], [1, 4, 7], [2, 5, 8],
      [0, 4, 8], [2, 4, 6]
    ];

    function checkWin(b) {
      for (const [a, c, d] of WINS) {
        if (b[a] && b[a] === b[c] && b[a] === b[d]) return b[a];
      }
      return b.every(Boolean) ? "draw" : null;
    }

    function cpuMove() {
      const empty = boardState.map((v, i) => (v ? -1 : i)).filter(i => i >= 0);
      if (empty.length === 0) return;
      for (const mark of ["O", "X"]) {
        for (const idx of empty) {
          const copy = [...boardState];
          copy[idx] = mark;
          if (checkWin(copy) === mark) {
            boardState[idx] = "O";
            return;
          }
        }
      }
      if (boardState[4] === "") { boardState[4] = "O"; return; }
      boardState[empty[Math.floor(Math.random() * empty.length)]] = "O";
    }

    const hud = createGameHud(stageEl, game, "Your turn (X)", reset);
    const modeBtn = document.createElement("button");
    modeBtn.type = "button";
    modeBtn.className = "afos-inline-btn";
    modeBtn.textContent = "Mode: vs CPU";
    modeBtn.addEventListener("click", () => {
      vsCpu = !vsCpu;
      modeBtn.textContent = vsCpu ? "Mode: vs CPU" : "Mode: 2 Players";
      reset();
    });
    hud.rightControls.prepend(modeBtn);

    const grid = document.createElement("div");
    grid.className = "mgame-ttt-grid";
    hud.board.appendChild(grid);

    function render() {
      grid.innerHTML = "";
      winner = checkWin(boardState);
      if (winner === "draw") hud.setStatus("Draw round!");
      else if (winner) hud.setStatus(`${winner} wins the round!`);
      else hud.setStatus(vsCpu && turn === "O" ? "CPU thinking..." : `Turn: ${turn}`);

      boardState.forEach((cellVal, idx) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "mgame-ttt-cell" + (cellVal === "X" ? " is-x" : (cellVal === "O" ? " is-o" : ""));
        btn.textContent = cellVal;
        btn.disabled = Boolean(cellVal || winner);
        btn.addEventListener("click", () => {
          if (boardState[idx] || winner) return;
          boardState[idx] = turn;
          globalScope.afosSoundAndMotion?.play("click");
          winner = checkWin(boardState);
          if (!winner) {
            turn = turn === "X" ? "O" : "X";
            if (vsCpu && turn === "O") {
              cpuMove();
              turn = "X";
            }
          }
          render();
        });
        grid.appendChild(btn);
      });
    }

    function reset() {
      boardState = Array(9).fill("");
      turn = "X";
      winner = null;
      render();
    }

    render();
  });

  // 2. Memory Match (4x4)
  registerEngine("memory-match", (stageEl, game) => {
    const SYMBOLS = ["◆", "★", "▲", "●", "✦", "❖", "⬢", "✿"];
    let cards = [];
    let flipped = [];
    let matched = new Set();
    let moves = 0;
    let locked = false;
    let lockTimer = null;
    registerCleanup(() => { if (lockTimer) clearTimeout(lockTimer); });

    const hud = createGameHud(stageEl, game, "Moves: 0 · Pairs: 0/8", reset);
    const grid = document.createElement("div");
    grid.className = "mgame-mem-grid";
    hud.board.appendChild(grid);

    function render() {
      grid.innerHTML = "";
      hud.setStatus(matched.size === 16 ? `Solved in ${moves} moves!` : `Moves: ${moves} · Pairs: ${matched.size / 2}/8`);
      cards.forEach((sym, idx) => {
        const isOpen = flipped.includes(idx) || matched.has(idx);
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "mgame-mem-card" + (isOpen ? " is-open" : "") + (matched.has(idx) ? " is-matched" : "");
        btn.textContent = isOpen ? sym : "?";
        btn.disabled = locked || isOpen;
        btn.addEventListener("click", () => {
          if (locked || isOpen) return;
          flipped.push(idx);
          globalScope.afosSoundAndMotion?.play("click");
          render();
          if (flipped.length === 2) {
            moves++;
            const [a, b] = flipped;
            if (cards[a] === cards[b]) {
              matched.add(a);
              matched.add(b);
              flipped = [];
              globalScope.afosSoundAndMotion?.play("notify");
              render();
            } else {
              locked = true;
              lockTimer = setTimeout(() => {
                flipped = [];
                locked = false;
                render();
              }, 550);
            }
          }
        });
        grid.appendChild(btn);
      });
    }

    function reset() {
      if (lockTimer) { clearTimeout(lockTimer); lockTimer = null; }
      cards = [...SYMBOLS, ...SYMBOLS].sort(() => Math.random() - 0.5);
      flipped = [];
      matched = new Set();
      moves = 0;
      locked = false;
      render();
    }

    reset();
  });

  // 3. Pulse Sequence (Simon Memory)
  registerEngine("simon-sequence", (stageEl, game) => {
    const PADS = [
      { id: 0, label: "Cyan", color: "#06b6d4" },
      { id: 1, label: "Violet", color: "#8b5cf6" },
      { id: 2, label: "Amber", color: "#f59e0b" },
      { id: 3, label: "Emerald", color: "#10b981" }
    ];
    let seq = [];
    let userIdx = 0;
    let playingSeq = false;
    let activePad = -1;
    const timers = new Set();
    registerCleanup(() => { timers.forEach(t => clearTimeout(t)); timers.clear(); });

    const hud = createGameHud(stageEl, game, "Press New Round to start", startNew);
    const grid = document.createElement("div");
    grid.className = "mgame-simon-grid";
    hud.board.appendChild(grid);

    function schedule(fn, ms) {
      const id = setTimeout(() => { timers.delete(id); fn(); }, ms);
      timers.add(id);
    }

    function renderPads() {
      grid.innerHTML = "";
      PADS.forEach(pad => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "mgame-simon-pad" + (activePad === pad.id ? " is-lit" : "");
        btn.style.setProperty("--pad-color", pad.color);
        btn.textContent = pad.label;
        btn.disabled = playingSeq || seq.length === 0;
        btn.addEventListener("click", () => handlePress(pad.id));
        grid.appendChild(btn);
      });
    }

    function playSequence() {
      playingSeq = true;
      userIdx = 0;
      hud.setStatus(`Round ${seq.length} · Watch closely...`);
      renderPads();
      seq.forEach((padId, step) => {
        schedule(() => {
          activePad = padId;
          globalScope.afosSoundAndMotion?.play("click");
          renderPads();
          schedule(() => {
            activePad = -1;
            renderPads();
            if (step === seq.length - 1) {
              playingSeq = false;
              hud.setStatus(`Round ${seq.length} · Your turn!`);
              renderPads();
            }
          }, 290);
        }, 460 * step + 250);
      });
    }

    function nextRound() {
      seq.push(Math.floor(Math.random() * 4));
      playSequence();
    }

    function handlePress(id) {
      if (playingSeq || seq.length === 0) return;
      activePad = id;
      renderPads();
      schedule(() => { activePad = -1; renderPads(); }, 180);

      if (seq[userIdx] === id) {
        userIdx++;
        if (userIdx >= seq.length) {
          hud.setStatus(`Round ${seq.length} cleared!`);
          playingSeq = true;
          schedule(nextRound, 600);
        }
      } else {
        globalScope.afosSoundAndMotion?.play("error");
        const reached = Math.max(0, seq.length - 1);
        seq = [];
        hud.setStatus(`Missed! Cleared ${reached} round(s). Click New Round to play.`);
        renderPads();
      }
    }

    function startNew() {
      timers.forEach(t => clearTimeout(t));
      timers.clear();
      seq = [];
      nextRound();
    }

    startNew();
  });

  // 4. Minesweeper Mini (8x8)
  registerEngine("minesweeper", (stageEl, game) => {
    const SIZE = 8, MINES = 10;
    let board = [];
    let flagMode = false;
    let over = false;
    let won = false;

    const hud = createGameHud(stageEl, game, `8×8 · ${MINES} mines`, reset);
    const flagBtn = document.createElement("button");
    flagBtn.type = "button";
    flagBtn.className = "afos-inline-btn";
    flagBtn.textContent = "Tool: Dig";
    flagBtn.addEventListener("click", () => {
      flagMode = !flagMode;
      flagBtn.textContent = flagMode ? "Tool: Flag ⚑" : "Tool: Dig";
    });
    hud.rightControls.prepend(flagBtn);

    const grid = document.createElement("div");
    grid.className = "mgame-mine-grid";
    hud.board.appendChild(grid);

    function neighbors(idx) {
      const r = Math.floor(idx / SIZE), c = idx % SIZE, res = [];
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          if (dr === 0 && dc === 0) continue;
          const nr = r + dr, nc = c + dc;
          if (nr >= 0 && nr < SIZE && nc >= 0 && nc < SIZE) res.push(nr * SIZE + nc);
        }
      }
      return res;
    }

    function revealCell(idx) {
      const cell = board[idx];
      if (!cell || cell.revealed || cell.flagged || over) return;
      cell.revealed = true;
      if (cell.mine) {
        over = true;
        board.forEach(x => { if (x.mine) x.revealed = true; });
        globalScope.afosSoundAndMotion?.play("error");
        return;
      }
      if (cell.adj === 0) {
        neighbors(idx).forEach(revealCell);
      }
      if (board.filter(x => !x.mine && !x.revealed).length === 0) {
        won = true;
        over = true;
        globalScope.afosSoundAndMotion?.play("notify");
      }
    }

    function render() {
      grid.innerHTML = "";
      const flaggedCount = board.filter(c => c.flagged).length;
      if (won) hud.setStatus("Minefield cleared! You win!");
      else if (over) hud.setStatus("Boom! Hit a mine. Try New Round.");
      else hud.setStatus(`Mines: ${MINES} · Flags: ${flaggedCount}`);

      board.forEach((cell, idx) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "mgame-mine-cell"
          + (cell.revealed ? " is-open" : "")
          + (cell.revealed && cell.mine ? " is-mine" : "");
        if (cell.revealed) {
          b.textContent = cell.mine ? "✹" : (cell.adj > 0 ? String(cell.adj) : "");
        } else {
          b.textContent = cell.flagged ? "⚑" : "";
        }
        b.addEventListener("click", () => {
          if (over) return;
          if (flagMode) {
            if (!cell.revealed) cell.flagged = !cell.flagged;
          } else {
            revealCell(idx);
          }
          render();
        });
        b.addEventListener("contextmenu", (e) => {
          e.preventDefault();
          if (over || cell.revealed) return;
          cell.flagged = !cell.flagged;
          render();
        });
        grid.appendChild(b);
      });
    }

    function reset() {
      over = false;
      won = false;
      board = Array.from({ length: SIZE * SIZE }, () => ({ mine: false, revealed: false, flagged: false, adj: 0 }));
      let placed = 0;
      while (placed < MINES) {
        const idx = Math.floor(Math.random() * board.length);
        if (!board[idx].mine) {
          board[idx].mine = true;
          placed++;
        }
      }
      board.forEach((cell, idx) => {
        cell.adj = neighbors(idx).filter(n => board[n].mine).length;
      });
      render();
    }

    reset();
  });

  // 5. Lights Out (5x5 solvable)
  registerEngine("lights-out", (stageEl, game) => {
    const N = 5;
    let gridState = Array(N * N).fill(false);
    let moves = 0;
    const hud = createGameHud(stageEl, game, "Turn off every light (0 moves)", reset);
    const grid = document.createElement("div");
    grid.className = "mgame-lights-grid";
    hud.board.appendChild(grid);

    function toggleAt(idx, arr = gridState) {
      const r = Math.floor(idx / N), c = idx % N;
      [[0, 0], [-1, 0], [1, 0], [0, -1], [0, 1]].forEach(([dr, dc]) => {
        const nr = r + dr, nc = c + dc;
        if (nr >= 0 && nr < N && nc >= 0 && nc < N) {
          const k = nr * N + nc;
          arr[k] = !arr[k];
        }
      });
    }

    function render() {
      grid.innerHTML = "";
      const lit = gridState.filter(Boolean).length;
      hud.setStatus(lit === 0 ? `All lights out in ${moves} moves!` : `${lit} lights left · Moves: ${moves}`);
      gridState.forEach((on, idx) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "mgame-light-cell" + (on ? " is-on" : "");
        btn.setAttribute("aria-label", `Cell ${idx + 1} ${on ? "lit" : "dark"}`);
        btn.addEventListener("click", () => {
          toggleAt(idx);
          moves++;
          globalScope.afosSoundAndMotion?.play("click");
          render();
        });
        grid.appendChild(btn);
      });
    }

    function reset() {
      gridState = Array(N * N).fill(false);
      moves = 0;
      for (let i = 0; i < 8; i++) toggleAt(Math.floor(Math.random() * 25));
      if (!gridState.some(Boolean)) toggleAt(12);
      render();
    }

    reset();
  });

  // 6. Sliding 15-Puzzle (4x4 guaranteed solvable)
  registerEngine("sliding-puzzle", (stageEl, game) => {
    let tiles = [];
    let moves = 0;
    const hud = createGameHud(stageEl, game, "Order tiles 1 to 15", reset);
    const grid = document.createElement("div");
    grid.className = "mgame-slide-grid";
    hud.board.appendChild(grid);

    function neighbors(idx) {
      const r = Math.floor(idx / 4), c = idx % 4, out = [];
      if (r > 0) out.push(idx - 4);
      if (r < 3) out.push(idx + 4);
      if (c > 0) out.push(idx - 1);
      if (c < 3) out.push(idx + 1);
      return out;
    }

    function isSolved() {
      for (let i = 0; i < 15; i++) if (tiles[i] !== i + 1) return false;
      return tiles[15] === 0;
    }

    function render() {
      grid.innerHTML = "";
      hud.setStatus(isSolved() ? `Solved in ${moves} moves!` : `Moves: ${moves}`);
      tiles.forEach((val, idx) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "mgame-slide-tile" + (val === 0 ? " is-empty" : "");
        btn.textContent = val === 0 ? "" : String(val);
        btn.disabled = val === 0;
        btn.addEventListener("click", () => {
          const emptyIdx = tiles.indexOf(0);
          if (neighbors(emptyIdx).includes(idx)) {
            [tiles[idx], tiles[emptyIdx]] = [tiles[emptyIdx], tiles[idx]];
            moves++;
            globalScope.afosSoundAndMotion?.play("click");
            render();
          }
        });
        grid.appendChild(btn);
      });
    }

    function reset() {
      tiles = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 0];
      moves = 0;
      let empty = 15;
      for (let s = 0; s < 90; s++) {
        const nbs = neighbors(empty);
        const pick = nbs[Math.floor(Math.random() * nbs.length)];
        [tiles[empty], tiles[pick]] = [tiles[pick], tiles[empty]];
        empty = pick;
      }
      render();
    }

    reset();
  });

  // 7. 2048 Merge
  registerEngine("slide-2048", (stageEl, game) => {
    let board = [];
    let score = 0;
    const hud = createGameHud(stageEl, game, "Use Arrow keys or buttons", reset);
    const grid = document.createElement("div");
    grid.className = "mgame-2048-grid";

    const pads = document.createElement("div");
    pads.className = "mgame-dpad";
    [["←", "left"], ["↑", "up"], ["↓", "down"], ["→", "right"]].forEach(([lbl, dir]) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "afos-inline-btn";
      b.textContent = lbl;
      b.addEventListener("click", () => slide(dir));
      pads.appendChild(b);
    });
    hud.board.append(grid, pads);

    function addTile() {
      const empty = board.map((v, i) => (v === 0 ? i : -1)).filter(i => i >= 0);
      if (empty.length > 0) {
        board[empty[Math.floor(Math.random() * empty.length)]] = Math.random() < 0.9 ? 2 : 4;
      }
    }

    function slideLine(line) {
      const nums = line.filter(Boolean);
      const out = [];
      for (let i = 0; i < nums.length; i++) {
        if (nums[i] === nums[i + 1]) {
          const merged = nums[i] * 2;
          score += merged;
          out.push(merged);
          i++;
        } else {
          out.push(nums[i]);
        }
      }
      while (out.length < 4) out.push(0);
      return out;
    }

    function slide(dir) {
      const before = board.join(",");
      for (let r = 0; r < 4; r++) {
        let line = [];
        for (let c = 0; c < 4; c++) {
          const idx = (dir === "left" || dir === "right") ? r * 4 + c : c * 4 + r;
          line.push(board[idx]);
        }
        if (dir === "right" || dir === "down") line.reverse();
        const res = slideLine(line);
        if (dir === "right" || dir === "down") res.reverse();
        for (let c = 0; c < 4; c++) {
          const idx = (dir === "left" || dir === "right") ? r * 4 + c : c * 4 + r;
          board[idx] = res[c];
        }
      }
      if (board.join(",") !== before) {
        addTile();
        globalScope.afosSoundAndMotion?.play("click");
      }
      render();
    }

    function render() {
      grid.innerHTML = "";
      const won = board.some(v => v >= 2048);
      hud.setStatus(won ? `Reached 2048! Score: ${score}` : `Score: ${score}`);
      board.forEach(v => {
        const cell = document.createElement("div");
        cell.className = "mgame-2048-cell" + (v ? ` is-v${Math.min(v, 2048)}` : "");
        cell.textContent = v ? String(v) : "";
        grid.appendChild(cell);
      });
    }

    function onKey(e) {
      if (!isStageKeyActive()) return;
      const map = { ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down", a: "left", d: "right", w: "up", s: "down" };
      const d = map[e.key];
      if (d) {
        e.preventDefault();
        slide(d);
      }
    }
    window.addEventListener("keydown", onKey);
    registerCleanup(() => window.removeEventListener("keydown", onKey));

    function reset() {
      board = Array(16).fill(0);
      score = 0;
      addTile();
      addTile();
      render();
    }

    reset();
  });

  // 8. Sudoku 4x4
  registerEngine("sudoku-mini", (stageEl, game) => {
    const PUZZLES = [
      { given: [1, 0, 0, 4, 0, 4, 1, 0, 0, 1, 4, 0, 4, 0, 0, 1], sol: [1, 2, 3, 4, 3, 4, 1, 2, 2, 1, 4, 3, 4, 3, 2, 1] },
      { given: [0, 3, 0, 1, 1, 0, 3, 0, 0, 2, 0, 4, 4, 0, 2, 0], sol: [2, 3, 4, 1, 1, 4, 3, 2, 3, 2, 1, 4, 4, 1, 2, 3] },
      { given: [2, 0, 4, 0, 0, 4, 0, 2, 3, 0, 1, 0, 0, 1, 0, 3], sol: [2, 3, 4, 1, 1, 4, 3, 2, 3, 2, 1, 4, 4, 1, 2, 3] }
    ];
    let pIdx = 0;
    let cells = [];
    let selected = -1;

    const hud = createGameHud(stageEl, game, "Select a blank cell and pick 1–4", reset);
    const grid = document.createElement("div");
    grid.className = "mgame-sudoku-grid";
    const numBar = document.createElement("div");
    numBar.className = "mgame-dpad";
    [1, 2, 3, 4, 0].forEach(n => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "afos-inline-btn";
      b.textContent = n === 0 ? "Clear" : String(n);
      b.addEventListener("click", () => {
        if (selected < 0 || PUZZLES[pIdx].given[selected]) return;
        cells[selected] = n;
        render();
      });
      numBar.appendChild(b);
    });
    hud.board.append(grid, numBar);

    function render() {
      grid.innerHTML = "";
      const puz = PUZZLES[pIdx];
      const complete = cells.every((v, i) => v === puz.sol[i]);
      hud.setStatus(complete ? "Puzzle solved cleanly!" : "Fill each row, column, and 2×2 box with 1–4");
      cells.forEach((v, idx) => {
        const isFixed = Boolean(puz.given[idx]);
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "mgame-sudoku-cell"
          + (isFixed ? " is-fixed" : "")
          + (selected === idx ? " is-selected" : "")
          + (!isFixed && v && v !== puz.sol[idx] ? " is-wrong" : "");
        btn.textContent = v ? String(v) : "";
        btn.addEventListener("click", () => { selected = idx; render(); });
        grid.appendChild(btn);
      });
    }

    function reset() {
      pIdx = (pIdx + 1) % PUZZLES.length;
      cells = [...PUZZLES[pIdx].given];
      selected = -1;
      render();
    }

    cells = [...PUZZLES[0].given];
    render();
  });

  // 9. Neon Pong (Canvas)
  registerEngine("canvas-pong", (stageEl, game) => {
    const hud = createGameHud(stageEl, game, "Move mouse or Up/Down arrows · First to 7", reset);
    const canvas = document.createElement("canvas");
    canvas.width = 460;
    canvas.height = 270;
    canvas.className = "mgame-canvas";
    hud.board.appendChild(canvas);
    const ctx = canvas.getContext("2d");

    let rafId = null;
    let pY = 105, cY = 105, bx = 230, by = 135, vx = 3.2, vy = 2.1, pScore = 0, cScore = 0, over = false;
    const keys = { up: false, down: false };

    function resetBall(dir) {
      bx = 230; by = 135;
      vx = dir * 3.3; vy = (Math.random() < 0.5 ? -1 : 1) * (1.8 + Math.random() * 1.4);
    }

    function reset() {
      pY = 105; cY = 105; pScore = 0; cScore = 0; over = false;
      resetBall(1);
    }

    function onMove(e) {
      const r = canvas.getBoundingClientRect();
      pY = Math.max(0, Math.min(270 - 60, ((e.clientY - r.top) / r.height) * 270 - 30));
    }
    function onKeyDown(e) {
      if (!isStageKeyActive()) return;
      if (e.key === "ArrowUp" || e.key === "w") { e.preventDefault(); keys.up = true; }
      if (e.key === "ArrowDown" || e.key === "s") { e.preventDefault(); keys.down = true; }
    }
    function onKeyUp(e) {
      if (e.key === "ArrowUp" || e.key === "w") keys.up = false;
      if (e.key === "ArrowDown" || e.key === "s") keys.down = false;
    }

    canvas.addEventListener("pointermove", onMove);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    registerCleanup(() => {
      if (rafId) cancelAnimationFrame(rafId);
      canvas.removeEventListener("pointermove", onMove);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    });

    function frame() {
      if (!over) {
        if (keys.up) pY = Math.max(0, pY - 4.5);
        if (keys.down) pY = Math.min(210, pY + 4.5);
        const target = by - 30;
        cY += Math.max(-3.1, Math.min(3.1, target - cY));
        cY = Math.max(0, Math.min(210, cY));

        bx += vx; by += vy;
        if (by <= 6 || by >= 264) vy = -vy;
        if (bx <= 24 && by >= pY && by <= pY + 60 && vx < 0) { vx = -vx * 1.04; vy += (by - (pY + 30)) * 0.04; }
        if (bx >= 436 && by >= cY && by <= cY + 60 && vx > 0) { vx = -vx * 1.03; }
        if (bx < 0) { cScore++; resetBall(1); }
        if (bx > 460) { pScore++; resetBall(-1); }
        if (pScore >= 7 || cScore >= 7) over = true;
      }

      ctx.fillStyle = "#0b1120";
      ctx.fillRect(0, 0, 460, 270);
      ctx.strokeStyle = "rgba(148,163,184,0.28)";
      ctx.setLineDash([6, 6]);
      ctx.beginPath(); ctx.moveTo(230, 0); ctx.lineTo(230, 270); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = "#38bdf8"; ctx.fillRect(12, pY, 10, 60);
      ctx.fillStyle = "#f43f5e"; ctx.fillRect(438, cY, 10, 60);
      ctx.fillStyle = "#f8fafc"; ctx.beginPath(); ctx.arc(bx, by, 6, 0, Math.PI * 2); ctx.fill();

      hud.setStatus(over ? (pScore >= 7 ? `You win ${pScore}-${cScore}!` : `CPU wins ${cScore}-${pScore}!`) : `You ${pScore} : ${cScore} CPU`);
      rafId = requestAnimationFrame(frame);
    }
    rafId = requestAnimationFrame(frame);
  });

  // 10. Brick Breaker (Canvas)
  registerEngine("canvas-breakout", (stageEl, game) => {
    const hud = createGameHud(stageEl, game, "Move mouse or Left/Right keys", reset);
    const canvas = document.createElement("canvas");
    canvas.width = 460;
    canvas.height = 270;
    canvas.className = "mgame-canvas";
    hud.board.appendChild(canvas);
    const ctx = canvas.getContext("2d");

    let rafId = null, px = 190, bx = 230, by = 220, vx = 2.6, vy = -2.8, bricks = [], score = 0, lives = 3, over = false;
    const keys = { left: false, right: false };

    function reset() {
      px = 190; bx = 230; by = 220; vx = 2.6; vy = -2.8; score = 0; lives = 3; over = false;
      bricks = [];
      const colors = ["#ef4444", "#f97316", "#eab308", "#22c55e"];
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 8; c++) {
          bricks.push({ x: 18 + c * 54, y: 24 + r * 22, w: 48, h: 14, alive: true, color: colors[r] });
        }
      }
    }

    function onMove(e) {
      const r = canvas.getBoundingClientRect();
      px = Math.max(0, Math.min(380, ((e.clientX - r.top * 0 - r.left) / r.width) * 460 - 40));
    }
    function onKeyDown(e) {
      if (!isStageKeyActive()) return;
      if (e.key === "ArrowLeft" || e.key === "a") { e.preventDefault(); keys.left = true; }
      if (e.key === "ArrowRight" || e.key === "d") { e.preventDefault(); keys.right = true; }
    }
    function onKeyUp(e) {
      if (e.key === "ArrowLeft" || e.key === "a") keys.left = false;
      if (e.key === "ArrowRight" || e.key === "d") keys.right = false;
    }

    canvas.addEventListener("pointermove", onMove);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    registerCleanup(() => {
      if (rafId) cancelAnimationFrame(rafId);
      canvas.removeEventListener("pointermove", onMove);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    });

    function frame() {
      if (!over) {
        if (keys.left) px = Math.max(0, px - 5);
        if (keys.right) px = Math.min(380, px + 5);
        bx += vx; by += vy;
        if (bx <= 6 || bx >= 454) vx = -vx;
        if (by <= 6) vy = -vy;
        if (by >= 246 && by <= 258 && bx >= px && bx <= px + 80 && vy > 0) {
          vy = -vy;
          vx += (bx - (px + 40)) * 0.05;
        }
        bricks.forEach(b => {
          if (b.alive && bx >= b.x && bx <= b.x + b.w && by >= b.y && by <= b.y + b.h) {
            b.alive = false; vy = -vy; score += 10;
          }
        });
        if (bricks.every(b => !b.alive)) over = true;
        if (by > 274) {
          lives--;
          if (lives <= 0) over = true;
          else { bx = 230; by = 220; vy = -2.8; }
        }
      }

      ctx.fillStyle = "#090f1d"; ctx.fillRect(0, 0, 460, 270);
      bricks.forEach(b => { if (b.alive) { ctx.fillStyle = b.color; ctx.fillRect(b.x, b.y, b.w, b.h); } });
      ctx.fillStyle = "#38bdf8"; ctx.fillRect(px, 248, 80, 10);
      ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(bx, by, 6, 0, Math.PI * 2); ctx.fill();

      const won = bricks.every(b => !b.alive);
      hud.setStatus(over ? (won ? `Stage cleared! Score: ${score}` : `Game Over · Score: ${score}`) : `Score: ${score} · Lives: ${lives}`);
      rafId = requestAnimationFrame(frame);
    }

    reset();
    rafId = requestAnimationFrame(frame);
  });

  // 11. Sky Hopper (Canvas Flyer)
  registerEngine("canvas-hopper", (stageEl, game) => {
    const hud = createGameHud(stageEl, game, "Click canvas or press Space to hop", reset);
    const canvas = document.createElement("canvas");
    canvas.width = 460;
    canvas.height = 270;
    canvas.className = "mgame-canvas";
    hud.board.appendChild(canvas);
    const ctx = canvas.getContext("2d");

    let rafId = null, py = 120, vy = 0, gates = [], score = 0, over = false, tick = 0;

    function hop() {
      if (over) { reset(); return; }
      vy = -4.6;
      globalScope.afosSoundAndMotion?.play("click");
    }

    function reset() {
      py = 120; vy = 0; gates = []; score = 0; over = false; tick = 0;
    }

    function onKey(e) {
      if (!isStageKeyActive()) return;
      if (e.code === "Space" || e.key === "ArrowUp") {
        e.preventDefault();
        hop();
      }
    }

    canvas.addEventListener("pointerdown", hop);
    window.addEventListener("keydown", onKey);
    registerCleanup(() => {
      if (rafId) cancelAnimationFrame(rafId);
      canvas.removeEventListener("pointerdown", hop);
      window.removeEventListener("keydown", onKey);
    });

    function frame() {
      if (!over) {
        tick++;
        vy += 0.22;
        py += vy;
        if (tick % 95 === 0) {
          const gapY = 55 + Math.random() * 110;
          gates.push({ x: 460, gapY, gapH: 76, passed: false });
        }
        gates.forEach(g => {
          g.x -= 2.4;
          if (!g.passed && g.x + 28 < 90) { g.passed = true; score++; }
          if (90 + 10 > g.x && 90 - 10 < g.x + 28 && (py - 10 < g.gapY - g.gapH / 2 || py + 10 > g.gapY + g.gapH / 2)) {
            over = true;
          }
        });
        gates = gates.filter(g => g.x > -40);
        if (py < 8 || py > 262) over = true;
      }

      ctx.fillStyle = "#081221"; ctx.fillRect(0, 0, 460, 270);
      ctx.fillStyle = "#10b981";
      gates.forEach(g => {
        ctx.fillRect(g.x, 0, 28, g.gapY - g.gapH / 2);
        ctx.fillRect(g.x, g.gapY + g.gapH / 2, 28, 270);
      });
      ctx.fillStyle = over ? "#ef4444" : "#38bdf8";
      ctx.beginPath(); ctx.arc(90, py, 10, 0, Math.PI * 2); ctx.fill();

      hud.setStatus(over ? `Crashed! Gates passed: ${score} (tap to retry)` : `Gates: ${score}`);
      rafId = requestAnimationFrame(frame);
    }

    reset();
    rafId = requestAnimationFrame(frame);
  });

  // 12. Whack-a-Pixel (3x3 25s)
  registerEngine("whack-grid", (stageEl, game) => {
    let activeIdx = 0, score = 0, timeLeft = 25, timerId = null;
    registerCleanup(() => { if (timerId) clearInterval(timerId); });

    const hud = createGameHud(stageEl, game, "Time: 25s · Score: 0", reset);
    const grid = document.createElement("div");
    grid.className = "mgame-ttt-grid";
    hud.board.appendChild(grid);

    function render() {
      grid.innerHTML = "";
      hud.setStatus(timeLeft <= 0 ? `Time up! Final hits: ${score}` : `Time: ${timeLeft}s · Hits: ${score}`);
      for (let i = 0; i < 9; i++) {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "mgame-whack-cell" + (timeLeft > 0 && i === activeIdx ? " is-target" : "");
        b.textContent = timeLeft > 0 && i === activeIdx ? "●" : "";
        b.addEventListener("click", () => {
          if (timeLeft <= 0 || i !== activeIdx) return;
          score++;
          activeIdx = (activeIdx + 1 + Math.floor(Math.random() * 8)) % 9;
          globalScope.afosSoundAndMotion?.play("click");
          render();
        });
        grid.appendChild(b);
      }
    }

    function reset() {
      if (timerId) clearInterval(timerId);
      score = 0; timeLeft = 25;
      activeIdx = Math.floor(Math.random() * 9);
      render();
      timerId = setInterval(() => {
        timeLeft--;
        if (timeLeft <= 0) clearInterval(timerId);
        render();
      }, 1000);
    }

    reset();
  });

  // 13. Reflex Bench (Reaction Timer)
  registerEngine("reaction-timer", (stageEl, game) => {
    let phase = "idle", goTime = 0, waitTimer = null;
    registerCleanup(() => { if (waitTimer) clearTimeout(waitTimer); });

    const hud = createGameHud(stageEl, game, "Click Start, then tap on emerald flash", reset);
    const pad = document.createElement("button");
    pad.type = "button";
    pad.className = "mgame-reflex-pad";
    pad.textContent = "Click to Start Reflex Test";
    hud.board.appendChild(pad);

    function startWait() {
      phase = "waiting";
      pad.className = "mgame-reflex-pad is-waiting";
      pad.textContent = "Wait for Green...";
      const delay = 1100 + Math.random() * 2000;
      waitTimer = setTimeout(() => {
        phase = "go";
        goTime = performance.now();
        pad.className = "mgame-reflex-pad is-go";
        pad.textContent = "TAP NOW!";
      }, delay);
    }

    function reset() {
      if (waitTimer) clearTimeout(waitTimer);
      phase = "idle";
      pad.className = "mgame-reflex-pad";
      pad.textContent = "Click to Start Reflex Test";
      hud.setStatus("Ready for reaction speed test");
    }

    pad.addEventListener("click", () => {
      if (phase === "idle" || phase === "result") {
        startWait();
      } else if (phase === "waiting") {
        clearTimeout(waitTimer);
        phase = "result";
        pad.className = "mgame-reflex-pad";
        pad.textContent = "Too early! Click to try again.";
        hud.setStatus("False start!");
      } else if (phase === "go") {
        const ms = Math.round(performance.now() - goTime);
        phase = "result";
        pad.className = "mgame-reflex-pad";
        pad.textContent = `${ms} ms — Click to retry`;
        hud.setStatus(`Reaction time: ${ms} ms`);
      }
    });
  });

  // 14. Word Scramble
  registerEngine("word-scramble", (stageEl, game) => {
    const WORDS = [
      { word: "MONTEREY", hint: "Modern AF-OS desktop environment" },
      { word: "WIDGET", hint: "Floating desktop Clock or Weather panel" },
      { word: "EXPLORER", hint: "Browse Local Disk (A:) repositories" },
      { word: "TERMINAL", hint: "Command-line shell app" },
      { word: "AURORA", hint: "Discovery Quest reward wallpaper glow" },
      { word: "QUICKSETTINGS", hint: "Control Wi-Fi, Brightness, and Volume" },
      { word: "BROWSER", hint: "Renders AF-OS directly in Chrome" }
    ];
    let idx = 0, solved = 0;
    const hud = createGameHud(stageEl, game, "Solved: 0", reset);
    const card = document.createElement("div");
    card.className = "mgame-word-box";
    const scrambledEl = document.createElement("div");
    scrambledEl.className = "mgame-scramble-word";
    const hintEl = document.createElement("div");
    hintEl.className = "mw-muted-tag";
    const form = document.createElement("form");
    form.className = "mgame-word-form";
    const inp = document.createElement("input");
    inp.type = "text";
    inp.placeholder = "Type unscrambled word...";
    inp.className = "mw-todo-input";
    const sub = document.createElement("button");
    sub.type = "submit";
    sub.className = "afos-inline-btn is-primary";
    sub.textContent = "Check";
    const skipBtn = document.createElement("button");
    skipBtn.type = "button";
    skipBtn.className = "afos-inline-btn";
    skipBtn.textContent = "Next Word";
    form.append(inp, sub, skipBtn);
    card.append(scrambledEl, hintEl, form);
    hud.board.appendChild(card);

    function showWord() {
      const item = WORDS[idx % WORDS.length];
      let arr = item.word.split("").sort(() => Math.random() - 0.5);
      if (arr.join("") === item.word) arr.reverse();
      scrambledEl.textContent = arr.join(" ");
      hintEl.textContent = `Hint: ${item.hint}`;
      inp.value = "";
    }

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const target = WORDS[idx % WORDS.length].word;
      if (inp.value.trim().toUpperCase() === target) {
        solved++;
        idx++;
        globalScope.afosSoundAndMotion?.play("notify");
        hud.setStatus(`Correct (${target})! Solved: ${solved}`);
        showWord();
      } else {
        globalScope.afosSoundAndMotion?.play("error");
        hud.setStatus("Not quite — check the hint and try again.");
      }
    });

    skipBtn.addEventListener("click", () => { idx++; showWord(); });

    function reset() { solved = 0; idx = Math.floor(Math.random() * WORDS.length); hud.setStatus("Solved: 0"); showWord(); }
    reset();
  });

  // 15. Word Rescue (Hangman)
  registerEngine("hangman-word", (stageEl, game) => {
    const BANK = ["JAVASCRIPT", "GITHUB", "MONTEREY", "KEYBOARD", "CANVAS", "NOTEBOOK", "QUEST", "PUZZLE"];
    let word = "", guessed = new Set(), lives = 6;
    const hud = createGameHud(stageEl, game, "Lives: 6", reset);
    const box = document.createElement("div");
    box.className = "mgame-word-box";
    const blanks = document.createElement("div");
    blanks.className = "mgame-scramble-word";
    const kb = document.createElement("div");
    kb.className = "mgame-alpha-grid";
    box.append(blanks, kb);
    hud.board.appendChild(box);

    function render() {
      const display = word.split("").map(ch => (guessed.has(ch) ? ch : "_")).join(" ");
      const won = !display.includes("_");
      blanks.textContent = lives <= 0 ? word.split("").join(" ") : display;
      if (won) hud.setStatus(`Rescued! Word: ${word}`);
      else if (lives <= 0) hud.setStatus(`Out of lives! Word was ${word}`);
      else hud.setStatus(`Lives left: ${lives}`);

      kb.innerHTML = "";
      "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("").forEach(letter => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "mgame-alpha-btn" + (guessed.has(letter) ? (word.includes(letter) ? " is-hit" : " is-miss") : "");
        b.textContent = letter;
        b.disabled = guessed.has(letter) || won || lives <= 0;
        b.addEventListener("click", () => {
          guessed.add(letter);
          if (!word.includes(letter)) lives--;
          render();
        });
        kb.appendChild(b);
      });
    }

    function reset() {
      word = BANK[Math.floor(Math.random() * BANK.length)];
      guessed = new Set();
      lives = 6;
      render();
    }

    reset();
  });

  // 16. Math Sprint (30s)
  registerEngine("math-sprint", (stageEl, game) => {
    let score = 0, timeLeft = 30, timerId = null, current = null;
    registerCleanup(() => { if (timerId) clearInterval(timerId); });

    const hud = createGameHud(stageEl, game, "30s · Score: 0", reset);
    const box = document.createElement("div");
    box.className = "mgame-word-box";
    const promptEl = document.createElement("div");
    promptEl.className = "mgame-scramble-word";
    const choicesEl = document.createElement("div");
    choicesEl.className = "mgame-dpad";
    box.append(promptEl, choicesEl);
    hud.board.appendChild(box);

    function nextQ() {
      const ops = ["+", "-", "×"];
      const op = ops[Math.floor(Math.random() * ops.length)];
      const a = 2 + Math.floor(Math.random() * 14);
      const b = 2 + Math.floor(Math.random() * 12);
      const ans = op === "+" ? a + b : (op === "-" ? a - b : a * b);
      const opts = new Set([ans]);
      while (opts.size < 4) opts.add(ans + Math.floor(Math.random() * 11) - 5);
      current = { text: `${a} ${op} ${b} = ?`, ans, opts: Array.from(opts).sort(() => Math.random() - 0.5) };
      render();
    }

    function render() {
      hud.setStatus(timeLeft <= 0 ? `Time up! Solved: ${score}` : `Time: ${timeLeft}s · Solved: ${score}`);
      promptEl.textContent = timeLeft <= 0 ? "Round Complete" : current.text;
      choicesEl.innerHTML = "";
      if (timeLeft <= 0) return;
      current.opts.forEach(val => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "afos-inline-btn";
        b.textContent = String(val);
        b.addEventListener("click", () => {
          if (timeLeft <= 0) return;
          if (val === current.ans) { score++; globalScope.afosSoundAndMotion?.play("click"); }
          else { globalScope.afosSoundAndMotion?.play("error"); }
          nextQ();
        });
        choicesEl.appendChild(b);
      });
    }

    function reset() {
      if (timerId) clearInterval(timerId);
      score = 0; timeLeft = 30;
      nextQ();
      timerId = setInterval(() => {
        timeLeft--;
        if (timeLeft <= 0) clearInterval(timerId);
        render();
      }, 1000);
    }

    reset();
  });

  // -----------------------------
  // LIBRARY UI & GAME LAUNCHER
  // -----------------------------

  function getFilteredGames() {
    const q = searchQuery.trim().toLowerCase();
    return registeredGames.filter(g => {
      if (activeCategory === "favorites" && !favoritesSet.has(g.id)) return false;
      if (activeCategory === "recent" && !recentIds.includes(g.id)) return false;
      if (activeCategory !== "all" && activeCategory !== "favorites" && activeCategory !== "recent" && g.category !== activeCategory) {
        return false;
      }
      if (!q) return true;
      const hay = `${g.title} ${g.category} ${g.description} ${(g.tags || []).join(" ")} ${g.runner}`.toLowerCase();
      return hay.includes(q);
    });
  }

  function renderCategoryTabs() {
    if (!gamesCategoryTabs) return;
    const dynamicCats = Array.from(new Set(registeredGames.map(g => g.category).filter(Boolean))).sort();
    const tabs = [
      { id: "all", label: `All (${registeredGames.length})` },
      { id: "favorites", label: `Favorites (${favoritesSet.size})` },
      { id: "recent", label: `Recent (${recentIds.length})` },
      ...dynamicCats.map(c => ({ id: c, label: c }))
    ];

    gamesCategoryTabs.innerHTML = "";
    tabs.forEach(t => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "games-cat-tab" + (activeCategory === t.id ? " active" : "");
      btn.dataset.category = t.id;
      btn.setAttribute("role", "tab");
      btn.setAttribute("aria-selected", activeCategory === t.id ? "true" : "false");
      btn.textContent = t.label;
      btn.addEventListener("click", () => {
        activeCategory = t.id;
        renderLibrary();
      });
      gamesCategoryTabs.appendChild(btn);
    });
  }

  function renderRecentStrip() {
    if (!gamesRecentBar || !gamesRecentChips) return;
    const show = activeCategory === "all" && !searchQuery.trim() && recentIds.length > 0;
    gamesRecentBar.classList.toggle("hidden", !show);
    if (!show) return;

    gamesRecentChips.innerHTML = "";
    recentIds.forEach(id => {
      const g = registeredGames.find(item => item.id === id);
      if (!g) return;
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "games-recent-chip";
      chip.textContent = g.title;
      chip.addEventListener("click", () => openGameInGamesApp(g.id));
      gamesRecentChips.appendChild(chip);
    });
  }

  function renderLibrary() {
    if (!gamesGridEl) return;
    renderCategoryTabs();
    renderRecentStrip();

    const filtered = getFilteredGames();
    if (gamesCountPill) {
      gamesCountPill.textContent = `${filtered.length} of ${registeredGames.length} games`;
    }
    if (gamesEmptyState) {
      gamesEmptyState.classList.toggle("hidden", filtered.length > 0);
    }

    gamesGridEl.innerHTML = "";
    filtered.forEach(game => {
      const isFav = favoritesSet.has(game.id);
      const card = document.createElement("div");
      card.className = "project-card games-card";
      card.dataset.gameId = game.id;
      card.tabIndex = 0;
      card.setAttribute("role", "button");
      card.setAttribute("aria-label", `Play ${game.title}`);

      const favBtn = document.createElement("button");
      favBtn.type = "button";
      favBtn.className = "games-fav-btn" + (isFav ? " is-fav" : "");
      favBtn.textContent = isFav ? "★" : "☆";
      favBtn.title = isFav ? "Remove from Favorites" : "Add to Favorites";
      favBtn.setAttribute("aria-label", isFav ? `Unfavorite ${game.title}` : `Favorite ${game.title}`);
      favBtn.setAttribute("aria-pressed", isFav ? "true" : "false");
      favBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        toggleFavorite(game.id);
      });

      const preview = document.createElement("div");
      preview.className = "project-preview games-card-cover";
      if (game.preview) {
        const img = document.createElement("img");
        img.src = game.preview;
        img.alt = game.title;
        img.className = "project-image";
        img.loading = "lazy";
        preview.appendChild(img);
      } else {
        preview.style.setProperty("--game-accent", game.accent || "#0a84ff");
        const glyph = document.createElement("div");
        glyph.className = "games-card-emblem";
        glyph.textContent = game.title.slice(0, 2).toUpperCase();
        preview.appendChild(glyph);
      }
      preview.appendChild(favBtn);

      const brief = document.createElement("div");
      brief.className = "project-brief";
      const title = document.createElement("h3");
      title.className = "project-title";
      title.textContent = game.title;
      const desc = document.createElement("p");
      desc.className = "project-description";
      desc.textContent = game.description;

      const meta = document.createElement("div");
      meta.className = "games-card-meta";
      const cat = document.createElement("span");
      cat.className = "project-chip is-accent";
      cat.textContent = game.category || "Game";
      const modeBadge = document.createElement("span");
      modeBadge.className = "project-chip";
      modeBadge.textContent = game.runner === "builtin" ? "Built-In" : "Web App";
      meta.append(cat, modeBadge);
      brief.append(title, desc, meta);

      card.append(preview, brief);
      card.addEventListener("click", () => openGameInGamesApp(game.id));
      card.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          openGameInGamesApp(game.id);
        }
      });
      gamesGridEl.appendChild(card);
    });
  }

  function mountGameOnStage(game) {
    cleanupActiveStage();
    if (!game) return;

    const isBuiltin = game.runner === "builtin" || (!game.liveUrl && engineRegistry.has(game.engine || game.id));
    if (isBuiltin) {
      gamesIframeHost?.classList.add("hidden");
      gamesBuiltinStage?.classList.remove("hidden");
      if (gamesExtLinkEl) {
        gamesExtLinkEl.classList.add("hidden");
        gamesExtLinkEl.href = "#";
      }
      if (gamesReloadBtn) gamesReloadBtn.textContent = "Restart";
      const factory = engineRegistry.get(game.engine || game.id);
      if (factory && gamesBuiltinStage) {
        factory(gamesBuiltinStage, game);
        gamesBuiltinStage.focus();
      }
      return;
    }

    gamesBuiltinStage?.classList.add("hidden");
    gamesIframeHost?.classList.remove("hidden");
    if (gamesExtLinkEl) {
      gamesExtLinkEl.classList.remove("hidden");
      gamesExtLinkEl.href = game.liveUrl || "#";
    }
    if (gamesReloadBtn) gamesReloadBtn.textContent = "Reload";

    if (gamesStageIframe) {
      gamesStageIframe.dataset.src = game.liveUrl;
      if (typeof navigator !== "undefined" && navigator.onLine === false) {
        gamesStageIframe.src = "about:blank";
        if (typeof globalScope.showManagedFrameFallback === "function") {
          globalScope.showManagedFrameFallback(gamesStageIframe, `Offline: ${game.title} cannot be loaded.`);
        }
        return;
      }
      if (typeof globalScope.showManagedFrameLoading === "function") {
        globalScope.showManagedFrameLoading(gamesStageIframe, true);
      }
      gamesStageIframe.src = game.liveUrl;
    }
  }

  function openGameInGamesApp(gameId) {
    const game = registeredGames.find(g => g.id === gameId);
    if (!game) {
      if (globalScope.afosErrorSystem) {
        globalScope.afosErrorSystem.report("Games", `Unknown game "${gameId}"`);
      }
      return false;
    }

    activeGameId = game.id;
    pushRecentlyPlayed(game.id);
    if (typeof globalScope.launchApp === "function") {
      globalScope.launchApp("games");
    }

    gamesLibraryViewEl?.classList.add("hidden");
    gamesStageViewEl?.classList.remove("hidden");
    if (gamesWindowTitleEl) gamesWindowTitleEl.textContent = `Games — ${game.title}`;
    if (gamesActiveTitleEl) gamesActiveTitleEl.textContent = game.title;
    syncStageFavBtn();

    mountGameOnStage(game);
    renderLibrary();
    document.dispatchEvent(new CustomEvent("afos:game-launched", { detail: { gameId: game.id, title: game.title } }));
    return true;
  }

  function returnToGamesLibrary() {
    activeGameId = null;
    cleanupActiveStage();
    gamesStageViewEl?.classList.add("hidden");
    gamesLibraryViewEl?.classList.remove("hidden");
    if (gamesWindowTitleEl) gamesWindowTitleEl.textContent = "Games";
    if (gamesActiveTitleEl) gamesActiveTitleEl.textContent = "Game";
    syncStageFavBtn();
    renderLibrary();
  }

  gamesBackBtn?.addEventListener("click", returnToGamesLibrary);
  gamesStageFavBtn?.addEventListener("click", () => {
    if (activeGameId) toggleFavorite(activeGameId);
  });
  gamesReloadBtn?.addEventListener("click", () => {
    if (!activeGameId) return;
    const game = registeredGames.find(g => g.id === activeGameId);
    if (game) mountGameOnStage(game);
  });

  gamesSearchInput?.addEventListener("input", () => {
    searchQuery = gamesSearchInput.value || "";
    renderLibrary();
  });

  document.addEventListener("afos:app-state-change", (ev) => {
    if (ev.detail && ev.detail.id === "games" && ev.detail.closed) {
      returnToGamesLibrary();
    }
  });

  seedFromConfigCatalog();
  loadLibraryPrefs();
  renderLibrary();

  globalScope.afosGamesLauncher = Object.freeze({
    openGame: openGameInGamesApp,
    returnToLibrary: returnToGamesLibrary,
    getCatalog: () => registeredGames.map(g => ({ ...g })),
    getActiveGameId: () => activeGameId,
    registerGame,
    registerEngine,
    toggleFavorite,
    isFavorite: (id) => favoritesSet.has(id),
    getFavorites: () => Array.from(favoritesSet),
    getRecentlyPlayed: () => [...recentIds],
    setCategory: (cat) => { activeCategory = cat || "all"; renderLibrary(); },
    setSearchQuery: (q) => {
      searchQuery = String(q || "");
      if (gamesSearchInput) gamesSearchInput.value = searchQuery;
      renderLibrary();
    },
    renderLibrary
  });
})(window);
