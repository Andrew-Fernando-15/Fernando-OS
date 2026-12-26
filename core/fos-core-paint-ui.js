// =============================
// FERNANDO-OS CORE PAINT UI CONTROLLER
// Shared Windows XP Paint interface controller backed by fosCorePaintEngine.
// Supports multiple independent mounted instances (Monterey & Luna).
// =============================

(function initFosCorePaintUI(globalScope) {
  "use strict";

  const TOOL_META = [
    { id: "freeform", label: "Free-Form Select", hint: "Selects a free-form part of the picture to move, copy, or edit.", cursor: "crosshair" },
    { id: "select", label: "Select", hint: "Selects a rectangular part of the picture to move, copy, or edit.", cursor: "crosshair" },
    { id: "eraser", label: "Eraser/Color Eraser", hint: "Erases a portion of the picture using the background color (right-drag replaces foreground).", cursor: "cell" },
    { id: "fill", label: "Fill With Color", hint: "Fills an area with the current drawing color.", cursor: "crosshair" },
    { id: "picker", label: "Pick Color", hint: "Picks up a color from the picture for drawing.", cursor: "crosshair" },
    { id: "magnifier", label: "Magnifier", hint: "Changes the magnification.", cursor: "zoom-in" },
    { id: "pencil", label: "Pencil", hint: "Draws a free-form line one pixel wide.", cursor: "crosshair" },
    { id: "brush", label: "Brush", hint: "Draws using a brush with the selected shape and size.", cursor: "crosshair" },
    { id: "airbrush", label: "Airbrush", hint: "Draws using an airbrush of the selected size.", cursor: "crosshair" },
    { id: "text", label: "Text", hint: "Inserts text into the picture.", cursor: "text" },
    { id: "line", label: "Line", hint: "Draws a straight line with the selected line width.", cursor: "crosshair" },
    { id: "curve", label: "Curve", hint: "Drag line, then click/drag twice to bend the curve.", cursor: "crosshair" },
    { id: "rect", label: "Rectangle", hint: "Draws a rectangle with the selected fill style.", cursor: "crosshair" },
    { id: "polygon", label: "Polygon", hint: "Click to place corners; double-click or click start to close polygon.", cursor: "crosshair" },
    { id: "ellipse", label: "Ellipse", hint: "Draws an ellipse with the selected fill style.", cursor: "crosshair" },
    { id: "roundrect", label: "Rounded Rectangle", hint: "Draws a rounded rectangle with the selected fill style.", cursor: "crosshair" }
  ];

  function getToolSvg(id) {
    const svgs = {
      freeform: `<svg viewBox="0 0 16 16"><path d="M5 3C3 3 2 5 3 7c1 1.5 0 3.5 2 5s5 1 7-1 2-4 0-6-4.5-2-7-2z" fill="none" stroke="#111" stroke-width="1.3" stroke-dasharray="2.2 1.6"/></svg>`,
      select: `<svg viewBox="0 0 16 16"><rect x="2.5" y="3" width="11" height="10" fill="none" stroke="#111" stroke-width="1.3" stroke-dasharray="2.2 1.5"/></svg>`,
      eraser: `<svg viewBox="0 0 16 16"><path d="M4 11l5-6h4l-5 6H4z" fill="#fca5a5" stroke="#111" stroke-width="1.1"/><path d="M4 11v2h4l5-6V5" fill="#e2e8f0" stroke="#111" stroke-width="1.1"/></svg>`,
      fill: `<svg viewBox="0 0 16 16"><path d="M4 8l4.5-4.5 4.5 4.5L8.5 12.5 4 8z" fill="#93c5fd" stroke="#111" stroke-width="1.2"/><path d="M3 10.5c-.8 1.2-1 2.2 0 2.8s1.8-.3 1.2-2.2z" fill="#2563eb"/></svg>`,
      picker: `<svg viewBox="0 0 16 16"><path d="M10.5 2.5l3 3-1.4 1.4-1-1-5.6 5.6-2.5.7.7-2.5 5.6-5.6-1-1 2.2-1.6z" fill="#cbd5e1" stroke="#111" stroke-width="1.1"/></svg>`,
      magnifier: `<svg viewBox="0 0 16 16"><circle cx="6.8" cy="6.8" r="4" fill="#e0f2fe" stroke="#111" stroke-width="1.3"/><path d="M9.8 9.8L13.5 13.5" stroke="#111" stroke-width="1.8" stroke-linecap="round"/></svg>`,
      pencil: `<svg viewBox="0 0 16 16"><path d="M3 13l1-3.5L11 2.5l2.5 2.5L6.5 12 3 13z" fill="#fde047" stroke="#111" stroke-width="1.1"/><path d="M3 13l1.2-1.2" stroke="#111" stroke-width="1.4"/></svg>`,
      brush: `<svg viewBox="0 0 16 16"><path d="M12.5 2.5l1 1-5 6.5-1.5-1.2 5.5-6.3z" fill="#b45309" stroke="#111" stroke-width="1"/><path d="M7 9c-1.8 0-3 1.4-3 3.2 0 .6-.8 1-1.3 1.2 1.8.8 4.4.4 5.3-1.4.4-.9.1-2.2-1-3z" fill="#2563eb" stroke="#111" stroke-width="1"/></svg>`,
      airbrush: `<svg viewBox="0 0 16 16"><path d="M8 13V7l5-2v8H8z" fill="#cbd5e1" stroke="#111" stroke-width="1.1"/><circle cx="4" cy="5" r="0.8" fill="#111"/><circle cx="2.5" cy="7" r="0.8" fill="#111"/><circle cx="5.2" cy="7" r="0.8" fill="#111"/><circle cx="3.5" cy="9" r="0.8" fill="#111"/></svg>`,
      text: `<svg viewBox="0 0 16 16"><path d="M3.5 4.2V3h9v1.2M8 3v10M6 13h4" fill="none" stroke="#111" stroke-width="1.6" stroke-linecap="square"/></svg>`,
      line: `<svg viewBox="0 0 16 16"><line x1="3" y1="13" x2="13" y2="3" stroke="#111" stroke-width="1.8" stroke-linecap="round"/></svg>`,
      curve: `<svg viewBox="0 0 16 16"><path d="M2.5 11.5C4.5 3.5 11.5 12.5 13.5 4.5" fill="none" stroke="#111" stroke-width="1.6" stroke-linecap="round"/></svg>`,
      rect: `<svg viewBox="0 0 16 16"><rect x="2.5" y="4" width="11" height="8" fill="none" stroke="#111" stroke-width="1.4"/></svg>`,
      polygon: `<svg viewBox="0 0 16 16"><polygon points="3,11 5,4 12,3 13,9 8,13" fill="none" stroke="#111" stroke-width="1.3" stroke-linejoin="round"/></svg>`,
      ellipse: `<svg viewBox="0 0 16 16"><ellipse cx="8" cy="8" rx="5.5" ry="4" fill="none" stroke="#111" stroke-width="1.4"/></svg>`,
      roundrect: `<svg viewBox="0 0 16 16"><rect x="2.5" y="4" width="11" height="8" rx="2.5" fill="none" stroke="#111" stroke-width="1.4"/></svg>`
    };
    return svgs[id] || "";
  }

  function mount({
    containerEl,
    windowEl = null,
    appTitle = "Paint",
    onRequestClose = null,
    onTitleChange = null
  }) {
    if (!containerEl || !globalScope.fosCorePaintEngine) {
      return null;
    }

    const cleanupFns = [];
    const addListener = (target, ev, fn, opts) => {
      if (!target) return;
      target.addEventListener(ev, fn, opts);
      cleanupFns.push(() => target.removeEventListener(ev, fn, opts));
    };

    const root = document.createElement("div");
    root.className = "fos-paint-root";

    // Build Menu Bar
    const menubar = document.createElement("div");
    menubar.className = "fos-paint-menubar";
    menubar.setAttribute("role", "menubar");

    // Text Toolbar
    const textbar = document.createElement("div");
    textbar.className = "fos-paint-textbar hidden";

    // Main Area
    const mainArea = document.createElement("div");
    mainArea.className = "fos-paint-main";

    // Toolbox
    const toolbox = document.createElement("aside");
    toolbox.className = "fos-paint-toolbox";
    toolbox.setAttribute("aria-label", "Paint toolbox");

    const toolGrid = document.createElement("div");
    toolGrid.className = "fos-paint-tool-grid";

    const toolOptionsBox = document.createElement("div");
    toolOptionsBox.className = "fos-paint-tool-options";

    toolbox.append(toolGrid, toolOptionsBox);

    // Workspace & Stage
    const workspace = document.createElement("div");
    workspace.className = "fos-paint-workspace";

    const stage = document.createElement("div");
    stage.className = "fos-paint-stage";

    const mainCanvas = document.createElement("canvas");
    mainCanvas.className = "fos-paint-canvas";

    const overlayCanvas = document.createElement("canvas");
    overlayCanvas.className = "fos-paint-overlay-canvas";

    const pixelGrid = document.createElement("div");
    pixelGrid.className = "fos-paint-pixel-grid hidden";

    // Selection overlay box with 8 handles
    const selBox = document.createElement("div");
    selBox.className = "fos-paint-sel-box hidden";
    ["nw", "n", "ne", "e", "se", "s", "sw", "w"].forEach((dir) => {
      const h = document.createElement("div");
      h.className = "fos-paint-sel-handle";
      h.dataset.dir = dir;
      selBox.appendChild(h);
    });

    // Live Text Editor overlay
    const textEditor = document.createElement("textarea");
    textEditor.className = "fos-paint-text-editor hidden";
    textEditor.setAttribute("aria-label", "Text input");

    // Canvas resize handles (e, s, se)
    const handleE = document.createElement("div");
    handleE.className = "fos-paint-canvas-handle is-e";
    handleE.title = "Drag to resize width";
    const handleS = document.createElement("div");
    handleS.className = "fos-paint-canvas-handle is-s";
    handleS.title = "Drag to resize height";
    const handleSE = document.createElement("div");
    handleSE.className = "fos-paint-canvas-handle is-se";
    handleSE.title = "Drag to resize canvas";

    stage.append(mainCanvas, overlayCanvas, pixelGrid, selBox, textEditor, handleE, handleS, handleSE);
    workspace.appendChild(stage);
    mainArea.append(toolbox, workspace);

    // Bottom Color Palette Bar
    const paletteBar = document.createElement("div");
    paletteBar.className = "fos-paint-palette-bar";

    const activeColorsBtn = document.createElement("div");
    activeColorsBtn.className = "fos-paint-active-colors";
    activeColorsBtn.title = "Foreground / Background color (Click to swap, Double-click to edit)";
    const bgSwatchEl = document.createElement("div");
    bgSwatchEl.className = "fos-paint-swatch-bg";
    const fgSwatchEl = document.createElement("div");
    fgSwatchEl.className = "fos-paint-swatch-fg";
    activeColorsBtn.append(bgSwatchEl, fgSwatchEl);

    const swatchesEl = document.createElement("div");
    swatchesEl.className = "fos-paint-swatches";

    const paletteHint = document.createElement("span");
    paletteHint.className = "fos-paint-palette-hint";
    paletteHint.textContent = "Left-click: Foreground · Right-click: Background";

    paletteBar.append(activeColorsBtn, swatchesEl, paletteHint);

    // Status Bar
    const statusbar = document.createElement("div");
    statusbar.className = "fos-paint-statusbar";
    const statusHintCell = document.createElement("div");
    statusHintCell.className = "fos-paint-status-cell";
    const statusCoordCell = document.createElement("div");
    statusCoordCell.className = "fos-paint-status-cell";
    const statusDimCell = document.createElement("div");
    statusDimCell.className = "fos-paint-status-cell";
    statusbar.append(statusHintCell, statusCoordCell, statusDimCell);

    // Hidden File Input for Open...
    const fileInput = document.createElement("input");
    fileInput.type = "file";
    fileInput.accept = "image/png,image/jpeg,image/bmp,.png,.jpg,.jpeg,.bmp,.webp,.gif";
    fileInput.style.display = "none";

    // Modal Host
    const modalBackdrop = document.createElement("div");
    modalBackdrop.className = "fos-paint-modal-backdrop hidden";

    root.append(menubar, textbar, mainArea, paletteBar, statusbar, fileInput, modalBackdrop);
    containerEl.innerHTML = "";
    containerEl.appendChild(root);

    // View visibility flags
    let showToolBox = true;
    let showColorBox = true;
    let showStatusBar = true;
    let forceShowTextBar = false;
    let openMenuName = null;
    let activeTextBox = null; // { x, y } in canvas coordinates

    const engine = globalScope.fosCorePaintEngine.createEngine({
      canvas: mainCanvas,
      overlayCanvas,
      onStateChange: syncUI,
      onRequestTextBox: openOnCanvasTextBox
    });

    // -----------------------------
    // HELPER: COORDINATES & SYNC
    // -----------------------------
    function clientToCanvas(clientX, clientY) {
      const st = engine.getState();
      const rect = mainCanvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return { x: 0, y: 0 };
      const rx = ((clientX - rect.left) / rect.width) * st.width;
      const ry = ((clientY - rect.top) / rect.height) * st.height;
      return { x: rx, y: ry };
    }

    function syncTitle() {
      const st = engine.getState();
      const titleText = `${st.dirty ? "*" : ""}${st.documentName} - ${appTitle}`;
      if (typeof onTitleChange === "function") {
        onTitleChange(titleText);
      } else if (windowEl) {
        const span = windowEl.querySelector(".fos-paint-title-text");
        if (span) span.textContent = titleText;
      }
    }

    function renderToolOptions(st) {
      toolOptionsBox.innerHTML = "";
      const makeBtn = (html, active, title, onClick) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = `fos-paint-opt-item${active ? " is-active" : ""}`;
        b.title = title;
        b.innerHTML = html;
        b.addEventListener("click", onClick);
        toolOptionsBox.appendChild(b);
      };

      if (st.tool === "select" || st.tool === "freeform" || st.tool === "text") {
        makeBtn(`<span style="font-size:9px;font-weight:700;">Opaque</span>`, !st.transparentSelection, "Draw Opaque", () => engine.setTransparentSelection(false));
        makeBtn(`<span style="font-size:9px;">Transp.</span>`, st.transparentSelection, "Draw Transparent", () => engine.setTransparentSelection(true));
        return;
      }

      if (st.tool === "eraser") {
        [4, 6, 8, 12].forEach((sz) => {
          makeBtn(`<span style="display:inline-block;width:${Math.min(12, sz)}px;height:${Math.min(12, sz)}px;background:currentColor;"></span>`, st.eraserSize === sz, `Eraser ${sz}px`, () => engine.setEraserSize(sz));
        });
        return;
      }

      if (st.tool === "brush") {
        const variants = [
          { id: "circle-sm", label: "● 3", title: "Small Circle" },
          { id: "circle-md", label: "● 6", title: "Medium Circle" },
          { id: "circle-lg", label: "● 11", title: "Large Circle" },
          { id: "square-md", label: "■ 6", title: "Medium Square" },
          { id: "diag-r", label: "╱", title: "Diagonal Right" },
          { id: "diag-l", label: "╲", title: "Diagonal Left" }
        ];
        variants.forEach((v) => {
          makeBtn(`<span style="font-size:9.5px;line-height:1;">${v.label}</span>`, st.brushVariant === v.id, v.title, () => engine.setBrushVariant(v.id));
        });
        return;
      }

      if (st.tool === "airbrush") {
        [
          { s: 6, label: "Spray S" },
          { s: 12, label: "Spray M" },
          { s: 18, label: "Spray L" }
        ].forEach((v) => {
          makeBtn(`<span style="font-size:9px;">${v.label}</span>`, st.airbrushSize === v.s, v.label, () => engine.setAirbrushSize(v.s));
        });
        return;
      }

      if (st.tool === "magnifier") {
        [1, 2, 4, 6, 8].forEach((z) => {
          makeBtn(`<span style="font-size:9.5px;font-weight:700;">${z}x</span>`, st.zoom === z, `Zoom ${z}00%`, () => engine.setZoom(z));
        });
        return;
      }

      if (st.tool === "line" || st.tool === "curve") {
        [1, 2, 3, 4, 5].forEach((w) => {
          makeBtn(`<span style="display:block;width:28px;height:${w}px;background:currentColor;"></span>`, st.strokeWidth === w, `Line Width ${w}px`, () => engine.setStrokeWidth(w));
        });
        return;
      }

      if (["rect", "polygon", "ellipse", "roundrect"].includes(st.tool)) {
        makeBtn(`<span style="display:inline-block;width:24px;height:10px;border:1.5px solid currentColor;"></span>`, st.shapeFillMode === "outline", "Outline only", () => engine.setShapeFillMode("outline"));
        makeBtn(`<span style="display:inline-block;width:24px;height:10px;border:1.5px solid currentColor;background:#94a3b8;"></span>`, st.shapeFillMode === "fill-outline", "Fill + Outline", () => engine.setShapeFillMode("fill-outline"));
        makeBtn(`<span style="display:inline-block;width:24px;height:10px;background:currentColor;"></span>`, st.shapeFillMode === "solid-fill", "Solid Fill", () => engine.setShapeFillMode("solid-fill"));
        return;
      }

      makeBtn(`<span style="font-size:9px;opacity:0.7;">1 px</span>`, true, "Pencil 1px", () => {});
    }

    function syncUI(st = engine.getState()) {
      // Stage & Zoom dimensions
      const dispW = st.width * st.zoom;
      const dispH = st.height * st.zoom;
      stage.style.width = `${dispW}px`;
      stage.style.height = `${dispH}px`;
      mainCanvas.style.width = `${dispW}px`;
      mainCanvas.style.height = `${dispH}px`;
      overlayCanvas.style.width = `${dispW}px`;
      overlayCanvas.style.height = `${dispH}px`;

      // Pixel grid
      pixelGrid.classList.toggle("hidden", !(st.showGrid && st.zoom >= 3));
      pixelGrid.style.backgroundSize = `${st.zoom}px ${st.zoom}px`;

      // Cursor for canvas
      const meta = TOOL_META.find((t) => t.id === st.tool) || TOOL_META[6];
      mainCanvas.style.cursor = meta.cursor;

      // Tool buttons active state
      toolGrid.querySelectorAll(".fos-paint-tool-btn").forEach((btn) => {
        btn.classList.toggle("is-active", btn.dataset.paintTool === st.tool);
      });

      renderToolOptions(st);

      // Selection box
      if (st.selectionRect) {
        selBox.classList.remove("hidden");
        selBox.style.left = `${st.selectionRect.x * st.zoom}px`;
        selBox.style.top = `${st.selectionRect.y * st.zoom}px`;
        selBox.style.width = `${st.selectionRect.w * st.zoom}px`;
        selBox.style.height = `${st.selectionRect.h * st.zoom}px`;
      } else {
        selBox.classList.add("hidden");
      }

      // Colors
      fgSwatchEl.style.backgroundColor = st.fgColor;
      bgSwatchEl.style.backgroundColor = st.bgColor;

      // Status bar
      statusHintCell.textContent = meta.hint;
      if (st.selectionRect) {
        statusDimCell.textContent = `${st.selectionRect.w} × ${st.selectionRect.h}px`;
      } else {
        statusDimCell.textContent = `${st.width} × ${st.height}px${st.zoom > 1 ? ` · ${st.zoom * 100}%` : ""}`;
      }

      // Toolbars visibility
      toolbox.classList.toggle("hidden", !showToolBox);
      paletteBar.classList.toggle("hidden", !showColorBox);
      statusbar.classList.toggle("hidden", !showStatusBar);
      textbar.classList.toggle("hidden", !(st.tool === "text" || forceShowTextBar));

      syncTitle();
    }

    // -----------------------------
    // TEXT TOOLBOX & ON-CANVAS BOX
    // -----------------------------
    const fontSelect = document.createElement("select");
    ["Tahoma", "Arial", "Times New Roman", "Courier New", "Georgia"].forEach((f) => {
      const opt = document.createElement("option");
      opt.value = f;
      opt.textContent = f;
      fontSelect.appendChild(opt);
    });
    const sizeSelect = document.createElement("select");
    [10, 12, 14, 16, 20, 24, 28, 36, 48].forEach((sz) => {
      const opt = document.createElement("option");
      opt.value = String(sz);
      opt.textContent = `${sz}px`;
      if (sz === 16) opt.selected = true;
      sizeSelect.appendChild(opt);
    });
    const boldBtn = document.createElement("button");
    boldBtn.type = "button"; boldBtn.className = "fos-paint-textbar-btn"; boldBtn.innerHTML = "<b>B</b>";
    const italicBtn = document.createElement("button");
    italicBtn.type = "button"; italicBtn.className = "fos-paint-textbar-btn"; italicBtn.innerHTML = "<i>I</i>";
    const underlineBtn = document.createElement("button");
    underlineBtn.type = "button"; underlineBtn.className = "fos-paint-textbar-btn"; underlineBtn.innerHTML = "<u>U</u>";
    const commitTextBtn = document.createElement("button");
    commitTextBtn.type = "button"; commitTextBtn.className = "fos-paint-textbar-btn"; commitTextBtn.textContent = "Apply Text";

    const updateTextEditorPreviewStyle = () => {
      const st = engine.getState();
      textEditor.style.fontFamily = `"${st.textFont}", Tahoma, Arial, sans-serif`;
      textEditor.style.fontSize = `${st.textSize * st.zoom}px`;
      textEditor.style.fontWeight = st.textBold ? "bold" : "normal";
      textEditor.style.fontStyle = st.textItalic ? "italic" : "normal";
      textEditor.style.textDecoration = st.textUnderline ? "underline" : "none";
      textEditor.style.color = st.fgColor;
      textEditor.style.background = st.transparentSelection ? "transparent" : st.bgColor;
    };

    fontSelect.addEventListener("change", () => { engine.setTextStyle({ textFont: fontSelect.value }); updateTextEditorPreviewStyle(); });
    sizeSelect.addEventListener("change", () => { engine.setTextStyle({ textSize: Number(sizeSelect.value) }); updateTextEditorPreviewStyle(); });
    boldBtn.addEventListener("click", () => { const b = !engine.getState().textBold; engine.setTextStyle({ textBold: b }); boldBtn.classList.toggle("is-active", b); updateTextEditorPreviewStyle(); });
    italicBtn.addEventListener("click", () => { const b = !engine.getState().textItalic; engine.setTextStyle({ textItalic: b }); italicBtn.classList.toggle("is-active", b); updateTextEditorPreviewStyle(); });
    underlineBtn.addEventListener("click", () => { const b = !engine.getState().textUnderline; engine.setTextStyle({ textUnderline: b }); underlineBtn.classList.toggle("is-active", b); updateTextEditorPreviewStyle(); });

    function commitActiveTextBox() {
      if (!activeTextBox) return;
      const st = engine.getState();
      const val = textEditor.value;
      const w = Math.max(20, Math.round(textEditor.offsetWidth / st.zoom));
      const h = Math.max(20, Math.round(textEditor.offsetHeight / st.zoom));
      const coords = activeTextBox;
      activeTextBox = null;
      textEditor.value = "";
      textEditor.classList.add("hidden");
      if (val.trim()) {
        engine.commitText({
          x: coords.x,
          y: coords.y,
          w,
          h,
          text: val,
          fontFamily: st.textFont,
          fontSize: st.textSize,
          bold: st.textBold,
          italic: st.textItalic,
          underline: st.textUnderline
        });
      }
    }

    function openOnCanvasTextBox({ x, y }) {
      if (activeTextBox) {
        commitActiveTextBox();
        return;
      }
      const st = engine.getState();
      activeTextBox = { x: Math.round(x), y: Math.round(y) };
      textEditor.value = "";
      textEditor.style.left = `${activeTextBox.x * st.zoom}px`;
      textEditor.style.top = `${activeTextBox.y * st.zoom}px`;
      textEditor.style.width = `${Math.max(120, Math.round(140 * st.zoom))}px`;
      textEditor.style.height = `${Math.max(36, Math.round(38 * st.zoom))}px`;
      updateTextEditorPreviewStyle();
      textEditor.classList.remove("hidden");
      textEditor.focus();
    }

    commitTextBtn.addEventListener("click", commitActiveTextBox);
    textEditor.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        activeTextBox = null;
        textEditor.value = "";
        textEditor.classList.add("hidden");
      } else if (e.key === "Enter" && e.ctrlKey) {
        e.preventDefault();
        commitActiveTextBox();
      }
    });

    textbar.append(
      Object.assign(document.createElement("span"), { textContent: "Font:" }),
      fontSelect,
      sizeSelect,
      boldBtn,
      italicBtn,
      underlineBtn,
      commitTextBtn
    );

    // -----------------------------
    // BUILD TOOLBOX & COLOR SWATCHES
    // -----------------------------
    TOOL_META.forEach((tool) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "fos-paint-tool-btn";
      btn.dataset.paintTool = tool.id;
      btn.title = tool.label;
      btn.setAttribute("aria-label", tool.label);
      btn.innerHTML = getToolSvg(tool.id);
      btn.addEventListener("click", () => {
        if (activeTextBox && tool.id !== "text") commitActiveTextBox();
        engine.setTool(tool.id);
      });
      toolGrid.appendChild(btn);
    });

    engine.XP_PALETTE.forEach((hex) => {
      const sw = document.createElement("button");
      sw.type = "button";
      sw.className = "fos-paint-swatch";
      sw.style.backgroundColor = hex;
      sw.title = `${hex.toUpperCase()} (Left: Foreground, Right: Background)`;
      sw.setAttribute("aria-label", `Color ${hex}`);
      sw.addEventListener("click", () => engine.setFgColor(hex));
      sw.addEventListener("contextmenu", (e) => {
        e.preventDefault();
        engine.setBgColor(hex);
      });
      sw.addEventListener("dblclick", () => openCustomColorDialog(hex));
      swatchesEl.appendChild(sw);
    });

    activeColorsBtn.addEventListener("click", () => engine.swapColors());
    activeColorsBtn.addEventListener("dblclick", () => openCustomColorDialog(engine.getState().fgColor));

    // -----------------------------
    // MODAL DIALOG SYSTEM
    // -----------------------------
    function closeModal() {
      modalBackdrop.classList.add("hidden");
      modalBackdrop.innerHTML = "";
    }

    function openModal({ title, buildBody, buttons }) {
      closeModal();
      const box = document.createElement("div");
      box.className = "fos-paint-modal";
      box.setAttribute("role", "dialog");
      box.setAttribute("aria-label", title);

      const titleBar = document.createElement("div");
      titleBar.className = "fos-paint-modal-title";
      const tSpan = document.createElement("span");
      tSpan.textContent = title;
      const xBtn = document.createElement("button");
      xBtn.type = "button";
      xBtn.className = "fos-paint-xp-btn";
      xBtn.style.minWidth = "20px";
      xBtn.style.height = "18px";
      xBtn.style.padding = "0 4px";
      xBtn.textContent = "×";
      xBtn.addEventListener("click", closeModal);
      titleBar.append(tSpan, xBtn);

      const body = document.createElement("div");
      body.className = "fos-paint-modal-body";
      buildBody(body);

      const actions = document.createElement("div");
      actions.className = "fos-paint-modal-actions";
      (buttons || []).forEach((cfg) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = `fos-paint-xp-btn${cfg.primary ? " is-default" : ""}`;
        b.textContent = cfg.label;
        b.addEventListener("click", () => cfg.onClick?.(closeModal));
        actions.appendChild(b);
      });

      box.append(titleBar, body, actions);
      modalBackdrop.appendChild(box);
      modalBackdrop.classList.remove("hidden");
      box.querySelector("input, button.is-default")?.focus?.();
    }

    function showMessageModal(title, message) {
      openModal({
        title,
        buildBody: (body) => {
          const p = document.createElement("p");
          p.style.margin = "0";
          p.style.lineHeight = "1.45";
          p.textContent = message;
          body.appendChild(p);
        },
        buttons: [{ label: "OK", primary: true, onClick: (done) => done() }]
      });
    }

    function confirmUnsavedChanges(proceedFn) {
      const st = engine.getState();
      if (!st.dirty) {
        proceedFn();
        return;
      }
      openModal({
        title: appTitle,
        buildBody: (body) => {
          const p = document.createElement("p");
          p.style.margin = "0";
          p.textContent = `Save changes to ${st.documentName}?`;
          body.appendChild(p);
        },
        buttons: [
          {
            label: "Yes",
            primary: true,
            onClick: async (done) => {
              done();
              await performSave(st.documentFormat, true);
              proceedFn();
            }
          },
          {
            label: "No",
            onClick: (done) => {
              done();
              proceedFn();
            }
          },
          {
            label: "Cancel",
            onClick: (done) => done()
          }
        ]
      });
    }

    // -----------------------------
    // FILE OPERATIONS (NEW, OPEN, SAVE, SAVE AS)
    // -----------------------------
    function downloadBlob(blob, filename) {
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }

    async function performSave(format = engine.getState().documentFormat, silentSave = false) {
      commitActiveTextBox();
      if (!silentSave && engine.getState().documentName === "untitled") {
        openSaveAsDialog();
        return;
      }
      const res = await engine.exportFile(format);
      downloadBlob(res.blob, res.filename);
      statusHintCell.textContent = `Saved ${res.filename}`;
    }

    function openSaveAsDialog() {
      commitActiveTextBox();
      const st = engine.getState();
      let nameInput;
      let fmtSelect;
      openModal({
        title: "Save As",
        buildBody: (body) => {
          const r1 = document.createElement("div");
          r1.className = "fos-paint-modal-row";
          r1.innerHTML = `<label>File name:</label>`;
          nameInput = document.createElement("input");
          nameInput.type = "text";
          nameInput.value = st.documentName || "untitled";
          r1.appendChild(nameInput);

          const r2 = document.createElement("div");
          r2.className = "fos-paint-modal-row";
          r2.innerHTML = `<label>Save as type:</label>`;
          fmtSelect = document.createElement("select");
          [
            { value: "png", label: "PNG (*.PNG)" },
            { value: "jpeg", label: "JPEG (*.JPG;*.JPEG)" },
            { value: "bmp", label: "24-bit Bitmap (*.BMP)" }
          ].forEach((o) => {
            const opt = document.createElement("option");
            opt.value = o.value;
            opt.textContent = o.label;
            if (o.value === st.documentFormat) opt.selected = true;
            fmtSelect.appendChild(opt);
          });
          r2.appendChild(fmtSelect);
          body.append(r1, r2);
        },
        buttons: [
          {
            label: "Save",
            primary: true,
            onClick: async (done) => {
              const cleanName = (nameInput.value || "untitled").trim().replace(/[\\/:*?"<>|]/g, "_") || "untitled";
              const fmt = fmtSelect.value;
              engine.setDocumentMeta(cleanName, fmt);
              const res = await engine.exportFile(fmt);
              downloadBlob(res.blob, res.filename);
              statusHintCell.textContent = `Saved ${res.filename}`;
              done();
            }
          },
          { label: "Cancel", onClick: (done) => done() }
        ]
      });
    }

    function triggerNewDocument() {
      commitActiveTextBox();
      confirmUnsavedChanges(() => {
        engine.newDocument({ width: 640, height: 400 });
        statusHintCell.textContent = "Created new canvas.";
      });
    }

    function triggerOpenFile() {
      commitActiveTextBox();
      confirmUnsavedChanges(() => {
        fileInput.value = "";
        fileInput.click();
      });
    }

    fileInput.addEventListener("change", () => {
      const file = fileInput.files && fileInput.files[0];
      if (!file) return;
      const extMatch = file.name.toLowerCase().match(/\.(png|jpe?g|bmp|webp|gif)$/);
      const isSupportedMime = /^image\/(png|jpeg|bmp|x-ms-bmp|webp|gif)$/i.test(file.type || "");
      if (!extMatch && !isSupportedMime) {
        showMessageModal(appTitle, `Unsupported file format "${file.name}". Please choose a PNG, JPEG, or BMP image.`);
        return;
      }

      const fmt = extMatch && (extMatch[1] === "jpg" || extMatch[1] === "jpeg")
        ? "jpeg"
        : (extMatch && extMatch[1] === "bmp" ? "bmp" : "png");
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        try {
          engine.loadImageElement(img, file.name, fmt);
          statusHintCell.textContent = `Opened ${file.name}`;
        } catch (err) {
          showMessageModal(appTitle, `Paint cannot open "${file.name}": ${err.message}`);
        } finally {
          URL.revokeObjectURL(url);
        }
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        showMessageModal(appTitle, `Paint cannot read "${file.name}". The file may be corrupted or an unsupported image format.`);
      };
      img.src = url;
    });

    // -----------------------------
    // DIALOGS: ATTRIBUTES, FLIP/ROTATE, STRETCH/SKEW, CUSTOM COLOR, HELP
    // -----------------------------
    function openAttributesDialog() {
      const st = engine.getState();
      let wInput, hInput;
      openModal({
        title: "Attributes",
        buildBody: (body) => {
          const r1 = document.createElement("div");
          r1.className = "fos-paint-modal-row";
          r1.innerHTML = `<label>Width (px):</label>`;
          wInput = document.createElement("input");
          wInput.type = "number"; wInput.min = "16"; wInput.max = "2048"; wInput.value = String(st.width);
          r1.appendChild(wInput);

          const r2 = document.createElement("div");
          r2.className = "fos-paint-modal-row";
          r2.innerHTML = `<label>Height (px):</label>`;
          hInput = document.createElement("input");
          hInput.type = "number"; hInput.min = "16"; hInput.max = "2048"; hInput.value = String(st.height);
          r2.appendChild(hInput);
          body.append(r1, r2);
        },
        buttons: [
          {
            label: "Default",
            onClick: () => { wInput.value = "640"; hInput.value = "400"; }
          },
          {
            label: "OK",
            primary: true,
            onClick: (done) => {
              engine.resizeCanvas(Number(wInput.value), Number(hInput.value));
              done();
            }
          },
          { label: "Cancel", onClick: (done) => done() }
        ]
      });
    }

    function openFlipRotateDialog() {
      let selected = "flip-h";
      openModal({
        title: "Flip and Rotate",
        buildBody: (body) => {
          const opts = [
            { value: "flip-h", label: "Flip horizontal" },
            { value: "flip-v", label: "Flip vertical" },
            { value: "rot-90", label: "Rotate by angle: 90° clockwise" },
            { value: "rot-180", label: "Rotate by angle: 180°" },
            { value: "rot-270", label: "Rotate by angle: 270° (90° CCW)" }
          ];
          opts.forEach((opt, idx) => {
            const lbl = document.createElement("label");
            lbl.style.display = "flex";
            lbl.style.alignItems = "center";
            lbl.style.gap = "8px";
            lbl.style.cursor = "pointer";
            const r = document.createElement("input");
            r.type = "radio"; r.name = "fos-paint-fr"; r.value = opt.value;
            if (idx === 0) r.checked = true;
            r.addEventListener("change", () => { selected = opt.value; });
            lbl.append(r, document.createTextNode(opt.label));
            body.appendChild(lbl);
          });
        },
        buttons: [
          {
            label: "OK",
            primary: true,
            onClick: (done) => {
              if (selected === "flip-h") engine.flipHorizontal();
              else if (selected === "flip-v") engine.flipVertical();
              else if (selected === "rot-90") engine.rotate(90);
              else if (selected === "rot-180") engine.rotate(180);
              else if (selected === "rot-270") engine.rotate(270);
              done();
            }
          },
          { label: "Cancel", onClick: (done) => done() }
        ]
      });
    }

    function openStretchSkewDialog() {
      let sxIn, syIn, kxIn, kyIn;
      const makeField = (body, label, val, min, max) => {
        const row = document.createElement("div");
        row.className = "fos-paint-modal-row";
        row.innerHTML = `<label>${label}</label>`;
        const inp = document.createElement("input");
        inp.type = "number"; inp.value = String(val); inp.min = String(min); inp.max = String(max);
        row.appendChild(inp);
        body.appendChild(row);
        return inp;
      };
      openModal({
        title: "Stretch and Skew",
        buildBody: (body) => {
          sxIn = makeField(body, "Stretch Horizontal (%):", 100, 10, 500);
          syIn = makeField(body, "Stretch Vertical (%):", 100, 10, 500);
          kxIn = makeField(body, "Skew Horizontal (deg):", 0, -80, 80);
          kyIn = makeField(body, "Skew Vertical (deg):", 0, -80, 80);
        },
        buttons: [
          {
            label: "OK",
            primary: true,
            onClick: (done) => {
              engine.stretchAndSkew({
                scaleX: Number(sxIn.value),
                scaleY: Number(syIn.value),
                skewX: Number(kxIn.value),
                skewY: Number(kyIn.value)
              });
              done();
            }
          },
          { label: "Cancel", onClick: (done) => done() }
        ]
      });
    }

    function openCustomColorDialog(initialHex = engine.getState().fgColor) {
      let picker, targetSel;
      openModal({
        title: "Edit Colors",
        buildBody: (body) => {
          const r1 = document.createElement("div");
          r1.className = "fos-paint-modal-row";
          r1.innerHTML = `<label>Custom Color:</label>`;
          picker = document.createElement("input");
          picker.type = "color";
          picker.value = /^#[0-9a-f]{6}$/i.test(initialHex) ? initialHex : "#000000";
          picker.style.width = "120px";
          picker.style.height = "28px";
          r1.appendChild(picker);

          const r2 = document.createElement("div");
          r2.className = "fos-paint-modal-row";
          r2.innerHTML = `<label>Apply to:</label>`;
          targetSel = document.createElement("select");
          [
            { v: "fg", l: "Foreground (Left-click)" },
            { v: "bg", l: "Background (Right-click)" }
          ].forEach((o) => {
            const opt = document.createElement("option");
            opt.value = o.v; opt.textContent = o.l;
            targetSel.appendChild(opt);
          });
          r2.appendChild(targetSel);
          body.append(r1, r2);
        },
        buttons: [
          {
            label: "OK",
            primary: true,
            onClick: (done) => {
              if (targetSel.value === "bg") engine.setBgColor(picker.value);
              else engine.setFgColor(picker.value);
              done();
            }
          },
          { label: "Cancel", onClick: (done) => done() }
        ]
      });
    }

    function openHelpDialog() {
      openModal({
        title: `Help Topics — ${appTitle}`,
        buildBody: (body) => {
          const wrap = document.createElement("div");
          wrap.style.fontSize = "11px";
          wrap.style.lineHeight = "1.45";
          wrap.innerHTML = `
            <p style="margin:0 0 6px;"><strong>Classic Windows XP Paint Quick Reference</strong></p>
            <ul style="margin:0;padding-left:16px;">
              <li><strong>Colors:</strong> Left-click a palette swatch for Foreground; right-click for Background. Right-drag draws in Background color.</li>
              <li><strong>Selections:</strong> Drag with Select or Free-Form Select, then drag inside to move or drag handles to resize. Toggle Transparent vs Opaque in the toolbox options.</li>
              <li><strong>Curve:</strong> Drag to draw a straight line, then click/drag twice to set the two curve bends.</li>
              <li><strong>Polygon:</strong> Click points to add segments; double-click or click near the start point to close.</li>
              <li><strong>Shortcuts:</strong> Ctrl+Z Undo, Ctrl+Y Redo, Ctrl+X/C/V Cut/Copy/Paste, Ctrl+A Select All, Ctrl+S Save, Del Clear Selection.</li>
            </ul>
          `;
          body.appendChild(wrap);
        },
        buttons: [{ label: "Close", primary: true, onClick: (done) => done() }]
      });
    }

    // -----------------------------
    // CLASSIC MENU BAR BUILDER
    // -----------------------------
    const MENUS = [
      {
        name: "File",
        items: () => [
          { label: "New", shortcut: "Ctrl+N", action: triggerNewDocument },
          { label: "Open...", shortcut: "Ctrl+O", action: triggerOpenFile },
          { label: "Save", shortcut: "Ctrl+S", action: () => performSave(engine.getState().documentFormat, false) },
          { label: "Save As...", shortcut: "Ctrl+Shift+S", action: openSaveAsDialog },
          { sep: true },
          { label: "Exit", action: requestClose }
        ]
      },
      {
        name: "Edit",
        items: () => {
          const st = engine.getState();
          return [
            { label: "Undo", shortcut: "Ctrl+Z", disabled: !st.canUndo, action: () => engine.undo() },
            { label: "Repeat", shortcut: "Ctrl+Y", disabled: !st.canRedo, action: () => engine.redo() },
            { sep: true },
            { label: "Cut", shortcut: "Ctrl+X", disabled: !st.hasSelection, action: () => engine.cutSelection() },
            { label: "Copy", shortcut: "Ctrl+C", disabled: !st.hasSelection, action: () => engine.copySelection() },
            { label: "Paste", shortcut: "Ctrl+V", disabled: !st.hasClipboard, action: () => engine.pasteSelection() },
            { label: "Clear Selection", shortcut: "Del", disabled: !st.hasSelection, action: () => engine.clearSelection() },
            { label: "Select All", shortcut: "Ctrl+A", action: () => engine.selectAll() }
          ];
        }
      },
      {
        name: "View",
        items: () => {
          const st = engine.getState();
          return [
            { label: "Tool Box", checked: showToolBox, action: () => { showToolBox = !showToolBox; syncUI(); } },
            { label: "Color Box", checked: showColorBox, action: () => { showColorBox = !showColorBox; syncUI(); } },
            { label: "Status Bar", checked: showStatusBar, action: () => { showStatusBar = !showStatusBar; syncUI(); } },
            { label: "Text Toolbar", checked: forceShowTextBar || st.tool === "text", action: () => { forceShowTextBar = !forceShowTextBar; syncUI(); } },
            { sep: true },
            { label: "Zoom: Normal Size (100%)", checked: st.zoom === 1, action: () => engine.setZoom(1) },
            { label: "Zoom: 200%", checked: st.zoom === 2, action: () => engine.setZoom(2) },
            { label: "Zoom: Large Size (400%)", checked: st.zoom === 4, action: () => engine.setZoom(4) },
            { label: "Zoom: 600%", checked: st.zoom === 6, action: () => engine.setZoom(6) },
            { label: "Zoom: 800%", checked: st.zoom === 8, action: () => engine.setZoom(8) },
            { label: "Show Grid", checked: st.showGrid, action: () => engine.setShowGrid(!st.showGrid) }
          ];
        }
      },
      {
        name: "Image",
        items: () => {
          const st = engine.getState();
          return [
            { label: "Flip/Rotate...", action: openFlipRotateDialog },
            { label: "Stretch/Skew...", action: openStretchSkewDialog },
            { label: "Invert Colors", shortcut: "Ctrl+I", action: () => engine.invertColors() },
            { label: "Attributes...", action: openAttributesDialog },
            { label: "Clear Image", shortcut: "Ctrl+Shift+N", action: () => engine.clearImage() },
            { sep: true },
            { label: "Draw Opaque", checked: !st.transparentSelection, action: () => engine.setTransparentSelection(!st.transparentSelection) }
          ];
        }
      },
      {
        name: "Colors",
        items: () => [
          { label: "Edit Colors...", action: () => openCustomColorDialog(engine.getState().fgColor) },
          { label: "Swap Foreground / Background", action: () => engine.swapColors() }
        ]
      },
      {
        name: "Help",
        items: () => [
          { label: "Help Topics", action: openHelpDialog },
          { sep: true },
          { label: `About ${appTitle}`, action: () => showMessageModal(`About ${appTitle}`, `${appTitle} — Classic Windows XP Paint implementation shared across Fernando-OS Monterey and Luna.`) }
        ]
      }
    ];

    const menuWraps = [];
    function closeAllMenus() {
      openMenuName = null;
      menuWraps.forEach(({ trigger, dropdown }) => {
        trigger.classList.remove("is-open");
        dropdown.classList.add("hidden");
      });
    }

    function openMenuDropdown(menuDef, trigger, dropdown) {
      closeAllMenus();
      openMenuName = menuDef.name;
      trigger.classList.add("is-open");
      dropdown.innerHTML = "";
      menuDef.items().forEach((item) => {
        if (item.sep) {
          const s = document.createElement("div");
          s.className = "fos-paint-menu-sep";
          dropdown.appendChild(s);
          return;
        }
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "fos-paint-menu-item";
        btn.disabled = Boolean(item.disabled);
        const chk = document.createElement("span");
        chk.className = "fos-paint-menu-check";
        chk.textContent = item.checked ? "✓" : "";
        const lbl = document.createElement("span");
        lbl.textContent = item.label;
        const sc = document.createElement("span");
        sc.className = "fos-paint-menu-shortcut";
        sc.textContent = item.shortcut || "";
        btn.append(chk, lbl, sc);
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          closeAllMenus();
          item.action?.();
        });
        dropdown.appendChild(btn);
      });
      dropdown.classList.remove("hidden");
    }

    MENUS.forEach((menuDef) => {
      const wrap = document.createElement("div");
      wrap.className = "fos-paint-menu-wrap";
      const trigger = document.createElement("button");
      trigger.type = "button";
      trigger.className = "fos-paint-menu-trigger";
      trigger.textContent = menuDef.name;
      const dropdown = document.createElement("div");
      dropdown.className = "fos-paint-dropdown hidden";
      trigger.addEventListener("click", (e) => {
        e.stopPropagation();
        if (openMenuName === menuDef.name) closeAllMenus();
        else openMenuDropdown(menuDef, trigger, dropdown);
      });
      trigger.addEventListener("mouseenter", () => {
        if (openMenuName && openMenuName !== menuDef.name) {
          openMenuDropdown(menuDef, trigger, dropdown);
        }
      });
      wrap.append(trigger, dropdown);
      menubar.appendChild(wrap);
      menuWraps.push({ menuDef, trigger, dropdown });
    });

    addListener(document, "click", closeAllMenus);

    // -----------------------------
    // CANVAS DRAWING POINTER EVENTS
    // -----------------------------
    let drawingPointerId = null;
    mainCanvas.addEventListener("contextmenu", (e) => e.preventDefault());

    mainCanvas.addEventListener("pointerdown", (e) => {
      if (e.button !== 0 && e.button !== 2) return;
      e.preventDefault();
      closeAllMenus();
      if (activeTextBox && engine.getState().tool !== "text") {
        commitActiveTextBox();
      }
      drawingPointerId = e.pointerId;
      try { mainCanvas.setPointerCapture?.(e.pointerId); } catch (_) {}
      const pt = clientToCanvas(e.clientX, e.clientY);
      engine.onPointerDown(pt.x, pt.y, {
        button: e.button,
        shiftKey: e.shiftKey,
        detail: e.detail || 1
      });
    });

    mainCanvas.addEventListener("pointermove", (e) => {
      const pt = clientToCanvas(e.clientX, e.clientY);
      const st = engine.getState();
      const px = Math.max(0, Math.min(st.width - 1, Math.floor(pt.x)));
      const py = Math.max(0, Math.min(st.height - 1, Math.floor(pt.y)));
      statusCoordCell.textContent = `${px}, ${py}`;
      if (drawingPointerId !== null && e.pointerId === drawingPointerId) {
        engine.onPointerMove(pt.x, pt.y, { shiftKey: e.shiftKey });
      }
    });

    mainCanvas.addEventListener("pointerleave", () => {
      if (drawingPointerId === null) {
        statusCoordCell.textContent = "";
      }
    });

    const endDrawingPointer = (e) => {
      if (drawingPointerId === null || (e.pointerId !== undefined && e.pointerId !== drawingPointerId)) return;
      const pt = clientToCanvas(e.clientX, e.clientY);
      drawingPointerId = null;
      try { mainCanvas.releasePointerCapture?.(e.pointerId); } catch (_) {}
      engine.onPointerUp(pt.x, pt.y, { shiftKey: e.shiftKey });
    };
    addListener(mainCanvas, "pointerup", endDrawingPointer);
    addListener(mainCanvas, "pointercancel", endDrawingPointer);

    // -----------------------------
    // SELECTION BOX MOVE & 8-HANDLE RESIZE
    // -----------------------------
    let selDrag = null;
    selBox.addEventListener("pointerdown", (e) => {
      if (e.button !== 0) return;
      e.preventDefault();
      e.stopPropagation();
      const st = engine.getState();
      if (!st.selectionRect) return;
      const handleEl = e.target.closest(".fos-paint-sel-handle");
      selDrag = {
        pointerId: e.pointerId,
        mode: handleEl ? handleEl.dataset.dir : "move",
        startX: e.clientX,
        startY: e.clientY,
        orig: { ...st.selectionRect },
        zoom: st.zoom
      };
      try { selBox.setPointerCapture?.(e.pointerId); } catch (_) {}
    });

    addListener(globalScope, "pointermove", (e) => {
      if (!selDrag || (e.pointerId !== undefined && e.pointerId !== selDrag.pointerId)) return;
      const dx = Math.round((e.clientX - selDrag.startX) / selDrag.zoom);
      const dy = Math.round((e.clientY - selDrag.startY) / selDrag.zoom);
      const o = selDrag.orig;
      if (selDrag.mode === "move") {
        engine.moveSelection(o.x + dx, o.y + dy);
        return;
      }
      let nx = o.x, ny = o.y, nw = o.w, nh = o.h;
      if (selDrag.mode.includes("e")) nw = Math.max(4, o.w + dx);
      if (selDrag.mode.includes("s")) nh = Math.max(4, o.h + dy);
      if (selDrag.mode.includes("w")) {
        const nextW = Math.max(4, o.w - dx);
        nx = o.x + (o.w - nextW);
        nw = nextW;
      }
      if (selDrag.mode.includes("n")) {
        const nextH = Math.max(4, o.h - dy);
        ny = o.y + (o.h - nextH);
        nh = nextH;
      }
      engine.resizeSelection(nx, ny, nw, nh);
    });

    const endSelDrag = (e) => {
      if (!selDrag || (e.pointerId !== undefined && e.pointerId !== selDrag.pointerId)) return;
      selDrag = null;
    };
    addListener(globalScope, "pointerup", endSelDrag);
    addListener(globalScope, "pointercancel", endSelDrag);

    // -----------------------------
    // CANVAS PERIMETER RESIZE HANDLES
    // -----------------------------
    let canvasDrag = null;
    const attachCanvasHandle = (el, mode) => {
      el.addEventListener("pointerdown", (e) => {
        if (e.button !== 0) return;
        e.preventDefault();
        e.stopPropagation();
        const st = engine.getState();
        canvasDrag = {
          pointerId: e.pointerId,
          mode,
          startX: e.clientX,
          startY: e.clientY,
          origW: st.width,
          origH: st.height,
          zoom: st.zoom
        };
      });
    };
    attachCanvasHandle(handleE, "e");
    attachCanvasHandle(handleS, "s");
    attachCanvasHandle(handleSE, "se");

    addListener(globalScope, "pointermove", (e) => {
      if (!canvasDrag || (e.pointerId !== undefined && e.pointerId !== canvasDrag.pointerId)) return;
      const dx = Math.round((e.clientX - canvasDrag.startX) / canvasDrag.zoom);
      const dy = Math.round((e.clientY - canvasDrag.startY) / canvasDrag.zoom);
      const tw = canvasDrag.mode.includes("e") ? Math.max(16, canvasDrag.origW + dx) : canvasDrag.origW;
      const th = canvasDrag.mode.includes("s") ? Math.max(16, canvasDrag.origH + dy) : canvasDrag.origH;
      statusDimCell.textContent = `${tw} × ${th}px`;
    });

    const endCanvasDrag = (e) => {
      if (!canvasDrag || (e.pointerId !== undefined && e.pointerId !== canvasDrag.pointerId)) return;
      const dx = Math.round((e.clientX - canvasDrag.startX) / canvasDrag.zoom);
      const dy = Math.round((e.clientY - canvasDrag.startY) / canvasDrag.zoom);
      const tw = canvasDrag.mode.includes("e") ? Math.max(16, canvasDrag.origW + dx) : canvasDrag.origW;
      const th = canvasDrag.mode.includes("s") ? Math.max(16, canvasDrag.origH + dy) : canvasDrag.origH;
      canvasDrag = null;
      engine.resizeCanvas(tw, th);
    };
    addListener(globalScope, "pointerup", endCanvasDrag);
    addListener(globalScope, "pointercancel", endCanvasDrag);

    // -----------------------------
    // KEYBOARD SHORTCUTS (WHEN PAINT WINDOW FOCUSED)
    // -----------------------------
    addListener(document, "keydown", (e) => {
      if (!windowEl || windowEl.classList.contains("hidden")) return;
      const isFocusedWin = windowEl.classList.contains("window-active") || windowEl.contains(document.activeElement);
      if (!isFocusedWin) return;
      const activeTag = document.activeElement?.tagName;
      if (activeTag === "INPUT" || activeTag === "TEXTAREA" || activeTag === "SELECT") return;
      if (!modalBackdrop.classList.contains("hidden")) {
        if (e.key === "Escape") closeModal();
        return;
      }

      const mod = e.ctrlKey || e.metaKey;
      const k = e.key.toLowerCase();
      if (mod && k === "z") { e.preventDefault(); engine.undo(); }
      else if (mod && k === "y") { e.preventDefault(); engine.redo(); }
      else if (mod && k === "x") { e.preventDefault(); engine.cutSelection(); }
      else if (mod && k === "c") { e.preventDefault(); engine.copySelection(); }
      else if (mod && k === "v") { e.preventDefault(); engine.pasteSelection(); }
      else if (mod && k === "a") { e.preventDefault(); engine.selectAll(); }
      else if (mod && k === "i") { e.preventDefault(); engine.invertColors(); }
      else if (mod && k === "n") {
        e.preventDefault();
        if (e.shiftKey) engine.clearImage();
        else triggerNewDocument();
      } else if (mod && k === "o") { e.preventDefault(); triggerOpenFile(); }
      else if (mod && k === "s") {
        e.preventDefault();
        if (e.shiftKey) openSaveAsDialog();
        else performSave(engine.getState().documentFormat, false);
      } else if (e.key === "Delete") {
        if (engine.getState().hasSelection) {
          e.preventDefault();
          engine.clearSelection();
        }
      } else if (e.key === "Escape") {
        closeAllMenus();
        engine.cancelTransientSessions();
        if (engine.getState().hasSelection) engine.commitSelection();
      }
    });

    function requestClose() {
      commitActiveTextBox();
      confirmUnsavedChanges(() => {
        if (typeof onRequestClose === "function") {
          onRequestClose();
        }
      });
    }

    syncUI(engine.getState());

    return {
      getEngine: () => engine,
      getRoot: () => root,
      openFileDialog: triggerOpenFile,
      triggerNew: triggerNewDocument,
      triggerSaveAs: openSaveAsDialog,
      requestClose,
      confirmUnsavedChanges,
      syncUI: () => syncUI(engine.getState()),
      destroy: () => {
        cleanupFns.forEach((fn) => fn());
        cleanupFns.length = 0;
        engine.dispose();
        containerEl.innerHTML = "";
      }
    };
  }

  globalScope.fosCorePaintUI = Object.freeze({
    mount
  });
})(window);
