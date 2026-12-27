// =============================
// LUNA (WINDOWS XP) — MY COMPUTER EXPLORER, LOCAL DISK (D:),
// DRIVE PROPERTIES, GITHUB DOCUMENT VIEWER, CONTROL PANEL,
// DISPLAY PROPERTIES, SYSTEM PROPERTIES & RECYCLE BIN
// Reuses shared window.afosGithubFS read-only data service cleanly
// without touching any external environment UI or styles.
// =============================

(function initLunaExplorerAndControlPanel(globalScope) {
  const desk = globalScope.lunaDesktop;
  if (!desk) return;

  const GITHUB_OWNER = "Fateless-Shadow";
  const GITHUB_PROFILE_URL = "https://github.com/Fateless-Shadow";
  const DEFAULT_REPO_OWNER = "Andrew-Fernando-15";
  const DEFAULT_REPO = "Fernando-OS";
  const DEFAULT_REPO_URL = "https://github.com/Andrew-Fernando-15/Fernando-OS";
  const EXP_VIEW_STORAGE_KEY = "luna.explorer.viewMode";
  const DRIVE_D_PAGE_SIZE = 18;
  const SAFE_TEXT_EXT = new Set([
    "txt", "md", "markdown", "js", "mjs", "cjs", "ts", "tsx", "jsx",
    "json", "css", "scss", "html", "htm", "xml", "yml", "yaml",
    "csv", "ini", "cfg", "conf", "sh", "ps1", "bat", "py", "java",
    "c", "cpp", "h", "hpp", "sql", "toml", "php", "rb", "go", "rs"
  ]);
  const SAFE_TEXT_NAMES = new Set(["license", "cname", ".gitignore", "readme", ".gitattributes"]);
  const SAFE_IMG_EXT = new Set(["png", "jpg", "jpeg", "gif", "webp"]);
  const MAX_TEXT_BYTES = 256 * 1024;
  const MAX_IMG_BYTES = 5 * 1024 * 1024;

  const compWindow = document.getElementById("computer-window");
  const compTitleEl = document.getElementById("computer-title");
  const addrInput = document.getElementById("luna-exp-address");
  const breadcrumbsEl = document.getElementById("luna-exp-breadcrumbs");
  const sidebarEl = document.getElementById("luna-explorer-sidebar");
  const viewEl = document.getElementById("luna-explorer-view");
  const statusEl = document.getElementById("luna-explorer-status");
  const backBtn = document.getElementById("luna-exp-back");
  const fwdBtn = document.getElementById("luna-exp-forward");
  const upBtn = document.getElementById("luna-exp-up");
  const viewToggleBtn = document.getElementById("luna-exp-view-btn");
  const sortToggleBtn = document.getElementById("luna-exp-sort-btn");
  const refreshBtn = document.getElementById("luna-exp-refresh-btn");
  const deleteBtn = document.getElementById("luna-exp-delete-btn");
  const propsBtn = document.getElementById("luna-exp-props-btn");
  const searchInput = document.getElementById("luna-exp-search-input");
  const searchClearBtn = document.getElementById("luna-exp-search-clear");
  const goBtn = document.getElementById("luna-exp-go");

  // Authentic Windows XP icon assets
  const XP_ICONS = {
    computer: "assets/icons/xp/my-computer.png",
    docs: "assets/icons/xp/folder-document.png",
    folder: "assets/icons/xp/closed-folder.png",
    programsFolder: "assets/icons/xp/folder-program.png",
    drive: "assets/icons/xp/hard-drive.png",
    controlPanel: "assets/icons/xp/control-panel.png",
    cmd: "assets/icons/xp/command-prompt.png",
    pictures: "assets/icons/xp/folder-picture.png",
    audio: "assets/icons/xp/folder-audio.png",
    game: "assets/icons/xp/folder-game.png",
    search: "assets/icons/xp/folder-search.png",
    defaultDoc: "assets/icons/xp/default-document.png",
    webDoc: "assets/icons/xp/internet-document.png",
    ie: "assets/icons/xp/internet-explorer.png"
  };

  // Virtual computer root (C: & My Documents folders/files come from window.lunaVFS)
  const FS_NODES = {
    "My Computer": {
      title: "My Computer",
      parent: null,
      sections: [
        {
          heading: "Files Stored on This Computer",
          items: [
            { id: "docs", name: "My Documents", sub: "System Folder", kind: "folder", target: "My Documents", iconSrc: XP_ICONS.docs }
          ]
        },
        {
          heading: "Hard Disk Drives",
          items: [
            { id: "c-drive", name: "Local Disk (C:)", sub: "Virtual Local Disk (IndexedDB)", kind: "drive", target: "C:\\", iconSrc: XP_ICONS.drive },
            { id: "d-drive", name: "Local Disk (D:)", sub: `GitHub Account: ${GITHUB_OWNER} (Read-Only)`, kind: "drive", target: "D:\\", iconSrc: XP_ICONS.drive, isDriveD: true }
          ]
        },
        {
          heading: "System Tasks & Apps",
          items: [
            { id: "exp-cp", name: "Control Panel", sub: "Configure Settings", kind: "action", iconSrc: XP_ICONS.controlPanel, run: () => desk.openWindow("control-panel") },
            { id: "exp-cmd", name: "Command Prompt", sub: "C:\\WINDOWS\\system32\\cmd.exe", kind: "img", iconSrc: XP_ICONS.cmd, run: () => desk.openWindow("cmd") }
          ]
        }
      ]
    }
  };

  function getVfsFolderNode(pathStr) {
    const vfs = globalScope.lunaVFS;
    if (!vfs) return null;
    const info = vfs.getFolderInfo(pathStr);
    if (!info.exists) return null;
    const children = vfs.getChildren(pathStr).sort((a, b) => {
      if (a.kind !== b.kind) {
        if (a.kind === "folder") return -1;
        if (b.kind === "folder") return 1;
      }
      return a.name.localeCompare(b.name, undefined, { sensitivity: "base" });
    });

    const items = children.map(node => ({
      id: node.id,
      vfsId: node.id,
      protected: Boolean(node.protected),
      name: node.name,
      kind: node.kind,
      typeLabel: node.typeLabel,
      size: typeof node.size === "number" ? node.size : 0,
      updatedAt: node.modifiedAt || "",
      sub: node.kind === "folder"
        ? (node.typeLabel || "File Folder")
        : `${node.typeLabel || "File"}${node.size ? ` · ${formatSize(node.size)}` : ""}`,
      target: node.kind === "folder" ? node.targetPath : null,
      iconSrc: node.iconSrc || (node.kind === "folder" ? XP_ICONS.folder : XP_ICONS.defaultDoc),
      vfsNode: node,
      run: () => {
        if (node.appId) {
          desk.openWindow(node.appId);
        } else if (node.kind === "file") {
          openVirtualCFile(node);
        }
      }
    }));

    return {
      title: info.title,
      parent: info.parentPath,
      sections: [
        {
          heading: pathStr === "C:\\" ? "Folders & Files on Local Disk (C:)" : `Contents of ${info.title}`,
          items
        }
      ]
    };
  }

  function resolveFolderNode(pathStr) {
    if (FS_NODES[pathStr]) return FS_NODES[pathStr];
    return getVfsFolderNode(pathStr);
  }

  function loadInitialViewMode() {
    try {
      const saved = localStorage.getItem(EXP_VIEW_STORAGE_KEY);
      if (saved === "details" || saved === "icons") return saved;
    } catch (_) {}
    return "icons";
  }

  let currentPath = "My Computer";
  let backStack = [];
  let fwdStack = [];
  let viewMode = loadInitialViewMode(); // "icons" | "details"
  let sortBy = "name"; // "name" | "type" | "updated" | "size"
  let sortAsc = true;
  let searchQuery = "";
  let currentPage = 1;
  let showAllItems = false;
  let selectedItem = null;

  // Local Disk (D:) Multi-Repository GitHub Drive State
  const driveDState = {
    repos: null,
    reposLoading: false,
    reposError: null,
    reposCacheNotice: null,
    trees: new Map(), // repoLower -> tree
    treeErrors: new Map(), // repoLower -> msg
    treeNotices: new Map(), // repoLower -> notice
    loadingRepoKeys: new Set(),
    expandedNodes: new Set(["D:\\"]),
    accountInfo: {
      owner: GITHUB_OWNER,
      profileUrl: GITHUB_PROFILE_URL,
      pagesFetched: 0,
      paginationComplete: false,
      privateAccessVerified: false
    },
    reposSeq: 0,
    treeSeq: 0
  };

  function isDriveDPath(p) {
    return typeof p === "string" && (p === "D:\\" || p.startsWith("D:\\"));
  }

  function parseDriveDPath(p) {
    if (!isDriveDPath(p)) return { isDriveD: false, repo: null, relPath: "" };
    if (p === "D:\\") return { isDriveD: true, repo: null, relPath: "" };
    const clean = p.slice(3).replace(/\\/g, "/").replace(/^\/+|\/+$/g, "");
    if (!clean) return { isDriveD: true, repo: null, relPath: "" };
    const parts = clean.split("/").filter(Boolean);
    const repoSeg = parts[0];
    const matchedRepo = (driveDState.repos || []).find(r => r.name.toLowerCase() === repoSeg.toLowerCase());
    return {
      isDriveD: true,
      repo: matchedRepo ? matchedRepo.name : repoSeg,
      relPath: parts.slice(1).join("/")
    };
  }

  function getDriveDRelPath(p) {
    return parseDriveDPath(p).relPath;
  }

  function getDriveDParent(p) {
    if (!isDriveDPath(p)) {
      const node = resolveFolderNode(p);
      return node?.parent || null;
    }
    const parsed = parseDriveDPath(p);
    if (!parsed.repo) return "My Computer";
    if (!parsed.relPath) return "D:\\";
    const segs = parsed.relPath.split("/").filter(Boolean);
    if (segs.length <= 1) return `D:\\${parsed.repo}`;
    return `D:\\${parsed.repo}\\${segs.slice(0, -1).join("\\")}`;
  }

  function normalizeAddressPath(raw) {
    const clean = String(raw || "").trim();
    if (!clean) return "My Computer";
    const normalizedSep = clean.replace(/\//g, "\\").replace(/\\+$/, (m, off, s) => (off <= 2 && /^[a-z]:\\$/i.test(s) ? "\\" : ""));
    const lower = normalizedSep.toLowerCase();
    if (lower === "my computer") return "My Computer";
    if (lower === "my documents") return "My Documents";
    if (lower === "c:" || lower === "c:\\") return "C:\\";
    if (lower === "c:\\projects") return "C:\\Projects";
    if (lower === "c:\\sample notes") return "C:\\Sample Notes";
    if (lower === "c:\\windows") return "C:\\WINDOWS";
    if (lower === "c:\\windows\\system32") return "C:\\WINDOWS\\system32";
    if (lower === "d:" || lower === "d:\\") return "D:\\";
    if (lower.startsWith("d:\\")) {
      const sub = normalizedSep.slice(3).replace(/^\\+|\\+$/g, "");
      return sub ? `D:\\${sub}` : "D:\\";
    }
    if (globalScope.lunaVFS?.folderExists(normalizedSep)) return normalizedSep;
    return normalizedSep;
  }

  function formatSize(bytes) {
    if (typeof bytes !== "number" || Number.isNaN(bytes)) return "—";
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }

  function formatShortDate(iso) {
    if (!iso) return "—";
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "—";
    return d.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
  }

  function getDriveEntryIcon(entry) {
    if (!entry) return XP_ICONS.defaultDoc;
    if (entry.kind === "repo") return XP_ICONS.programsFolder;
    const lower = entry.name.toLowerCase();
    if (entry.kind === "folder") {
      if (/^(docs|documents)$/.test(lower)) return XP_ICONS.docs;
      if (/^(assets|images|icons|wallpapers|ui)$/.test(lower)) return XP_ICONS.pictures;
      if (/^(audio|music|sounds)$/.test(lower)) return XP_ICONS.audio;
      if (/^(games)$/.test(lower)) return XP_ICONS.game;
      if (/^(themes|src|js)$/.test(lower)) return XP_ICONS.programsFolder;
      return XP_ICONS.folder;
    }
    if (entry.isReadme || /\.(md|markdown)$/i.test(lower)) return XP_ICONS.webDoc;
    if (/\.(html?|url)$/i.test(lower)) return XP_ICONS.ie;
    if (entry.isImage) return XP_ICONS.pictures;
    return XP_ICONS.defaultDoc;
  }

  function getFileExt(fileName) {
    const lower = String(fileName || "").toLowerCase();
    const idx = lower.lastIndexOf(".");
    return idx === -1 ? "" : lower.slice(idx + 1);
  }

  function classifyDriveDFile(entry) {
    const lower = String(entry?.name || "").toLowerCase();
    const ext = getFileExt(lower);
    if (entry?.isReadme || ext === "md" || ext === "markdown") return "markdown";
    if (SAFE_IMG_EXT.has(ext)) return "image";
    if (SAFE_TEXT_EXT.has(ext) || SAFE_TEXT_NAMES.has(lower)) return "text";
    return "unsupported";
  }

  function getRepoOwner(repoMetaOrName) {
    if (repoMetaOrName && typeof repoMetaOrName === "object" && repoMetaOrName.owner) {
      return repoMetaOrName.owner;
    }
    const name = typeof repoMetaOrName === "string"
      ? repoMetaOrName
      : (repoMetaOrName && (repoMetaOrName.repo || repoMetaOrName.name)) || "";
    if (name) {
      const fromMem = (driveDState.repos || []).find(r => r && r.name.toLowerCase() === name.toLowerCase());
      if (fromMem && fromMem.owner) return fromMem.owner;
      if (typeof globalScope.afosGithubFS?.resolveRepoOwner === "function") {
        return globalScope.afosGithubFS.resolveRepoOwner(name);
      }
      if (name.toLowerCase() === DEFAULT_REPO.toLowerCase()) return DEFAULT_REPO_OWNER;
    }
    return GITHUB_OWNER;
  }

  function findRepoMeta(repoName) {
    if (!repoName) return null;
    const targetLower = repoName.toLowerCase();
    const fromMem = (driveDState.repos || []).find(r => r.name.toLowerCase() === targetLower);
    if (fromMem) return fromMem;
    const cached = globalScope.afosGithubFS?.getCachedRepos?.({ allowStale: true, includeExternal: true }) || [];
    const fromCached = cached.find(r => r.name.toLowerCase() === targetLower);
    if (fromCached) return fromCached;
    const owner = getRepoOwner(repoName);
    return {
      kind: "repo",
      owner,
      name: repoName,
      repo: repoName,
      fullName: `${owner}/${repoName}`,
      defaultBranch: globalScope.afosGithubFS?.DEFAULT_BRANCH || "main",
      githubUrl: `https://github.com/${encodeURIComponent(owner)}/${encodeURIComponent(repoName)}`,
      typeLabel: "GitHub Repository"
    };
  }

  function normalizeRawGitHubRepo(r) {
    const owner = (r && r.owner && r.owner.login) || GITHUB_OWNER;
    return {
      kind: "repo",
      owner,
      name: r.name,
      repo: r.name,
      fullName: r.full_name || `${owner}/${r.name}`,
      path: "",
      defaultBranch: r.default_branch || "main",
      description: r.description || "",
      language: r.language || "",
      stars: Number(r.stargazers_count || 0),
      updatedAt: r.updated_at || "",
      archived: Boolean(r.archived),
      fork: Boolean(r.fork),
      typeLabel: "GitHub Repository",
      githubUrl: r.html_url || `https://github.com/${encodeURIComponent(owner)}/${encodeURIComponent(r.name)}`
    };
  }

  function parseNextLinkHeader(linkHeader) {
    if (!linkHeader) return null;
    const match = String(linkHeader).match(/<([^>]+)>;\s*rel=["']?next["']?/i);
    return match ? match[1] : null;
  }

  async function ensureReposLoaded(forceRefresh = false) {
    const fsApi = globalScope.afosGithubFS;
    if (!fsApi) {
      driveDState.reposLoading = false;
      driveDState.repos = null;
      driveDState.reposError = "GitHub Virtual Filesystem service is unavailable.";
      return;
    }

    const token = ++driveDState.reposSeq;
    driveDState.reposLoading = true;
    driveDState.reposError = null;
    driveDState.reposCacheNotice = null;
    if (isDriveDPath(currentPath) && !parseDriveDPath(currentPath).repo) renderExplorer();

    try {
      const page1 = await fsApi.fetchPublicRepos(forceRefresh, { includeExternal: true });
      if (token !== driveDState.reposSeq) return;
      const merged = page1.slice();
      const seen = new Set(merged.map(r => `${String(r.owner || GITHUB_OWNER).toLowerCase()}/${r.name.toLowerCase()}`));
      const ownerPageCount = merged.filter(r => String(r.owner || GITHUB_OWNER).toLowerCase() === GITHUB_OWNER.toLowerCase()).length;
      let pagesFetched = 1;
      let paginationComplete = ownerPageCount < 100;

      if (ownerPageCount >= 100 && typeof fetch === "function") {
        let nextUrl = `https://api.github.com/users/${encodeURIComponent(GITHUB_OWNER)}/repos?per_page=100&sort=updated&page=2`;
        for (let page = 2; page <= 10 && nextUrl; page++) {
          try {
            const res = await fetch(nextUrl, {
              headers: { Accept: "application/vnd.github+json" },
              cache: forceRefresh ? "no-store" : "default"
            });
            if (!res.ok) break;
            const json = await res.json();
            if (!Array.isArray(json) || json.length === 0) {
              paginationComplete = true;
              break;
            }
            pagesFetched = page;
            json.filter(r => r && !r.private && typeof r.name === "string").forEach(r => {
              const norm = normalizeRawGitHubRepo(r);
              if (String(norm.owner || "").toLowerCase() === GITHUB_OWNER.toLowerCase() && norm.name.toLowerCase() === DEFAULT_REPO.toLowerCase()) {
                return;
              }
              const k = `${String(norm.owner || GITHUB_OWNER).toLowerCase()}/${norm.name.toLowerCase()}`;
              if (!seen.has(k)) {
                seen.add(k);
                merged.push(norm);
              }
            });
            const headerNext = parseNextLinkHeader(res.headers?.get?.("link"));
            if (headerNext) {
              nextUrl = headerNext;
            } else if (json.length < 100) {
              paginationComplete = true;
              nextUrl = null;
            } else {
              nextUrl = `https://api.github.com/users/${encodeURIComponent(GITHUB_OWNER)}/repos?per_page=100&sort=updated&page=${page + 1}`;
            }
          } catch (_) {
            break;
          }
        }
      }

      if (token !== driveDState.reposSeq) return;
      driveDState.repos = merged;
      driveDState.accountInfo = {
        owner: GITHUB_OWNER,
        profileUrl: GITHUB_PROFILE_URL,
        pagesFetched,
        paginationComplete,
        privateAccessVerified: false
      };
      driveDState.reposLoading = false;
      driveDState.reposError = null;
    } catch (err) {
      if (token !== driveDState.reposSeq) return;
      const stale = fsApi.getCachedRepos({ allowStale: true, includeExternal: true });
      driveDState.reposLoading = false;
      if (stale && stale.length > 0) {
        driveDState.repos = stale;
        driveDState.accountInfo = {
          owner: GITHUB_OWNER,
          profileUrl: GITHUB_PROFILE_URL,
          pagesFetched: 1,
          paginationComplete: stale.length < 100,
          privateAccessVerified: false
        };
        driveDState.reposError = null;
        driveDState.reposCacheNotice = `Showing cached repository list — ${(err && err.message) || "GitHub unavailable."}`;
      } else {
        driveDState.reposError = (err && err.message) || `Failed to load GitHub repositories for ${GITHUB_OWNER}.`;
      }
    }
  }

  async function ensureRepoTreeLoaded(repoName, forceRefresh = false) {
    const fsApi = globalScope.afosGithubFS;
    if (!fsApi || !repoName) return null;
    const key = repoName.toLowerCase();
    const token = ++driveDState.treeSeq;

    if (!forceRefresh && driveDState.trees.has(key)) {
      const existing = driveDState.trees.get(key);
      if (existing) return existing;
    }

    driveDState.loadingRepoKeys.add(key);
    driveDState.treeErrors.delete(key);
    driveDState.treeNotices.delete(key);
    if (parseDriveDPath(currentPath).repo?.toLowerCase() === key) renderExplorer();

    try {
      if (!driveDState.repos && !driveDState.reposLoading) {
        await ensureReposLoaded(false);
      }
      const repoMeta = findRepoMeta(repoName);
      const tree = await fsApi.fetchRepoTree(repoMeta, forceRefresh);
      if (token !== driveDState.treeSeq && driveDState.loadingRepoKeys.has(key) === false) return tree;
      driveDState.trees.set(key, tree);
      driveDState.loadingRepoKeys.delete(key);
      driveDState.treeErrors.delete(key);
      if (tree.truncated) {
        driveDState.treeNotices.set(key, "Repository tree is large and partially truncated by GitHub API.");
      } else {
        driveDState.treeNotices.delete(key);
      }
      return tree;
    } catch (err) {
      driveDState.loadingRepoKeys.delete(key);
      const staleTree = fsApi.getCachedTree(findRepoMeta(repoName), { allowStale: true });
      if (staleTree) {
        driveDState.trees.set(key, staleTree);
        driveDState.treeErrors.delete(key);
        driveDState.treeNotices.set(key, `Showing cached snapshot — ${(err && err.message) || "Could not refresh from GitHub."}`);
        return staleTree;
      }
      driveDState.treeErrors.set(key, (err && err.message) || `Failed to load repository "${repoName}" from GitHub.`);
      return null;
    }
  }

  async function ensureDriveDLoadedForPath(pathStr, forceRefresh = false) {
    const parsed = parseDriveDPath(pathStr);
    if (!parsed.isDriveD) return;
    if (!parsed.repo) {
      if (!driveDState.repos || forceRefresh) await ensureReposLoaded(forceRefresh);
    } else {
      await ensureRepoTreeLoaded(parsed.repo, forceRefresh);
    }
  }

  function renderBreadcrumbs() {
    if (!breadcrumbsEl) return;
    breadcrumbsEl.innerHTML = "";
    const parsed = parseDriveDPath(currentPath);

    const appendSep = () => {
      const sep = document.createElement("span");
      sep.className = "luna-exp-crumb-sep";
      sep.setAttribute("aria-hidden", "true");
      sep.textContent = "›";
      breadcrumbsEl.appendChild(sep);
    };

    const addCrumb = (label, targetPath, isCurrent) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "luna-exp-crumb" + (isCurrent ? " is-current" : "");
      btn.textContent = label;
      btn.addEventListener("click", () => navigate(targetPath, true));
      breadcrumbsEl.appendChild(btn);
    };

    addCrumb("My Computer", "My Computer", currentPath === "My Computer");

    if (parsed.isDriveD) {
      appendSep();
      addCrumb(`Local Disk (D:) (${GITHUB_OWNER})`, "D:\\", !parsed.repo);
      if (parsed.repo) {
        appendSep();
        const segs = parsed.relPath ? parsed.relPath.split("/").filter(Boolean) : [];
        addCrumb(parsed.repo, `D:\\${parsed.repo}`, segs.length === 0);
        let acc = parsed.repo;
        segs.forEach((seg, idx) => {
          appendSep();
          acc += `\\${seg}`;
          addCrumb(seg, `D:\\${acc}`, idx === segs.length - 1);
        });
      }
    } else if (currentPath !== "My Computer") {
      appendSep();
      if (currentPath === "My Documents") {
        addCrumb("My Documents", "My Documents", true);
      } else {
        const clean = currentPath.replace(/^C:\\+/i, "");
        const segs = clean ? clean.split("\\").filter(Boolean) : [];
        addCrumb("Local Disk (C:)", "C:\\", segs.length === 0);
        let acc = "C:";
        segs.forEach((seg, idx) => {
          appendSep();
          acc += `\\${seg}`;
          addCrumb(seg, acc, idx === segs.length - 1);
        });
      }
    }
    breadcrumbsEl.scrollLeft = breadcrumbsEl.scrollWidth;
  }

  function renderExplorerTreePane() {
    const parsed = parseDriveDPath(currentPath);
    const treeCard = document.createElement("div");
    treeCard.className = "luna-tp-card";
    treeCard.innerHTML = `<div class="luna-tp-title">Folders &amp; Repositories</div>`;
    const body = document.createElement("div");
    body.className = "luna-tp-body luna-tree-body";

    const addTreeRow = ({ key, label, icon, active, expandable, expanded, onToggle, onNav }) => {
      const row = document.createElement("div");
      row.className = "luna-tree-row" + (active ? " is-active" : "");
      if (expandable) {
        const tBtn = document.createElement("button");
        tBtn.type = "button";
        tBtn.className = "luna-tree-toggle";
        tBtn.textContent = expanded ? "−" : "+";
        tBtn.setAttribute("aria-label", `${expanded ? "Collapse" : "Expand"} ${label}`);
        tBtn.addEventListener("click", (ev) => {
          ev.stopPropagation();
          onToggle(key);
        });
        row.appendChild(tBtn);
      }
      const nBtn = document.createElement("button");
      nBtn.type = "button";
      nBtn.className = "luna-tree-btn";
      const img = document.createElement("img");
      img.src = icon;
      img.alt = "";
      const txt = document.createElement("span");
      txt.textContent = label;
      nBtn.append(img, txt);
      nBtn.addEventListener("click", onNav);
      row.appendChild(nBtn);
      return row;
    };

    body.appendChild(addTreeRow({
      key: "My Computer",
      label: "My Computer",
      icon: XP_ICONS.computer,
      active: currentPath === "My Computer",
      expandable: false,
      onNav: () => navigate("My Computer", true)
    }));
    body.appendChild(addTreeRow({
      key: "C:\\",
      label: "Local Disk (C:)",
      icon: XP_ICONS.drive,
      active: !parsed.isDriveD && currentPath.startsWith("C:\\"),
      expandable: false,
      onNav: () => navigate("C:\\", true)
    }));

    const dExpanded = driveDState.expandedNodes.has("D:\\");
    body.appendChild(addTreeRow({
      key: "D:\\",
      label: `Local Disk (D:) (${GITHUB_OWNER})`,
      icon: XP_ICONS.drive,
      active: parsed.isDriveD && !parsed.repo,
      expandable: true,
      expanded: dExpanded,
      onToggle: () => {
        if (driveDState.expandedNodes.has("D:\\")) driveDState.expandedNodes.delete("D:\\");
        else {
          driveDState.expandedNodes.add("D:\\");
          if (!driveDState.repos && !driveDState.reposLoading) ensureReposLoaded(false).then(renderExplorer);
        }
        renderExplorerSidebar(compTitleEl?.textContent || currentPath);
      },
      onNav: () => navigate("D:\\", true)
    }));

    if (dExpanded && driveDState.repos && driveDState.repos.length > 0) {
      const repoListEl = document.createElement("div");
      repoListEl.className = "luna-tree-children";
      driveDState.repos.forEach(r => {
        const rKey = `D:\\${r.name}`;
        const rExp = driveDState.expandedNodes.has(rKey);
        const rActive = parsed.isDriveD && parsed.repo?.toLowerCase() === r.name.toLowerCase() && !parsed.relPath;
        repoListEl.appendChild(addTreeRow({
          key: rKey,
          label: r.name,
          icon: XP_ICONS.programsFolder,
          active: rActive,
          expandable: true,
          expanded: rExp,
          onToggle: () => {
            if (driveDState.expandedNodes.has(rKey)) {
              driveDState.expandedNodes.delete(rKey);
            } else {
              driveDState.expandedNodes.add(rKey);
              if (!driveDState.trees.has(r.name.toLowerCase())) {
                ensureRepoTreeLoaded(r.name, false).then(renderExplorer);
              }
            }
            renderExplorerSidebar(compTitleEl?.textContent || currentPath);
          },
          onNav: () => navigate(`D:\\${r.name}`, true)
        }));

        if (rExp && driveDState.trees.has(r.name.toLowerCase())) {
          const tree = driveDState.trees.get(r.name.toLowerCase());
          const subFolders = (tree?.root?.children || []).filter(c => c.kind === "folder").slice(0, 12);
          if (subFolders.length > 0) {
            const subWrap = document.createElement("div");
            subWrap.className = "luna-tree-children";
            subFolders.forEach(sf => {
              const target = `D:\\${r.name}\\${sf.path.replace(/\//g, "\\")}`;
              subWrap.appendChild(addTreeRow({
                key: target,
                label: sf.name,
                icon: getDriveEntryIcon(sf),
                active: parsed.isDriveD && parsed.repo?.toLowerCase() === r.name.toLowerCase() && parsed.relPath.toLowerCase() === sf.path.toLowerCase(),
                expandable: false,
                onNav: () => navigate(target, true)
              }));
            });
            repoListEl.appendChild(subWrap);
          }
        }
      });
      body.appendChild(repoListEl);
    }

    treeCard.appendChild(body);
    return treeCard;
  }

  function renderExplorerSidebar(pageTitle) {
    if (!sidebarEl) return;
    sidebarEl.innerHTML = "";
    const parsed = parseDriveDPath(currentPath);
    const inDriveD = parsed.isDriveD;
    const activeRepoMeta = parsed.repo ? findRepoMeta(parsed.repo) : null;
    const activeTree = parsed.repo ? driveDState.trees.get(parsed.repo.toLowerCase()) : null;

    const sysCard = document.createElement("div");
    sysCard.className = "luna-tp-card is-primary";
    sysCard.innerHTML = `<div class="luna-tp-title">System Tasks</div>`;
    const sysBody = document.createElement("div");
    sysBody.className = "luna-tp-body";

    const sysLinks = inDriveD
      ? [
          ["Drive properties (D:)", () => openDriveProperties()],
          [parsed.repo ? `Open ${parsed.repo} on GitHub` : `Open @${GITHUB_OWNER} on GitHub`, () => globalScope.open(activeRepoMeta?.githubUrl || GITHUB_PROFILE_URL, "_blank", "noopener,noreferrer")],
          ["Refresh from GitHub", () => refreshCurrentLocation(true)]
        ]
      : [
          ["View system information", () => desk.openWindow("sysprops")],
          ["Change desktop wallpaper", () => desk.openWindow("display")],
          ["Open Control Panel", () => desk.openWindow("control-panel")]
        ];

    if (inDriveD && activeTree && parsed.repo) {
      const folder = activeTree.folderMap.get(parsed.relPath);
      const readmeEntry = folder?.children?.find(c => c.kind === "file" && /^readme\.md$/i.test(c.name));
      if (readmeEntry) {
        sysLinks.unshift(["Open README.md", () => openDriveDFile(readmeEntry)]);
      }
    }

    sysLinks.forEach(([label, fn]) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "luna-tp-link";
      btn.textContent = label;
      btn.addEventListener("click", fn);
      sysBody.appendChild(btn);
    });
    sysCard.appendChild(sysBody);

    const treePane = renderExplorerTreePane();

    const detCard = document.createElement("div");
    detCard.className = "luna-tp-card";
    detCard.innerHTML = `<div class="luna-tp-title">Details</div>`;
    const detBody = document.createElement("div");
    detBody.className = "luna-tp-body";

    if (selectedItem) {
      const t = document.createElement("strong");
      t.textContent = selectedItem.name;
      const s = document.createElement("span");
      s.textContent = selectedItem.sub || selectedItem.typeLabel || "Item";
      detBody.append(t, s);

      if (selectedItem.kind === "repo") {
        if (selectedItem.description) {
          const d = document.createElement("span");
          d.textContent = selectedItem.description;
          detBody.appendChild(d);
        }
        const metaLine = document.createElement("span");
        metaLine.textContent = `Branch: ${selectedItem.defaultBranch || "main"} · ★ ${selectedItem.stars ?? 0}`;
        const ro = document.createElement("span");
        ro.textContent = "Access: Public (Read-only)";
        detBody.append(metaLine, ro);
      } else if (typeof selectedItem.size === "number") {
        const sz = document.createElement("span");
        sz.textContent = `Size: ${formatSize(selectedItem.size)}`;
        detBody.appendChild(sz);
      }

      if (selectedItem.isDriveD || selectedItem.isGitHubEntry) {
        const ro = document.createElement("span");
        ro.textContent = "Attributes: Read-only (GitHub)";
        detBody.appendChild(ro);
      }

      const openLink = document.createElement("button");
      openLink.type = "button";
      openLink.className = "luna-tp-link";
      openLink.textContent = "Open selected item";
      openLink.addEventListener("click", () => activateItem(selectedItem));
      detBody.appendChild(openLink);

      if (selectedItem.isDriveD || selectedItem.kind === "repo") {
        const propLink = document.createElement("button");
        propLink.type = "button";
        propLink.className = "luna-tp-link";
        propLink.textContent = selectedItem.kind === "repo" ? "Repository Properties" : "Drive Properties";
        propLink.addEventListener("click", () => openDriveProperties());
        detBody.appendChild(propLink);
      }

      if (selectedItem.vfsId && !selectedItem.protected) {
        const delLink = document.createElement("button");
        delLink.type = "button";
        delLink.className = "luna-tp-link";
        delLink.textContent = "Delete to Recycle Bin";
        delLink.addEventListener("click", () => deleteVfsItem(selectedItem.vfsId));
        detBody.appendChild(delLink);
      }
    } else if (inDriveD && parsed.repo) {
      const repoOwner = getRepoOwner(activeRepoMeta || parsed.repo);
      const t = document.createElement("strong");
      t.textContent = parsed.repo;
      const s1 = document.createElement("span");
      s1.textContent = activeRepoMeta?.description || `GitHub Repository (${repoOwner})`;
      const s2 = document.createElement("span");
      s2.textContent = `Branch: ${activeTree?.branch || activeRepoMeta?.defaultBranch || "main"} · ★ ${activeRepoMeta?.stars ?? 0}`;
      const s3 = document.createElement("span");
      s3.textContent = "File system: GitHub (Read-only)";
      detBody.append(t, s1, s2, s3);
    } else if (inDriveD) {
      const t = document.createElement("strong");
      t.textContent = "Local Disk (D:)";
      const s1 = document.createElement("span");
      s1.textContent = `GitHub Account: @${GITHUB_OWNER}`;
      const s2 = document.createElement("span");
      s2.textContent = `Repositories: ${driveDState.repos ? driveDState.repos.length : "Loading..."} public`;
      const s3 = document.createElement("span");
      s3.textContent = "Permissions: Public Read-Only (Private repos excluded without auth)";
      detBody.append(t, s1, s2, s3);
    } else {
      const t = document.createElement("strong");
      t.textContent = pageTitle;
      const s = document.createElement("span");
      s.textContent = "System Folder · AndrewXP";
      detBody.append(t, s);
    }
    detCard.appendChild(detBody);

    sidebarEl.append(sysCard, treePane, detCard);
  }

  function activateItem(item) {
    if (!item) return;
    globalScope.lunaSounds?.play?.("click");
    if (item.kind === "repo") {
      navigate(`D:\\${item.name}`, true);
      return;
    }
    if (item.isGitHubEntry) {
      if (item.kind === "folder") {
        const repoPart = item.repo || parseDriveDPath(currentPath).repo || DEFAULT_REPO;
        const winSub = item.path ? `D:\\${repoPart}\\${item.path.replace(/\//g, "\\")}` : `D:\\${repoPart}`;
        navigate(winSub, true);
      } else {
        openDriveDFile(item);
      }
      return;
    }
    if (item.target) {
      navigate(item.target, true);
    } else if (typeof item.run === "function") {
      item.run();
    }
  }

  function selectExplorerItem(btn, item) {
    selectedItem = item;
    viewEl?.querySelectorAll(".luna-exp-item.is-selected").forEach(el => el.classList.remove("is-selected"));
    btn?.classList.add("is-selected");
    syncToolbarControls();
    renderExplorerSidebar(compTitleEl?.textContent || currentPath);
  }

  function sortExplorerItems(items) {
    const dir = sortAsc ? 1 : -1;
    return items.slice().sort((a, b) => {
      const aGroup = (a.kind === "repo" || a.kind === "folder" || a.kind === "drive") ? 0 : 1;
      const bGroup = (b.kind === "repo" || b.kind === "folder" || b.kind === "drive") ? 0 : 1;
      if (aGroup !== bGroup) return aGroup - bGroup;

      if (sortBy === "type") {
        const aType = a.language || a.typeLabel || "";
        const bType = b.language || b.typeLabel || "";
        const cmp = aType.localeCompare(bType, undefined, { sensitivity: "base" });
        if (cmp !== 0) return cmp * dir;
      } else if (sortBy === "size") {
        const aSize = typeof a.size === "number" ? a.size : (typeof a.stars === "number" ? a.stars : -1);
        const bSize = typeof b.size === "number" ? b.size : (typeof b.stars === "number" ? b.stars : -1);
        if (aSize !== bSize) return (aSize - bSize) * dir;
      } else if (sortBy === "updated") {
        const aTs = a.updatedAt ? Date.parse(a.updatedAt) || 0 : 0;
        const bTs = b.updatedAt ? Date.parse(b.updatedAt) || 0 : 0;
        if (aTs !== bTs) return (aTs - bTs) * dir;
      }

      return String(a.name || "").localeCompare(String(b.name || ""), undefined, { sensitivity: "base" }) * dir;
    });
  }

  function createExplorerTileButton(item) {
    const isDetails = viewMode === "details";
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "luna-exp-item" + (selectedItem?.id === item.id ? " is-selected" : "");
    btn.dataset.expItem = item.id;

    const iconBox = document.createElement("span");
    iconBox.className = "luna-exp-item-icon";
    const img = document.createElement("img");
    img.src = item.iconSrc || XP_ICONS.folder;
    img.alt = "";
    iconBox.appendChild(img);

    if (isDetails) {
      const lead = document.createElement("span");
      lead.className = "luna-exp-item-lead";
      const nameEl = document.createElement("span");
      nameEl.className = "luna-exp-item-name";
      nameEl.textContent = item.name;
      lead.append(iconBox, nameEl);

      const typeCol = document.createElement("span");
      typeCol.className = "luna-exp-item-col";
      typeCol.textContent = item.kind === "repo"
        ? (item.language ? `Repository (${item.language})` : "GitHub Repository")
        : (item.typeLabel || (item.kind === "folder" ? "File Folder" : "File"));

      const sizeCol = document.createElement("span");
      sizeCol.className = "luna-exp-item-col";
      sizeCol.textContent = item.kind === "repo"
        ? (item.defaultBranch || "main")
        : (typeof item.size === "number" && item.kind === "file" ? formatSize(item.size) : "—");

      const infoCol = document.createElement("span");
      infoCol.className = "luna-exp-item-col";
      infoCol.textContent = item.kind === "repo"
        ? `${item.updatedAt ? formatShortDate(item.updatedAt) : ""} · ★ ${item.stars ?? 0}`.trim()
        : (item.updatedAt ? formatShortDate(item.updatedAt) : (item.sub || "Read-only"));

      btn.append(lead, typeCol, sizeCol, infoCol);
    } else {
      const labelWrap = document.createElement("span");
      const nameEl = document.createElement("span");
      nameEl.className = "luna-exp-item-name";
      nameEl.textContent = item.name;
      const subEl = document.createElement("span");
      subEl.className = "luna-exp-item-sub";
      subEl.textContent = item.sub || item.typeLabel || "";
      labelWrap.append(nameEl, document.createElement("br"), subEl);
      btn.append(iconBox, labelWrap);
    }

    btn.addEventListener("click", () => {
      selectExplorerItem(btn, item);
      btn.focus();
    });
    btn.addEventListener("dblclick", () => activateItem(item));
    if (item.isDriveD || item.kind === "repo") {
      btn.addEventListener("contextmenu", (ev) => {
        ev.preventDefault();
        selectExplorerItem(btn, item);
        openDriveProperties();
      });
    }
    return btn;
  }

  function createDetailsHeaderRow() {
    const hdr = document.createElement("div");
    hdr.className = "luna-exp-details-header";
    const cols = [
      ["name", "Name"],
      ["type", "Type"],
      ["size", parseDriveDPath(currentPath).isDriveD && !parseDriveDPath(currentPath).repo ? "Branch" : "Size"],
      ["updated", parseDriveDPath(currentPath).isDriveD && !parseDriveDPath(currentPath).repo ? "Updated / Stars" : "Details"]
    ];
    cols.forEach(([key, label]) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "luna-exp-col-btn";
      const arrow = sortBy === key ? (sortAsc ? " ▲" : " ▼") : "";
      btn.textContent = label + arrow;
      btn.addEventListener("click", () => {
        if (sortBy === key) sortAsc = !sortAsc;
        else { sortBy = key; sortAsc = key !== "updated"; }
        currentPage = 1;
        globalScope.lunaSounds?.play?.("click");
        renderExplorer();
      });
      hdr.appendChild(btn);
    });
    return hdr;
  }

  function renderPaginationBar(totalCount) {
    if (totalCount <= DRIVE_D_PAGE_SIZE && !showAllItems) return null;
    const totalPages = Math.max(1, Math.ceil(totalCount / DRIVE_D_PAGE_SIZE));
    if (currentPage > totalPages) currentPage = totalPages;

    const bar = document.createElement("div");
    bar.className = "luna-exp-pagination";

    const startIdx = showAllItems ? 1 : ((currentPage - 1) * DRIVE_D_PAGE_SIZE) + 1;
    const endIdx = showAllItems ? totalCount : Math.min(totalCount, currentPage * DRIVE_D_PAGE_SIZE);

    const summary = document.createElement("span");
    summary.textContent = showAllItems
      ? `Showing all ${totalCount} items`
      : `Showing ${startIdx}–${endIdx} of ${totalCount} · Page ${currentPage} of ${totalPages}`;

    const controls = document.createElement("div");
    controls.className = "luna-exp-pager-controls";

    if (!showAllItems && totalPages > 1) {
      const prevBtn = document.createElement("button");
      prevBtn.type = "button";
      prevBtn.className = "luna-xp-tool-btn";
      prevBtn.textContent = "← Prev";
      prevBtn.disabled = currentPage <= 1;
      prevBtn.addEventListener("click", () => {
        currentPage = Math.max(1, currentPage - 1);
        renderExplorer();
      });

      const nextBtn = document.createElement("button");
      nextBtn.type = "button";
      nextBtn.className = "luna-xp-tool-btn";
      nextBtn.textContent = "Next →";
      nextBtn.disabled = currentPage >= totalPages;
      nextBtn.addEventListener("click", () => {
        currentPage = Math.min(totalPages, currentPage + 1);
        renderExplorer();
      });
      controls.append(prevBtn, nextBtn);
    }

    const modeBtn = document.createElement("button");
    modeBtn.type = "button";
    modeBtn.className = "luna-xp-tool-btn";
    modeBtn.textContent = showAllItems ? `Paginate (${DRIVE_D_PAGE_SIZE})` : `Show All (${totalCount})`;
    modeBtn.addEventListener("click", () => {
      showAllItems = !showAllItems;
      currentPage = 1;
      renderExplorer();
    });
    controls.appendChild(modeBtn);

    bar.append(summary, controls);
    return bar;
  }

  function syncToolbarControls() {
    const parsed = parseDriveDPath(currentPath);
    const parent = getDriveDParent(currentPath);
    if (addrInput) addrInput.value = currentPath;
    if (backBtn) backBtn.disabled = backStack.length === 0;
    if (fwdBtn) fwdBtn.disabled = fwdStack.length === 0;
    if (upBtn) upBtn.disabled = !parent;
    if (viewToggleBtn) viewToggleBtn.textContent = viewMode === "icons" ? "View: Icons" : "View: Details";
    if (sortToggleBtn) {
      const labels = { name: "Name", type: "Type", size: "Size", updated: "Updated" };
      sortToggleBtn.textContent = `Sort: ${labels[sortBy] || "Name"} ${sortAsc ? "↑" : "↓"}`;
    }
    if (searchClearBtn) searchClearBtn.classList.toggle("hidden", !searchQuery.trim());
    if (deleteBtn) {
      deleteBtn.disabled = !(selectedItem && selectedItem.vfsId && !selectedItem.protected);
    }
    if (propsBtn) {
      const showProps = parsed.isDriveD || selectedItem?.isDriveD || selectedItem?.kind === "repo";
      propsBtn.classList.toggle("hidden", !showProps);
    }
    renderBreadcrumbs();
  }

  function appendDriveDBanner(message, isError = false, retryFn = null) {
    if (!viewEl) return;
    const banner = document.createElement("div");
    banner.className = "luna-exp-banner" + (isError ? " is-error" : "");
    const span = document.createElement("span");
    span.textContent = message;
    banner.appendChild(span);
    if (retryFn) {
      const retryBtn = document.createElement("button");
      retryBtn.type = "button";
      retryBtn.className = "luna-xp-btn";
      retryBtn.textContent = "Retry";
      retryBtn.addEventListener("click", retryFn);
      banner.appendChild(retryBtn);
    }
    if (isError && currentPath !== "D:\\") {
      const upRoot = document.createElement("button");
      upRoot.type = "button";
      upRoot.className = "luna-xp-btn";
      upRoot.textContent = "Local Disk (D:)";
      upRoot.addEventListener("click", () => navigate("D:\\", true));
      banner.appendChild(upRoot);
    }
    viewEl.appendChild(banner);
  }

  function renderDriveDRoot() {
    if (compTitleEl) compTitleEl.textContent = `Local Disk (D:) — @${GITHUB_OWNER} GitHub Repositories`;
    syncToolbarControls();
    renderExplorerSidebar("Local Disk (D:)");
    if (!viewEl) return;
    viewEl.innerHTML = "";

    const strip = document.createElement("div");
    strip.className = "luna-drv-account-strip";
    strip.innerHTML = `
      <div class="luna-drv-account-main">
        <div class="luna-drv-account-title">
          <span>Local Disk (D:) · GitHub Account (@${GITHUB_OWNER})</span>
          <span class="luna-ro-pill">Read-Only</span>
        </div>
        <div class="luna-drv-account-sub">Public repositories accessible via GitHub API. Private repositories require authenticated session permissions and are excluded.</div>
      </div>
      <div class="luna-drv-account-actions">
        <a class="luna-xp-btn luna-xp-link-btn" href="${GITHUB_PROFILE_URL}" target="_blank" rel="noopener noreferrer">Open GitHub Profile ↗</a>
      </div>
    `;
    viewEl.appendChild(strip);

    if (driveDState.reposLoading && !driveDState.repos) {
      viewEl.insertAdjacentHTML("beforeend", `<div class="luna-doc-state">Fetching repositories for @${GITHUB_OWNER} from GitHub (read-only)...</div>`);
      if (statusEl) statusEl.textContent = `Connecting to GitHub for @${GITHUB_OWNER}...`;
      return;
    }

    if (driveDState.reposError && !driveDState.repos) {
      appendDriveDBanner(driveDState.reposError, true, () => ensureReposLoaded(true).then(renderExplorer));
      if (statusEl) statusEl.textContent = "GitHub connection error";
      return;
    }

    if (driveDState.reposCacheNotice) {
      appendDriveDBanner(driveDState.reposCacheNotice, false, () => ensureReposLoaded(true).then(renderExplorer));
    }

    const repos = driveDState.repos || [];
    const q = searchQuery.trim().toLowerCase();
    let mapped = repos.map(r => ({
      ...r,
      id: `d:repo:${r.name}`,
      isDriveD: true,
      iconSrc: XP_ICONS.programsFolder,
      sub: [r.language || "Repository", `★ ${r.stars ?? 0}`, r.defaultBranch].filter(Boolean).join(" · ")
    }));

    if (q) {
      const repoMatches = mapped.filter(r =>
        `${r.name} ${r.description || ""} ${r.language || ""}`.toLowerCase().includes(q)
      );
      const cachedFiles = (globalScope.afosGithubFS?.listCachedEntries?.() || []).filter(entry =>
        `${entry.repo} ${entry.name} ${entry.path} ${entry.typeLabel || ""}`.toLowerCase().includes(q)
      ).map(entry => ({
        ...entry,
        id: `d:search:${entry.repo}:${entry.path}`,
        isGitHubEntry: true,
        sub: `${entry.repo} · ${entry.kind === "folder" ? "Folder" : formatSize(entry.size)}`,
        iconSrc: getDriveEntryIcon(entry)
      }));
      mapped = [...repoMatches, ...cachedFiles];
    }

    const sorted = sortExplorerItems(mapped);
    if (selectedItem) {
      selectedItem = sorted.find(it => it.id === selectedItem.id) || null;
    }

    if (sorted.length === 0) {
      const emptyNote = document.createElement("p");
      emptyNote.className = "luna-empty-folder-note";
      emptyNote.textContent = q
        ? `No repositories or indexed files matched "${searchQuery.trim()}".`
        : `No public repositories found for @${GITHUB_OWNER}.`;
      viewEl.appendChild(emptyNote);
      if (statusEl) statusEl.textContent = `0 objects · Local Disk (D:)`;
      return;
    }

    const pageItems = showAllItems
      ? sorted
      : sorted.slice((currentPage - 1) * DRIVE_D_PAGE_SIZE, currentPage * DRIVE_D_PAGE_SIZE);

    if (viewMode === "details") viewEl.appendChild(createDetailsHeaderRow());
    const grid = document.createElement("div");
    grid.className = "luna-exp-grid" + (viewMode === "details" ? " is-list is-details" : "");
    pageItems.forEach(item => grid.appendChild(createExplorerTileButton(item)));
    viewEl.appendChild(grid);

    const pager = renderPaginationBar(sorted.length);
    if (pager) viewEl.appendChild(pager);

    if (statusEl) {
      statusEl.textContent = q
        ? `${sorted.length} match${sorted.length === 1 ? "" : "es"} in Local Disk (D:) · Read-only`
        : `${repos.length} GitHub repositor${repos.length === 1 ? "y" : "ies"} · @${GITHUB_OWNER} · Read-only`;
    }
  }

  function renderDriveDFolder() {
    const parsed = parseDriveDPath(currentPath);
    if (!parsed.repo) {
      renderDriveDRoot();
      return;
    }
    const repoKey = parsed.repo.toLowerCase();
    const repoMeta = findRepoMeta(parsed.repo);
    const tree = driveDState.trees.get(repoKey);
    const isLoading = driveDState.loadingRepoKeys.has(repoKey);
    const errMsg = driveDState.treeErrors.get(repoKey);
    const noticeMsg = driveDState.treeNotices.get(repoKey);
    const rel = parsed.relPath;
    const titleSuffix = rel ? `D:\\${parsed.repo}\\${rel.replace(/\//g, "\\")}` : `D:\\${parsed.repo}`;
    const repoOwner = getRepoOwner(repoMeta || parsed.repo);

    if (compTitleEl) compTitleEl.textContent = `${titleSuffix} — ${repoOwner}/${parsed.repo}`;
    syncToolbarControls();
    renderExplorerSidebar(parsed.repo);

    if (!viewEl) return;
    viewEl.innerHTML = "";

    const readmeInFolder = tree?.folderMap?.get(rel)?.children?.find(c => c.kind === "file" && /^readme\.md$/i.test(c.name));
    const strip = document.createElement("div");
    strip.className = "luna-drv-account-strip";
    strip.innerHTML = `
      <div class="luna-drv-account-main">
        <div class="luna-drv-account-title">
          <span>${repoOwner} / ${parsed.repo}</span>
          <span class="luna-ro-pill">Branch: ${tree?.branch || repoMeta?.defaultBranch || "main"}</span>
          ${repoMeta?.language ? `<span class="luna-ro-pill">${repoMeta.language}</span>` : ""}
          <span class="luna-ro-pill">★ ${repoMeta?.stars ?? 0}</span>
          <span class="luna-ro-pill">Read-Only</span>
        </div>
        <div class="luna-drv-account-sub">${repoMeta?.description || "GitHub repository contents hosted on Local Disk (D:)"}</div>
      </div>
      <div class="luna-drv-account-actions" id="luna-drv-repo-actions"></div>
    `;
    viewEl.appendChild(strip);

    const actionsRow = strip.querySelector("#luna-drv-repo-actions");
    if (actionsRow) {
      if (readmeInFolder) {
        const rmBtn = document.createElement("button");
        rmBtn.type = "button";
        rmBtn.className = "luna-xp-btn is-default";
        rmBtn.textContent = "Read README.md";
        rmBtn.addEventListener("click", () => openDriveDFile(readmeInFolder));
        actionsRow.appendChild(rmBtn);
      }
      const extLink = document.createElement("a");
      extLink.className = "luna-xp-btn luna-xp-link-btn";
      extLink.href = repoMeta?.githubUrl || `https://github.com/${encodeURIComponent(repoOwner)}/${encodeURIComponent(parsed.repo)}`;
      extLink.target = "_blank";
      extLink.rel = "noopener noreferrer";
      extLink.textContent = "Open on GitHub ↗";
      actionsRow.appendChild(extLink);
    }

    if (isLoading && !tree) {
      viewEl.insertAdjacentHTML("beforeend", `<div class="luna-doc-state">Loading ${parsed.repo} from GitHub (read-only)...</div>`);
      if (statusEl) statusEl.textContent = `Loading ${titleSuffix}...`;
      return;
    }

    if (errMsg && !tree) {
      appendDriveDBanner(errMsg, true, () => ensureRepoTreeLoaded(parsed.repo, true).then(renderExplorer));
      if (statusEl) statusEl.textContent = "Repository load failed";
      return;
    }

    if (!tree) {
      appendDriveDBanner(`Click Retry to fetch ${parsed.repo} from GitHub.`, true, () => ensureRepoTreeLoaded(parsed.repo, true).then(renderExplorer));
      return;
    }

    if (noticeMsg) {
      appendDriveDBanner(noticeMsg, false, () => ensureRepoTreeLoaded(parsed.repo, true).then(renderExplorer));
    }

    const q = searchQuery.trim().toLowerCase();
    let rawEntries = [];
    if (q) {
      const prefix = rel ? `${rel}/`.toLowerCase() : "";
      rawEntries = (tree.flat || []).filter(it => {
        if (prefix && !it.path.toLowerCase().startsWith(prefix)) return false;
        return `${it.name} ${it.path} ${it.typeLabel || ""}`.toLowerCase().includes(q);
      });
    } else {
      const folderNode = tree.folderMap.get(rel);
      if (!folderNode) {
        appendDriveDBanner(`The path "${titleSuffix}" does not exist in ${parsed.repo} (${tree.branch}).`, true);
        if (statusEl) statusEl.textContent = "Path not found on Local Disk (D:)";
        return;
      }
      rawEntries = folderNode.children || [];
    }

    const mapped = sortExplorerItems(rawEntries.map(entry => ({
      ...entry,
      id: `d:${entry.kind}:${parsed.repo}:${entry.path}`,
      isGitHubEntry: true,
      sub: entry.kind === "folder"
        ? "File Folder"
        : `${entry.typeLabel || "File"}${typeof entry.size === "number" ? ` · ${formatSize(entry.size)}` : ""}`,
      iconSrc: getDriveEntryIcon(entry)
    })));

    if (selectedItem) {
      selectedItem = mapped.find(it => it.id === selectedItem.id) || null;
    }

    if (mapped.length === 0) {
      const emptyNote = document.createElement("p");
      emptyNote.className = "luna-empty-folder-note";
      emptyNote.textContent = tree.empty
        ? "This GitHub repository is currently empty."
        : q
          ? `No files or folders matched "${searchQuery.trim()}".`
          : "This folder is empty.";
      viewEl.appendChild(emptyNote);
      if (statusEl) statusEl.textContent = `0 objects · Read-only GitHub Drive (${tree.branch})`;
      return;
    }

    const pageItems = showAllItems
      ? mapped
      : mapped.slice((currentPage - 1) * DRIVE_D_PAGE_SIZE, currentPage * DRIVE_D_PAGE_SIZE);

    if (viewMode === "details") viewEl.appendChild(createDetailsHeaderRow());
    const grid = document.createElement("div");
    grid.className = "luna-exp-grid" + (viewMode === "details" ? " is-list is-details" : "");
    let folderCount = 0;
    let fileCount = 0;
    pageItems.forEach(viewItem => {
      if (viewItem.kind === "folder") folderCount++;
      else fileCount++;
      grid.appendChild(createExplorerTileButton(viewItem));
    });
    viewEl.appendChild(grid);

    const pager = renderPaginationBar(mapped.length);
    if (pager) viewEl.appendChild(pager);

    if (statusEl) {
      statusEl.textContent = `${mapped.length} object${mapped.length === 1 ? "" : "s"} (${folderCount} folder${folderCount === 1 ? "" : "s"}, ${fileCount} file${fileCount === 1 ? "" : "s"}) · ${parsed.repo} (${tree.branch}) · Read-only`;
    }
  }

  function renderExplorer() {
    if (isDriveDPath(currentPath)) {
      renderDriveDFolder();
      return;
    }

    const node = resolveFolderNode(currentPath);
    if (!node) {
      if (compTitleEl) compTitleEl.textContent = currentPath;
      syncToolbarControls();
      renderExplorerSidebar(currentPath);
      if (viewEl) {
        viewEl.innerHTML = "";
        const err = document.createElement("div");
        err.className = "luna-exp-banner is-error";
        const msg = document.createElement("span");
        msg.textContent = `Windows cannot find '${currentPath}'. Check the spelling and try again.`;
        const backHome = document.createElement("button");
        backHome.type = "button";
        backHome.className = "luna-xp-btn";
        backHome.textContent = "My Computer";
        backHome.addEventListener("click", () => navigate("My Computer", true));
        err.append(msg, backHome);
        viewEl.appendChild(err);
      }
      if (statusEl) statusEl.textContent = "Location not found";
      return;
    }

    if (selectedItem) {
      const allNow = node.sections.flatMap(s => s.items);
      selectedItem = allNow.find(it => it.id === selectedItem.id) || null;
    }

    if (compTitleEl) compTitleEl.textContent = node.title;
    syncToolbarControls();
    renderExplorerSidebar(node.title);
    if (!viewEl) return;
    viewEl.innerHTML = "";

    const q = searchQuery.trim().toLowerCase();
    let totalItems = 0;
    let renderedDetailsHeader = false;

    node.sections.forEach(sec => {
      const filtered = q
        ? sec.items.filter(it => `${it.name} ${it.sub || ""} ${it.typeLabel || ""}`.toLowerCase().includes(q))
        : sec.items;
      const items = sortExplorerItems(filtered);

      const head = document.createElement("div");
      head.className = "luna-exp-section-title";
      head.textContent = sec.heading;
      viewEl.appendChild(head);

      if (items.length === 0) {
        const emptyNote = document.createElement("p");
        emptyNote.className = "luna-empty-folder-note";
        emptyNote.textContent = q ? `No items matched "${searchQuery.trim()}".` : "This folder is empty.";
        viewEl.appendChild(emptyNote);
        return;
      }

      if (viewMode === "details" && !renderedDetailsHeader) {
        viewEl.appendChild(createDetailsHeaderRow());
        renderedDetailsHeader = true;
      }

      const grid = document.createElement("div");
      grid.className = "luna-exp-grid" + (viewMode === "details" ? " is-list is-details" : "");
      items.forEach(item => {
        totalItems += 1;
        grid.appendChild(createExplorerTileButton(item));
      });
      viewEl.appendChild(grid);
    });

    if (statusEl) {
      statusEl.textContent = `${totalItems} object${totalItems === 1 ? "" : "s"} · Double-click (or use Toolbar / Details pane) to open`;
    }
  }

  function deleteVfsItem(itemId) {
    const vfs = globalScope.lunaVFS;
    if (!vfs || !itemId) return { ok: false };
    const res = vfs.deleteItem(itemId);
    if (!res.ok) {
      showUnsupportedFileDialog({ name: "System Item" }, res.error);
      return res;
    }
    selectedItem = null;
    globalScope.lunaSounds?.play?.("click");
    renderExplorer();
    return res;
  }

  function openVirtualCFile(node) {
    if (!node) return;
    const isMd = /\.(md|markdown)$/i.test(node.name);
    activeDocFile = null;
    if (docTitleEl) docTitleEl.textContent = `${node.name} — ${node.parentPath}`;
    if (docGhLink) docGhLink.classList.add("hidden");
    if (docBadgeEl) docBadgeEl.textContent = isMd ? "Markdown Document" : "Local Disk (C:) File";
    if (docStatusEl) docStatusEl.textContent = `${node.parentPath} · ${node.typeLabel || "Text Document"} · ${formatSize(node.size || 0)}`;
    docLoadingEl?.classList.add("hidden");
    docErrorEl?.classList.add("hidden");
    if (docContentEl) {
      docContentEl.innerHTML = "";
      if (isMd) {
        docContentEl.appendChild(renderMarkdownToDom(node.content || "", { baseRawDir: "", baseBlobDir: "" }));
      } else {
        const pre = document.createElement("pre");
        pre.className = "luna-doc-plain";
        pre.textContent = node.content || "";
        docContentEl.appendChild(pre);
      }
      docContentEl.scrollTop = 0;
    }
    desk.openWindow("luna-doc");
  }

  async function navigate(nextPath, pushHist = true, forceRefresh = false) {
    const normalized = normalizeAddressPath(nextPath);
    if (normalized !== currentPath) {
      if (pushHist) {
        backStack.push(currentPath);
        fwdStack = [];
      }
      currentPath = normalized;
      selectedItem = null;
      currentPage = 1;
      showAllItems = false;
    }

    if (isDriveDPath(currentPath)) {
      renderExplorer();
      await ensureDriveDLoadedForPath(currentPath, forceRefresh);
    }
    renderExplorer();
  }

  async function refreshCurrentLocation(forceRefresh = true) {
    globalScope.lunaSounds?.play?.("click");
    if (isDriveDPath(currentPath)) {
      await ensureDriveDLoadedForPath(currentPath, forceRefresh);
    }
    renderExplorer();
  }

  backBtn?.addEventListener("click", async () => {
    if (backStack.length === 0) return;
    fwdStack.push(currentPath);
    currentPath = backStack.pop();
    selectedItem = null;
    currentPage = 1;
    if (isDriveDPath(currentPath)) await ensureDriveDLoadedForPath(currentPath, false);
    renderExplorer();
  });

  fwdBtn?.addEventListener("click", async () => {
    if (fwdStack.length === 0) return;
    backStack.push(currentPath);
    currentPath = fwdStack.pop();
    selectedItem = null;
    currentPage = 1;
    if (isDriveDPath(currentPath)) await ensureDriveDLoadedForPath(currentPath, false);
    renderExplorer();
  });

  upBtn?.addEventListener("click", () => {
    const parent = getDriveDParent(currentPath);
    if (parent) navigate(parent, true);
  });

  viewToggleBtn?.addEventListener("click", () => {
    viewMode = viewMode === "icons" ? "details" : "icons";
    try { localStorage.setItem(EXP_VIEW_STORAGE_KEY, viewMode); } catch (_) {}
    globalScope.lunaSounds?.play?.("click");
    renderExplorer();
  });

  sortToggleBtn?.addEventListener("click", () => {
    const order = ["name", "type", "updated", "size"];
    const nextIdx = (order.indexOf(sortBy) + 1) % order.length;
    sortBy = order[nextIdx];
    sortAsc = sortBy !== "updated";
    currentPage = 1;
    globalScope.lunaSounds?.play?.("click");
    renderExplorer();
  });

  searchInput?.addEventListener("input", () => {
    searchQuery = searchInput.value || "";
    currentPage = 1;
    renderExplorer();
  });

  searchClearBtn?.addEventListener("click", () => {
    searchQuery = "";
    if (searchInput) searchInput.value = "";
    currentPage = 1;
    renderExplorer();
  });

  refreshBtn?.addEventListener("click", () => refreshCurrentLocation(true));
  deleteBtn?.addEventListener("click", () => {
    if (selectedItem?.vfsId) deleteVfsItem(selectedItem.vfsId);
  });
  propsBtn?.addEventListener("click", () => openDriveProperties());
  goBtn?.addEventListener("click", () => navigate(addrInput?.value, true));
  addrInput?.addEventListener("keydown", (ev) => {
    if (ev.key === "Enter") {
      ev.preventDefault();
      navigate(addrInput.value, true);
    }
  });

  document.addEventListener("keydown", (ev) => {
    if (!compWindow || compWindow.classList.contains("hidden")) return;
    const tag = document.activeElement?.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || document.activeElement?.isContentEditable) return;
    if (!compWindow.contains(document.activeElement) && compWindow.classList.contains("window-inactive")) return;
    if (ev.key === "Backspace") {
      const parent = getDriveDParent(currentPath);
      if (parent) {
        ev.preventDefault();
        navigate(parent, true);
      }
    } else if (ev.key === "Delete" && selectedItem?.vfsId && !selectedItem.protected) {
      ev.preventDefault();
      deleteVfsItem(selectedItem.vfsId);
    }
  });

  desk.registerWindow({
    id: "computer",
    winEl: compWindow,
    taskBtn: document.getElementById("task-computer"),
    minBtn: document.getElementById("computer-minimize"),
    maxBtn: document.getElementById("computer-maximize"),
    closeBtn: document.getElementById("computer-close"),
    defaultLeft: 120,
    defaultTop: 46,
    onOpen: () => {
      if (isDriveDPath(currentPath)) {
        ensureDriveDLoadedForPath(currentPath, false).then(renderExplorer);
      } else {
        renderExplorer();
      }
    }
  });

  // -----------------------------
  // LOCAL DISK (D:) DRIVE PROPERTIES DIALOG
  // -----------------------------
  const drvPropsWin = document.getElementById("drive-props-window");
  const drvPropsPanel = document.getElementById("luna-drv-props-panel");
  const drvGhLink = document.getElementById("drive-props-github-link");
  let activeDrvTab = "general";

  function renderDriveProperties() {
    if (!drvPropsPanel) return;
    drvPropsWin?.querySelectorAll("[data-drv-tab]").forEach(tab => {
      tab.classList.toggle("active", tab.dataset.drvTab === activeDrvTab);
    });
    const parsed = parseDriveDPath(currentPath);
    const activeRepo = (selectedItem?.kind === "repo" ? selectedItem.name : null) || parsed.repo || null;
    const meta = activeRepo ? findRepoMeta(activeRepo) : null;
    const activeRepoOwner = activeRepo ? getRepoOwner(meta || activeRepo) : GITHUB_OWNER;
    const tree = activeRepo ? driveDState.trees.get(activeRepo.toLowerCase()) : null;
    const repos = driveDState.repos || [];

    if (drvGhLink) {
      drvGhLink.href = meta?.githubUrl || GITHUB_PROFILE_URL;
      drvGhLink.classList.remove("hidden");
    }

    if (activeDrvTab === "repository") {
      drvPropsPanel.innerHTML = "";
      const rows = document.createElement("div");
      rows.className = "luna-drv-rows";
      const list = activeRepo
        ? [
            ["Repository:", `${activeRepoOwner}/${activeRepo}`],
            ["Default branch:", tree?.branch || meta?.defaultBranch || "main"],
            ["Primary language:", meta?.language || "Mixed / Detected per file"],
            ["Stars / Access:", `${meta?.stars ?? "—"} · Public (Read-Only)`],
            ["Last pushed:", meta?.updatedAt ? new Date(meta.updatedAt).toLocaleString() : "Dynamic"],
            ["Description:", meta?.description || `GitHub repository owned by ${activeRepoOwner}`]
          ]
        : [
            ["GitHub Account:", `@${GITHUB_OWNER}`],
            ["Accessible Repositories:", repos.length ? `${repos.length} public repositories` : "Open D:\\ to index"],
            ["Private Repositories:", "Excluded (requires authenticated GitHub session permissions)"],
            ["Top Languages:", Array.from(new Set(repos.map(r => r.language).filter(Boolean))).slice(0, 6).join(", ") || "Mixed"],
            ["Profile URL:", GITHUB_PROFILE_URL]
          ];
      list.forEach(([label, val]) => {
        const row = document.createElement("div");
        row.className = "luna-drv-row";
        const k = document.createElement("span");
        k.textContent = label;
        const v = document.createElement("strong");
        v.textContent = val;
        row.append(k, v);
        rows.appendChild(row);
      });
      drvPropsPanel.appendChild(rows);
      return;
    }

    const entries = tree?.flat || [];
    const folderCnt = entries.filter(e => e.kind === "folder").length;
    const fileCnt = entries.filter(e => e.kind === "file").length;

    drvPropsPanel.innerHTML = "";
    const head = document.createElement("div");
    head.className = "luna-drv-head";
    head.innerHTML = `
      <img src="${XP_ICONS.drive}" alt="Local Disk (D:)" />
      <div>
        <strong style="display:block;font-size:12.5px;color:#0b2459;">${activeRepo ? `Local Disk (D:) — ${activeRepo}` : "Local Disk (D:)"}</strong>
        <span style="font-size:11px;color:#4b5563;">${meta?.githubUrl || GITHUB_PROFILE_URL}</span>
      </div>
    `;

    const rows = document.createElement("div");
    rows.className = "luna-drv-rows";
    [
      ["Type:", "GitHub-Backed Virtual Disk"],
      ["File system:", "GitHub REST API v3 (Public Account & Trees)"],
      ["Permissions:", "Read-only (public scope; private access respected)"],
      ["Indexed items:", activeRepo
        ? (tree ? `${folderCnt} folders, ${fileCnt} files (${tree.branch})` : `Open D:\\${activeRepo} to index files`)
        : `${repos.length} repositories accessible for @${GITHUB_OWNER}`]
    ].forEach(([label, val]) => {
      const row = document.createElement("div");
      row.className = "luna-drv-row";
      const k = document.createElement("span");
      k.textContent = label;
      const v = document.createElement("span");
      v.textContent = val;
      row.append(k, v);
      rows.appendChild(row);
    });

    const bar = document.createElement("div");
    bar.className = "luna-drv-bar";
    bar.innerHTML = `
      <div style="font-size:11px;color:#333;">Capacity: Live GitHub account &amp; repository trees (dynamic)</div>
      <div class="luna-drv-track"><div class="luna-drv-fill" style="width:${repos.length || tree ? "100%" : "45%"};"></div></div>
      <label style="display:inline-flex;align-items:center;gap:5px;font-size:11px;margin-top:4px;color:#333;">
        <input type="checkbox" checked disabled /> Read-only archive attribute
      </label>
    `;

    drvPropsPanel.append(head, rows, bar);
  }

  function openDriveProperties() {
    activeDrvTab = "general";
    desk.openWindow("drive-props");
    if (!driveDState.repos && !driveDState.reposLoading) {
      ensureReposLoaded(false).then(renderDriveProperties);
    } else {
      renderDriveProperties();
    }
  }

  drvPropsWin?.querySelectorAll("[data-drv-tab]").forEach(tab => {
    tab.addEventListener("click", () => {
      activeDrvTab = tab.dataset.drvTab || "general";
      renderDriveProperties();
    });
  });
  document.getElementById("drive-props-ok-btn")?.addEventListener("click", () => desk.closeWindow("drive-props"));

  desk.registerWindow({
    id: "drive-props",
    winEl: drvPropsWin,
    taskBtn: document.getElementById("task-drive-props"),
    minBtn: document.getElementById("drive-props-minimize"),
    closeBtn: document.getElementById("drive-props-close"),
    defaultLeft: 245,
    defaultTop: 95,
    onOpen: renderDriveProperties
  });

  // -----------------------------
  // XP UNSUPPORTED FILE DIALOG
  // -----------------------------
  const expErrTitle = document.getElementById("luna-exp-error-win-title");
  const expErrHeading = document.getElementById("luna-exp-error-heading");
  const expErrBody = document.getElementById("luna-exp-error-body");
  const expErrGh = document.getElementById("luna-exp-error-gh");

  document.getElementById("luna-exp-error-ok")?.addEventListener("click", () => desk.closeWindow("exp-error"));
  desk.registerWindow({
    id: "exp-error",
    winEl: document.getElementById("luna-exp-error-dialog"),
    taskBtn: document.getElementById("task-exp-error"),
    closeBtn: document.getElementById("luna-exp-error-close"),
    defaultLeft: 280,
    defaultTop: 150
  });

  function showUnsupportedFileDialog(file, reason) {
    globalScope.lunaSounds?.play?.("error");
    if (expErrTitle) expErrTitle.textContent = "Local Disk (D:) — Cannot Open File";
    if (expErrHeading) expErrHeading.textContent = `Cannot open "${file?.name || "this file"}"`;
    if (expErrBody) expErrBody.textContent = reason;
    if (expErrGh) {
      if (file?.githubUrl) {
        expErrGh.href = file.githubUrl;
        expErrGh.classList.remove("hidden");
      } else {
        expErrGh.classList.add("hidden");
      }
    }
    desk.openWindow("exp-error");
  }

  // -----------------------------
  // GITHUB DOCUMENT & MARKDOWN VIEWER (#luna-doc-window)
  // -----------------------------
  const docTitleEl = document.getElementById("luna-doc-title");
  const docRefreshBtn = document.getElementById("luna-doc-refresh");
  const docGhLink = document.getElementById("luna-doc-github-link");
  const docBadgeEl = document.getElementById("luna-doc-badge");
  const docLoadingEl = document.getElementById("luna-doc-loading");
  const docErrorEl = document.getElementById("luna-doc-error");
  const docErrorTitleEl = document.getElementById("luna-doc-error-title");
  const docErrorMsgEl = document.getElementById("luna-doc-error-msg");
  const docRetryBtn = document.getElementById("luna-doc-retry");
  const docContentEl = document.getElementById("luna-doc-content");
  const docStatusEl = document.getElementById("luna-doc-status");

  function renderMarkdownToDom(mdText, ctx) {
    if (globalScope.fosCoreMarkdown && typeof globalScope.fosCoreMarkdown.renderMarkdownToDom === "function") {
      return globalScope.fosCoreMarkdown.renderMarkdownToDom(mdText, ctx, {
        rootTag: "div",
        rootClass: "luna-md-body",
        tableWrapClass: ""
      });
    }
    const fallback = document.createElement("pre");
    fallback.className = "luna-doc-plain";
    fallback.textContent = String(mdText || "");
    return fallback;
  }

  let activeDocFile = null;
  let docSeq = 0;

  async function openDriveDFile(entry, forceRefresh = false) {
    if (!entry) return;
    const mode = classifyDriveDFile(entry);
    if (mode === "unsupported") {
      showUnsupportedFileDialog(
        entry,
        `${entry.typeLabel || "This"} format cannot be safely rendered inside read-only Local Disk (D:).`
      );
      return;
    }
    if ((mode === "markdown" || mode === "text") && typeof entry.size === "number" && entry.size > MAX_TEXT_BYTES) {
      showUnsupportedFileDialog(entry, `This file (${formatSize(entry.size)}) exceeds the 256 KB inline document viewer limit.`);
      return;
    }
    if (mode === "image" && typeof entry.size === "number" && entry.size > MAX_IMG_BYTES) {
      showUnsupportedFileDialog(entry, `This image (${formatSize(entry.size)}) exceeds the 5 MB preview limit.`);
      return;
    }

    activeDocFile = entry;
    const token = ++docSeq;
    const activeRepoName = entry.repo || parseDriveDPath(currentPath).repo || DEFAULT_REPO;
    const activeTree = driveDState.trees.get(activeRepoName.toLowerCase());
    const activeMeta = findRepoMeta(activeRepoName);
    const activeRepoOwner = entry.owner || getRepoOwner(activeMeta || activeRepoName);
    const branch = entry.branch || activeTree?.branch || activeMeta?.defaultBranch || "main";
    const winDocPath = `D:\\${activeRepoName}\\${entry.path.replace(/\//g, "\\")}`;

    if (docTitleEl) docTitleEl.textContent = `${entry.name} — ${winDocPath}`;
    if (docGhLink) {
      docGhLink.href = entry.githubUrl || activeMeta?.githubUrl || `https://github.com/${encodeURIComponent(activeRepoOwner)}/${encodeURIComponent(activeRepoName)}`;
      docGhLink.classList.remove("hidden");
    }
    if (docBadgeEl) {
      docBadgeEl.textContent = mode === "markdown"
        ? "GitHub Markdown"
        : mode === "image"
          ? "Read-Only Image"
          : "Read-Only Source";
    }
    if (docStatusEl) docStatusEl.textContent = `${winDocPath} · ${entry.typeLabel || "File"} · Branch: ${branch}`;
    docLoadingEl?.classList.remove("hidden");
    docErrorEl?.classList.add("hidden");
    if (docContentEl) docContentEl.innerHTML = "";
    desk.openWindow("luna-doc");

    if (mode === "image") {
      docLoadingEl?.classList.add("hidden");
      const wrap = document.createElement("figure");
      wrap.className = "luna-doc-img-wrap";
      const img = document.createElement("img");
      img.className = "luna-doc-image";
      img.alt = entry.name;
      img.referrerPolicy = "no-referrer";
      img.addEventListener("error", () => {
        if (token !== docSeq) return;
        wrap.remove();
        if (docErrorTitleEl) docErrorTitleEl.textContent = "Unable to load image from GitHub";
        if (docErrorMsgEl) docErrorMsgEl.textContent = `Could not retrieve "${entry.name}". Check your internet connection or rate limit status.`;
        docErrorEl?.classList.remove("hidden");
      });
      img.src = entry.downloadUrl;
      const cap = document.createElement("figcaption");
      cap.style.fontSize = "11px";
      cap.style.color = "#4b5563";
      cap.textContent = `${entry.name}${typeof entry.size === "number" ? ` (${formatSize(entry.size)})` : ""}`;
      wrap.append(img, cap);
      docContentEl?.appendChild(wrap);
      return;
    }

    const fsApi = globalScope.afosGithubFS;
    if (!fsApi) {
      docLoadingEl?.classList.add("hidden");
      if (docErrorTitleEl) docErrorTitleEl.textContent = "GitHub service unavailable";
      if (docErrorMsgEl) docErrorMsgEl.textContent = "Cannot fetch file content from GitHub.";
      docErrorEl?.classList.remove("hidden");
      return;
    }

    try {
      const fileRes = await fsApi.fetchReadme(activeRepoName, branch, entry.path, forceRefresh, activeRepoOwner);
      if (token !== docSeq) return;
      docLoadingEl?.classList.add("hidden");
      if (docGhLink && fileRes.htmlUrl) docGhLink.href = fileRes.htmlUrl;
      if (!docContentEl) return;
      docContentEl.innerHTML = "";

      if (mode === "markdown") {
        if (!fileRes.content || !fileRes.content.trim()) {
          docContentEl.innerHTML = `<p class="luna-empty-folder-note">This Markdown document is empty.</p>`;
        } else {
          docContentEl.appendChild(renderMarkdownToDom(fileRes.content, {
            baseRawDir: fileRes.baseRawDir,
            baseBlobDir: fileRes.baseBlobDir
          }));
        }
      } else {
        const pre = document.createElement("pre");
        pre.className = "luna-doc-plain";
        pre.textContent = fileRes.content || "";
        docContentEl.appendChild(pre);
      }
      docContentEl.scrollTop = 0;
    } catch (err) {
      if (token !== docSeq) return;
      docLoadingEl?.classList.add("hidden");
      if (docErrorTitleEl) docErrorTitleEl.textContent = `Failed to load "${entry.name}"`;
      if (docErrorMsgEl) docErrorMsgEl.textContent = (err && err.message) || "Unable to fetch document contents from GitHub.";
      docErrorEl?.classList.remove("hidden");
    }
  }

  docRefreshBtn?.addEventListener("click", () => {
    if (activeDocFile) openDriveDFile(activeDocFile, true);
  });
  docRetryBtn?.addEventListener("click", () => {
    if (activeDocFile) openDriveDFile(activeDocFile, true);
  });

  desk.registerWindow({
    id: "luna-doc",
    winEl: document.getElementById("luna-doc-window"),
    taskBtn: document.getElementById("task-luna-doc"),
    minBtn: document.getElementById("luna-doc-minimize"),
    maxBtn: document.getElementById("luna-doc-maximize"),
    closeBtn: document.getElementById("luna-doc-close"),
    defaultLeft: 210,
    defaultTop: 72
  });

  document.addEventListener("luna:vfs-changed", () => {
    if (!isDriveDPath(currentPath) && currentPath !== "My Computer") {
      if (!globalScope.lunaVFS?.folderExists(currentPath)) {
        currentPath = "C:\\";
        selectedItem = null;
      }
      renderExplorer();
    } else if (currentPath === "My Computer") {
      renderExplorer();
    }
  });

  globalScope.lunaExplorer = Object.freeze({
    navigate,
    open: (path) => { desk.openWindow("computer"); return navigate(path || "My Computer", true); },
    refresh: () => refreshCurrentLocation(true),
    getCurrentPath: () => currentPath,
    getViewMode: () => viewMode,
    setViewMode: (mode) => {
      if (mode === "icons" || mode === "details") {
        viewMode = mode;
        try { localStorage.setItem(EXP_VIEW_STORAGE_KEY, mode); } catch (_) {}
        renderExplorer();
      }
    },
    openDriveProperties,
    openFile: openDriveDFile,
    openVirtualFile: openVirtualCFile,
    deleteItem: deleteVfsItem,
    icons: XP_ICONS,
    renderRecycleBin: () => globalScope.lunaControlPanel?.renderRecycleBin?.(),
    renderMarkdown: renderMarkdownToDom,
    formatSize,
    getDriveEntryIcon,
    classifyFile: classifyDriveDFile,
    getAccountRepositories: async (forceRefresh = false) => {
      if (!driveDState.repos || forceRefresh) await ensureReposLoaded(forceRefresh);
      return {
        repos: driveDState.repos ? driveDState.repos.slice() : null,
        error: driveDState.reposError,
        cacheNotice: driveDState.reposCacheNotice,
        meta: { ...(driveDState.accountInfo || {}) }
      };
    }
  });

})(window);
