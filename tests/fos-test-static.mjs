import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";

const ROOT = path.resolve(import.meta.dirname, "..");
const IGNORE_DIRS = new Set([".git", "node_modules"]);

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

function collectFiles(dir, { exts = null, skipDirs = IGNORE_DIRS } = {}, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (skipDirs.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      collectFiles(full, { exts, skipDirs }, out);
    } else if (!exts || exts.includes(path.extname(entry.name).toLowerCase())) {
      out.push(full);
    }
  }
  return out;
}

export function verifyStaticSyntaxAndCss() {
  const jsFiles = collectFiles(ROOT, { exts: [".js"] });
  for (const f of jsFiles) {
    execFileSync(process.execPath, ["--check", f], { stdio: "pipe" });
  }
  const cssFiles = collectFiles(ROOT, { exts: [".css"] });
  for (const f of cssFiles) {
    const src = fs.readFileSync(f, "utf8");
    let depth = 0;
    for (let i = 0; i < src.length; i++) {
      if (src[i] === "{") depth++;
      else if (src[i] === "}") depth--;
      assert(depth >= 0, `Negative CSS brace depth in ${path.relative(ROOT, f)} at index ${i}`);
    }
    assert(depth === 0, `Unclosed CSS brace in ${path.relative(ROOT, f)} (depth=${depth})`);
  }
  console.log(`PASS: Static syntax (${jsFiles.length} JS) and CSS brace balance (${cssFiles.length} CSS)`);
}

