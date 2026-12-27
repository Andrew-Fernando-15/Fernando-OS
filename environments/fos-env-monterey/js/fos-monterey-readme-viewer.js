// =============================
// AF-OS READ-ONLY GITHUB README MARKDOWN VIEWER (MONTEREY UI WRAPPER)
// Renders actual GitHub README.md files via shared core/fos-core-markdown.js.
// =============================

(function initAfosReadmeViewer(globalScope) {
  "use strict";

  const mdEngine = globalScope.fosCoreMarkdown;

  function renderMarkdownToDom(markdown, ctx) {
    if (mdEngine && typeof mdEngine.renderMarkdownToDom === "function") {
      return mdEngine.renderMarkdownToDom(markdown, ctx, {
        rootTag: "article",
        rootClass: "afos-markdown-body",
        tableWrapClass: "afos-md-table-wrap"
      });
    }
    const pre = document.createElement("pre");
    pre.textContent = String(markdown || "");
    return pre;
  }

  function sanitizeInlineHtml(htmlSnippet, ctx) {
    if (mdEngine && typeof mdEngine.sanitizeInlineHtml === "function") {
      return mdEngine.sanitizeInlineHtml(htmlSnippet, ctx);
    }
    return document.createTextNode(htmlSnippet);
  }

  // DOM Binding for #readme-viewer-window
  const titleEl = document.getElementById("readme-window-title");
  const pathBadgeEl = document.getElementById("readme-path-badge");
  const githubLinkEl = document.getElementById("readme-github-link");
  const refreshBtn = document.getElementById("readme-refresh-btn");
  const loadingEl = document.getElementById("readme-loading");
  const errorEl = document.getElementById("readme-error");
  const errorMsgEl = document.getElementById("readme-error-msg");
  const retryBtn = document.getElementById("readme-retry-btn");
  const contentEl = document.getElementById("readme-rendered-content");

  let activeRequest = null; // { repo, branch, path, token }
  let requestSeq = 0;

  async function openReadme({ owner, repo, branch = "main", path = "README.md", forceRefresh = false } = {}) {
    if (!repo || !globalScope.afosGithubFS) return;

    if (typeof globalScope.launchApp === "function") {
      globalScope.launchApp("readme-viewer");
    }

    const resolvedOwner = owner || (typeof globalScope.afosGithubFS.resolveRepoOwner === "function"
      ? globalScope.afosGithubFS.resolveRepoOwner(repo)
      : globalScope.afosGithubFS.OWNER);

    const token = ++requestSeq;
    activeRequest = { owner: resolvedOwner, repo, branch, path };

    if (titleEl) titleEl.textContent = `${path.split("/").pop() || "README.md"} — ${repo}`;
    if (pathBadgeEl) pathBadgeEl.textContent = `${resolvedOwner}/${repo}/${path}`;
    if (githubLinkEl) {
      githubLinkEl.href = globalScope.afosGithubFS.buildGitHubWebUrl(repo, branch, "file", path, resolvedOwner);
    }

    if (loadingEl) loadingEl.classList.remove("hidden");
    if (errorEl) errorEl.classList.add("hidden");
    if (contentEl) contentEl.innerHTML = "";

    try {
      const readme = await globalScope.afosGithubFS.fetchReadme(repo, branch, path, forceRefresh, resolvedOwner);
      if (token !== requestSeq) return;

      if (githubLinkEl && readme.htmlUrl) {
        githubLinkEl.href = readme.htmlUrl;
      }
      if (loadingEl) loadingEl.classList.add("hidden");

      if (!readme.content || !readme.content.trim()) {
        if (contentEl) {
          const empty = document.createElement("p");
          empty.className = "readme-empty-note";
          empty.textContent = "This README file is empty.";
          contentEl.appendChild(empty);
        }
        return;
      }

      const rendered = renderMarkdownToDom(readme.content, {
        baseRawDir: readme.baseRawDir,
        baseBlobDir: readme.baseBlobDir
      });
      if (contentEl) {
        contentEl.innerHTML = "";
        contentEl.appendChild(rendered);
        contentEl.scrollTop = 0;
      }
    } catch (err) {
      if (token !== requestSeq) return;
      if (loadingEl) loadingEl.classList.add("hidden");
      if (errorEl && errorMsgEl) {
        errorMsgEl.textContent = (err && err.message) ? err.message : "Failed to load README.md from GitHub.";
        errorEl.classList.remove("hidden");
      }
      if (globalScope.afosErrorSystem) {
        globalScope.afosErrorSystem.report("README Viewer", (err && err.message) || "Failed to fetch README", `${repo}/${path}`);
      }
    }
  }

  refreshBtn?.addEventListener("click", () => {
    if (activeRequest) {
      openReadme({ ...activeRequest, forceRefresh: true });
    }
  });

  retryBtn?.addEventListener("click", () => {
    if (activeRequest) {
      openReadme({ ...activeRequest, forceRefresh: true });
    }
  });

  globalScope.afosReadmeViewer = Object.freeze({
    openReadme,
    renderMarkdownToDom,
    sanitizeInlineHtml
  });
})(window);
