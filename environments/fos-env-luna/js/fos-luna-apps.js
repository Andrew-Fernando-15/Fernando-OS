// =============================
// LUNA (WINDOWS XP) — GITHUB APP, LINKEDIN APP & XP SYSTEM TRAY
// Isolated inside environments/fos-env-luna/. Reuses window.lunaDesktop, core/fos-core-github-fs.js,
// window.lunaExplorer, and window.lunaSounds without duplicating managers.
// =============================

(function initLunaAppsAndTray(globalScope) {
  const desk = globalScope.lunaDesktop;
  if (!desk) return;

  // =========================================================
  // 1. GITHUB DESKTOP APPLICATION (Entire @Fateless-Shadow Account)
  // =========================================================
  const ACCOUNT_OWNER = "Fateless-Shadow";
  const ACCOUNT_URL = "https://github.com/Fateless-Shadow";
  const GH_PAGE_SIZE = 10;

  const ghWinTitle = document.getElementById("github-win-title");
  const ghBackBtn = document.getElementById("gh-app-back");
  const ghUpBtn = document.getElementById("gh-app-up");
  const ghHomeBtn = document.getElementById("gh-app-home");
  const ghRefreshBtn = document.getElementById("gh-app-refresh");
  const ghTryEmbedBtn = document.getElementById("gh-app-try-embed");
  const ghApiModeBtn = document.getElementById("gh-app-api-btn");
  const ghExtLink = document.getElementById("gh-app-external");
  const ghAddressEl = document.getElementById("gh-app-address");
  const ghSearchEl = document.getElementById("gh-app-search");
  const ghBannerEl = document.getElementById("gh-embed-banner");
  const ghBannerMsgEl = document.getElementById("gh-embed-banner-msg");
  const ghBannerLinkEl = document.getElementById("gh-embed-banner-link");
  const ghEmbedWrap = document.getElementById("gh-embed-wrap");
  const ghEmbedState = document.getElementById("gh-embed-state");
  const ghEmbedFrame = document.getElementById("gh-embed-frame");
  const ghApiView = document.getElementById("gh-api-view");
  const ghHeaderEl = document.getElementById("gh-repo-header");
  const ghBreadcrumbsEl = document.getElementById("gh-api-breadcrumbs");
  const ghAuthNoteEl = document.getElementById("gh-api-auth-note");
  const ghApiStateEl = document.getElementById("gh-api-state");
  const ghApiErrorEl = document.getElementById("gh-api-error");
  const ghApiErrorMsg = document.getElementById("gh-api-error-msg");
  const ghApiRetryBtn = document.getElementById("gh-api-retry");
  const ghTreeEl = document.getElementById("gh-api-tree");
  const ghPaginationEl = document.getElementById("gh-api-pagination");
  const ghReadmeCard = document.getElementById("gh-api-readme-card");
  const ghReadmeTitle = document.getElementById("gh-api-readme-title");
  const ghReadmeBody = document.getElementById("gh-api-readme-body");
  const ghStatusEl = document.getElementById("gh-app-status");

  const ghState = {
    repos: null,
    accountInfo: null,
    trees: new Map(), // repoLower -> tree
    activeRepo: null, // null = account repositories overview; string = repo name
    subPath: "",
    backStack: [],
    query: "",
    page: 1,
    showAll: false,
    loading: false,
    error: null,
    notice: null,
    readmeSeq: 0,
    embedProbeTimer: null
  };

  function resolveOwner(repoMetaOrName) {
    if (repoMetaOrName && typeof repoMetaOrName === "object" && repoMetaOrName.owner) {
      return repoMetaOrName.owner;
    }
    const name = typeof repoMetaOrName === "string"
      ? repoMetaOrName
      : (repoMetaOrName && (repoMetaOrName.repo || repoMetaOrName.name)) || "";
    if (name && typeof globalScope.afosGithubFS?.resolveRepoOwner === "function") {
      return globalScope.afosGithubFS.resolveRepoOwner(name);
    }
    return ACCOUNT_OWNER;
  }

  function getActiveRepoMeta() {
    if (!ghState.activeRepo) return null;
    const targetLower = ghState.activeRepo.toLowerCase();
    const matched = (ghState.repos || []).find(r => r.name.toLowerCase() === targetLower);
    if (matched) return matched;
    const owner = resolveOwner(ghState.activeRepo);
    return {
      owner,
      name: ghState.activeRepo,
      fullName: `${owner}/${ghState.activeRepo}`,
      defaultBranch: "main",
      githubUrl: `https://github.com/${encodeURIComponent(owner)}/${encodeURIComponent(ghState.activeRepo)}`
    };
  }

  function getParentSubPath(subPath) {
    if (!subPath) return null;
    const parts = subPath.split("/").filter(Boolean);
    if (parts.length <= 1) return "";
    return parts.slice(0, -1).join("/");
  }

  function showGitHubApiMode(bannerMessage = null) {
    if (ghState.embedProbeTimer) {
      clearTimeout(ghState.embedProbeTimer);
      ghState.embedProbeTimer = null;
    }
    ghEmbedWrap?.classList.add("hidden");
    ghApiView?.classList.remove("hidden");
    if (bannerMessage && ghBannerEl && ghBannerMsgEl) {
      ghBannerMsgEl.textContent = bannerMessage;
      ghBannerEl.classList.remove("hidden");
    }
    if (ghBannerLinkEl) {
      ghBannerLinkEl.href = getActiveRepoMeta()?.githubUrl || ACCOUNT_URL;
    }
    if (!ghState.repos && !ghState.loading) {
      loadGitHubAccountOrRepo(false);
    }
  }

  function attemptGitHubLiveEmbed() {
    if (!ghEmbedFrame || !ghEmbedWrap) return;
    if (ghState.embedProbeTimer) {
      clearTimeout(ghState.embedProbeTimer);
      ghState.embedProbeTimer = null;
    }
    const targetUrl = getActiveRepoMeta()?.githubUrl || ACCOUNT_URL;
    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      showGitHubApiMode(`Browser is offline. Showing cached/API GitHub interface for @${ACCOUNT_OWNER}.`);
      return;
    }

    ghBannerEl?.classList.add("hidden");
    ghApiView?.classList.add("hidden");
    ghEmbedWrap.classList.remove("hidden");
    if (ghEmbedState) {
      ghEmbedState.classList.remove("hidden");
      ghEmbedState.textContent = `Attempting to load ${targetUrl} inside AndrewXP...`;
    }
    if (ghStatusEl) ghStatusEl.textContent = `Connecting to ${targetUrl} ...`;

    ghEmbedFrame.src = targetUrl;

    ghState.embedProbeTimer = setTimeout(() => {
      ghState.embedProbeTimer = null;
      let canReadSameOrigin = false;
      try {
        canReadSameOrigin = Boolean(ghEmbedFrame.contentWindow?.document?.body?.innerHTML?.trim());
      } catch (_) {
        canReadSameOrigin = false;
      }
      if (!canReadSameOrigin) {
        try { ghEmbedFrame.src = "about:blank"; } catch (_) {}
        showGitHubApiMode(`GitHub restricts third-party iframe embedding (X-Frame-Options). Showing live read-only GitHub API interface for @${ACCOUNT_OWNER}.`);
      }
    }, 900);
  }

  function renderGitHubHeader() {
    if (!ghHeaderEl) return;
    ghHeaderEl.innerHTML = "";

    const left = document.createElement("div");
    left.className = "luna-gh-repo-id";
    const img = document.createElement("img");
    img.src = "../../assets/icons/fos-shared-github.png";
    img.alt = "GitHub";
    const textWrap = document.createElement("div");
    const title = document.createElement("strong");
    const desc = document.createElement("span");

    const badges = document.createElement("div");
    badges.className = "luna-gh-badges";

    if (!ghState.activeRepo) {
      const repoCount = ghState.repos ? ghState.repos.length : 0;
      title.textContent = `@${ACCOUNT_OWNER} — GitHub Account`;
      desc.textContent = "All accessible GitHub repositories loaded dynamically (read-only)";
      const pgComplete = ghState.accountInfo?.paginationComplete;
      [
        ghState.repos ? `${repoCount} Repositor${repoCount === 1 ? "y" : "ies"}` : "Loading...",
        pgComplete ? "All pages loaded" : null,
        "Public API · Read-Only"
      ].filter(Boolean).forEach(lbl => {
        const pill = document.createElement("span");
        pill.className = "luna-gh-pill";
        pill.textContent = lbl;
        badges.appendChild(pill);
      });
    } else {
      const meta = getActiveRepoMeta();
      const repoOwner = resolveOwner(meta || ghState.activeRepo);
      const tree = ghState.trees.get(ghState.activeRepo.toLowerCase());
      const branch = tree?.branch || meta?.defaultBranch || "main";
      title.textContent = `${repoOwner} / ${ghState.activeRepo}`;
      desc.textContent = meta?.description || `GitHub repository owned by @${repoOwner}`;
      [
        `Branch: ${branch}`,
        meta?.language || "HTML / CSS / JS",
        meta && typeof meta.stars === "number" ? `★ ${meta.stars}` : null,
        "Read-Only"
      ].filter(Boolean).forEach(lbl => {
        const pill = document.createElement("span");
        pill.className = "luna-gh-pill";
        pill.textContent = lbl;
        badges.appendChild(pill);
      });
    }

    textWrap.append(title, desc);
    left.append(img, textWrap);
    ghHeaderEl.append(left, badges);
  }

  function renderGitHubBreadcrumbs() {
    if (!ghBreadcrumbsEl) return;
    ghBreadcrumbsEl.innerHTML = "";

    const addCrumb = (label, onClick, isLast) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "luna-gh-crumb";
      btn.textContent = label;
      btn.disabled = isLast;
      btn.addEventListener("click", onClick);
      ghBreadcrumbsEl.appendChild(btn);
      if (!isLast) {
        const sep = document.createElement("span");
        sep.textContent = "/";
        ghBreadcrumbsEl.appendChild(sep);
      }
    };

    if (!ghState.activeRepo) {
      addCrumb(`@${ACCOUNT_OWNER} (All Repositories)`, () => {}, true);
      return;
    }

    addCrumb(`@${ACCOUNT_OWNER}`, () => openGitHubAccountRoot(true), false);
    const parts = ghState.subPath ? ghState.subPath.split("/").filter(Boolean) : [];
    addCrumb(ghState.activeRepo, () => navigateGitHubFolder(ghState.activeRepo, "", true), parts.length === 0);

    let acc = "";
    parts.forEach((seg, idx) => {
      acc = acc ? `${acc}/${seg}` : seg;
      const target = acc;
      addCrumb(seg, () => navigateGitHubFolder(ghState.activeRepo, target, true), idx === parts.length - 1);
    });
  }

  async function renderGitHubReadme(folderNode) {
    if (!ghReadmeCard || !ghReadmeBody || !ghReadmeTitle || !ghState.activeRepo) {
      ghReadmeCard?.classList.add("hidden");
      return;
    }
    const readmeEntry = (folderNode?.children || []).find(
      c => c.kind === "file" && /^readme\.md$/i.test(c.name)
    );
    if (!readmeEntry || !globalScope.afosGithubFS || !globalScope.lunaExplorer) {
      ghReadmeCard.classList.add("hidden");
      return;
    }

    const token = ++ghState.readmeSeq;
    const repoName = ghState.activeRepo;
    const activeMeta = getActiveRepoMeta();
    const repoOwner = resolveOwner(activeMeta || repoName);
    const tree = ghState.trees.get(repoName.toLowerCase());
    const branch = tree?.branch || activeMeta?.defaultBranch || "main";
    ghReadmeCard.classList.remove("hidden");
    ghReadmeTitle.textContent = `${repoOwner}/${repoName}/${readmeEntry.path}`;
    ghReadmeBody.innerHTML = `<div class="luna-doc-state">Loading ${readmeEntry.name}...</div>`;

    try {
      const fileData = await globalScope.afosGithubFS.fetchReadme(repoName, branch, readmeEntry.path, false, repoOwner);
      if (token !== ghState.readmeSeq) return;
      ghReadmeBody.innerHTML = "";
      if (!fileData.content || !fileData.content.trim()) {
        ghReadmeBody.innerHTML = `<p class="luna-empty-folder-note">This README is empty.</p>`;
        return;
      }
      ghReadmeBody.appendChild(globalScope.lunaExplorer.renderMarkdown(fileData.content, {
        baseRawDir: fileData.baseRawDir,
        baseBlobDir: fileData.baseBlobDir
      }));
    } catch (err) {
      if (token !== ghState.readmeSeq) return;
      ghReadmeBody.innerHTML = "";
      const p = document.createElement("p");
      p.className = "luna-empty-folder-note";
      p.textContent = (err && err.message) || "Unable to load README preview from GitHub.";
      ghReadmeBody.appendChild(p);
    }
  }

  function renderGitHubPagination(totalCount) {
    if (!ghPaginationEl) return;
    if (totalCount <= GH_PAGE_SIZE && !ghState.showAll) {
      ghPaginationEl.classList.add("hidden");
      ghPaginationEl.innerHTML = "";
      return;
    }
    ghPaginationEl.classList.remove("hidden");
    ghPaginationEl.innerHTML = "";

    const totalPages = Math.max(1, Math.ceil(totalCount / GH_PAGE_SIZE));
    if (ghState.page > totalPages) ghState.page = totalPages;

    const startIdx = ghState.showAll ? 1 : ((ghState.page - 1) * GH_PAGE_SIZE) + 1;
    const endIdx = ghState.showAll ? totalCount : Math.min(totalCount, ghState.page * GH_PAGE_SIZE);

    const summary = document.createElement("span");
    summary.textContent = ghState.showAll
      ? `Showing all ${totalCount} items`
      : `Showing ${startIdx}–${endIdx} of ${totalCount} · Page ${ghState.page} of ${totalPages}`;

    const controls = document.createElement("div");
    controls.className = "luna-exp-pager-controls";

    if (!ghState.showAll && totalPages > 1) {
      const prevBtn = document.createElement("button");
      prevBtn.type = "button";
      prevBtn.className = "luna-xp-tool-btn";
      prevBtn.textContent = "← Prev";
      prevBtn.disabled = ghState.page <= 1;
      prevBtn.addEventListener("click", () => {
        ghState.page = Math.max(1, ghState.page - 1);
        renderGitHubApiView();
      });

      const nextBtn = document.createElement("button");
      nextBtn.type = "button";
      nextBtn.className = "luna-xp-tool-btn";
      nextBtn.textContent = "Next →";
      nextBtn.disabled = ghState.page >= totalPages;
      nextBtn.addEventListener("click", () => {
        ghState.page = Math.min(totalPages, ghState.page + 1);
        renderGitHubApiView();
      });
      controls.append(prevBtn, nextBtn);
    }

    const modeBtn = document.createElement("button");
    modeBtn.type = "button";
    modeBtn.className = "luna-xp-tool-btn";
    modeBtn.textContent = ghState.showAll ? `Paginate (${GH_PAGE_SIZE})` : `Show All (${totalCount})`;
    modeBtn.addEventListener("click", () => {
      ghState.showAll = !ghState.showAll;
      ghState.page = 1;
      renderGitHubApiView();
    });
    controls.appendChild(modeBtn);
    ghPaginationEl.append(summary, controls);
  }

  function renderGitHubApiView() {
    const repoMeta = getActiveRepoMeta();
    const activeOwner = ghState.activeRepo ? resolveOwner(repoMeta || ghState.activeRepo) : ACCOUNT_OWNER;
    const activeTree = ghState.activeRepo ? ghState.trees.get(ghState.activeRepo.toLowerCase()) : null;
    const branch = activeTree?.branch || repoMeta?.defaultBranch || "main";
    const sub = ghState.subPath;

    if (ghWinTitle) {
      ghWinTitle.textContent = !ghState.activeRepo
        ? `GitHub — @${ACCOUNT_OWNER}`
        : sub
          ? `GitHub — ${ghState.activeRepo}/${sub}`
          : `GitHub — ${activeOwner}/${ghState.activeRepo}`;
    }

    const activeWebUrl = !ghState.activeRepo
      ? ACCOUNT_URL
      : sub
        ? `${repoMeta.githubUrl}/tree/${branch}/${sub}`
        : repoMeta.githubUrl;

    if (ghAddressEl) ghAddressEl.value = activeWebUrl;
    if (ghExtLink) ghExtLink.href = activeWebUrl;
    if (ghBannerLinkEl) ghBannerLinkEl.href = activeWebUrl;
    if (ghBackBtn) ghBackBtn.disabled = ghState.backStack.length === 0;
    if (ghUpBtn) ghUpBtn.disabled = !ghState.activeRepo;
    if (ghHomeBtn) ghHomeBtn.disabled = !ghState.activeRepo;

    renderGitHubHeader();
    renderGitHubBreadcrumbs();

    if (ghAuthNoteEl) {
      const parts = [
        `Public read-only GitHub API view for @${ACCOUNT_OWNER}. Private repositories require authenticated GitHub session permissions and are not fabricated or bypassed.`
      ];
      if (ghState.notice) parts.push(ghState.notice);
      ghAuthNoteEl.textContent = parts.join(" ");
    }

    if (ghState.loading) {
      ghApiStateEl?.classList.remove("hidden");
      if (ghApiStateEl) {
        ghApiStateEl.textContent = ghState.activeRepo
          ? `Loading repository "${ghState.activeRepo}" from GitHub...`
          : `Fetching accessible repositories for @${ACCOUNT_OWNER} from GitHub...`;
      }
      ghApiErrorEl?.classList.add("hidden");
      if (ghTreeEl) ghTreeEl.innerHTML = "";
      ghPaginationEl?.classList.add("hidden");
      ghReadmeCard?.classList.add("hidden");
      if (ghStatusEl) ghStatusEl.textContent = "Fetching live data from GitHub...";
      return;
    }

    ghApiStateEl?.classList.add("hidden");

    if (ghState.error) {
      if (ghApiErrorEl && ghApiErrorMsg) {
        ghApiErrorMsg.textContent = ghState.error;
        ghApiErrorEl.classList.remove("hidden");
      }
      if (ghTreeEl) ghTreeEl.innerHTML = "";
      ghPaginationEl?.classList.add("hidden");
      ghReadmeCard?.classList.add("hidden");
      if (ghStatusEl) ghStatusEl.textContent = "GitHub API unavailable";
      return;
    }

    ghApiErrorEl?.classList.add("hidden");
    const q = ghState.query.trim().toLowerCase();

    // MODE A: Full Account Repository List (@Fateless-Shadow)
    if (!ghState.activeRepo) {
      ghReadmeCard?.classList.add("hidden");
      if (!ghTreeEl) return;
      const allRepos = (ghState.repos || []).slice().sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: "base" }));
      const filtered = q
        ? allRepos.filter(r => `${r.name} ${r.description || ""} ${r.language || ""}`.toLowerCase().includes(q))
        : allRepos;

      ghTreeEl.innerHTML = "";
      if (filtered.length === 0) {
        ghTreeEl.innerHTML = `<p class="luna-empty-folder-note">${q ? `No repositories matched "${ghState.query.trim()}".` : `No public repositories found for @${ACCOUNT_OWNER}.`}</p>`;
        ghPaginationEl?.classList.add("hidden");
        if (ghStatusEl) ghStatusEl.textContent = `0 repositories · @${ACCOUNT_OWNER}`;
        return;
      }

      const pageItems = ghState.showAll
        ? filtered
        : filtered.slice((ghState.page - 1) * GH_PAGE_SIZE, ghState.page * GH_PAGE_SIZE);

      pageItems.forEach(repo => {
        const row = document.createElement("div");
        row.className = "luna-gh-repo-row";

        const mainBtn = document.createElement("button");
        mainBtn.type = "button";
        mainBtn.className = "luna-gh-repo-main";
        mainBtn.dataset.ghRepo = repo.name;

        const icon = document.createElement("img");
        icon.src = "assets/icons/xp/folder-program.png";
        icon.alt = "";

        const info = document.createElement("div");
        const title = document.createElement("div");
        title.className = "luna-gh-repo-title";
        title.textContent = repo.name;
        info.appendChild(title);

        if (repo.description) {
          const desc = document.createElement("div");
          desc.className = "luna-gh-repo-desc";
          desc.textContent = repo.description;
          info.appendChild(desc);
        }

        const metaLine = document.createElement("div");
        metaLine.className = "luna-gh-repo-submeta";
        const bits = [
          repo.language || "Repository",
          `Branch: ${repo.defaultBranch || "main"}`,
          `★ ${repo.stars ?? 0}`,
          repo.updatedAt ? `Updated ${new Date(repo.updatedAt).toLocaleDateString()}` : null
        ].filter(Boolean);
        metaLine.textContent = bits.join(" · ");
        info.appendChild(metaLine);

        mainBtn.append(icon, info);
        mainBtn.addEventListener("click", () => openGitHubRepo(repo.name, true));

        const extLink = document.createElement("a");
        extLink.className = "luna-xp-btn luna-xp-link-btn luna-gh-repo-ext";
        extLink.href = repo.githubUrl || `${ACCOUNT_URL}/${encodeURIComponent(repo.name)}`;
        extLink.target = "_blank";
        extLink.rel = "noopener noreferrer";
        extLink.textContent = "GitHub ↗";

        row.append(mainBtn, extLink);
        ghTreeEl.appendChild(row);
      });

      renderGitHubPagination(filtered.length);
      if (ghStatusEl) {
        ghStatusEl.textContent = `${filtered.length} public repositor${filtered.length === 1 ? "y" : "ies"} · @${ACCOUNT_OWNER} · Read-Only`;
      }
      return;
    }

    // MODE B: Inside Selected Repository
    if (!activeTree || !ghTreeEl) return;
    let children = [];
    if (q) {
      const prefix = sub ? `${sub}/`.toLowerCase() : "";
      children = (activeTree.flat || []).filter(entry => {
        if (prefix && !entry.path.toLowerCase().startsWith(prefix)) return false;
        return `${entry.name} ${entry.path} ${entry.typeLabel || ""}`.toLowerCase().includes(q);
      });
    } else {
      const folderNode = activeTree.folderMap.get(sub);
      if (!folderNode) {
        ghTreeEl.innerHTML = `<p class="luna-empty-folder-note">Folder "${sub}" does not exist in ${ghState.activeRepo}.</p>`;
        ghPaginationEl?.classList.add("hidden");
        ghReadmeCard?.classList.add("hidden");
        return;
      }
      children = (folderNode.children || []).slice();
    }

    children.sort((a, b) => {
      if (a.kind !== b.kind) return a.kind === "folder" ? -1 : 1;
      return a.name.localeCompare(b.name, undefined, { sensitivity: "base" });
    });

    ghTreeEl.innerHTML = "";
    if (children.length === 0) {
      ghTreeEl.innerHTML = `<p class="luna-empty-folder-note">${activeTree.empty ? "This GitHub repository is currently empty." : "No matching files or folders."}</p>`;
      ghPaginationEl?.classList.add("hidden");
    } else {
      const pageItems = ghState.showAll
        ? children
        : children.slice((ghState.page - 1) * GH_PAGE_SIZE, ghState.page * GH_PAGE_SIZE);

      pageItems.forEach(entry => {
        const row = document.createElement("button");
        row.type = "button";
        row.className = "luna-gh-row";
        row.dataset.ghEntry = entry.path;

        const left = document.createElement("span");
        left.className = "luna-gh-row-left";
        const icon = document.createElement("img");
        icon.src = globalScope.lunaExplorer?.getDriveEntryIcon?.(entry) || "assets/icons/xp/default-document.png";
        icon.alt = "";
        const name = document.createElement("span");
        name.textContent = q && sub === "" ? entry.path : entry.name;
        left.append(icon, name);

        const right = document.createElement("span");
        right.className = "luna-gh-row-meta";
        right.textContent = entry.kind === "folder"
          ? "Folder"
          : `${entry.typeLabel || "File"}${typeof entry.size === "number" ? ` · ${globalScope.lunaExplorer.formatSize(entry.size)}` : ""}`;

        row.append(left, right);
        row.addEventListener("click", () => {
          globalScope.lunaSounds?.play?.("click");
          if (entry.kind === "folder") {
            navigateGitHubFolder(ghState.activeRepo, entry.path, true);
          } else {
            globalScope.lunaExplorer?.openFile?.(entry);
          }
        });
        ghTreeEl.appendChild(row);
      });
      renderGitHubPagination(children.length);
    }

    if (ghStatusEl) {
      ghStatusEl.textContent = `${children.length} object${children.length === 1 ? "" : "s"} · ${activeOwner}/${ghState.activeRepo} (${branch}) · Read-Only`;
    }
    const activeFolder = activeTree.folderMap.get(sub);
    renderGitHubReadme(activeFolder);
  }

  async function loadGitHubAccountOrRepo(forceRefresh = false) {
    const fsApi = globalScope.afosGithubFS;
    const explorerApi = globalScope.lunaExplorer;
    if (!fsApi) {
      ghState.loading = false;
      ghState.error = "GitHub Virtual Filesystem service is unavailable.";
      renderGitHubApiView();
      return;
    }

    ghState.loading = true;
    ghState.error = null;
    ghState.notice = null;
    renderGitHubApiView();

    try {
      if (!ghState.repos || forceRefresh) {
        if (explorerApi?.getAccountRepositories) {
          const res = await explorerApi.getAccountRepositories(forceRefresh);
          ghState.repos = res.repos;
          ghState.accountInfo = res.meta;
          ghState.notice = res.cacheNotice || null;
          if (res.error && !res.repos) throw { message: res.error };
        } else {
          const repos = await fsApi.fetchPublicRepos(forceRefresh, { includeExternal: true });
          ghState.repos = repos;
        }
      }

      if (ghState.activeRepo) {
        const key = ghState.activeRepo.toLowerCase();
        const meta = getActiveRepoMeta();
        if (!ghState.trees.has(key) || forceRefresh) {
          const tree = await fsApi.fetchRepoTree(meta, forceRefresh);
          ghState.trees.set(key, tree);
        }
      }

      ghState.loading = false;
      ghState.error = null;
    } catch (err) {
      const staleTree = ghState.activeRepo ? fsApi.getCachedTree(ghState.activeRepo, { allowStale: true }) : null;
      const staleRepos = fsApi.getCachedRepos({ allowStale: true, includeExternal: true });
      ghState.loading = false;
      if (ghState.activeRepo && staleTree) {
        ghState.trees.set(ghState.activeRepo.toLowerCase(), staleTree);
        ghState.error = null;
        ghState.notice = `Showing cached snapshot — ${(err && err.message) || "GitHub unavailable."}`;
      } else if (!ghState.activeRepo && staleRepos && staleRepos.length > 0) {
        ghState.repos = staleRepos;
        ghState.error = null;
        ghState.notice = `Showing cached repository list — ${(err && err.message) || "GitHub unavailable."}`;
      } else {
        ghState.error = (err && err.message) || "Failed to connect to GitHub API.";
      }
    }
    renderGitHubApiView();
  }

  function openGitHubAccountRoot(pushHistory = true) {
    if (ghState.activeRepo !== null && pushHistory) {
      ghState.backStack.push({ activeRepo: ghState.activeRepo, subPath: ghState.subPath });
    }
    ghState.activeRepo = null;
    ghState.subPath = "";
    ghState.page = 1;
    ghState.showAll = false;
    ghState.query = "";
    if (ghSearchEl) ghSearchEl.value = "";
    renderGitHubApiView();
  }

  async function openGitHubRepo(repoName, pushHistory = true) {
    if (!repoName) return;
    if (pushHistory && (ghState.activeRepo !== repoName || ghState.subPath !== "")) {
      ghState.backStack.push({ activeRepo: ghState.activeRepo, subPath: ghState.subPath });
    }
    ghState.activeRepo = repoName;
    ghState.subPath = "";
    ghState.page = 1;
    ghState.showAll = false;
    ghState.query = "";
    if (ghSearchEl) ghSearchEl.value = "";
    if (!ghState.trees.has(repoName.toLowerCase())) {
      await loadGitHubAccountOrRepo(false);
    } else {
      ghState.error = null;
      renderGitHubApiView();
    }
  }

  function navigateGitHubFolder(repoName, nextSubPath, pushHistory = true) {
    const clean = String(nextSubPath || "").replace(/^\/+|\/+$/g, "");
    if (pushHistory && (ghState.activeRepo !== repoName || clean !== ghState.subPath)) {
      ghState.backStack.push({ activeRepo: ghState.activeRepo, subPath: ghState.subPath });
    }
    ghState.activeRepo = repoName;
    ghState.subPath = clean;
    ghState.page = 1;
    ghState.showAll = false;
    renderGitHubApiView();
  }

  ghBackBtn?.addEventListener("click", () => {
    if (ghState.backStack.length === 0) return;
    const prev = ghState.backStack.pop();
    ghState.activeRepo = prev.activeRepo;
    ghState.subPath = prev.subPath;
    ghState.page = 1;
    ghState.showAll = false;
    ghState.error = null;
    renderGitHubApiView();
  });
  ghUpBtn?.addEventListener("click", () => {
    if (!ghState.activeRepo) return;
    if (!ghState.subPath) {
      openGitHubAccountRoot(true);
      return;
    }
    const parent = getParentSubPath(ghState.subPath);
    if (parent !== null) navigateGitHubFolder(ghState.activeRepo, parent, true);
  });
  ghHomeBtn?.addEventListener("click", () => {
    globalScope.lunaSounds?.play?.("click");
    openGitHubAccountRoot(true);
  });
  ghRefreshBtn?.addEventListener("click", () => {
    globalScope.lunaSounds?.play?.("click");
    loadGitHubAccountOrRepo(true);
  });
  ghSearchEl?.addEventListener("input", () => {
    ghState.query = ghSearchEl.value || "";
    ghState.page = 1;
    renderGitHubApiView();
  });
  ghApiRetryBtn?.addEventListener("click", () => loadGitHubAccountOrRepo(true));
  ghTryEmbedBtn?.addEventListener("click", () => attemptGitHubLiveEmbed());
  ghApiModeBtn?.addEventListener("click", () => showGitHubApiMode(`Read-only GitHub REST API browser for @${ACCOUNT_OWNER}.`));

  desk.registerWindow({
    id: "git",
    winEl: document.getElementById("github-window"),
    taskBtn: document.getElementById("task-git"),
    minBtn: document.getElementById("github-minimize"),
    maxBtn: document.getElementById("github-maximize"),
    closeBtn: document.getElementById("github-close"),
    defaultLeft: 135,
    defaultTop: 44,
    onOpen: () => {
      if (!ghState.repos) loadGitHubAccountOrRepo(false);
      attemptGitHubLiveEmbed();
    }
  });

  // =========================================================
  // 2. LINKEDIN DESKTOP APPLICATION (andrewafernando)
  // =========================================================
  const LI_URL = "https://www.linkedin.com/in/andrewafernando/";
  const liEmbedWrap = document.getElementById("li-embed-wrap");
  const liEmbedState = document.getElementById("li-embed-state");
  const liEmbedFrame = document.getElementById("li-embed-frame");
  const liFallback = document.getElementById("li-fallback");
  const liRestrictionNote = document.getElementById("li-restriction-note");
  const liStatusEl = document.getElementById("li-app-status");
  let liProbeTimer = null;

  function showLinkedInFallback(message) {
    if (liProbeTimer) {
      clearTimeout(liProbeTimer);
      liProbeTimer = null;
    }
    liEmbedWrap?.classList.add("hidden");
    liFallback?.classList.remove("hidden");
    if (message && liRestrictionNote) {
      const span = liRestrictionNote.querySelector("span");
      if (span) span.textContent = message;
    }
    if (liStatusEl) liStatusEl.textContent = "LinkedIn Profile Preview · https://www.linkedin.com/in/andrewafernando/";
  }

  function attemptLinkedInEmbed() {
    if (!liEmbedFrame || !liEmbedWrap) return;
    if (liProbeTimer) {
      clearTimeout(liProbeTimer);
      liProbeTimer = null;
    }
    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      showLinkedInFallback("Browser is offline. LinkedIn live embed cannot be loaded; use the profile preview below.");
      return;
    }
    liFallback?.classList.add("hidden");
    liEmbedWrap.classList.remove("hidden");
    if (liEmbedState) {
      liEmbedState.textContent = `Attempting to load ${LI_URL} inside AndrewXP...`;
    }
    if (liStatusEl) liStatusEl.textContent = "Connecting to https://www.linkedin.com/in/andrewafernando/ ...";

    liEmbedFrame.src = LI_URL;
    liProbeTimer = setTimeout(() => {
      liProbeTimer = null;
      let canReadSameOrigin = false;
      try {
        canReadSameOrigin = Boolean(liEmbedFrame.contentWindow?.document?.body?.innerHTML?.trim());
      } catch (_) {
        canReadSameOrigin = false;
      }
      if (!canReadSameOrigin) {
        try { liEmbedFrame.src = "about:blank"; } catch (_) {}
        showLinkedInFallback("LinkedIn restricts third-party iframe embedding and requires direct sign-in on linkedin.com.");
      }
    }, 900);
  }

  document.getElementById("li-app-retry-embed")?.addEventListener("click", attemptLinkedInEmbed);
  document.getElementById("li-card-retry-embed")?.addEventListener("click", attemptLinkedInEmbed);
  document.getElementById("li-app-preview-btn")?.addEventListener("click", () => {
    showLinkedInFallback("Showing LinkedIn profile preview. Click Open Real LinkedIn Profile to view in your browser.");
  });

  desk.registerWindow({
    id: "linkedin",
    winEl: document.getElementById("linkedin-window"),
    taskBtn: document.getElementById("task-linkedin"),
    minBtn: document.getElementById("linkedin-minimize"),
    maxBtn: document.getElementById("linkedin-maximize"),
    closeBtn: document.getElementById("linkedin-close"),
    defaultLeft: 175,
    defaultTop: 62,
    onOpen: attemptLinkedInEmbed
  });

  // =========================================================
  // 3. WINDOWS XP SYSTEM TRAY (WIFI, BT, VOLUME, BATTERY, CLOCK)
  // =========================================================
  const WIFI_KEY = "luna.tray.wifi";
  const BT_KEY = "luna.tray.bt";

  const chevronBtn = document.getElementById("luna-tray-chevron");
  const trayExtraEl = document.getElementById("luna-tray-extra");
  const wifiBtn = document.getElementById("luna-tray-wifi");
  const btBtn = document.getElementById("luna-tray-bt");
  const volBtn = document.getElementById("luna-tray-sound");
  const batBtn = document.getElementById("luna-tray-battery");
  const clockBtn = document.getElementById("luna-tray-clock-btn");

  const popups = {
    wifi: document.getElementById("luna-popup-wifi"),
    bt: document.getElementById("luna-popup-bt"),
    volume: document.getElementById("luna-popup-volume"),
    battery: document.getElementById("luna-popup-battery"),
    clock: document.getElementById("luna-popup-clock")
  };
  const triggerButtons = { wifi: wifiBtn, bt: btBtn, volume: volBtn, battery: batBtn, clock: clockBtn };

  let wifiSimEnabled = true;
  let btSimEnabled = true;
  try {
    if (localStorage.getItem(WIFI_KEY) === "0") wifiSimEnabled = false;
    if (localStorage.getItem(BT_KEY) === "0") btSimEnabled = false;
  } catch (_) {}

  function closeAllTrayPopups() {
    Object.values(popups).forEach(el => el?.classList.add("hidden"));
    Object.values(triggerButtons).forEach(btn => btn?.classList.remove("is-active"));
  }

  function toggleTrayPopup(name) {
    const popupEl = popups[name];
    if (!popupEl) return;
    const willOpen = popupEl.classList.contains("hidden");
    closeAllTrayPopups();
    if (willOpen) {
      popupEl.classList.remove("hidden");
      triggerButtons[name]?.classList.add("is-active");
      if (name === "clock") renderCalendarPopup();
      if (name === "volume") syncVolumePopupControls();
      if (name === "wifi") syncWifiUI();
      if (name === "bt") syncBtUI();
      if (name === "battery") renderBatteryUI();
      globalScope.lunaSounds?.play?.("click");
    }
  }

  Object.entries(triggerButtons).forEach(([name, btn]) => {
    btn?.addEventListener("click", (ev) => {
      ev.stopPropagation();
      toggleTrayPopup(name);
    });
  });

  Object.values(popups).forEach(el => {
    el?.addEventListener("click", (ev) => ev.stopPropagation());
  });

  document.querySelectorAll("[data-close-tray]").forEach(btn => {
    btn.addEventListener("click", () => closeAllTrayPopups());
  });

  document.addEventListener("click", closeAllTrayPopups);
  document.addEventListener("keydown", (ev) => {
    if (ev.key === "Escape") closeAllTrayPopups();
  });

  chevronBtn?.addEventListener("click", (ev) => {
    ev.stopPropagation();
    const isHidden = trayExtraEl?.classList.contains("hidden");
    trayExtraEl?.classList.toggle("hidden", !isHidden);
    chevronBtn.textContent = isHidden ? "›" : "‹";
  });

  // Wi-Fi Network
  const wifiHwEl = document.getElementById("luna-wifi-hw");
  const wifiSimEl = document.getElementById("luna-wifi-sim-state");
  const wifiToggleBtn = document.getElementById("luna-wifi-toggle-btn");

  function syncWifiUI() {
    const online = typeof navigator !== "undefined" ? navigator.onLine !== false : true;
    if (wifiHwEl) wifiHwEl.textContent = online ? "Online (navigator.onLine)" : "Offline";
    if (wifiSimEl) wifiSimEl.textContent = wifiSimEnabled ? "Connected (Simulated)" : "Disconnected";
    if (wifiToggleBtn) wifiToggleBtn.textContent = wifiSimEnabled ? "Disconnect Simulated Wi-Fi" : "Connect Simulated Wi-Fi";
    wifiBtn?.classList.toggle("is-off", !wifiSimEnabled || !online);
  }
  wifiToggleBtn?.addEventListener("click", () => {
    wifiSimEnabled = !wifiSimEnabled;
    try { localStorage.setItem(WIFI_KEY, wifiSimEnabled ? "1" : "0"); } catch (_) {}
    syncWifiUI();
    globalScope.lunaSounds?.play?.("click");
  });
  globalScope.addEventListener("online", syncWifiUI);
  globalScope.addEventListener("offline", syncWifiUI);
  syncWifiUI();

  // Bluetooth
  const btHwEl = document.getElementById("luna-bt-hw");
  const btSimEl = document.getElementById("luna-bt-sim-state");
  const btToggleBtn = document.getElementById("luna-bt-toggle-btn");

  function syncBtUI() {
    const hasWebBt = typeof navigator !== "undefined" && "bluetooth" in navigator;
    if (btHwEl) btHwEl.textContent = hasWebBt ? "Supported (pairing gated)" : "Not exposed by browser";
    if (btSimEl) btSimEl.textContent = btSimEnabled ? "Enabled (Simulated)" : "Disabled";
    if (btToggleBtn) btToggleBtn.textContent = btSimEnabled ? "Disable Simulated Bluetooth" : "Enable Simulated Bluetooth";
    btBtn?.classList.toggle("is-off", !btSimEnabled);
  }
  btToggleBtn?.addEventListener("click", () => {
    btSimEnabled = !btSimEnabled;
    try { localStorage.setItem(BT_KEY, btSimEnabled ? "1" : "0"); } catch (_) {}
    syncBtUI();
    globalScope.lunaSounds?.play?.("click");
  });
  syncBtUI();

  // Volume Slider
  const volSlider = document.getElementById("luna-vol-slider");
  const volValueEl = document.getElementById("luna-vol-value");
  const volMuteChk = document.getElementById("luna-vol-mute");

  function syncVolumePopupControls() {
    const api = globalScope.lunaSounds;
    const on = api ? api.isEnabled() : true;
    const volPct = api && typeof api.getVolume === "function" ? Math.round(api.getVolume() * 100) : 75;
    if (volSlider) volSlider.value = String(volPct);
    if (volValueEl) volValueEl.textContent = on ? `${volPct}%` : `${volPct}% (Muted)`;
    if (volMuteChk) volMuteChk.checked = !on;
  }

  volSlider?.addEventListener("input", () => {
    const pct = Number(volSlider.value);
    const api = globalScope.lunaSounds;
    if (!api) return;
    if (pct > 0 && !api.isEnabled()) api.setEnabled(true);
    api.setVolume(pct / 100);
    syncVolumePopupControls();
  });
  volSlider?.addEventListener("change", () => {
    if (globalScope.lunaSounds?.isEnabled() && globalScope.lunaSounds?.getVolume() > 0) {
      globalScope.lunaSounds.play("click");
    }
  });
  volMuteChk?.addEventListener("change", () => {
    globalScope.lunaSounds?.setEnabled(!volMuteChk.checked);
    syncVolumePopupControls();
    if (!volMuteChk.checked) globalScope.lunaSounds?.play?.("click");
  });
  document.addEventListener("luna:sounds-change", syncVolumePopupControls);
  syncVolumePopupControls();

  // Battery Indicator (Navigator Battery API if supported, clear simulated indicator otherwise)
  const batPctEl = document.getElementById("luna-bat-pct");
  const batSourceEl = document.getElementById("luna-bat-source");
  const batFillPopupEl = document.getElementById("luna-bat-meter-fill");
  const batNoteEl = document.getElementById("luna-bat-note");
  const batTrayFillEl = document.getElementById("luna-tray-bat-fill");

  const batteryState = {
    hardwareSupported: false,
    levelPct: 85,
    charging: true
  };

  function renderBatteryUI() {
    const pct = Math.max(0, Math.min(100, batteryState.levelPct));
    if (batPctEl) {
      batPctEl.textContent = batteryState.hardwareSupported
        ? `${pct}% (${batteryState.charging ? "Charging" : "Discharging"})`
        : `${pct}% (Simulated)`;
    }
    if (batSourceEl) {
      batSourceEl.textContent = batteryState.hardwareSupported
        ? (batteryState.charging ? "AC Adapter" : "Battery")
        : "Simulated Power Profile";
    }
    if (batFillPopupEl) batFillPopupEl.style.width = `${pct}%`;
    if (batTrayFillEl) {
      batTrayFillEl.setAttribute("width", String(Math.max(1.5, (9.8 * pct) / 100)));
      batTrayFillEl.setAttribute("fill", pct <= 20 && !batteryState.charging ? "#f87171" : "#86efac");
    }
    if (batNoteEl) {
      batNoteEl.textContent = batteryState.hardwareSupported
        ? "Live readings provided by your browser's Battery Status API."
        : "Simulated indicator (Battery Status API is not supported by this browser/environment).";
    }
    if (batBtn) {
      batBtn.title = batteryState.hardwareSupported
        ? `Battery: ${pct}% (${batteryState.charging ? "Charging" : "Battery"})`
        : `Battery: ${pct}% (Simulated)`;
    }
  }

  if (typeof navigator !== "undefined" && typeof navigator.getBattery === "function") {
    navigator.getBattery().then(bat => {
      const updateFromHardware = () => {
        batteryState.hardwareSupported = true;
        batteryState.levelPct = Math.round((bat.level ?? 0.85) * 100);
        batteryState.charging = Boolean(bat.charging);
        renderBatteryUI();
      };
      updateFromHardware();
      bat.addEventListener("levelchange", updateFromHardware);
      bat.addEventListener("chargingchange", updateFromHardware);
    }).catch(() => renderBatteryUI());
  } else {
    renderBatteryUI();
  }

  // Interactive XP Clock & Calendar Popup
  const calLiveEl = document.getElementById("luna-cal-clock-live");
  const calFullDateEl = document.getElementById("luna-cal-full-date");
  const calMonthLabelEl = document.getElementById("luna-cal-month-label");
  const calGridEl = document.getElementById("luna-cal-grid");
  let calYear = new Date().getFullYear();
  let calMonth = new Date().getMonth();

  function renderCalendarPopup() {
    const now = new Date();
    if (calLiveEl) calLiveEl.textContent = now.toLocaleTimeString();
    if (calFullDateEl) {
      calFullDateEl.textContent = now.toLocaleDateString(undefined, {
        weekday: "long", year: "numeric", month: "long", day: "numeric"
      });
    }
    if (calMonthLabelEl) {
      calMonthLabelEl.textContent = new Date(calYear, calMonth, 1).toLocaleDateString(undefined, {
        month: "long", year: "numeric"
      });
    }
    if (!calGridEl) return;
    calGridEl.innerHTML = "";
    ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].forEach(d => {
      const el = document.createElement("div");
      el.className = "luna-cal-dow";
      el.textContent = d;
      calGridEl.appendChild(el);
    });
    const firstDow = new Date(calYear, calMonth, 1).getDay();
    const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
    for (let i = 0; i < firstDow; i++) {
      const blank = document.createElement("div");
      blank.className = "luna-cal-day";
      calGridEl.appendChild(blank);
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const cell = document.createElement("div");
      const isToday = calYear === now.getFullYear() && calMonth === now.getMonth() && d === now.getDate();
      cell.className = "luna-cal-day" + (isToday ? " is-today" : "");
      cell.textContent = String(d);
      calGridEl.appendChild(cell);
    }
  }

  document.getElementById("luna-cal-prev")?.addEventListener("click", () => {
    calMonth -= 1;
    if (calMonth < 0) { calMonth = 11; calYear -= 1; }
    renderCalendarPopup();
  });
  document.getElementById("luna-cal-next")?.addEventListener("click", () => {
    calMonth += 1;
    if (calMonth > 11) { calMonth = 0; calYear += 1; }
    renderCalendarPopup();
  });

  setInterval(() => {
    if (!popups.clock?.classList.contains("hidden") && calLiveEl) {
      calLiveEl.textContent = new Date().toLocaleTimeString();
    }
  }, 1000);

  globalScope.lunaApps = Object.freeze({
    openGitHub: () => desk.openWindow("git"),
    openLinkedIn: () => desk.openWindow("linkedin"),
    showGitHubApiMode: () => showGitHubApiMode(`Viewing GitHub account @${ACCOUNT_OWNER} via public GitHub API.`),
    openGitHubRepo,
    openGitHubAccountRoot,
    getGitHubAccountInfo: () => ({ ...(ghState.accountInfo || {}), repoCount: ghState.repos ? ghState.repos.length : 0 }),
    toggleTrayPopup,
    getBatteryState: () => ({ ...batteryState })
  });
})(window);