export function verifyStrictEnvironmentIsolation() {
  const issues = [];
  const skip = new Set([".git", "docs", "tests", "assets", "node_modules"]);
  const codeFiles = collectFiles(ROOT, { exts: [".html", ".js", ".css"], skipDirs: skip });
  for (const full of codeFiles) {
    const rel = path.relative(ROOT, full).replaceAll("\\", "/");
    const lines = fs.readFileSync(full, "utf8").split(/\r?\n/);
    lines.forEach((line, i) => {
      const n = i + 1;
      if (/themes\/(win11|winxp)|\.\.\/win(11|xp)/.test(line)) {
        issues.push(`STALE_THEME_REF ${rel}:${n}`);
      }
      if (rel.startsWith("environments/fos-env-luna/") && /(fos-env-monterey|monterey-)/.test(line)) {
        issues.push(`LUNA_CROSS_REF ${rel}:${n}`);
      }
      if (rel.startsWith("environments/fos-env-monterey/") && /(fos-env-luna|luna-)/.test(line)) {
        issues.push(`MONTEREY_CROSS_REF ${rel}:${n}`);
      }
      if (/["'](homescreen\.html|Tricked\.html)["']/.test(line)) {
        issues.push(`OLD_HTML_TARGET ${rel}:${n}`);
      }
    });
  }
  assert(issues.length === 0, `Environment isolation violations:\n${issues.join("\n")}`);
  console.log("PASS: Strict environment isolation verified (0 cross-theme references)");
}

export function verifyRuntimeReferencesAndEvents() {
  const skip = new Set([".git", "docs", "tests", "node_modules"]);
  const codeFiles = collectFiles(ROOT, { exts: [".html", ".css", ".js"], skipDirs: skip });
  const broken = [];
  const eventMap = new Map();

  for (const full of codeFiles) {
    const rel = path.relative(ROOT, full).replaceAll("\\", "/");
    const ext = path.extname(full).toLowerCase();
    const txt = fs.readFileSync(full, "utf8");

    let baseDirs = [path.dirname(full)];
    const patterns = [];
    if (ext === ".css") {
      patterns.push(/url\(\s*["']?([^"')]+)["']?\s*\)/g);
    } else if (ext === ".html") {
      patterns.push(/(?:src|href)=["']([^"'#>]+)["']/g);
    } else {
      if (rel.includes("fos-env-monterey") || rel === "config/fos-monterey-config.js" || rel === "config/fos-config-projects.js") {
        baseDirs = [path.join(ROOT, "environments/fos-env-monterey")];
      } else if (rel.includes("fos-env-luna") || rel === "config/fos-luna-config.js") {
        baseDirs = [path.join(ROOT, "environments/fos-env-luna")];
      } else {
        baseDirs = [path.dirname(full), ROOT];
      }
      patterns.push(/["']((?:\.\.?\/)*(?:assets|shared|core|config|environments)\/[^"']+?\.(?:png|jpe?g|svg|jfif|gif|webp|otf|woff2?|mp3|wav|html|css|js))["']/g);
    }

    for (const pat of patterns) {
      for (const m of txt.matchAll(pat)) {
        const target = m[1];
        if (/^(https?:|data:|mailto:|blob:|about:)/.test(target) || target.includes("${")) continue;
        const cleanTarget = target.split(/[?#]/)[0];
        if (!cleanTarget) continue;
        if (
          path.basename(full) === "fos-luna-vfs.js" &&
          (
            ["assets/icons/Aboutme.png", "assets/icons/flower.png", "assets/icons/git.png", "assets/icons/linkedin.png", "assets/icons/Instagram.png"].includes(cleanTarget) ||
            cleanTarget.startsWith("../../shared/assets/icons/")
          )
        ) {
          continue;
        }
        const exists = baseDirs.some((bd) => fs.existsSync(path.resolve(bd, cleanTarget)));
        if (!exists) broken.push(`${rel} -> ${target}`);
      }
    }

    if (ext === ".js" || ext === ".html") {
      for (const m of txt.matchAll(/(dispatchEvent\(new CustomEvent|addEventListener)\(\s*["'](afos:[a-z0-9-]+)/g)) {
        const ev = m[2];
        const kind = m[1].includes("dispatchEvent") ? "dispatch" : "listen";
        const cur = eventMap.get(ev) || { dispatch: 0, listen: 0 };
        cur[kind]++;
        eventMap.set(ev, cur);
      }
      for (const line of txt.split(/\r?\n/)) {
        if (line.includes("afos:lockscreen-unlocked")) {
          const cur = eventMap.get("afos:lockscreen-unlocked") || { dispatch: 0, listen: 0 };
          if (line.includes("postMessage")) cur.dispatch++;
          else cur.listen++;
          eventMap.set("afos:lockscreen-unlocked", cur);
        }
      }
    }
  }

  assert(broken.length === 0, `Broken runtime references:\n${broken.join("\n")}`);
  const orphanEvents = [];
  for (const [ev, counts] of eventMap.entries()) {
    if (counts.dispatch === 0 || counts.listen === 0) {
      orphanEvents.push(`${ev} (dispatch=${counts.dispatch}, listen=${counts.listen})`);
    }
  }
  assert(orphanEvents.length === 0, `Orphaned afos:* events:\n${orphanEvents.join("\n")}`);
  console.log(`PASS: Runtime references (0 broken) & live custom events (${eventMap.size} paired, 0 orphans) verified`);
}

export function reportAssetPerformance() {
  const allFiles = collectFiles(ROOT);
  let totalBytes = 0;
  let heavyCount = 0;
  const byArea = new Map();
  for (const full of allFiles) {
    const rel = path.relative(ROOT, full).replaceAll("\\", "/");
    const sz = fs.statSync(full).size;
    totalBytes += sz;
    if (sz >= 250 * 1024) heavyCount++;
    const segs = rel.split("/");
    const area = segs.length === 1 ? "(root)" : (segs[0] === "environments" ? `${segs[0]}/${segs[1]}` : segs[0]);
    byArea.set(area, (byArea.get(area) || 0) + sz);
  }
  const summary = Array.from(byArea.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([k, v]) => `${k}=${(v / 1048576).toFixed(2)}MB`)
    .join(", ");
  console.log(`INFO: Repo footprint ${(totalBytes / 1048576).toFixed(2)} MB across ${allFiles.length} files (${heavyCount} assets >= 250 KB) [${summary}]`);
}

export function runStaticSuite() {
  verifyStaticSyntaxAndCss();
  verifyStrictEnvironmentIsolation();
  verifyRuntimeReferencesAndEvents();
  reportAssetPerformance();
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  runStaticSuite();
}
