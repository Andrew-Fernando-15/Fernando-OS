// =============================
// AF-OS GITHUB VIRTUAL FILESYSTEM DATA LAYER (READ-ONLY)
// Multi-owner read-only GitHub client supporting primary account `Fateless-Shadow`
// and transferred project `Andrew-Fernando-15/Fernando-OS`.
// Zero DOM/UI logic; zero write APIs.
// =============================

(function initAfosGithubFS(globalScope) {
  const OWNER = "Fateless-Shadow";
  const PROFILE_URL = `https://github.com/${OWNER}`;
  const DEFAULT_PROJECT_OWNER = "Andrew-Fernando-15";
  const DEFAULT_PROJECT_REPO = "Fernando-OS";
  const DEFAULT_PROJECT_URL = `https://github.com/${DEFAULT_PROJECT_OWNER}/${DEFAULT_PROJECT_REPO}`;
  const EXTERNAL_REPOS = Object.freeze([
    Object.freeze({ owner: DEFAULT_PROJECT_OWNER, repo: DEFAULT_PROJECT_REPO })
  ]);
  const API_BASE = "https://api.github.com";
  const RAW_BASE = "https://raw.githubusercontent.com";
  const CACHE_PREFIX = "afos.githubfs.v1.";
  const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes session cache

  const memoryCache = {
    repos: null, // { data, fetchedAt } — strictly Fateless-Shadow repos (excluding Fernando-OS)
    externalRepos: new Map(), // `${ownerLower}/${repoLower}` -> { data, fetchedAt }
    trees: new Map(), // `${ownerLower}/${repoLower}` -> { owner, repo, fullName, branch, root, flat, truncated, empty, fetchedAt }
    readmes: new Map() // key -> { owner, repo, fullName, content, path, name, htmlUrl, rawUrl, branch, fetchedAt }
  };

  const inflight = {
    repos: null,
    reposForce: null,
    externalRepos: new Map(),
    trees: new Map(), // `${ownerLower}/${repoLower}:${force}` -> Promise
    readmes: new Map() // `${cacheKey}:${force}` -> Promise
  };

  function resolveKnownExternalOwner(repoName) {
    const target = String(repoName || "").trim().toLowerCase();
    if (!target) return null;
    const match = EXTERNAL_REPOS.find(entry => entry.repo.toLowerCase() === target);
    return match ? match.owner : null;
  }

  function isExcludedOldRepo(owner, repoName) {
    const o = String(owner || "").trim().toLowerCase();
    const r = String(repoName || "").trim().toLowerCase();
    if (!r) return false;
    const expectedOwner = resolveKnownExternalOwner(r);
    if (expectedOwner && o && o !== expectedOwner.toLowerCase()) {
      return true;
    }
    return o === OWNER.toLowerCase() && r === DEFAULT_PROJECT_REPO.toLowerCase();
  }

  function resolveRepoRef(repoMetaOrName, ownerOverride) {
    let rawOwner = ownerOverride ? String(ownerOverride).trim() : "";
    let rawRepo = "";
    let defaultBranch = "main";
    let matchedMeta = null;

    if (repoMetaOrName && typeof repoMetaOrName === "object") {
      rawRepo = String(repoMetaOrName.repo || repoMetaOrName.name || "").trim();
      if (!rawOwner && repoMetaOrName.owner) {
        rawOwner = String(repoMetaOrName.owner).trim();
      }
      if (repoMetaOrName.defaultBranch) {
        defaultBranch = repoMetaOrName.defaultBranch;
      }
      matchedMeta = repoMetaOrName;
    } else {
      const str = String(repoMetaOrName || "").trim();
      const slashIdx = str.indexOf("/");
      if (slashIdx > 0) {
        if (!rawOwner) rawOwner = str.slice(0, slashIdx).trim();
        rawRepo = str.slice(slashIdx + 1).trim();
      } else {
        rawRepo = str;
      }
    }

    const cachedRepos = Array.isArray(memoryCache.repos?.data) ? memoryCache.repos.data : [];
    const repoLower = rawRepo.toLowerCase();
    const cachedMatch = cachedRepos.find(r => {
      if (!r || String(r.name || "").toLowerCase() !== repoLower) return false;
      if (rawOwner) return String(r.owner || "").toLowerCase() === rawOwner.toLowerCase();
      return true;
    }) || (!rawOwner ? cachedRepos.find(r => r && String(r.name || "").toLowerCase() === repoLower) : null);

    if (cachedMatch) {
      if (!rawOwner && cachedMatch.owner) rawOwner = cachedMatch.owner;
      if (defaultBranch === "main" && cachedMatch.defaultBranch) defaultBranch = cachedMatch.defaultBranch;
      if (!matchedMeta || !matchedMeta.owner) matchedMeta = cachedMatch;
    }

    if (!rawOwner || isExcludedOldRepo(rawOwner, rawRepo)) {
      rawOwner = resolveKnownExternalOwner(rawRepo) || OWNER;
    }

    const fullName = rawRepo ? `${rawOwner}/${rawRepo}` : rawOwner;
    return {
      owner: rawOwner,
      repo: rawRepo,
      name: rawRepo,
      fullName,
      defaultBranch,
      meta: matchedMeta
    };
  }

  function resolveRepoOwner(repoMetaOrName, ownerOverride) {
    return resolveRepoRef(repoMetaOrName, ownerOverride).owner;
  }

  function getRepoCacheKey(owner, repoName) {
    return `${String(owner || OWNER).toLowerCase()}/${String(repoName || "").toLowerCase()}`;
  }

  function getHeaders(accept) {
    return {
      Accept: accept || "application/vnd.github+json"
    };
  }

  function readSessionCache(key, { ignoreExpiry = false } = {}) {
    try {
      if (typeof sessionStorage === "undefined") return null;
      const raw = sessionStorage.getItem(CACHE_PREFIX + key);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed.fetchedAt !== "number") return null;
      if (!ignoreExpiry && Date.now() - parsed.fetchedAt > CACHE_TTL_MS) {
        return null;
      }
      return parsed;
    } catch (_) {
      return null;
    }
  }

  function writeSessionCache(key, payload) {
    try {
      if (typeof sessionStorage === "undefined") return;
      sessionStorage.setItem(CACHE_PREFIX + key, JSON.stringify(payload));
    } catch (_) {
      // Ignore quota exceeded cleanly; in-memory cache still works
    }
  }

  function clearSessionCache(prefixFilter) {
    try {
      if (typeof sessionStorage === "undefined") return;
      const keysToRemove = [];
      for (let i = 0; i < sessionStorage.length; i++) {
        const k = sessionStorage.key(i);
        if (k && k.startsWith(CACHE_PREFIX + (prefixFilter || ""))) {
          keysToRemove.push(k);
        }
      }
      keysToRemove.forEach(k => sessionStorage.removeItem(k));
    } catch (_) {}
  }

  function classifyError(res, bodyJson, err) {
    if (err) {
      return {
        code: "network",
        message: "Unable to reach GitHub. Check your internet connection and retry."
      };
    }
    if (!res) {
      return {
        code: "unavailable",
        message: "GitHub data is temporarily unavailable."
      };
    }
    const remaining = res.headers ? res.headers.get("x-ratelimit-remaining") : null;
    const resetUnix = res.headers ? Number(res.headers.get("x-ratelimit-reset") || 0) : 0;
    const resetTime = resetUnix ? new Date(resetUnix * 1000).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "";

    if ((res.status === 403 || res.status === 429) && (remaining === "0" || (bodyJson && /rate limit/i.test(bodyJson.message || "")))) {
      return {
        code: "rate_limit",
        status: res.status,
        resetAt: resetTime,
        message: resetTime
          ? `GitHub API rate limit reached. Try refreshing after ${resetTime}.`
          : "GitHub API rate limit reached. Please wait a bit and refresh."
      };
    }
    if (res.status === 409) {
      return {
        code: "empty_repo",
        status: 409,
        message: "This repository is currently empty on GitHub."
      };
    }
    if (res.status === 404) {
      return {
        code: "not_found",
        status: 404,
        message: "Requested GitHub repository or file was not found."
      };
    }
    return {
      code: "api_error",
      status: res.status,
      message: (bodyJson && bodyJson.message) ? `GitHub returned: ${bodyJson.message}` : `GitHub request failed (HTTP ${res.status}).`
    };
  }

  async function fetchJson(url, bypassCache) {
    let res;
    try {
      res = await fetch(url, {
        method: "GET",
        headers: getHeaders(),
        cache: bypassCache ? "no-store" : "default"
      });
    } catch (err) {
      const error = classifyError(null, null, err);
      throw error;
    }

    let json = null;
    try {
      json = await res.json();
    } catch (_) {
      if (res.ok) {
        throw { code: "malformed", status: res.status, message: "GitHub returned a malformed JSON response." };
      }
    }

    if (!res.ok) {
      throw classifyError(res, json, null);
    }

    if (json === null || typeof json !== "object") {
      throw { code: "malformed", status: res.status, message: "Unexpected GitHub response format." };
    }

    return { res, json };
  }

  function encodeGitHubPath(pathStr) {
    return String(pathStr || "")
      .split("/")
      .filter(Boolean)
      .map(seg => encodeURIComponent(seg))
      .join("/");
  }

  function buildGitHubWebUrl(repoRef, branch, type, relPath, ownerOverride) {
    const { owner, repo } = resolveRepoRef(repoRef, ownerOverride);
    const base = `https://github.com/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`;
    if (!relPath) return base;
    const ref = encodeURIComponent(branch || "main");
    const cleanRel = encodeGitHubPath(relPath);
    if (type === "folder") return `${base}/tree/${ref}/${cleanRel}`;
    return `${base}/blob/${ref}/${cleanRel}`;
  }

  function detectFileType(fileName) {
    const lower = String(fileName || "").toLowerCase();
    if (lower === "readme.md") return "Markdown";
    const idx = lower.lastIndexOf(".");
    if (idx === -1) return "File";
    const ext = lower.slice(idx + 1);
    const map = {
      md: "Markdown",
      markdown: "Markdown",
      html: "HTML",
      htm: "HTML",
      js: "JavaScript",
      mjs: "JavaScript",
      cjs: "JavaScript",
      ts: "TypeScript",
      tsx: "TypeScript",
      jsx: "JavaScript",
      css: "CSS",
      scss: "SCSS",
      json: "JSON",
      yml: "YAML",
      yaml: "YAML",
      xml: "XML",
      svg: "SVG Image",
      png: "PNG Image",
      jpg: "JPEG Image",
      jpeg: "JPEG Image",
      gif: "GIF Image",
      webp: "WebP Image",
      jfif: "JPEG Image",
      ico: "Icon",
      txt: "Text Document",
      py: "Python",
      java: "Java",
      c: "C Source",
      cpp: "C++ Source",
      sh: "Shell Script",
      ps1: "PowerShell",
      bat: "Batch File",
      ttf: "Font",
      woff: "Web Font",
      woff2: "Web Font"
    };
    return map[ext] || `${ext.toUpperCase()} File`;
  }

  function isReadmeName(fileName) {
    return /^readme\.md$/i.test(String(fileName || "").trim());
  }

  function isImageName(fileName) {
    return /\.(png|jpe?g|webp|gif|svg|jfif)$/i.test(String(fileName || "").trim());
  }

  function buildTreeFromEntries(repoMeta, branch, rawEntries, truncated) {
    const resolved = resolveRepoRef(repoMeta);
    const repoOwner = resolved.owner;
    const repoName = resolved.repo;
    const fullName = `${repoOwner}/${repoName}`;
    const root = {
      kind: "folder",
      owner: repoOwner,
      name: repoName,
      path: "",
      repo: repoName,
      fullName,
      branch,
      githubUrl: buildGitHubWebUrl(repoName, branch, "folder", "", repoOwner),
      children: []
    };

    const folderMap = new Map();
    folderMap.set("", root);
    const flat = [];

    // Ensure parent folders exist before attaching children even if tree listing omits empty intermediates
    function ensureFolder(folderPath) {
      if (folderMap.has(folderPath)) return folderMap.get(folderPath);
      const parts = folderPath.split("/").filter(Boolean);
      const name = parts[parts.length - 1];
      const parentPath = parts.slice(0, -1).join("/");
      const parentNode = ensureFolder(parentPath);
      const node = {
        kind: "folder",
        owner: repoOwner,
        name,
        path: folderPath,
        repo: repoName,
        fullName,
        branch,
        typeLabel: "Folder",
        githubUrl: buildGitHubWebUrl(repoName, branch, "folder", folderPath, repoOwner),
        children: []
      };
      parentNode.children.push(node);
      folderMap.set(folderPath, node);
      flat.push(node);
      return node;
    }

    rawEntries.forEach(entry => {
      if (!entry || !entry.path || (entry.type !== "tree" && entry.type !== "blob")) return;
      if (entry.type === "tree") {
        ensureFolder(entry.path);
      }
    });

    rawEntries.forEach(entry => {
      if (!entry || entry.type !== "blob" || !entry.path) return;
      const parts = entry.path.split("/").filter(Boolean);
      const name = parts[parts.length - 1];
      const parentPath = parts.slice(0, -1).join("/");
      const parentNode = ensureFolder(parentPath);
      const node = {
        kind: "file",
        owner: repoOwner,
        name,
        path: entry.path,
        repo: repoName,
        fullName,
        branch,
        size: typeof entry.size === "number" ? entry.size : null,
        typeLabel: detectFileType(name),
        isReadme: isReadmeName(name),
        isImage: isImageName(name),
        githubUrl: buildGitHubWebUrl(repoName, branch, "file", entry.path, repoOwner),
        downloadUrl: `${RAW_BASE}/${encodeURIComponent(repoOwner)}/${encodeURIComponent(repoName)}/${encodeURIComponent(branch)}/${encodeGitHubPath(entry.path)}`
      };
      parentNode.children.push(node);
      flat.push(node);
    });

    return {
      owner: repoOwner,
      repo: repoName,
      fullName,
      branch,
      root,
      folderMap,
      flat,
      truncated: Boolean(truncated),
      empty: flat.length === 0
    };
  }

  function decodeBase64Utf8(b64) {
    const clean = String(b64 || "").replace(/\s+/g, "");
    const binary = atob(clean);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    if (typeof TextDecoder !== "undefined") {
      return new TextDecoder("utf-8").decode(bytes);
    }
    return decodeURIComponent(escape(binary));
  }

  function normalizeRepoRecord(r, fallbackOwner) {
    const resolvedOwner = (r && r.owner && r.owner.login) || fallbackOwner || OWNER;
    const repoName = r.name;
    return {
      kind: "repo",
      owner: resolvedOwner,
      name: repoName,
      repo: repoName,
      fullName: r.full_name || `${resolvedOwner}/${repoName}`,
      path: "",
      defaultBranch: r.default_branch || "main",
      description: r.description || "",
      language: r.language || "",
      stars: Number(r.stargazers_count || 0),
      updatedAt: r.updated_at || "",
      archived: Boolean(r.archived),
      fork: Boolean(r.fork),
      typeLabel: "GitHub Repository",
      githubUrl: r.html_url || `https://github.com/${encodeURIComponent(resolvedOwner)}/${encodeURIComponent(repoName)}`
    };
  }

  function hasValidAccountReposCache(list) {
    if (!Array.isArray(list) || list.length === 0) return false;
    return list.every(item =>
      item
      && typeof item.owner === "string"
      && item.owner.toLowerCase() === OWNER.toLowerCase()
      && typeof item.name === "string"
      && item.name.length > 0
      && !isExcludedOldRepo(item.owner, item.name)
    );
  }

  function getCachedExternalRepos({ allowStale = true } = {}) {
    const results = [];
    EXTERNAL_REPOS.forEach(ext => {
      const key = getRepoCacheKey(ext.owner, ext.repo);
      let rec = memoryCache.externalRepos.get(key);
      if (!rec) {
        const cached = readSessionCache(`ext.${key}`, { ignoreExpiry: allowStale });
        if (cached && cached.data && String(cached.data.owner || "").toLowerCase() === ext.owner.toLowerCase()) {
          rec = cached;
          memoryCache.externalRepos.set(key, rec);
        }
      }
      if (rec && rec.data && (allowStale || Date.now() - (rec.fetchedAt || 0) <= CACHE_TTL_MS)) {
        results.push(rec.data);
      }
    });
    return results;
  }

  function getCachedRepos({ allowStale = true, includeExternal = false } = {}) {
    let accountRepos = null;
    if (memoryCache.repos && hasValidAccountReposCache(memoryCache.repos.data)) {
      if (allowStale || Date.now() - (memoryCache.repos.fetchedAt || 0) <= CACHE_TTL_MS) {
        accountRepos = memoryCache.repos.data;
      }
    }
    if (!accountRepos) {
      const cached = readSessionCache("repos", { ignoreExpiry: allowStale });
      if (cached && hasValidAccountReposCache(cached.data)) {
        memoryCache.repos = cached;
        accountRepos = cached.data;
      }
    }
    if (!accountRepos) return null;
    if (!includeExternal) return accountRepos;
    const extRepos = getCachedExternalRepos({ allowStale });
    return extRepos.length ? [...extRepos, ...accountRepos] : accountRepos;
  }

  function getCachedTree(repoMetaOrName, { allowStale = true, owner: ownerOverride } = {}) {
    const resolved = resolveRepoRef(repoMetaOrName, ownerOverride);
    if (!resolved.repo || isExcludedOldRepo(resolved.owner, resolved.repo)) return null;
    const repoMeta = resolved.meta || {
      owner: resolved.owner,
      name: resolved.repo,
      repo: resolved.repo,
      defaultBranch: resolved.defaultBranch || "main"
    };
    const key = getRepoCacheKey(resolved.owner, resolved.repo);

    if (memoryCache.trees.has(key)) {
      const memTree = memoryCache.trees.get(key);
      if (allowStale || !memTree.fetchedAt || Date.now() - memTree.fetchedAt <= CACHE_TTL_MS) {
        return memTree;
      }
    }
    const cached = readSessionCache(`tree.${key}`, { ignoreExpiry: allowStale });
    if (cached && Array.isArray(cached.entries)) {
      if (cached.owner && String(cached.owner).toLowerCase() !== resolved.owner.toLowerCase()) {
        return null;
      }
      const built = buildTreeFromEntries(repoMeta, cached.branch || repoMeta.defaultBranch || "main", cached.entries, cached.truncated);
      built.fetchedAt = cached.fetchedAt || 0;
      memoryCache.trees.set(key, built);
      return built;
    }
    return null;
  }

  async function fetchExternalRepoRecord(ext, forceRefresh = false) {
    const key = getRepoCacheKey(ext.owner, ext.repo);
    if (!forceRefresh) {
      const mem = memoryCache.externalRepos.get(key);
      if (mem && mem.data && Date.now() - (mem.fetchedAt || 0) <= CACHE_TTL_MS) {
        return mem.data;
      }
      const cached = readSessionCache(`ext.${key}`, { ignoreExpiry: false });
      if (cached && cached.data && String(cached.data.owner || "").toLowerCase() === ext.owner.toLowerCase()) {
        memoryCache.externalRepos.set(key, cached);
        return cached.data;
      }
    }
    const inflightKey = `${key}:${forceRefresh ? "1" : "0"}`;
    if (inflight.externalRepos.has(inflightKey)) {
      return inflight.externalRepos.get(inflightKey);
    }
    const p = (async () => {
      const { json } = await fetchJson(`${API_BASE}/repos/${encodeURIComponent(ext.owner)}/${encodeURIComponent(ext.repo)}`, forceRefresh);
      if (!json || json.private || typeof json.name !== "string") {
        throw { code: "not_found", message: `Repository ${ext.owner}/${ext.repo} is unavailable.` };
      }
      const rec = normalizeRepoRecord(json, ext.owner);
      const record = { data: rec, fetchedAt: Date.now() };
      memoryCache.externalRepos.set(key, record);
      writeSessionCache(`ext.${key}`, record);
      return rec;
    })();
    inflight.externalRepos.set(inflightKey, p);
    try {
      return await p;
    } finally {
      if (inflight.externalRepos.get(inflightKey) === p) {
        inflight.externalRepos.delete(inflightKey);
      }
    }
  }

  async function fetchOfficialProjectRepo(forceRefresh = false) {
    return fetchExternalRepoRecord({ owner: DEFAULT_PROJECT_OWNER, repo: DEFAULT_PROJECT_REPO }, forceRefresh);
  }

  async function fetchAccountPublicRepos(forceRefresh = false) {
    if (!forceRefresh) {
      const fresh = getCachedRepos({ allowStale: false, includeExternal: false });
      if (fresh) return fresh;
      if (inflight.repos) return inflight.repos;
    } else if (inflight.reposForce) {
      return inflight.reposForce;
    }

    const requestPromise = (async () => {
      const ownerUrl = `${API_BASE}/users/${encodeURIComponent(OWNER)}/repos?per_page=100&sort=updated`;
      const { json } = await fetchJson(ownerUrl, forceRefresh);
      if (!Array.isArray(json)) {
        throw { code: "malformed", message: "GitHub repositories payload was not a list." };
      }

      const accountRepos = [];
      const seen = new Set();
      json
        .filter(r => r && !r.private && typeof r.name === "string")
        .forEach(r => {
          const rec = normalizeRepoRecord(r, OWNER);
          // Explicitly exclude Fateless-Shadow/Fernando-OS and any non-Fateless-Shadow redirect
          if (isExcludedOldRepo(rec.owner, rec.name)) return;
          if (String(rec.owner || "").toLowerCase() !== OWNER.toLowerCase()) return;
          const k = getRepoCacheKey(rec.owner, rec.name);
          if (seen.has(k)) return;
          seen.add(k);
          accountRepos.push(rec);
        });

      const record = { data: accountRepos, fetchedAt: Date.now() };
      memoryCache.repos = record;
      writeSessionCache("repos", record);
      return accountRepos;
    })();

    if (forceRefresh) {
      inflight.reposForce = requestPromise;
    } else {
      inflight.repos = requestPromise;
    }
    try {
      return await requestPromise;
    } finally {
      if (forceRefresh) {
        if (inflight.reposForce === requestPromise) inflight.reposForce = null;
      } else if (inflight.repos === requestPromise) {
        inflight.repos = null;
      }
    }
  }

  async function fetchPublicRepos(forceRefresh = false, opts = {}) {
    const includeExternal = Boolean(opts && opts.includeExternal);
    if (!includeExternal) {
      return fetchAccountPublicRepos(forceRefresh);
    }

    const settled = await Promise.allSettled([
      fetchAccountPublicRepos(forceRefresh),
      ...EXTERNAL_REPOS.map(ext => fetchExternalRepoRecord(ext, forceRefresh))
    ]);

    const accountRes = settled[0];
    const extResults = settled.slice(1);
    const merged = [];
    const seen = new Set();
    const addRepo = (rec) => {
      if (!rec || !rec.name || isExcludedOldRepo(rec.owner, rec.name)) return;
      const k = getRepoCacheKey(rec.owner, rec.name);
      if (seen.has(k)) return;
      seen.add(k);
      merged.push(rec);
    };

    extResults.forEach(item => {
      if (item.status === "fulfilled" && item.value) {
        addRepo(item.value);
      }
    });
    if (accountRes.status === "fulfilled" && Array.isArray(accountRes.value)) {
      accountRes.value.forEach(addRepo);
    }

    if (merged.length === 0) {
      if (accountRes.status === "rejected") throw accountRes.reason;
      const firstExtErr = extResults.find(item => item.status === "rejected");
      if (firstExtErr) throw firstExtErr.reason;
    }
    return merged;
  }

  async function fetchRepoTree(repoMetaOrName, forceRefresh = false, ownerOverride) {
    const resolved = resolveRepoRef(repoMetaOrName, ownerOverride);
    const repoOwner = resolved.owner;
    const repoName = resolved.repo;
    const branch = resolved.defaultBranch || "main";
    const repoMeta = resolved.meta || {
      owner: repoOwner,
      name: repoName,
      repo: repoName,
      defaultBranch: branch
    };
    const key = getRepoCacheKey(repoOwner, repoName);

    if (!forceRefresh) {
      const freshTree = getCachedTree(repoMeta, { allowStale: false, owner: repoOwner });
      if (freshTree) return freshTree;
    }

    const inflightKey = `${key}:${forceRefresh ? "1" : "0"}`;
    if (inflight.trees.has(inflightKey)) {
      return inflight.trees.get(inflightKey);
    }

    const requestPromise = (async () => {
      const treeUrl = `${API_BASE}/repos/${encodeURIComponent(repoOwner)}/${encodeURIComponent(repoName)}/git/trees/${encodeURIComponent(branch)}?recursive=1`;
      try {
        const { json } = await fetchJson(treeUrl, forceRefresh);
        if (!json || !Array.isArray(json.tree)) {
          throw { code: "malformed", message: `Malformed tree returned for ${repoOwner}/${repoName}.` };
        }
        const entries = json.tree.map(it => ({
          path: it.path,
          type: it.type,
          size: it.size
        }));
        const nowTs = Date.now();
        const built = buildTreeFromEntries(repoMeta, branch, entries, Boolean(json.truncated));
        built.fetchedAt = nowTs;
        memoryCache.trees.set(key, built);
        writeSessionCache(`tree.${key}`, {
          owner: repoOwner,
          branch,
          entries,
          truncated: Boolean(json.truncated),
          fetchedAt: nowTs
        });
        return built;
      } catch (err) {
        if (err && err.code === "empty_repo") {
          const nowTs = Date.now();
          const built = buildTreeFromEntries(repoMeta, branch, [], false);
          built.empty = true;
          built.fetchedAt = nowTs;
          memoryCache.trees.set(key, built);
          writeSessionCache(`tree.${key}`, { owner: repoOwner, branch, entries: [], truncated: false, fetchedAt: nowTs });
          return built;
        }
        throw err;
      }
    })();

    inflight.trees.set(inflightKey, requestPromise);
    try {
      return await requestPromise;
    } finally {
      if (inflight.trees.get(inflightKey) === requestPromise) {
        inflight.trees.delete(inflightKey);
      }
    }
  }

  async function fetchReadme(repoOrOpts, branch, filePath, forceRefresh = false, ownerOverride) {
    let repoInput = repoOrOpts;
    let reqBranch = branch;
    let reqPath = filePath;
    let reqForce = forceRefresh;
    let reqOwner = ownerOverride;

    if (repoOrOpts && typeof repoOrOpts === "object" && !Array.isArray(repoOrOpts)) {
      repoInput = repoOrOpts.repo || repoOrOpts.name || "";
      reqBranch = repoOrOpts.branch ?? branch;
      reqPath = repoOrOpts.path ?? filePath;
      reqForce = Boolean(repoOrOpts.forceRefresh ?? forceRefresh);
      reqOwner = repoOrOpts.owner ?? ownerOverride;
    }

    const resolved = resolveRepoRef(repoInput, reqOwner);
    const repoOwner = resolved.owner;
    const repoName = resolved.repo;
    const cleanBranch = reqBranch || resolved.defaultBranch || "main";
    const cleanPath = reqPath || "README.md";
    const repoKey = getRepoCacheKey(repoOwner, repoName);
    const cacheKey = `${repoKey}/${cleanBranch}/${cleanPath}`;

    if (!reqForce && memoryCache.readmes.has(cacheKey)) {
      const memReadme = memoryCache.readmes.get(cacheKey);
      if (!memReadme.fetchedAt || Date.now() - memReadme.fetchedAt <= CACHE_TTL_MS) {
        return memReadme;
      }
    }
    if (!reqForce) {
      const cached = readSessionCache(`readme.${cacheKey}`, { ignoreExpiry: false });
      if (cached && typeof cached.content === "string") {
        memoryCache.readmes.set(cacheKey, cached);
        return cached;
      }
    }

    const inflightKey = `${cacheKey}:${reqForce ? "1" : "0"}`;
    if (inflight.readmes.has(inflightKey)) {
      return inflight.readmes.get(inflightKey);
    }

    const requestPromise = (async () => {
      const encodedPath = encodeGitHubPath(cleanPath);
      const apiUrl = `${API_BASE}/repos/${encodeURIComponent(repoOwner)}/${encodeURIComponent(repoName)}/contents/${encodedPath}?ref=${encodeURIComponent(cleanBranch)}`;

      let content = "";
      let htmlUrl = buildGitHubWebUrl(repoName, cleanBranch, "file", cleanPath, repoOwner);
      let rawUrl = `${RAW_BASE}/${encodeURIComponent(repoOwner)}/${encodeURIComponent(repoName)}/${encodeURIComponent(cleanBranch)}/${encodedPath}`;

      try {
        const { json } = await fetchJson(apiUrl, reqForce);
        if (json && typeof json.content === "string" && json.encoding === "base64") {
          content = decodeBase64Utf8(json.content);
        } else if (json && json.download_url) {
          const rawRes = await fetch(json.download_url, { cache: reqForce ? "no-store" : "default" });
          if (!rawRes.ok) throw classifyError(rawRes, null, null);
          content = await rawRes.text();
        }
        if (json && json.html_url) htmlUrl = json.html_url;
        if (json && json.download_url) rawUrl = json.download_url;
      } catch (apiErr) {
        // Fallback once to raw.githubusercontent if rate limited or API blocked CORS
        if (apiErr && (apiErr.code === "rate_limit" || apiErr.code === "network")) {
          try {
            const rawRes = await fetch(rawUrl, { cache: reqForce ? "no-store" : "default" });
            if (rawRes.ok) {
              content = await rawRes.text();
            } else {
              throw apiErr;
            }
          } catch (_) {
            throw apiErr;
          }
        } else {
          throw apiErr;
        }
      }

      const pathParts = cleanPath.split("/").filter(Boolean);
      const dirParts = pathParts.slice(0, -1);
      const dirRel = dirParts.length ? `${dirParts.join("/")}/` : "";
      const result = {
        owner: repoOwner,
        repo: repoName,
        fullName: `${repoOwner}/${repoName}`,
        branch: cleanBranch,
        path: cleanPath,
        name: pathParts[pathParts.length - 1] || "README.md",
        content,
        htmlUrl,
        rawUrl,
        baseRawDir: `${RAW_BASE}/${encodeURIComponent(repoOwner)}/${encodeURIComponent(repoName)}/${encodeURIComponent(cleanBranch)}/${encodeGitHubPath(dirRel)}${dirRel ? "/" : ""}`,
        baseBlobDir: `https://github.com/${encodeURIComponent(repoOwner)}/${encodeURIComponent(repoName)}/blob/${encodeURIComponent(cleanBranch)}/${encodeGitHubPath(dirRel)}${dirRel ? "/" : ""}`,
        fetchedAt: Date.now()
      };

      memoryCache.readmes.set(cacheKey, result);
      writeSessionCache(`readme.${cacheKey}`, result);
      return result;
    })();

    inflight.readmes.set(inflightKey, requestPromise);
    try {
      return await requestPromise;
    } finally {
      if (inflight.readmes.get(inflightKey) === requestPromise) {
        inflight.readmes.delete(inflightKey);
      }
    }
  }

  function listCachedEntries() {
    const all = [];
    memoryCache.trees.forEach(tree => {
      if (tree && Array.isArray(tree.flat)) {
        tree.flat.forEach(item => all.push(item));
      }
    });
    return all;
  }

  function invalidateCache(repoName, ownerOverride) {
    if (!repoName) {
      memoryCache.repos = null;
      memoryCache.externalRepos.clear();
      memoryCache.trees.clear();
      memoryCache.readmes.clear();
      clearSessionCache("");
      return;
    }
    const resolved = resolveRepoRef(repoName, ownerOverride);
    const key = getRepoCacheKey(resolved.owner, resolved.repo);
    memoryCache.externalRepos.delete(key);
    memoryCache.trees.delete(key);
    Array.from(memoryCache.readmes.keys()).forEach(k => {
      if (k.startsWith(key + "/")) memoryCache.readmes.delete(k);
    });
    clearSessionCache(`ext.${key}`);
    clearSessionCache(`tree.${key}`);
    clearSessionCache(`readme.${key}/`);
  }

  globalScope.afosGithubFS = Object.freeze({
    OWNER,
    PROFILE_URL,
    DEFAULT_PROJECT_OWNER,
    DEFAULT_PROJECT_REPO,
    DEFAULT_PROJECT_URL,
    DEFAULT_BRANCH: "main",
    resolveRepoRef,
    resolveRepoOwner,
    detectFileType,
    isReadmeName,
    isImageName,
    buildGitHubWebUrl,
    fetchPublicRepos,
    fetchOfficialProjectRepo,
    fetchRepoTree,
    fetchReadme,
    getCachedRepos,
    getCachedTree,
    listCachedEntries,
    invalidateCache
  });
})(window);
