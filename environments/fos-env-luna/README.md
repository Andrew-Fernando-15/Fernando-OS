# Luna — Windows XP-Inspired Desktop (AndrewXP)

![AndrewXP Desktop Screenshot](assets/wallpapers/Home_screen.png)

A nostalgic, interactive Windows XP–style **web desktop (`fos-env-luna`)** inside **Fernando-OS** that doubles as Andrew Fernando's developer portfolio.  
It recreates the classic XP Luna experience with a dual-column Welcome screen, green Start button & All Programs menu, draggable/8-edge-resizable windows, XP Control Panel, persistent Virtual Filesystem (`C:\`) + Recycle Bin, read-only GitHub-backed `Local Disk (D:)`, Help & Support Center, an XP “Turn off computer” grayscale dialog, and a playful Command Prompt.

---

## Live Demo

- **Boot from Fernando-OS:** [https://Andrew-Fernando-15.github.io/Fernando-OS/boot-menu.html](https://Andrew-Fernando-15.github.io/Fernando-OS/boot-menu.html) ([Live Site](https://andrewfernando.pages.dev/boot-menu))

---

## Highlights

- Classic Windows XP Luna visual styling (wallpapers, taskbar, dual-column Start menu, XP windows & dialog frames)
- Persistent **Local Disk (`C:`)**, **My Documents**, and working **Recycle Bin** backed by IndexedDB (`fos-luna-vfs.js`)
- Live read-only **Local Disk (`D:`)** and **GitHub** app displaying `@Fateless-Shadow` repositories & rendered `README.md` documents via shared `core/fos-core-github-fs.js` and `core/fos-core-markdown.js`
- **Windows XP Help & Support Center** with 6 browsable categories and quick launch actions (`fos-luna-help.js`)
- System Tray with simulated Wi-Fi, Bluetooth, Volume slider, Battery indicator, Calendar/Clock popup, and info balloon
- Custom **XP “Turn off computer”** grayscale overlay dialog (`Shut Down`, `Restart`, `Log Off`)
- In-browser **Command Prompt** with built-in commands (`help`, `clear`, `dir`, `time`, `date`, `about`, `knock` mini-games)

---

## Tech Stack

- **HTML5 / CSS3 / Vanilla JS** — Strict IIFE-encapsulated modules (`fos-luna-*.js` & `fos-luna-*.css`) with zero cross-theme dependencies on `fos-env-monterey`.

---

## Running Locally

From the repository root (`Fernando-OS`), serve over HTTP and navigate to `boot-menu.html` -> **Luna** (`Windows XP-inspired`) or directly to `environments/fos-env-luna/boot.html`.
