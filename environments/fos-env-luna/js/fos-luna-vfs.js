// =============================
// LUNA (WINDOWS XP) — PERSISTENT VIRTUAL FILESYSTEM (INDEXEDDB)
// Simulates Local Disk (C:), My Documents, C:\Projects, and the Recycle Bin
// completely inside browser storage (IndexedDB primary + localStorage mirror).
// Never touches host filesystem; never modifies Monterey state.
// =============================

(function initLunaVFS(globalScope) {
  const DB_NAME = "luna-xp-vfs";
  const DB_VERSION = 1;
  const STORE_NAME = "state";
  const STATE_KEY = "filesystem";
  const MIRROR_KEY = "luna.vfs.fallback.v1";
  const SCHEMA_VERSION = 1;

  function buildSeedItems() {
    return [
      // C:\ root entries
      {
        id: "c-docs",
        name: "My Documents",
        kind: "folder",
        parentPath: "C:\\",
        targetPath: "My Documents",
        typeLabel: "System Folder",
        size: 0,
        protected: true,
        iconSrc: "assets/icons/xp/folder-document.png"
      },
      {
        id: "c-proj",
        name: "Projects",
        kind: "folder",
        parentPath: "C:\\",
        targetPath: "C:\\Projects",
        typeLabel: "File Folder",
        size: 0,
        protected: false,
        iconSrc: "assets/icons/xp/folder-program.png"
      },
      {
        id: "c-archive",
        name: "Sample Notes",
        kind: "folder",
        parentPath: "C:\\",
        targetPath: "C:\\Sample Notes",
        typeLabel: "File Folder",
        size: 0,
        protected: false,
        iconSrc: "assets/icons/xp/closed-folder.png"
      },
      {
        id: "c-win",
        name: "WINDOWS",
        kind: "folder",
        parentPath: "C:\\",
        targetPath: "C:\\WINDOWS",
        typeLabel: "System Folder",
        size: 0,
        protected: true,
        iconSrc: "assets/icons/xp/closed-folder.png"
      },
      {
        id: "c-readme-xp",
        name: "readme-xp.txt",
        kind: "file",
        parentPath: "C:\\",
        typeLabel: "Text Document",
        size: 1480,
        protected: false,
        iconSrc: "assets/icons/xp/default-document.png",
        content: "Welcome to AndrewXP (Luna) Virtual Local Disk (C:).\n\nFiles in C:\\, Sample Notes, and My Documents are managed by Luna's IndexedDB Virtual Filesystem.\nDeleting any user file or folder moves it cleanly into the Recycle Bin, where you can inspect, restore, or permanently delete it."
      },
      {
        id: "c-changelog",
        name: "system-notes.txt",
        kind: "file",
        parentPath: "C:\\",
        typeLabel: "Text Document",
        size: 2140,
        protected: false,
        iconSrc: "assets/icons/xp/default-document.png",
        content: "AndrewXP Service Pack Notes\n---------------------------\n- Classic Luna Blue desktop shell\n- Virtual C:\\ storage backed by IndexedDB\n- Live GitHub-backed Local Disk (D:)\n- Interactive GitHub and LinkedIn apps\n"
      },

      // My Documents entries
      {
        id: "doc-welcome",
        name: "welcome-notes.txt",
        kind: "file",
        parentPath: "My Documents",
        typeLabel: "Text Document",
        size: 960,
        protected: false,
        iconSrc: "assets/icons/xp/default-document.png",
        content: "Personal Notes — Andrew Fernando\n\nHi! Thanks for visiting AndrewXP. Try deleting or restoring this note or Sample Folder inside Explorer to test the virtual Recycle Bin."
      },
      {
        id: "doc-roadmap",
        name: "roadmap.md",
        kind: "file",
        parentPath: "My Documents",
        typeLabel: "Markdown Document",
        size: 1240,
        protected: false,
        iconSrc: "assets/icons/xp/internet-document.png",
        content: "# AndrewXP Goals\n\n- Build a memorable retro Windows XP desktop\n- Connect live repositories via Local Disk (D:)\n- Provide working system tray utilities and file lifecycle\n"
      },
      {
        id: "doc-sample-folder",
        name: "Sample Folder",
        kind: "folder",
        parentPath: "My Documents",
        targetPath: "My Documents\\Sample Folder",
        typeLabel: "File Folder",
        size: 0,
        protected: false,
        iconSrc: "assets/icons/xp/closed-folder.png"
      },
      {
        id: "doc-about",
        name: "About AndrewXP",
        kind: "shortcut",
        parentPath: "My Documents",
        typeLabel: "Application Shortcut",
        size: 512,
        protected: false,
        iconSrc: "../../assets/icons/fos-shared-avatar-icebear.png",
        appId: "about"
      },
      {
        id: "doc-blog",
        name: "AndrewXP Blog",
        kind: "shortcut",
        parentPath: "My Documents",
        typeLabel: "Application Shortcut",
        size: 512,
        protected: false,
        iconSrc: "assets/icons/blog.png",
        appId: "blog"
      },
      {
        id: "doc-contact",
        name: "Contact Address Book",
        kind: "shortcut",
        parentPath: "My Documents",
        typeLabel: "Application Shortcut",
        size: 512,
        protected: false,
        iconSrc: "assets/icons/contact.png",
        appId: "contact"
      },

      // My Documents\Sample Folder children
      {
        id: "sf-draft",
        name: "draft-idea.txt",
        kind: "file",
        parentPath: "My Documents\\Sample Folder",
        typeLabel: "Text Document",
        size: 840,
        protected: false,
        iconSrc: "assets/icons/xp/default-document.png",
        content: "Sketch ideas for interactive WebGL and retro UI experiments."
      },
      {
        id: "sf-check",
        name: "project-checklist.txt",
        kind: "file",
        parentPath: "My Documents\\Sample Folder",
        typeLabel: "Text Document",
        size: 1120,
        protected: false,
        iconSrc: "assets/icons/xp/default-document.png",
        content: "Checklist:\n[x] Pointer + RAF window dragging\n[x] Read-only GitHub Local Disk (D:)\n[x] Virtual C: deletion & Recycle Bin\n"
      },

      // C:\Sample Notes children
      {
        id: "sn-todo",
        name: "todo-notes.txt",
        kind: "file",
        parentPath: "C:\\Sample Notes",
        typeLabel: "Text Document",
        size: 760,
        protected: false,
        iconSrc: "assets/icons/xp/default-document.png",
        content: "Sample folder note: deleting Sample Notes removes its children into the Recycle Bin cleanly."
      },

      // C:\Projects entries
      {
        id: "p-xp",
        name: "AndrewXP Web Desktop",
        kind: "shortcut",
        parentPath: "C:\\Projects",
        typeLabel: "Application Shortcut",
        size: 512,
        protected: false,
        iconSrc: "../../assets/icons/fos-shared-avatar-icebear.png",
        appId: "about"
      },
      {
        id: "p-flower",
        name: "Click To Grow Flower",
        kind: "shortcut",
        parentPath: "C:\\Projects",
        typeLabel: "Web Application",
        size: 512,
        protected: false,
        iconSrc: "../../assets/icons/fos-shared-flower.png",
        appId: "flower"
      },
      {
        id: "p-port1",
        name: "Portfolio1 Website",
        kind: "shortcut",
        parentPath: "C:\\Projects",
        typeLabel: "Web Application",
        size: 512,
        protected: false,
        iconSrc: "assets/icons/website.png",
        appId: "portfolio"
      },
      {
        id: "p-git",
        name: "GitHub Repository Browser",
        kind: "shortcut",
        parentPath: "C:\\Projects",
        typeLabel: "Desktop Application",
        size: 512,
        protected: false,
        iconSrc: "../../assets/icons/fos-shared-github.png",
        appId: "git"
      },
      {
        id: "p-li",
        name: "LinkedIn Profile App",
        kind: "shortcut",
        parentPath: "C:\\Projects",
        typeLabel: "Desktop Application",
        size: 512,
        protected: false,
        iconSrc: "../../assets/icons/fos-shared-linkedin.png",
        appId: "linkedin"
      },
      {
        id: "p-ig",
        name: "Instagram",
        kind: "shortcut",
        parentPath: "C:\\Projects",
        typeLabel: "External Link",
        size: 512,
        protected: false,
        iconSrc: "../../assets/icons/fos-shared-instagram.png",
        appId: "instagram"
      },

      // C:\WINDOWS & system32 (protected core OS nodes)
      {
        id: "w-sys32",
        name: "system32",
        kind: "folder",
        parentPath: "C:\\WINDOWS",
        targetPath: "C:\\WINDOWS\\system32",
        typeLabel: "System Folder",
        size: 0,
        protected: true,
        iconSrc: "assets/icons/xp/closed-folder.png"
      },
      {
        id: "w-cp",
        name: "Control Panel",
        kind: "shortcut",
        parentPath: "C:\\WINDOWS",
        typeLabel: "System Settings",
        size: 0,
        protected: true,
        iconSrc: "assets/icons/xp/control-panel.png",
        appId: "control-panel"
      },
      {
        id: "s-cmd",
        name: "cmd.exe",
        kind: "shortcut",
        parentPath: "C:\\WINDOWS\\system32",
        typeLabel: "Command Prompt",
        size: 4096,
        protected: true,
        iconSrc: "assets/icons/xp/command-prompt.png",
        appId: "cmd"
      },
      {
        id: "s-disp",
        name: "desk.cpl",
        kind: "shortcut",
        parentPath: "C:\\WINDOWS\\system32",
        typeLabel: "Display Properties",
        size: 2048,
        protected: true,
        iconSrc: "assets/icons/xp/folder-picture.png",
        appId: "display"
      },
      {
        id: "s-sys",
        name: "sysdm.cpl",
        kind: "shortcut",
        parentPath: "C:\\WINDOWS\\system32",
        typeLabel: "System Properties",
        size: 2048,
        protected: true,
        iconSrc: "assets/icons/xp/my-computer.png",
        appId: "sysprops"
      }
    ];
  }

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function defaultState() {
    return {
      version: SCHEMA_VERSION,
      updatedAt: Date.now(),
      items: buildSeedItems(),
      recycleBin: []
    };
  }

  const LEGACY_SHARED_ICONS = {
    "assets/icons/Aboutme.png": "../../assets/icons/fos-shared-avatar-icebear.png",
    "assets/icons/flower.png": "../../assets/icons/fos-shared-flower.png",
    "assets/icons/git.png": "../../assets/icons/fos-shared-github.png",
    "assets/icons/linkedin.png": "../../assets/icons/fos-shared-linkedin.png",
    "assets/icons/Instagram.png": "../../assets/icons/fos-shared-instagram.png",
    "../../shared/assets/icons/fos-shared-avatar-icebear.png": "../../assets/icons/fos-shared-avatar-icebear.png",
    "../../shared/assets/icons/fos-shared-flower.png": "../../assets/icons/fos-shared-flower.png",
    "../../shared/assets/icons/fos-shared-github.png": "../../assets/icons/fos-shared-github.png",
    "../../shared/assets/icons/fos-shared-linkedin.png": "../../assets/icons/fos-shared-linkedin.png",
    "../../shared/assets/icons/fos-shared-instagram.png": "../../assets/icons/fos-shared-instagram.png"
  };

  function normalizeLegacyIconPaths(snapshot) {
    if (!snapshot) return snapshot;
    const fixList = (arr) => {
      if (!Array.isArray(arr)) return;
      arr.forEach(item => {
        if (item && typeof item.iconSrc === "string" && LEGACY_SHARED_ICONS[item.iconSrc]) {
          item.iconSrc = LEGACY_SHARED_ICONS[item.iconSrc];
        }
      });
    };
    fixList(snapshot.items);
    fixList(snapshot.recycleBin);
    return snapshot;
  }

  function readMirrorState() {
    try {
      const raw = localStorage.getItem(MIRROR_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.items) && Array.isArray(parsed.recycleBin)) {
        return normalizeLegacyIconPaths(parsed);
      }
    } catch (_) {}
    return null;
  }

  function writeMirrorState(snapshot) {
    try {
      localStorage.setItem(MIRROR_KEY, JSON.stringify(snapshot));
    } catch (_) {}
  }

  let state = readMirrorState() || defaultState();
  let dbInstance = null;
  let writeChain = Promise.resolve();
  let readyPromise = null;

  function openDatabase() {
    return new Promise((resolve) => {
      if (typeof indexedDB === "undefined") {
        resolve(null);
        return;
      }
      try {
        const req = indexedDB.open(DB_NAME, DB_VERSION);
        req.onupgradeneeded = (ev) => {
          const db = ev.target.result;
          if (!db.objectStoreNames.contains(STORE_NAME)) {
            db.createObjectStore(STORE_NAME);
          }
        };
        req.onsuccess = (ev) => resolve(ev.target.result);
        req.onerror = () => resolve(null);
      } catch (_) {
        resolve(null);
      }
    });
  }

  function readFromIdb(db) {
    return new Promise((resolve) => {
      if (!db) { resolve(null); return; }
      try {
        const tx = db.transaction(STORE_NAME, "readonly");
        const store = tx.objectStore(STORE_NAME);
        const req = store.get(STATE_KEY);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => resolve(null);
      } catch (_) {
        resolve(null);
      }
    });
  }

  function writeToIdb(db, snapshot) {
    return new Promise((resolve) => {
      if (!db) { resolve(false); return; }
      try {
        const tx = db.transaction(STORE_NAME, "readwrite");
        const store = tx.objectStore(STORE_NAME);
        store.put(snapshot, STATE_KEY);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
        tx.onabort = () => resolve(false);
      } catch (_) {
        resolve(false);
      }
    });
  }

  function emitChange(detail = {}) {
    document.dispatchEvent(new CustomEvent("luna:vfs-changed", { detail }));
  }

  function commit(reason = "update") {
    state.updatedAt = Date.now();
    const snapshot = clone(state);
    writeMirrorState(snapshot);
    writeChain = writeChain.then(async () => {
      if (!dbInstance) dbInstance = await openDatabase();
      if (dbInstance) await writeToIdb(dbInstance, snapshot);
    });
    emitChange({ reason, recycleCount: state.recycleBin.length });
    return writeChain;
  }

  readyPromise = (async () => {
    dbInstance = await openDatabase();
    if (!dbInstance) return state;
    const saved = await readFromIdb(dbInstance);
    if (saved && Array.isArray(saved.items) && Array.isArray(saved.recycleBin)) {
      const mirror = readMirrorState();
      if (!mirror || (saved.updatedAt || 0) >= (mirror.updatedAt || 0)) {
        state = normalizeLegacyIconPaths(saved);
        writeMirrorState(clone(state));
        emitChange({ reason: "idb-hydrated", recycleCount: state.recycleBin.length });
      } else {
        await writeToIdb(dbInstance, clone(state));
      }
    } else {
      await writeToIdb(dbInstance, clone(state));
    }
    return state;
  })();

  function getChildren(folderPath) {
    return state.items
      .filter(it => it.parentPath === folderPath)
      .map(clone);
  }

  function folderExists(folderPath) {
    if (folderPath === "C:\\" || folderPath === "My Documents") return true;
    return state.items.some(it => it.kind === "folder" && it.targetPath === folderPath);
  }

  function getFolderInfo(folderPath) {
    if (folderPath === "C:\\") {
      return { title: "Local Disk (C:)", parentPath: "My Computer", exists: true };
    }
    if (folderPath === "My Documents") {
      return { title: "My Documents", parentPath: "My Computer", exists: true };
    }
    const found = state.items.find(it => it.kind === "folder" && it.targetPath === folderPath);
    if (!found) return { title: folderPath, parentPath: null, exists: false };
    return { title: found.name, parentPath: found.parentPath, exists: true, node: clone(found) };
  }

  function collectSubtreeIndices(folderTargetPath) {
    const queue = [folderTargetPath];
    const indices = [];
    while (queue.length > 0) {
      const curPath = queue.shift();
      state.items.forEach((it, idx) => {
        if (it.parentPath === curPath) {
          indices.push(idx);
          if (it.kind === "folder" && it.targetPath) {
            queue.push(it.targetPath);
          }
        }
      });
    }
    return indices;
  }

  function getItemById(id) {
    const found = state.items.find(it => it.id === id);
    return found ? clone(found) : null;
  }

  function deleteItem(itemId) {
    const targetIdx = state.items.findIndex(it => it.id === itemId);
    if (targetIdx === -1) {
      return { ok: false, error: "The selected item could not be found." };
    }
    const item = state.items[targetIdx];
    if (item.protected) {
      return {
        ok: false,
        error: `"${item.name}" is a protected Windows XP system object and cannot be deleted.`
      };
    }

    let subtree = [];
    const removeIndices = new Set([targetIdx]);
    if (item.kind === "folder" && item.targetPath) {
      const subIdxs = collectSubtreeIndices(item.targetPath);
      subIdxs.forEach(idx => {
        removeIndices.add(idx);
        subtree.push(clone(state.items[idx]));
      });
    }

    const totalSize = item.kind === "folder"
      ? subtree.reduce((acc, child) => acc + (Number(child.size) || 0), 0)
      : (Number(item.size) || 0);

    const parentClean = item.parentPath.endsWith("\\") ? item.parentPath : `${item.parentPath}\\`;
    const originalPath = item.kind === "folder" && item.targetPath
      ? item.targetPath
      : `${parentClean}${item.name}`;

    const recycleEntry = {
      recycleId: `rb_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      name: item.name,
      kind: item.kind,
      parentPath: item.parentPath,
      originalPath,
      typeLabel: item.typeLabel || (item.kind === "folder" ? "File Folder" : "File"),
      size: totalSize,
      childCount: subtree.length,
      deletedAt: new Date().toISOString(),
      item: clone(item),
      subtree
    };

    state.items = state.items.filter((_, idx) => !removeIndices.has(idx));
    state.recycleBin.unshift(recycleEntry);
    commit("delete");
    return { ok: true, entry: clone(recycleEntry) };
  }

  function ensureParentFolderChain(targetParent) {
    if (folderExists(targetParent)) return true;
    const parts = targetParent.split("\\").filter(Boolean);
    if (parts.length <= 1) return folderExists(targetParent);

    let rootPrefix = parts[0];
    if (/^[a-z]:$/i.test(rootPrefix)) rootPrefix += "\\";
    if (!folderExists(rootPrefix)) return false;

    let current = rootPrefix;
    for (let i = 1; i < parts.length; i++) {
      const seg = parts[i];
      const sep = current.endsWith("\\") ? "" : "\\";
      const nextPath = `${current}${sep}${seg}`;
      if (!folderExists(nextPath)) {
        state.items.push({
          id: `restored_dir_${Date.now()}_${i}`,
          name: seg,
          kind: "folder",
          parentPath: current,
          targetPath: nextPath,
          typeLabel: "File Folder",
          size: 0,
          protected: false,
          iconSrc: "assets/icons/xp/closed-folder.png"
        });
      }
      current = nextPath;
    }
    return true;
  }

  function resolveUniqueName(destParent, baseName, kind) {
    const existing = new Set(
      state.items
        .filter(i => i.parentPath === destParent)
        .map(i => i.name.toLowerCase())
    );
    if (!existing.has(baseName.toLowerCase())) {
      return baseName;
    }

    const dotIdx = kind === "folder" ? -1 : baseName.lastIndexOf(".");
    const stem = dotIdx > 0 ? baseName.slice(0, dotIdx) : baseName;
    const ext = dotIdx > 0 ? baseName.slice(dotIdx) : "";
    let n = 1;
    while (n < 500) {
      const candidate = n === 1 ? `${stem} (Restored)${ext}` : `${stem} (Restored ${n})${ext}`;
      if (!existing.has(candidate.toLowerCase())) return candidate;
      n++;
    }
    return `${stem} (${Date.now()})${ext}`;
  }

  function ensureUniqueId(desiredId) {
    const ids = new Set(state.items.map(i => i.id));
    if (!ids.has(desiredId)) return desiredId;
    return `${desiredId}_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
  }

  function restoreItem(recycleId) {
    const rIdx = state.recycleBin.findIndex(r => r.recycleId === recycleId);
    if (rIdx === -1) {
      return { ok: false, error: "Item is no longer in the Recycle Bin." };
    }
    const entry = state.recycleBin[rIdx];
    const destParent = entry.parentPath || "C:\\";
    if (!ensureParentFolderChain(destParent)) {
      return { ok: false, error: `Restore destination "${destParent}" is invalid.` };
    }

    const restoredItem = clone(entry.item);
    const finalName = resolveUniqueName(destParent, restoredItem.name, restoredItem.kind);
    const wasRenamed = finalName !== restoredItem.name;
    restoredItem.id = ensureUniqueId(restoredItem.id);
    restoredItem.name = finalName;
    restoredItem.parentPath = destParent;

    const oldTargetPath = restoredItem.targetPath;
    let newTargetPath = oldTargetPath;
    if (restoredItem.kind === "folder") {
      const sep = destParent.endsWith("\\") ? "" : "\\";
      newTargetPath = `${destParent}${sep}${finalName}`;
      restoredItem.targetPath = newTargetPath;
    }

    state.items.push(restoredItem);

    if (Array.isArray(entry.subtree) && entry.subtree.length > 0 && oldTargetPath && newTargetPath) {
      entry.subtree.forEach(rawChild => {
        const child = clone(rawChild);
        child.id = ensureUniqueId(child.id);
        if (child.parentPath === oldTargetPath) {
          child.parentPath = newTargetPath;
        } else if (child.parentPath.startsWith(oldTargetPath + "\\")) {
          child.parentPath = newTargetPath + child.parentPath.slice(oldTargetPath.length);
        }
        if (child.kind === "folder" && child.targetPath) {
          if (child.targetPath === oldTargetPath) {
            child.targetPath = newTargetPath;
          } else if (child.targetPath.startsWith(oldTargetPath + "\\")) {
            child.targetPath = newTargetPath + child.targetPath.slice(oldTargetPath.length);
          }
        }
        state.items.push(child);
      });
    }

    state.recycleBin.splice(rIdx, 1);
    commit("restore");
    return { ok: true, name: finalName, parentPath: destParent, renamed: wasRenamed };
  }

  function permanentDelete(recycleId) {
    const rIdx = state.recycleBin.findIndex(r => r.recycleId === recycleId);
    if (rIdx === -1) return { ok: false, error: "Item not found in Recycle Bin." };
    const removed = state.recycleBin.splice(rIdx, 1)[0];
    commit("permanent-delete");
    return { ok: true, name: removed.name };
  }

  function emptyRecycleBin() {
    const count = state.recycleBin.length;
    if (count === 0) return { ok: true, count: 0 };
    state.recycleBin = [];
    commit("empty-recycle");
    return { ok: true, count };
  }

  function getRecycleBinItems() {
    return state.recycleBin.map(clone);
  }

  function getRecycleSummary() {
    const count = state.recycleBin.length;
    const totalBytes = state.recycleBin.reduce((sum, r) => sum + (Number(r.size) || 0), 0);
    return { count, totalBytes };
  }

  function resetToDefaults() {
    state = defaultState();
    return commit("reset");
  }

  globalScope.lunaVFS = Object.freeze({
    whenReady: () => readyPromise,
    flush: () => writeChain,
    getChildren,
    folderExists,
    getFolderInfo,
    getItemById,
    deleteItem,
    restoreItem,
    permanentDelete,
    emptyRecycleBin,
    getRecycleBinItems,
    getRecycleSummary,
    resetToDefaults
  });
})(window);
