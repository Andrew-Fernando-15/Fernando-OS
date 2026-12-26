// =============================
// AF-OS MONTEREY — INTERACTIVE PORTFOLIO TERMINAL
// Modularized from fos-monterey-shell.js; uses global launchApp, afosAppManager, config.
// =============================

(function initMontereyTerminal(globalScope) {
  "use strict";

  const cmdInput = document.getElementById("cmd-input");
  const cmdOutput = document.getElementById("cmd-output");

  const cmdHistory = [];
  let cmdHistoryIdx = -1;

  function print(text) {
    if (!cmdOutput) return;

    const line = document.createElement("div");
    line.textContent = text;

    cmdOutput.appendChild(line);
    cmdOutput.scrollTop = cmdOutput.scrollHeight;
  }

  function handleCommand(cmd) {
    const raw = cmd.trim();
    const c = raw.toLowerCase();
    const parts = raw.split(/\s+/);
    const verb = (parts[0] || "").toLowerCase();
    const arg = parts.slice(1).join(" ").trim();
    const prof = typeof globalScope.afosProfile !== "undefined" ? globalScope.afosProfile : null;
    const projList = typeof globalScope.afosProjects !== "undefined" ? globalScope.afosProjects : [];

    if (c === "help") {
      print("AF-OS Portfolio Terminal Commands:");
      print("  help             - Show available commands");
      print("  about            - About developer & AF-OS");
      print("  projects         - List portfolio projects");
      print("  open <target>    - Open app/project (files, settings, calculator, notepad, sysinfo, viewer, github, projects, guide)");
      print("  github           - Show GitHub repositories info");
      print("  contact          - Show contact links & email");
      print("  system           - Show AF-OS runtime & window state");
      print("  monterey / secret - Reveal Monterey Easter egg info");
      print("  date / time      - Show current local date or time");
      print("  clear            - Clear terminal output");
      return;
    }

    if (c === "monterey" || c === "secret" || c === "easteregg" || c === "neofetch") {
      print("AF-OS Monterey — Secret System Beacon");
      print("  Environment : Monterey (macOS-inspired design with Windows-inspired features)");
      print("  Drive Mount : Local Disk (A:) -> github.com/Fateless-Shadow");
      print("  Tip         : Try blooming Click To Grow 4 times too!");
      return;
    }

    if (c === "clear") {
      if (cmdOutput) cmdOutput.innerHTML = "";
      return;
    }

    if (c === "about" || c === "about creator") {
      if (prof) {
        print(`${prof.name} — ${prof.role}`);
        print(`Location: ${prof.location}`);
        print(prof.bio);
        print(`Tech: ${prof.skills.join(", ")}`);
      }
      return;
    }

    if (c === "about this project") {
      print("AF-OS (Mr.Fernando OS) — Web Desktop Environment");
      print(prof ? `Stack: ${prof.stack}` : "Stack: HTML5, CSS3, Vanilla JavaScript");
      return;
    }

    if (c === "projects") {
      if (projList.length === 0) {
        print("No portfolio projects registered.");
        return;
      }
      projList.forEach((p, idx) => {
        print(`${idx + 1}. ${p.name} [${p.categoryLabel}] — ${p.tech.join(", ")}`);
      });
      print("Tip: run 'open viewer' or 'open projects' to explore interactively.");
      return;
    }

    if (c === "github") {
      print(`GitHub: https://github.com/${prof ? prof.githubUser : "Fateless-Shadow"}`);
      projList.forEach(p => print(`  - ${p.repoName}: ${p.repoUrl}`));
      print("Tip: run 'open github' to open the GitHub app.");
      return;
    }

    if (c === "contact") {
      print(`Email:    ${prof ? prof.email : "andrewafdo@gmail.com"}`);
      print(`GitHub:   https://github.com/${prof ? prof.githubUser : "Fateless-Shadow"}`);
      print(`LinkedIn: https://www.${prof ? prof.linkedinHandle : "linkedin.com/in/andrewafernando"}`);
      return;
    }

    if (c === "system") {
      const openCount = globalScope.afosAppManager ? globalScope.afosAppManager.getRunningApps().length : 0;
      print(`OS: ${prof ? prof.version : "AF-OS 1.0"}`);
      print(`Theme: ${document.body.dataset.appearanceMode || "dark"} (${document.body.dataset.theme || "dark"})`);
      print(`Viewport: ${globalScope.innerWidth}x${globalScope.innerHeight}`);
      print(`Open apps: ${openCount}`);
      return;
    }

    if (c === "date") {
      print(new Date().toLocaleDateString());
      return;
    }

    if (c === "time") {
      print(new Date().toLocaleTimeString());
      return;
    }

    if (c === "open portfolio") {
      if (typeof globalScope.launchApp === "function") globalScope.launchApp("projects");
      print("Opening Projects...");
      return;
    }

    if (verb === "open" && arg) {
      const q = arg.toLowerCase();
      const aliasMap = {
        calc: "calculator",
        files: "files",
        explorer: "files",
        drive: "files",
        settings: "settings",
        notepad: "notepad",
        notes: "notepad",
        sysinfo: "sysinfo",
        system: "sysinfo",
        info: "sysinfo",
        viewer: "viewer",
        browser: "viewer",
        readme: "readme-viewer",
        about: "about",
        github: "github",
        linkedin: "linkedin",
        instagram: "instagram",
        projects: "projects",
        portfolio: "projects",
        games: "games",
        widgets: "widgets",
        guide: "guide",
        "os-guide": "guide",
        directory: "guide",
        help: "help"
      };
      const mapped = aliasMap[q] || q;
      const win = typeof globalScope.launchApp === "function" ? globalScope.launchApp(mapped) : null;
      if (win) {
        print(`Launched: ${mapped}`);
        return;
      }
      const matchedProj = projList.find(p => p.id === q || p.name.toLowerCase().includes(q));
      if (matchedProj && globalScope.afosPortfolioApps) {
        globalScope.afosPortfolioApps.openProjectInViewer(matchedProj.id);
        print(`Opening project preview: ${matchedProj.name}`);
        return;
      }
      print(`Unknown target '${arg}'. Try 'projects' or 'help'.`);
      return;
    }

    print(`Unknown command '${raw}'. Type 'help' for available commands.`);
  }

  if (cmdInput) {
    cmdInput.addEventListener("keydown", function (e) {
      if (e.key === "ArrowUp") {
        if (cmdHistory.length > 0) {
          e.preventDefault();
          if (cmdHistoryIdx === -1) cmdHistoryIdx = cmdHistory.length - 1;
          else if (cmdHistoryIdx > 0) cmdHistoryIdx--;
          this.value = cmdHistory[cmdHistoryIdx] || "";
        }
        return;
      }

      if (e.key === "ArrowDown") {
        if (cmdHistory.length > 0 && cmdHistoryIdx !== -1) {
          e.preventDefault();
          cmdHistoryIdx++;
          if (cmdHistoryIdx >= cmdHistory.length) {
            cmdHistoryIdx = -1;
            this.value = "";
          } else {
            this.value = cmdHistory[cmdHistoryIdx] || "";
          }
        }
        return;
      }

      if (e.key === "Enter") {
        const command = this.value.trim();
        if (command === "") return;

        cmdHistory.push(command);
        if (cmdHistory.length > 50) cmdHistory.shift();
        cmdHistoryIdx = -1;

        const space = document.createElement("div");
        space.innerHTML = "&nbsp;";
        cmdOutput?.appendChild(space);

        const cmdLine = document.createElement("div");
        const promptSpan = document.createElement("span");
        promptSpan.style.color = "#0f0";
        promptSpan.textContent = "C:\\> ";
        const cmdText = document.createTextNode(command);
        cmdLine.append(promptSpan, cmdText);
        cmdOutput?.appendChild(cmdLine);

        handleCommand(command);
        this.value = "";
      }
    });
  }

  if (cmdOutput) {
    print("AF-OS Portfolio Terminal");
    print("Type 'help' for commands.");
  }

  globalScope.fosMontereyTerminal = Object.freeze({
    print,
    handleCommand
  });
})(window);
