import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { spawn } from "node:child_process";
import { runStaticSuite } from "./fos-test-static.mjs";

const ROOT = path.resolve(import.meta.dirname, "..");
const CHROME_CANDIDATES = [
  process.env.CHROME_PATH,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe"
].filter(Boolean);

const CHROME = CHROME_CANDIDATES.find((p) => fs.existsSync(p));
if (!CHROME) {
  throw new Error("Chrome executable not found. Set CHROME_PATH env var.");
}

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".jfif": "image/jpeg",
  ".otf": "font/otf",
  ".ttf": "font/ttf",
  ".woff2": "font/woff2",
  ".mp3": "audio/mpeg",
  ".pdf": "application/pdf"
};

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

function detectEnvironmentPaths() {
  const isMigrated = fs.existsSync(path.join(ROOT, "environments/fos-env-monterey/desktop.html"));
  assert(isMigrated, "Migrated environment routes not found under environments/");
  return {
    mode: "migrated",
    montereyBoot: "environments/fos-env-monterey/boot.html",
    montereyLock: "environments/fos-env-monterey/lockscreen.html",
    montereyDesk: "environments/fos-env-monterey/desktop.html",
    lunaBoot: "environments/fos-env-luna/boot.html",
    lunaLock: "environments/fos-env-luna/lockscreen.html",
    lunaDesk: "environments/fos-env-luna/desktop.html",
    lunaTricked: "environments/fos-env-luna/tricked.html"
  };
}

function startStaticServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const cleanUrl = decodeURIComponent((req.url || "/").split("?")[0]);
      let fp = path.join(ROOT, cleanUrl === "/" ? "index.html" : cleanUrl.replace(/^\/+/, ""));
      if (fs.existsSync(fp) && fs.statSync(fp).isDirectory()) fp = path.join(fp, "index.html");
      if (!fp.startsWith(ROOT) || !fs.existsSync(fp)) {
        res.writeHead(404);
        res.end("Not Found");
        return;
      }
      const ext = path.extname(fp).toLowerCase();
      res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
      fs.createReadStream(fp).pipe(res);
    });
    server.listen(0, "127.0.0.1", () => resolve({ server, port: server.address().port }));
  });
}

class CDP {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.id = 0;
    this.pending = new Map();
    this.listeners = new Map();
    this.ready = new Promise((res, rej) => { this.ws.onopen = res; this.ws.onerror = rej; });
    this.ws.onmessage = (e) => {
      const msg = JSON.parse(e.data);
      if (msg.id) {
        const p = this.pending.get(msg.id);
        if (p) {
          this.pending.delete(msg.id);
          msg.error ? p.rej(new Error(msg.error.message)) : p.res(msg.result);
        }
      } else {
        for (const fn of (this.listeners.get(msg.method) || [])) fn(msg.params, msg.sessionId);
      }
    };
  }
  on(m, fn) {
    if (!this.listeners.has(m)) this.listeners.set(m, []);
    this.listeners.get(m).push(fn);
  }
  send(method, params = {}, sessionId = undefined) {
    const id = ++this.id;
    const p = new Promise((res, rej) => this.pending.set(id, { res, rej }));
    this.ws.send(JSON.stringify(sessionId ? { id, method, params, sessionId } : { id, method, params }));
    return p;
  }
  close() { this.ws.close(); }
}

const waitMs = (ms) => new Promise((r) => setTimeout(r, ms));

async function runBrowserSuite() {
  const routes = detectEnvironmentPaths();
  const { server, port } = await startStaticServer();
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), "fos-test-"));
  const proc = spawn(CHROME, [
    "--headless=new",
    "--remote-debugging-port=0",
    `--user-data-dir=${userDataDir}`,
    "--no-first-run",
    "--window-size=1280,800",
    "about:blank"
  ], { stdio: ["ignore", "pipe", "pipe"] });

  try {
    const wsUrl = await new Promise((resolve, reject) => {
      const t = setTimeout(() => reject(new Error("Chrome startup timeout")), 15000);
      proc.stderr.on("data", (chunk) => {
        const m = chunk.toString().match(/DevTools listening on (ws:\/\/[^\s]+)/);
        if (m) { clearTimeout(t); resolve(m[1]); }
      });
    });

    const cdp = new CDP(wsUrl);
    await cdp.ready;
    const { targetInfos } = await cdp.send("Target.getTargets");
    let pageTarget = targetInfos.find((t) => t.type === "page");
    if (!pageTarget) {
      const { targetId } = await cdp.send("Target.createTarget", { url: "about:blank" });
      pageTarget = { targetId };
    }
    const { sessionId } = await cdp.send("Target.attachToTarget", { targetId: pageTarget.targetId, flatten: true });
    await cdp.send("Page.enable", {}, sessionId);
    await cdp.send("Runtime.enable", {}, sessionId);
    await cdp.send("Network.enable", {}, sessionId);
    await cdp.send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false }, sessionId);

    const exceptions = [];
    const local404s = [];
    cdp.on("Runtime.exceptionThrown", (p, s) => {
      if (s === sessionId) exceptions.push(p.exceptionDetails?.exception?.description || p.exceptionDetails?.text || "Runtime exception");
    });
    cdp.on("Network.responseReceived", (p, s) => {
      if (s === sessionId && p.response.status >= 400 && p.response.url.includes("127.0.0.1")) {
        const rel = p.response.url.replace(`http://127.0.0.1:${port}`, "");
        if (rel !== "/favicon.ico") local404s.push(`${p.response.status} ${rel}`);
      }
    });

    async function setViewport(width, height, mobile = false) {
      await cdp.send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile }, sessionId);
    }

    async function go(relUrl, settleMs = 350) {
      const loadP = new Promise((res) => {
        const h = (_, sid) => {
          if (sid === sessionId) {
            const arr = cdp.listeners.get("Page.loadEventFired") || [];
            const idx = arr.indexOf(h);
            if (idx !== -1) arr.splice(idx, 1);
            res();
          }
        };
        cdp.on("Page.loadEventFired", h);
      });
      await cdp.send("Page.navigate", { url: `http://127.0.0.1:${port}/${relUrl}` }, sessionId);
      await loadP;
      await waitMs(settleMs);
    }

    async function evalJS(expr) {
      const r = await cdp.send("Runtime.evaluate", { expression: expr, returnByValue: true, awaitPromise: true }, sessionId);
      if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
      return r.result?.value;
    }

    // 1. Root & Entry Routes + Boot Menu Targets + Monterey Lockscreen Font Check
    let lockscreenFontOk = false;
    const entryPages = ["index.html", "boot-menu.html", routes.montereyBoot, routes.montereyLock, routes.lunaBoot, routes.lunaLock, routes.lunaTricked];
    for (const p of entryPages) {
      await go(p, 200);
      const len = await evalJS("document.body ? document.body.innerHTML.trim().length : 0");
      assert(len > 20, `Empty page on route ${p}`);
      if (p === "boot-menu.html") {
        const hrefsOk = await evalJS(`(() => {
          const links = Array.from(document.querySelectorAll("a.option")).map(a => a.getAttribute("href"));
          return links.includes("environments/fos-env-luna/boot.html") && links.includes("environments/fos-env-monterey/boot.html");
        })()`);
        assert(hrefsOk, "boot-menu.html does not point to migrated environments");
      }
      if (p === routes.montereyLock) {
        lockscreenFontOk = await evalJS(`document.fonts.ready.then(() => Array.from(document.fonts).some(f => f.family.replace(/['"]/g, "") === "Anurati" && f.status === "loaded"))`);
      }
    }
    assert(lockscreenFontOk, "Anurati custom font failed to load on Monterey lockscreen");
    console.log("PASS: Entry & lockscreen routes + Anurati font verified (desktop 1280x800)");

    // 2. Monterey Desktop Functional Gate (1280x800)
    await go(routes.montereyDesk, 450);
    const mCheck = await evalJS(`(() => {
      const ok = Boolean(
        window.afosAppManager &&
        window.afosFilesExplorer &&
        window.afosGithubFS &&
        window.fosCoreUtils &&
        window.fosCoreMarkdown &&
        window.fosConfigProfile &&
        window.fosConfigProjects &&
        window.fosMontereyConfig &&
        window.afosWidgets &&
        window.afosGamesLauncher &&
        window.afosGuide &&
        window.afosSystemBar &&
        window.afosSeasonalSnow
      );
      const explorerDefaultIcons = window.afosFilesExplorer?.getState?.().viewMode === "icons";
      const mdDom = window.afosReadmeViewer?.renderMarkdownToDom?.("# Test\\n\\n| A | B |\\n|---|---|\\n| 1 | 2 |\\n\\n<script>alert(1)</script>[x](javascript:alert(1))", {});
      const mdOk = Boolean(
        mdDom &&
        mdDom.querySelector("h1") &&
        mdDom.querySelector("table") &&
        !mdDom.querySelector("script") &&
        mdDom.querySelectorAll('a[href^="javascript:"]').length === 0
      );
      const profileOk = window.afosProfile?.githubUser === "Fateless-Shadow" && window.afosExternalLinks?.github === "https://github.com/Fateless-Shadow";
      const iifeOk = typeof window.zIndex === "undefined" && typeof window.cmdInput === "undefined" && typeof window.flowerClicks === "undefined";

      window.afosNotifications?.addReminder?.("Stage 8 regression reminder");
      const notifOk = window.afosNotifications?.getUnreadCount?.("reminder") >= 1;
      window.fosMontereyTerminal?.handleCommand?.("github");
      const termOk = (document.getElementById("cmd-output")?.textContent || "").includes("Fateless-Shadow");

      // Test Games Hub launch & return to library
      const gameLaunched = Boolean(window.afosGamesLauncher?.openGame?.("neon-pong")) && window.afosGamesLauncher?.getActiveGameId?.() === "neon-pong";
      window.afosGamesLauncher?.returnToLibrary?.();
      const gameReturned = window.afosGamesLauncher?.getActiveGameId?.() === null;
      window.afosAppManager?.closeWindow?.("games-window");

      // Test Guide open, 6 category cards, click category detail & return to overview
      window.launchApp && window.launchApp("guide");
      const guideOpen = !document.getElementById("guide-window")?.classList.contains("hidden");
      const guideCards = document.querySelectorAll("#guide-window .monterey-guide-card");
      const guideCats = guideCards.length;
      guideCards[0]?.click();
      const guideDetailBtn = document.getElementById("monterey-guide-overview-btn");
      const guideDetailOk = Boolean(guideDetailBtn);
      guideDetailBtn?.click();
      window.afosAppManager?.closeWindow?.("guide-window");

      // Test About Business Card 3D flip front -> back -> front
      window.launchApp && window.launchApp("about");
      const aboutCard = document.getElementById("aboutCard");
      const flipStart = aboutCard ? !aboutCard.classList.contains("flipped") : false;
      aboutCard?.click();
      const flipBack = aboutCard ? aboutCard.classList.contains("flipped") : false;
      aboutCard?.click();
      const flipFront = aboutCard ? !aboutCard.classList.contains("flipped") : false;

      // Test Winter Snow starts with snowfall ON and ground snow & clean OFF on desktop boot
      const snowSt = window.afosSeasonalSnow?.getSeasonState?.();
      const snowStartOk = Boolean(snowSt && snowSt.snowfallEnabled === true && snowSt.groundSnowEnabled === false && snowSt.cleanEnabled === false);

      window.launchApp && window.launchApp("settings");
      window.afosWidgets?.autoArrange?.();

      return {
        ok,
        explorerDefaultIcons,
        mdOk,
        profileOk,
        iifeOk,
        notifOk,
        termOk,
        gameLaunched,
        gameReturned,
        guideOpen,
        guideCats,
        guideDetailOk,
        aboutFlipOk: flipStart && flipBack && flipFront,
        snowStartOk,
        wpThumbs: document.querySelectorAll("#wallpaper-options .wallpaper-thumb").length,
        appsCount: typeof getLaunchableApps === "function" ? getLaunchableApps().length : 0,
        gamesCount: window.afosGamesLauncher?.getCatalog ? window.afosGamesLauncher.getCatalog().length : 0,
        widgetsCount: window.afosWidgets?.getLibrary ? window.afosWidgets.getLibrary().length : 0
      };
    })()`);
    await waitMs(300);
    const mImgCheck = await evalJS(`(() => {
      const brokenImgs = Array.from(document.querySelectorAll("img"))
        .filter((img) => img.getAttribute("src") && !(img.loading === "lazy" && img.closest(".hidden")) && (!img.complete || img.naturalWidth === 0))
        .map((img) => img.getAttribute("src"));
      const sharedLoaded = Array.from(document.querySelectorAll('img[src*="fos-shared-"], img[src*="fos-monterey-icon-about-hoodie"]'))
        .every((img) => img.complete && img.naturalWidth > 0);
      window.afosAppManager?.closeWindow?.("settings-window");
      window.afosAppManager?.closeWindow?.("about-window");
      return { brokenImgs, sharedLoaded };
    })()`);
    mCheck.brokenImgs = mImgCheck.brokenImgs;
    mCheck.sharedLoaded = mImgCheck.sharedLoaded;
    assert(
      mCheck.ok &&
      mCheck.explorerDefaultIcons &&
      mCheck.mdOk &&
      mCheck.profileOk &&
      mCheck.iifeOk &&
      mCheck.notifOk &&
      mCheck.termOk &&
      mCheck.gameLaunched &&
      mCheck.gameReturned &&
      mCheck.guideOpen &&
      mCheck.guideCats === 6 &&
      mCheck.guideDetailOk &&
      mCheck.aboutFlipOk &&
      mCheck.snowStartOk &&
      mCheck.sharedLoaded &&
      mCheck.brokenImgs.length === 0 &&
      mCheck.appsCount >= 18 &&
      mCheck.gamesCount >= 20 &&
      mCheck.widgetsCount >= 6,
      `Monterey desktop check failed: ${JSON.stringify(mCheck)}`
    );
    console.log(`PASS: Monterey Desktop (1280x800) verified (apps=${mCheck.appsCount}, games=${mCheck.gamesCount}, widgets=${mCheck.widgetsCount}, guideCats=${mCheck.guideCats}, wallpapers=${mCheck.wpThumbs}, flip=${mCheck.aboutFlipOk})`);

    // 3. Luna Desktop Functional Gate (1280x800)
    await go(routes.lunaDesk, 500);
    const lCheck = await evalJS(`(async () => {
      const ok = Boolean(
        window.lunaDesktop &&
        window.lunaVFS &&
        window.lunaExplorer &&
        window.lunaApps &&
        window.lunaHelp &&
        window.lunaSounds &&
        window.afosGithubFS &&
        window.fosCoreUtils &&
        window.fosCoreMarkdown &&
        window.fosLunaConfig
      );
      await window.lunaVFS.whenReady();

      // Verify VFS delete -> Recycle Bin -> restore round-trip
      const cChildren = window.lunaVFS.getChildren("C:\\\\");
      const deletable = cChildren.find((it) => !it.protected && it.kind === "file");
      let vfsRoundTripOk = false;
      if (deletable) {
        const delRes = window.lunaVFS.deleteItem(deletable.id);
        const rbItem = window.lunaVFS.getRecycleBinItems().find((r) => r.name === deletable.name);
        if (delRes.ok && rbItem) {
          const restRes = window.lunaVFS.restoreItem(rbItem.recycleId);
          vfsRoundTripOk = Boolean(restRes.ok);
        }
        await window.lunaVFS.flush?.();
      }

      const lunaMd = window.fosCoreMarkdown?.renderMarkdownToDom?.("# XP Doc\\n\\n<script>bad()</script>Safe", {}, { rootTag: "div", rootClass: "luna-md-body", tableWrapClass: "" });
      const mdOk = Boolean(lunaMd && lunaMd.classList.contains("luna-md-body") && lunaMd.querySelector("h1") && !lunaMd.querySelector("script"));

      window.lunaHelp?.open?.();
      const helpOpen = !document.getElementById("help-window")?.classList.contains("hidden");
      window.lunaDesktop?.closeWindow?.("help");

      window.lunaExplorer?.open?.("C:\\\\");
      const compOpen = !document.getElementById("computer-window")?.classList.contains("hidden");
      window.lunaExplorer?.open?.("D:\\\\");
      window.lunaControlPanel?.open?.();
      const cpOpen = !document.getElementById("control-panel-window")?.classList.contains("hidden");
      window.lunaDesktop?.openWindow?.("recycle");
      const rbOpen = !document.getElementById("recycle-window")?.classList.contains("hidden");
      window.lunaDesktop?.openWindow?.("about");
      window.lunaDesktop?.openWindow?.("contact");

      // Power dialog grayscale check & cancel
      window.lunaDesktop?.openPowerPopup?.();
      const grayscaleActive = document.getElementById("desktop")?.classList.contains("is-power-grayscale") === true;
      document.getElementById("popup-cancel")?.click();
      const grayscaleCleared = document.getElementById("desktop")?.classList.contains("is-power-grayscale") === false;

      return {
        ok,
        vfsRoundTripOk,
        mdOk,
        helpOpen,
        compOpen,
        cpOpen,
        rbOpen,
        powerGrayscaleOk: grayscaleActive && grayscaleCleared,
        wpCount: window.lunaDesktop?.getWallpapers ? window.lunaDesktop.getWallpapers().length : 0,
        helpCats: window.lunaHelp?.getCategories ? window.lunaHelp.getCategories().length : 0
      };
    })()`);
    await waitMs(250);
    const lImgCheck = await evalJS(`(() => {
      const brokenImgs = Array.from(document.querySelectorAll("img"))
        .filter((img) => img.getAttribute("src") && !(img.loading === "lazy" && img.closest(".hidden")) && (!img.complete || img.naturalWidth === 0))
        .map((img) => img.getAttribute("src"));
      const sharedLoaded = Array.from(document.querySelectorAll('img[src*="fos-shared-"]'))
        .every((img) => img.complete && img.naturalWidth > 0);
      window.lunaDesktop?.closeWindow?.("computer");
      window.lunaDesktop?.closeWindow?.("control-panel");
      window.lunaDesktop?.closeWindow?.("recycle");
      window.lunaDesktop?.closeWindow?.("about");
      window.lunaDesktop?.closeWindow?.("contact");
      return { brokenImgs, sharedLoaded };
    })()`);
    lCheck.brokenImgs = lImgCheck.brokenImgs;
    lCheck.sharedLoaded = lImgCheck.sharedLoaded;
    assert(
      lCheck.ok &&
      lCheck.vfsRoundTripOk &&
      lCheck.mdOk &&
      lCheck.helpOpen &&
      lCheck.compOpen &&
      lCheck.cpOpen &&
      lCheck.rbOpen &&
      lCheck.powerGrayscaleOk &&
      lCheck.sharedLoaded &&
      lCheck.brokenImgs.length === 0 &&
      lCheck.helpCats === 6,
      `Luna desktop check failed: ${JSON.stringify(lCheck)}`
    );
    console.log(`PASS: Luna Desktop (1280x800) verified (wallpapers=${lCheck.wpCount}, helpCats=${lCheck.helpCats}, vfsRoundTrip=${lCheck.vfsRoundTripOk}, powerGrayscale=${lCheck.powerGrayscaleOk})`);

    // 4. Mobile Viewport Regression Pass (390x844)
    await setViewport(390, 844, true);

    await go(routes.montereyDesk, 400);
    const mMob = await evalJS(`(() => {
      window.launchApp && window.launchApp("about");
      window.launchApp && window.launchApp("guide");
      const ok = Boolean(window.afosAppManager && document.getElementById("about-window") && document.getElementById("guide-window"));
      const overflowX = document.documentElement.scrollWidth - window.innerWidth;
      window.afosAppManager?.closeWindow?.("about-window");
      window.afosAppManager?.closeWindow?.("guide-window");
      return { ok, overflowX };
    })()`);
    assert(mMob.ok && mMob.overflowX <= 2, `Monterey mobile check failed: ${JSON.stringify(mMob)}`);

    await go(routes.lunaDesk, 400);
    const lMob = await evalJS(`(() => {
      window.lunaHelp?.open?.();
      window.lunaDesktop?.openWindow?.("about");
      const ok = Boolean(window.lunaDesktop && !document.getElementById("help-window")?.classList.contains("hidden"));
      const overflowX = document.documentElement.scrollWidth - window.innerWidth;
      window.lunaDesktop?.closeWindow?.("help");
      window.lunaDesktop?.closeWindow?.("about");
      return { ok, overflowX };
    })()`);
    assert(lMob.ok && lMob.overflowX <= 2, `Luna mobile check failed: ${JSON.stringify(lMob)}`);
    console.log(`PASS: Mobile viewport (390x844) verified (montereyOverflow=${mMob.overflowX}px, lunaOverflow=${lMob.overflowX}px)`);

    assert(exceptions.length === 0, `Runtime exceptions detected: ${exceptions.join(" | ")}`);
    assert(local404s.length === 0, `Local asset 404s detected: ${local404s.join(", ")}`);
    console.log("PASS: Zero runtime exceptions and zero local asset 404s");
    cdp.close();
  } finally {
    proc.kill();
    server.close();
    await waitMs(250);
    try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch (_) {}
  }
}

runStaticSuite();
await runBrowserSuite();
