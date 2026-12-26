// =============================
// FERNANDO-OS CORE PAINT DRAWING ENGINE
// Shared, UI-independent Windows XP Paint engine (Canvas 2D + pixel BMP encoder).
// Every call to createEngine() allocates isolated instance state, history, and clipboard.
// =============================

(function initFosCorePaintEngine(globalScope) {
  "use strict";

  const XP_PALETTE = Object.freeze([
    "#000000", "#808080", "#800000", "#808000", "#008000", "#008080", "#000080", "#800080",
    "#808040", "#004040", "#0080ff", "#004080", "#4000ff", "#804000",
    "#ffffff", "#c0c0c0", "#ff0000", "#ffff00", "#00ff00", "#00ffff", "#0000ff", "#ff00ff",
    "#ffff80", "#00ff80", "#80ffff", "#8080ff", "#ff0080", "#ff8040"
  ]);

  const MAX_HISTORY = 30;
  const MIN_CANVAS_DIM = 16;
  const MAX_CANVAS_DIM = 2048;

  function clamp(val, min, max) {
    return val < min ? min : (val > max ? max : val);
  }

  function hexToRgba(hex) {
    const clean = String(hex || "#000000").replace(/^#/, "");
    let full = clean;
    if (clean.length === 3) {
      full = clean[0] + clean[0] + clean[1] + clean[1] + clean[2] + clean[2];
    }
    const num = parseInt(full.slice(0, 6), 16);
    if (!Number.isFinite(num)) return [0, 0, 0, 255];
    return [(num >> 16) & 255, (num >> 8) & 255, num & 255, 255];
  }

  function rgbaToHex(r, g, b) {
    const toHex = (n) => clamp(n | 0, 0, 255).toString(16).padStart(2, "0");
    return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
  }

  // Pure-JS uncompressed 24-bit Windows BMP encoder (BM header + BGR bottom-up scanlines)
  function encodeBmpBlob(imageData) {
    const w = imageData.width;
    const h = imageData.height;
    const rowSize = Math.floor((24 * w + 31) / 32) * 4;
    const pixelArraySize = rowSize * h;
    const fileSize = 54 + pixelArraySize;
    const buf = new ArrayBuffer(fileSize);
    const dv = new DataView(buf);
    const bytes = new Uint8Array(buf);

    // BITMAPFILEHEADER (14 bytes)
    dv.setUint8(0, 0x42); // 'B'
    dv.setUint8(1, 0x4d); // 'M'
    dv.setUint32(2, fileSize, true);
    dv.setUint32(6, 0, true);
    dv.setUint32(10, 54, true);

    // BITMAPINFOHEADER (40 bytes)
    dv.setUint32(14, 40, true);
    dv.setInt32(18, w, true);
    dv.setInt32(22, h, true);
    dv.setUint16(26, 1, true);
    dv.setUint16(28, 24, true);
    dv.setUint32(30, 0, true);
    dv.setUint32(34, pixelArraySize, true);
    dv.setInt32(38, 2835, true);
    dv.setInt32(42, 2835, true);
    dv.setUint32(46, 0, true);
    dv.setUint32(50, 0, true);

    const src = imageData.data;
    for (let y = 0; y < h; y++) {
      const srcY = h - 1 - y;
      const dstRow = 54 + y * rowSize;
      for (let x = 0; x < w; x++) {
        const sIdx = (srcY * w + x) * 4;
        const dIdx = dstRow + x * 3;
        bytes[dIdx] = src[sIdx + 2];     // B
        bytes[dIdx + 1] = src[sIdx + 1]; // G
        bytes[dIdx + 2] = src[sIdx];     // R
      }
    }
    return new Blob([buf], { type: "image/bmp" });
  }

  function createEngine(options = {}) {
    const mainCanvas = options.canvas || document.createElement("canvas");
    const overlayCanvas = options.overlayCanvas || document.createElement("canvas");
    const mainCtx = mainCanvas.getContext("2d", { willReadFrequently: true });
    const overlayCtx = overlayCanvas.getContext("2d", { willReadFrequently: true });
    const onStateChange = typeof options.onStateChange === "function" ? options.onStateChange : () => {};
    const onRequestTextBox = typeof options.onRequestTextBox === "function" ? options.onRequestTextBox : null;

    const state = {
      width: clamp(options.width || 640, MIN_CANVAS_DIM, MAX_CANVAS_DIM),
      height: clamp(options.height || 400, MIN_CANVAS_DIM, MAX_CANVAS_DIM),
      tool: "pencil",
      prevDrawTool: "pencil",
      fgColor: "#000000",
      bgColor: "#ffffff",
      brushVariant: "circle-md",
      eraserSize: 8,
      airbrushSize: 12,
      strokeWidth: 2,
      shapeFillMode: "outline",
      transparentSelection: false,
      zoom: 1,
      showGrid: false,
      documentName: "untitled",
      documentFormat: "png",
      dirty: false,
      textFont: "Tahoma",
      textSize: 16,
      textBold: false,
      textItalic: false,
      textUnderline: false
    };

    let undoStack = [];
    let redoStack = [];
    let clipboard = null; // { width, height, data, mask }
    let selection = null; // { x, y, w, h, origW, origH, imageData, mask }

    let activeGesture = null; // { kind, button, startX, startY, lastX, lastY, shift, snapshot, ... }
    let curveSession = null;  // { p0, p3, c1, c2, phase, color, width }
    let polySession = null;   // { points: [{x,y}], button, shift, previewPt, snapshot }
    let airbrushTimer = null;

    function configureCrispCtx(ctx) {
      if (!ctx) return;
      ctx.imageSmoothingEnabled = false;
    }

    function captureSnapshot() {
      return {
        width: mainCanvas.width,
        height: mainCanvas.height,
        data: new Uint8ClampedArray(mainCtx.getImageData(0, 0, mainCanvas.width, mainCanvas.height).data)
      };
    }

    function restoreSnapshot(snap) {
      if (!snap) return;
      if (mainCanvas.width !== snap.width || mainCanvas.height !== snap.height) {
        mainCanvas.width = snap.width;
        mainCanvas.height = snap.height;
        overlayCanvas.width = snap.width;
        overlayCanvas.height = snap.height;
        state.width = snap.width;
        state.height = snap.height;
      }
      configureCrispCtx(mainCtx);
      configureCrispCtx(overlayCtx);
      const img = new ImageData(new Uint8ClampedArray(snap.data), snap.width, snap.height);
      mainCtx.putImageData(img, 0, 0);
      clearOverlay();
    }

    function pushUndoSnapshot(snap) {
      if (!snap) return;
      undoStack.push(snap);
      if (undoStack.length > MAX_HISTORY) undoStack.shift();
      redoStack.length = 0;
      state.dirty = true;
      emitState();
    }

    function clearCanvasSolid(color = "#ffffff") {
      mainCanvas.width = state.width;
      mainCanvas.height = state.height;
      overlayCanvas.width = state.width;
      overlayCanvas.height = state.height;
      configureCrispCtx(mainCtx);
      configureCrispCtx(overlayCtx);
      mainCtx.fillStyle = color;
      mainCtx.fillRect(0, 0, state.width, state.height);
      clearOverlay();
    }

    function clearOverlay() {
      overlayCtx.clearRect(0, 0, overlayCanvas.width, overlayCanvas.height);
    }

    function emitState(extra = {}) {
      onStateChange({
        ...getPublicState(),
        ...extra
      });
    }

    function getPublicState() {
      return {
        width: state.width,
        height: state.height,
        tool: state.tool,
        fgColor: state.fgColor,
        bgColor: state.bgColor,
        brushVariant: state.brushVariant,
        eraserSize: state.eraserSize,
        airbrushSize: state.airbrushSize,
        strokeWidth: state.strokeWidth,
        shapeFillMode: state.shapeFillMode,
        transparentSelection: state.transparentSelection,
        zoom: state.zoom,
        showGrid: state.showGrid,
        documentName: state.documentName,
        documentFormat: state.documentFormat,
        dirty: state.dirty,
        canUndo: undoStack.length > 0,
        canRedo: redoStack.length > 0,
        hasSelection: Boolean(selection),
        hasClipboard: Boolean(clipboard),
        selectionRect: selection ? { x: selection.x, y: selection.y, w: selection.w, h: selection.h } : null,
        curvePhase: curveSession ? curveSession.phase : 0,
        polyActive: Boolean(polySession),
        textFont: state.textFont,
        textSize: state.textSize,
        textBold: state.textBold,
        textItalic: state.textItalic,
        textUnderline: state.textUnderline
      };
    }

    // Build an offscreen canvas for the current floating selection, applying transparent bgColor keying
    function buildSelectionCanvas(sel) {
      const c = document.createElement("canvas");
      c.width = sel.origW;
      c.height = sel.origH;
      const g = c.getContext("2d");
      const out = new ImageData(new Uint8ClampedArray(sel.imageData.data), sel.origW, sel.origH);
      const d = out.data;
      const [bgR, bgG, bgB] = hexToRgba(state.bgColor);
      for (let i = 0; i < sel.origW * sel.origH; i++) {
        if (sel.mask && !sel.mask[i]) {
          d[i * 4 + 3] = 0;
          continue;
        }
        if (state.transparentSelection) {
          const p = i * 4;
          if (Math.abs(d[p] - bgR) <= 4 && Math.abs(d[p + 1] - bgG) <= 4 && Math.abs(d[p + 2] - bgB) <= 4) {
            d[p + 3] = 0;
          }
        }
      }
      g.putImageData(out, 0, 0);
      return c;
    }

    function renderSelectionOverlay() {
      clearOverlay();
      if (!selection) return;
      const selCanvas = buildSelectionCanvas(selection);
      configureCrispCtx(overlayCtx);
      overlayCtx.drawImage(selCanvas, Math.round(selection.x), Math.round(selection.y), Math.round(selection.w), Math.round(selection.h));
    }

    function commitSelection() {
      if (!selection) return false;
      const snap = captureSnapshot();
      const selCanvas = buildSelectionCanvas(selection);
      configureCrispCtx(mainCtx);
      mainCtx.drawImage(selCanvas, Math.round(selection.x), Math.round(selection.y), Math.round(selection.w), Math.round(selection.h));
      selection = null;
      clearOverlay();
      pushUndoSnapshot(snap);
      return true;
    }

    function cancelTransientSessions() {
      if (airbrushTimer) {
        clearInterval(airbrushTimer);
        airbrushTimer = null;
      }
      if (curveSession) {
        commitCurve();
      }
      if (polySession) {
        finishPolygon();
      }
      activeGesture = null;
    }

    // Pixel-accurate drawing helpers
    function drawPixelLine(ctx, x0, y0, x1, y1, color, size = 1, shape = "square") {
      let ix0 = Math.round(x0);
      let iy0 = Math.round(y0);
      let ix1 = Math.round(x1);
      let iy1 = Math.round(y1);
      const dx = Math.abs(ix1 - ix0);
      const dy = Math.abs(iy1 - iy0);
      const sx = ix0 < ix1 ? 1 : -1;
      const sy = iy0 < iy1 ? 1 : -1;
      let err = dx - dy;

      ctx.fillStyle = color;
      const stamp = (cx, cy) => {
        if (shape === "diag-r") {
          for (let k = -3; k <= 3; k++) ctx.fillRect(cx + k, cy - k, 2, 2);
        } else if (shape === "diag-l") {
          for (let k = -3; k <= 3; k++) ctx.fillRect(cx + k, cy + k, 2, 2);
        } else if (shape === "circle" && size > 2) {
          ctx.beginPath();
          ctx.arc(cx + 0.5, cy + 0.5, size / 2, 0, Math.PI * 2);
          ctx.fill();
        } else {
          const half = Math.floor(size / 2);
          ctx.fillRect(cx - half, cy - half, size, size);
        }
      };

      while (true) {
        stamp(ix0, iy0);
        if (ix0 === ix1 && iy0 === iy1) break;
        const e2 = 2 * err;
        if (e2 > -dy) { err -= dy; ix0 += sx; }
        if (e2 < dx) { err += dx; iy0 += sy; }
      }
    }

    function getBrushSpec() {
      switch (state.brushVariant) {
        case "circle-sm": return { size: 3, shape: "circle" };
        case "circle-md": return { size: 6, shape: "circle" };
        case "circle-lg": return { size: 11, shape: "circle" };
        case "square-sm": return { size: 3, shape: "square" };
        case "square-md": return { size: 6, shape: "square" };
        case "square-lg": return { size: 11, shape: "square" };
        case "diag-r": return { size: 7, shape: "diag-r" };
        case "diag-l": return { size: 7, shape: "diag-l" };
        default: return { size: 6, shape: "circle" };
      }
    }

    function eraseColorSegment(x0, y0, x1, y1, colorOnly) {
      const sz = state.eraserSize;
      const half = Math.floor(sz / 2);
      const [fgR, fgG, fgB] = hexToRgba(state.fgColor);
      const [bgR, bgG, bgB, bgA] = hexToRgba(state.bgColor);

      if (!colorOnly) {
        drawPixelLine(mainCtx, x0, y0, x1, y1, state.bgColor, sz, "square");
        return;
      }

      const minX = clamp(Math.min(x0, x1) - half, 0, state.width - 1);
      const maxX = clamp(Math.max(x0, x1) + half, 0, state.width - 1);
      const minY = clamp(Math.min(y0, y1) - half, 0, state.height - 1);
      const maxY = clamp(Math.max(y0, y1) + half, 0, state.height - 1);
      const rw = maxX - minX + 1;
      const rh = maxY - minY + 1;
      if (rw <= 0 || rh <= 0) return;

      const img = mainCtx.getImageData(minX, minY, rw, rh);
      const d = img.data;
      let ix0 = Math.round(x0), iy0 = Math.round(y0);
      const ix1 = Math.round(x1), iy1 = Math.round(y1);
      const dx = Math.abs(ix1 - ix0), dy = Math.abs(iy1 - iy0);
      const sx = ix0 < ix1 ? 1 : -1, sy = iy0 < iy1 ? 1 : -1;
      let err = dx - dy;

      while (true) {
        for (let oy = -half; oy < -half + sz; oy++) {
          for (let ox = -half; ox < -half + sz; ox++) {
            const px = ix0 + ox - minX;
            const py = iy0 + oy - minY;
            if (px < 0 || py < 0 || px >= rw || py >= rh) continue;
            const idx = (py * rw + px) * 4;
            if (Math.abs(d[idx] - fgR) <= 4 && Math.abs(d[idx + 1] - fgG) <= 4 && Math.abs(d[idx + 2] - fgB) <= 4) {
              d[idx] = bgR;
              d[idx + 1] = bgG;
              d[idx + 2] = bgB;
              d[idx + 3] = bgA;
            }
          }
        }
        if (ix0 === ix1 && iy0 === iy1) break;
        const e2 = 2 * err;
        if (e2 > -dy) { err -= dy; ix0 += sx; }
        if (e2 < dx) { err += dx; iy0 += sy; }
      }
      mainCtx.putImageData(img, minX, minY);
    }

    function sprayAt(cx, cy, color) {
      const radius = state.airbrushSize;
      const dots = Math.max(10, Math.round(radius * 1.4));
      mainCtx.fillStyle = color;
      for (let i = 0; i < dots; i++) {
        const angle = Math.random() * Math.PI * 2;
        const r = Math.random() * radius;
        const px = Math.round(cx + Math.cos(angle) * r);
        const py = Math.round(cy + Math.sin(angle) * r);
        if (px >= 0 && py >= 0 && px < state.width && py < state.height) {
          mainCtx.fillRect(px, py, 1, 1);
        }
      }
    }

    function floodFill(startX, startY, fillHex) {
      const sx = clamp(Math.floor(startX), 0, state.width - 1);
      const sy = clamp(Math.floor(startY), 0, state.height - 1);
      const img = mainCtx.getImageData(0, 0, state.width, state.height);
      const data = img.data;
      const startOffset = (sy * state.width + sx) * 4;
      const tr = data[startOffset];
      const tg = data[startOffset + 1];
      const tb = data[startOffset + 2];
      const ta = data[startOffset + 3];
      const [fr, fg, fb, fa] = hexToRgba(fillHex);
      if (tr === fr && tg === fg && tb === fb && ta === fa) return false;

      const snap = captureSnapshot();
      const w = state.width;
      const h = state.height;
      const visited = new Uint8Array(w * h);
      const stack = [sx, sy];
      const match = (p) => data[p] === tr && data[p + 1] === tg && data[p + 2] === tb && data[p + 3] === ta;

      while (stack.length > 0) {
        const y = stack.pop();
        const x = stack.pop();
        let lx = x;
        while (lx >= 0 && !visited[y * w + lx] && match((y * w + lx) * 4)) lx--;
        lx++;
        let spanAbove = false;
        let spanBelow = false;

        for (let cx = lx; cx < w; cx++) {
          const cell = y * w + cx;
          if (visited[cell] || !match(cell * 4)) break;
          visited[cell] = 1;
          const p = cell * 4;
          data[p] = fr;
          data[p + 1] = fg;
          data[p + 2] = fb;
          data[p + 3] = fa;

          if (y > 0) {
            const up = (y - 1) * w + cx;
            const upMatch = !visited[up] && match(up * 4);
            if (!spanAbove && upMatch) { stack.push(cx, y - 1); spanAbove = true; }
            else if (spanAbove && !upMatch) spanAbove = false;
          }
          if (y < h - 1) {
            const dn = (y + 1) * w + cx;
            const dnMatch = !visited[dn] && match(dn * 4);
            if (!spanBelow && dnMatch) { stack.push(cx, y + 1); spanBelow = true; }
            else if (spanBelow && !dnMatch) spanBelow = false;
          }
        }
      }

      mainCtx.putImageData(img, 0, 0);
      pushUndoSnapshot(snap);
      return true;
    }

    function snapConstrainedDelta(x0, y0, x1, y1, forLine) {
      const dx = x1 - x0;
      const dy = y1 - y0;
      if (forLine) {
        const ang = Math.atan2(dy, dx);
        const snapped = Math.round(ang / (Math.PI / 4)) * (Math.PI / 4);
        const dist = Math.hypot(dx, dy);
        return { x: Math.round(x0 + Math.cos(snapped) * dist), y: Math.round(y0 + Math.sin(snapped) * dist) };
      }
      const side = Math.max(Math.abs(dx), Math.abs(dy));
      return {
        x: x0 + (dx < 0 ? -side : side),
        y: y0 + (dy < 0 ? -side : side)
      };
    }

    function drawShapeOnCtx(ctx, kind, x0, y0, x1, y1, strokeHex, fillHex) {
      const left = Math.min(x0, x1);
      const top = Math.min(y0, y1);
      const w = Math.max(1, Math.abs(x1 - x0));
      const h = Math.max(1, Math.abs(y1 - y0));
      const mode = state.shapeFillMode;

      ctx.save();
      ctx.lineWidth = state.strokeWidth;
      ctx.lineJoin = "miter";
      ctx.lineCap = "round";

      if (kind === "line") {
        ctx.strokeStyle = strokeHex;
        ctx.beginPath();
        ctx.moveTo(x0 + 0.5, y0 + 0.5);
        ctx.lineTo(x1 + 0.5, y1 + 0.5);
        ctx.stroke();
        ctx.restore();
        return;
      }

      ctx.beginPath();
      if (kind === "rect") {
        ctx.rect(left + 0.5, top + 0.5, w, h);
      } else if (kind === "roundrect") {
        const r = Math.min(12, Math.floor(Math.min(w, h) * 0.25));
        ctx.moveTo(left + r, top + 0.5);
        ctx.lineTo(left + w - r, top + 0.5);
        ctx.quadraticCurveTo(left + w, top + 0.5, left + w, top + r);
        ctx.lineTo(left + w, top + h - r);
        ctx.quadraticCurveTo(left + w, top + h, left + w - r, top + h);
        ctx.lineTo(left + r, top + h);
        ctx.quadraticCurveTo(left + 0.5, top + h, left + 0.5, top + h - r);
        ctx.lineTo(left + 0.5, top + r);
        ctx.quadraticCurveTo(left + 0.5, top + 0.5, left + r, top + 0.5);
        ctx.closePath();
      } else if (kind === "ellipse") {
        ctx.ellipse(left + w / 2, top + h / 2, Math.max(0.5, w / 2), Math.max(0.5, h / 2), 0, 0, Math.PI * 2);
      }

      if (mode === "fill-outline") {
        ctx.fillStyle = fillHex;
        ctx.fill();
        ctx.strokeStyle = strokeHex;
        ctx.stroke();
      } else if (mode === "solid-fill") {
        ctx.fillStyle = strokeHex;
        ctx.fill();
      } else {
        ctx.strokeStyle = strokeHex;
        ctx.stroke();
      }
      ctx.restore();
    }

    function renderCurveOnCtx(ctx, sess) {
      if (!sess) return;
      ctx.save();
      ctx.strokeStyle = sess.color;
      ctx.lineWidth = sess.width;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(sess.p0.x + 0.5, sess.p0.y + 0.5);
      const cp1 = sess.c1 || sess.p0;
      const cp2 = sess.phase >= 2 ? (sess.c2 || cp1) : cp1;
      ctx.bezierCurveTo(cp1.x + 0.5, cp1.y + 0.5, cp2.x + 0.5, cp2.y + 0.5, sess.p3.x + 0.5, sess.p3.y + 0.5);
      ctx.stroke();
      ctx.restore();
    }

    function commitCurve() {
      if (!curveSession) return;
      const snap = curveSession.snapshot || captureSnapshot();
      renderCurveOnCtx(mainCtx, curveSession);
      curveSession = null;
      clearOverlay();
      pushUndoSnapshot(snap);
    }

    function renderPolygonOnCtx(ctx, pts, previewPt, strokeHex, fillHex, closeShape) {
      if (!pts || pts.length === 0) return;
      ctx.save();
      ctx.lineWidth = state.strokeWidth;
      ctx.lineJoin = "miter";
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(pts[0].x + 0.5, pts[0].y + 0.5);
      for (let i = 1; i < pts.length; i++) {
        ctx.lineTo(pts[i].x + 0.5, pts[i].y + 0.5);
      }
      if (previewPt && !closeShape) {
        ctx.lineTo(previewPt.x + 0.5, previewPt.y + 0.5);
      }
      if (closeShape) {
        ctx.closePath();
        if (state.shapeFillMode === "fill-outline") {
          ctx.fillStyle = fillHex;
          ctx.fill();
          ctx.strokeStyle = strokeHex;
          ctx.stroke();
        } else if (state.shapeFillMode === "solid-fill") {
          ctx.fillStyle = strokeHex;
          ctx.fill();
        } else {
          ctx.strokeStyle = strokeHex;
          ctx.stroke();
        }
      } else {
        ctx.strokeStyle = strokeHex;
        ctx.stroke();
      }
      ctx.restore();
    }

    function finishPolygon() {
      if (!polySession) return false;
      const { points, strokeHex, fillHex, snapshot } = polySession;
      polySession = null;
      clearOverlay();
      if (points.length >= 2) {
        renderPolygonOnCtx(mainCtx, points, null, strokeHex, fillHex, points.length >= 3);
        pushUndoSnapshot(snapshot);
      } else {
        emitState();
      }
      return true;
    }

    function extractRectSelection(rx, ry, rw, rh) {
      const x = clamp(Math.round(rx), 0, state.width - 1);
      const y = clamp(Math.round(ry), 0, state.height - 1);
      const w = clamp(Math.round(rw), 1, state.width - x);
      const h = clamp(Math.round(rh), 1, state.height - y);
      if (w < 2 || h < 2) return false;

      const imageData = mainCtx.getImageData(x, y, w, h);
      mainCtx.fillStyle = state.bgColor;
      mainCtx.fillRect(x, y, w, h);
      selection = { x, y, w, h, origW: w, origH: h, imageData, mask: null };
      renderSelectionOverlay();
      emitState();
      return true;
    }

    function extractFreeformSelection(points) {
      if (!points || points.length < 3) return false;
      let minX = state.width, minY = state.height, maxX = 0, maxY = 0;
      for (const p of points) {
        minX = Math.min(minX, p.x);
        minY = Math.min(minY, p.y);
        maxX = Math.max(maxX, p.x);
        maxY = Math.max(maxY, p.y);
      }
      const x = clamp(Math.floor(minX), 0, state.width - 1);
      const y = clamp(Math.floor(minY), 0, state.height - 1);
      const w = clamp(Math.ceil(maxX) - x + 1, 1, state.width - x);
      const h = clamp(Math.ceil(maxY) - y + 1, 1, state.height - y);
      if (w < 3 || h < 3) return false;

      // Build raster mask inside [x..x+w, y..y+h]
      const maskCanvas = document.createElement("canvas");
      maskCanvas.width = w;
      maskCanvas.height = h;
      const mg = maskCanvas.getContext("2d");
      mg.fillStyle = "#ffffff";
      mg.beginPath();
      mg.moveTo(points[0].x - x, points[0].y - y);
      for (let i = 1; i < points.length; i++) {
        mg.lineTo(points[i].x - x, points[i].y - y);
      }
      mg.closePath();
      mg.fill();
      const maskImg = mg.getImageData(0, 0, w, h).data;
      const mask = new Uint8Array(w * h);
      for (let i = 0; i < w * h; i++) {
        mask[i] = maskImg[i * 4 + 3] > 127 ? 1 : 0;
      }

      const imageData = mainCtx.getImageData(x, y, w, h);
      // Erase only masked pixels from canvas background
      const srcImg = mainCtx.getImageData(x, y, w, h);
      const [bgR, bgG, bgB, bgA] = hexToRgba(state.bgColor);
      for (let i = 0; i < w * h; i++) {
        if (mask[i]) {
          const p = i * 4;
          srcImg.data[p] = bgR;
          srcImg.data[p + 1] = bgG;
          srcImg.data[p + 2] = bgB;
          srcImg.data[p + 3] = bgA;
        }
      }
      mainCtx.putImageData(srcImg, x, y);

      selection = { x, y, w, h, origW: w, origH: h, imageData, mask };
      renderSelectionOverlay();
      emitState();
      return true;
    }

    // Pointer Event Dispatchers
    function onPointerDown(cx, cy, { button = 0, shiftKey = false, detail = 1 } = {}) {
      const x = clamp(Math.floor(cx), 0, state.width - 1);
      const y = clamp(Math.floor(cy), 0, state.height - 1);
      const isRight = button === 2;
      const drawHex = isRight ? state.bgColor : state.fgColor;
      const altHex = isRight ? state.fgColor : state.bgColor;

      if (selection && state.tool !== "select" && state.tool !== "freeform") {
        commitSelection();
      } else if (selection && (state.tool === "select" || state.tool === "freeform")) {
        commitSelection();
      }

      // Curve Phase 1 & 2 handlers
      if (state.tool === "curve" && curveSession) {
        if (curveSession.phase === 1) {
          curveSession.c1 = { x, y };
          curveSession.c2 = { x, y };
          activeGesture = { kind: "curve-c1", shift: shiftKey };
          clearOverlay();
          renderCurveOnCtx(overlayCtx, curveSession);
          return;
        }
        if (curveSession.phase === 2) {
          curveSession.c2 = { x, y };
          activeGesture = { kind: "curve-c2", shift: shiftKey };
          clearOverlay();
          renderCurveOnCtx(overlayCtx, curveSession);
          return;
        }
      }

      // Polygon multi-click continuation
      if (state.tool === "polygon" && polySession) {
        const first = polySession.points[0];
        if (detail >= 2 || (polySession.points.length >= 3 && Math.hypot(x - first.x, y - first.y) <= 6)) {
          finishPolygon();
          return;
        }
        polySession.points.push({ x, y });
        activeGesture = { kind: "poly-seg" };
        clearOverlay();
        renderPolygonOnCtx(overlayCtx, polySession.points, { x, y }, polySession.strokeHex, polySession.fillHex, false);
        return;
      }

      switch (state.tool) {
        case "pencil": {
          const snap = captureSnapshot();
          drawPixelLine(mainCtx, x, y, x, y, drawHex, 1, "square");
          activeGesture = { kind: "pencil", color: drawHex, lastX: x, lastY: y, snapshot: snap };
          break;
        }
        case "brush": {
          const snap = captureSnapshot();
          const spec = getBrushSpec();
          drawPixelLine(mainCtx, x, y, x, y, drawHex, spec.size, spec.shape);
          activeGesture = { kind: "brush", color: drawHex, spec, lastX: x, lastY: y, snapshot: snap };
          break;
        }
        case "eraser": {
          const snap = captureSnapshot();
          eraseColorSegment(x, y, x, y, isRight);
          activeGesture = { kind: "eraser", colorOnly: isRight, lastX: x, lastY: y, snapshot: snap };
          break;
        }
        case "airbrush": {
          const snap = captureSnapshot();
          sprayAt(x, y, drawHex);
          activeGesture = { kind: "airbrush", color: drawHex, lastX: x, lastY: y, snapshot: snap };
          if (airbrushTimer) clearInterval(airbrushTimer);
          airbrushTimer = setInterval(() => {
            if (activeGesture && activeGesture.kind === "airbrush") {
              sprayAt(activeGesture.lastX, activeGesture.lastY, activeGesture.color);
            }
          }, 45);
          break;
        }
        case "fill": {
          floodFill(x, y, drawHex);
          break;
        }
        case "picker": {
          const px = mainCtx.getImageData(x, y, 1, 1).data;
          const sampled = rgbaToHex(px[0], px[1], px[2]);
          if (isRight) state.bgColor = sampled;
          else state.fgColor = sampled;
          state.tool = state.prevDrawTool || "pencil";
          emitState();
          break;
        }
        case "magnifier": {
          const levels = [1, 2, 4, 6, 8];
          if (isRight) {
            state.zoom = 1;
          } else {
            const idx = levels.indexOf(state.zoom);
            state.zoom = levels[(idx + 1) % levels.length];
          }
          emitState();
          break;
        }
        case "text": {
          if (onRequestTextBox) {
            onRequestTextBox({ x, y, fgColor: state.fgColor, bgColor: state.bgColor, transparent: state.transparentSelection });
          }
          break;
        }
        case "line":
        case "rect":
        case "ellipse":
        case "roundrect": {
          const snap = captureSnapshot();
          activeGesture = {
            kind: "shape",
            shape: state.tool,
            startX: x,
            startY: y,
            lastX: x,
            lastY: y,
            shift: shiftKey,
            strokeHex: drawHex,
            fillHex: altHex,
            snapshot: snap
          };
          clearOverlay();
          drawShapeOnCtx(overlayCtx, state.tool, x, y, x, y, drawHex, altHex);
          break;
        }
        case "curve": {
          const snap = captureSnapshot();
          curveSession = {
            p0: { x, y },
            p3: { x, y },
            c1: { x, y },
            c2: { x, y },
            phase: 0,
            color: drawHex,
            width: state.strokeWidth,
            snapshot: snap
          };
          activeGesture = { kind: "curve-line" };
          clearOverlay();
          drawShapeOnCtx(overlayCtx, "line", x, y, x, y, drawHex, altHex);
          emitState();
          break;
        }
        case "polygon": {
          const snap = captureSnapshot();
          polySession = {
            points: [{ x, y }],
            strokeHex: drawHex,
            fillHex: altHex,
            snapshot: snap
          };
          activeGesture = { kind: "poly-seg" };
          clearOverlay();
          emitState();
          break;
        }
        case "select": {
          activeGesture = { kind: "select-rect", startX: x, startY: y, lastX: x, lastY: y };
          clearOverlay();
          break;
        }
        case "freeform": {
          activeGesture = { kind: "select-free", points: [{ x, y }] };
          clearOverlay();
          break;
        }
        default: break;
      }
    }

    function onPointerMove(cx, cy, { shiftKey = false } = {}) {
      if (!activeGesture) return;
      const x = clamp(Math.floor(cx), 0, state.width - 1);
      const y = clamp(Math.floor(cy), 0, state.height - 1);

      if (activeGesture.kind === "pencil") {
        drawPixelLine(mainCtx, activeGesture.lastX, activeGesture.lastY, x, y, activeGesture.color, 1, "square");
        activeGesture.lastX = x;
        activeGesture.lastY = y;
      } else if (activeGesture.kind === "brush") {
        drawPixelLine(mainCtx, activeGesture.lastX, activeGesture.lastY, x, y, activeGesture.color, activeGesture.spec.size, activeGesture.spec.shape);
        activeGesture.lastX = x;
        activeGesture.lastY = y;
      } else if (activeGesture.kind === "eraser") {
        eraseColorSegment(activeGesture.lastX, activeGesture.lastY, x, y, activeGesture.colorOnly);
        activeGesture.lastX = x;
        activeGesture.lastY = y;
      } else if (activeGesture.kind === "airbrush") {
        activeGesture.lastX = x;
        activeGesture.lastY = y;
        sprayAt(x, y, activeGesture.color);
      } else if (activeGesture.kind === "shape") {
        const end = shiftKey
          ? snapConstrainedDelta(activeGesture.startX, activeGesture.startY, x, y, activeGesture.shape === "line")
          : { x, y };
        activeGesture.lastX = end.x;
        activeGesture.lastY = end.y;
        clearOverlay();
        drawShapeOnCtx(overlayCtx, activeGesture.shape, activeGesture.startX, activeGesture.startY, end.x, end.y, activeGesture.strokeHex, activeGesture.fillHex);
      } else if (activeGesture.kind === "curve-line" && curveSession) {
        const end = shiftKey ? snapConstrainedDelta(curveSession.p0.x, curveSession.p0.y, x, y, true) : { x, y };
        curveSession.p3 = end;
        curveSession.c1 = { x: Math.round((curveSession.p0.x + end.x) / 2), y: Math.round((curveSession.p0.y + end.y) / 2) };
        curveSession.c2 = { ...curveSession.c1 };
        clearOverlay();
        drawShapeOnCtx(overlayCtx, "line", curveSession.p0.x, curveSession.p0.y, end.x, end.y, curveSession.color, curveSession.color);
      } else if (activeGesture.kind === "curve-c1" && curveSession) {
        curveSession.c1 = { x, y };
        curveSession.c2 = { x, y };
        clearOverlay();
        renderCurveOnCtx(overlayCtx, curveSession);
      } else if (activeGesture.kind === "curve-c2" && curveSession) {
        curveSession.c2 = { x, y };
        clearOverlay();
        renderCurveOnCtx(overlayCtx, curveSession);
      } else if (activeGesture.kind === "poly-seg" && polySession) {
        clearOverlay();
        renderPolygonOnCtx(overlayCtx, polySession.points, { x, y }, polySession.strokeHex, polySession.fillHex, false);
      } else if (activeGesture.kind === "select-rect") {
        activeGesture.lastX = x;
        activeGesture.lastY = y;
        clearOverlay();
        const lx = Math.min(activeGesture.startX, x);
        const ly = Math.min(activeGesture.startY, y);
        const lw = Math.max(1, Math.abs(x - activeGesture.startX));
        const lh = Math.max(1, Math.abs(y - activeGesture.startY));
        overlayCtx.save();
        overlayCtx.setLineDash([4, 3]);
        overlayCtx.strokeStyle = "#1d4ed8";
        overlayCtx.lineWidth = 1;
        overlayCtx.strokeRect(lx + 0.5, ly + 0.5, lw, lh);
        overlayCtx.restore();
      } else if (activeGesture.kind === "select-free") {
        const pts = activeGesture.points;
        const last = pts[pts.length - 1];
        if (Math.hypot(x - last.x, y - last.y) >= 2) {
          pts.push({ x, y });
          clearOverlay();
          overlayCtx.save();
          overlayCtx.setLineDash([4, 3]);
          overlayCtx.strokeStyle = "#1d4ed8";
          overlayCtx.lineWidth = 1;
          overlayCtx.beginPath();
          overlayCtx.moveTo(pts[0].x + 0.5, pts[0].y + 0.5);
          for (let i = 1; i < pts.length; i++) overlayCtx.lineTo(pts[i].x + 0.5, pts[i].y + 0.5);
          overlayCtx.stroke();
          overlayCtx.restore();
        }
      }
    }

    function onPointerUp(cx, cy, { shiftKey = false } = {}) {
      if (!activeGesture) return;
      const g = activeGesture;
      activeGesture = null;

      if (airbrushTimer) {
        clearInterval(airbrushTimer);
        airbrushTimer = null;
      }

      const x = clamp(Math.floor(cx ?? g.lastX ?? 0), 0, state.width - 1);
      const y = clamp(Math.floor(cy ?? g.lastY ?? 0), 0, state.height - 1);

      if (g.kind === "pencil" || g.kind === "brush" || g.kind === "eraser" || g.kind === "airbrush") {
        pushUndoSnapshot(g.snapshot);
      } else if (g.kind === "shape") {
        const end = shiftKey
          ? snapConstrainedDelta(g.startX, g.startY, g.lastX, g.lastY, g.shape === "line")
          : { x: g.lastX, y: g.lastY };
        clearOverlay();
        drawShapeOnCtx(mainCtx, g.shape, g.startX, g.startY, end.x, end.y, g.strokeHex, g.fillHex);
        pushUndoSnapshot(g.snapshot);
      } else if (g.kind === "curve-line" && curveSession) {
        if (curveSession.p0.x === curveSession.p3.x && curveSession.p0.y === curveSession.p3.y) {
          curveSession = null;
          clearOverlay();
          emitState();
          return;
        }
        curveSession.phase = 1;
        clearOverlay();
        renderCurveOnCtx(overlayCtx, curveSession);
        emitState();
      } else if (g.kind === "curve-c1" && curveSession) {
        curveSession.phase = 2;
        emitState();
      } else if (g.kind === "curve-c2" && curveSession) {
        commitCurve();
      } else if (g.kind === "poly-seg" && polySession) {
        const last = polySession.points[polySession.points.length - 1];
        if (polySession.points.length === 1 && (x !== last.x || y !== last.y)) {
          polySession.points.push({ x, y });
        }
        clearOverlay();
        renderPolygonOnCtx(overlayCtx, polySession.points, null, polySession.strokeHex, polySession.fillHex, false);
      } else if (g.kind === "select-rect") {
        clearOverlay();
        extractRectSelection(Math.min(g.startX, g.lastX), Math.min(g.startY, g.lastY), Math.abs(g.lastX - g.startX), Math.abs(g.lastY - g.startY));
      } else if (g.kind === "select-free") {
        clearOverlay();
        extractFreeformSelection(g.points);
      }
    }

    function commitText({ x, y, w, h, text, fontFamily, fontSize, bold, italic, underline }) {
      const content = String(text || "");
      if (!content.trim()) return false;
      const snap = captureSnapshot();
      const boxW = Math.max(10, Math.round(w || 120));
      const boxH = Math.max(16, Math.round(h || 32));
      const px = Math.round(x);
      const py = Math.round(y);

      mainCtx.save();
      if (!state.transparentSelection) {
        mainCtx.fillStyle = state.bgColor;
        mainCtx.fillRect(px, py, boxW, boxH);
      }
      const fam = fontFamily || state.textFont || "Tahoma";
      const sz = clamp(Number(fontSize || state.textSize || 16), 8, 96);
      const styleStr = `${italic ? "italic " : ""}${bold ? "bold " : ""}${sz}px "${fam}", Tahoma, Arial, sans-serif`;
      mainCtx.font = styleStr;
      mainCtx.fillStyle = state.fgColor;
      mainCtx.textBaseline = "top";
      const lineH = Math.round(sz * 1.22);
      const lines = content.split(/\r?\n/);
      lines.forEach((line, idx) => {
        const ly = py + 2 + idx * lineH;
        mainCtx.fillText(line, px + 3, ly);
        if (underline && line.length > 0) {
          const tw = mainCtx.measureText(line).width;
          mainCtx.fillRect(px + 3, ly + sz, tw, Math.max(1, Math.round(sz / 14)));
        }
      });
      mainCtx.restore();
      pushUndoSnapshot(snap);
      return true;
    }

    // Selection & Clipboard Operations
    function selectAll() {
      cancelTransientSessions();
      if (selection) commitSelection();
      extractRectSelection(0, 0, state.width, state.height);
      state.tool = "select";
      emitState();
    }

    function moveSelection(nx, ny) {
      if (!selection) return;
      selection.x = Math.round(nx);
      selection.y = Math.round(ny);
      renderSelectionOverlay();
      emitState();
    }

    function resizeSelection(nx, ny, nw, nh) {
      if (!selection) return;
      selection.x = Math.round(nx);
      selection.y = Math.round(ny);
      selection.w = Math.max(2, Math.round(nw));
      selection.h = Math.max(2, Math.round(nh));
      renderSelectionOverlay();
      emitState();
    }

    function copySelection() {
      if (!selection) return false;
      const rendered = buildSelectionCanvas(selection);
      const c = document.createElement("canvas");
      c.width = Math.max(1, Math.round(selection.w));
      c.height = Math.max(1, Math.round(selection.h));
      const g = c.getContext("2d");
      g.imageSmoothingEnabled = false;
      g.drawImage(rendered, 0, 0, c.width, c.height);
      clipboard = {
        width: c.width,
        height: c.height,
        imageData: g.getImageData(0, 0, c.width, c.height)
      };
      emitState();
      return true;
    }

    function clearSelection() {
      if (!selection) return false;
      const snap = captureSnapshot();
      selection = null;
      clearOverlay();
      pushUndoSnapshot(snap);
      return true;
    }

    function cutSelection() {
      if (!selection) return false;
      copySelection();
      clearSelection();
      return true;
    }

    function pasteSelection() {
      if (!clipboard) return false;
      cancelTransientSessions();
      if (selection) commitSelection();
      selection = {
        x: 0,
        y: 0,
        w: clipboard.width,
        h: clipboard.height,
        origW: clipboard.width,
        origH: clipboard.height,
        imageData: new ImageData(new Uint8ClampedArray(clipboard.imageData.data), clipboard.width, clipboard.height),
        mask: null
      };
      state.tool = "select";
      renderSelectionOverlay();
      emitState();
      return true;
    }

    // Undo / Redo
    function undo() {
      cancelTransientSessions();
      if (selection) {
        // Cancel floating lift before rolling back canvas
        selection = null;
        clearOverlay();
      }
      if (undoStack.length === 0) return false;
      const current = captureSnapshot();
      const prev = undoStack.pop();
      redoStack.push(current);
      restoreSnapshot(prev);
      state.dirty = true;
      emitState();
      return true;
    }

    function redo() {
      cancelTransientSessions();
      if (selection) {
        selection = null;
        clearOverlay();
      }
      if (redoStack.length === 0) return false;
      const current = captureSnapshot();
      const next = redoStack.pop();
      undoStack.push(current);
      restoreSnapshot(next);
      state.dirty = true;
      emitState();
      return true;
    }

    // Image Operations (apply to active selection OR full canvas)
    function transformTarget(fn) {
      cancelTransientSessions();
      if (selection) {
        const src = document.createElement("canvas");
        src.width = selection.origW;
        src.height = selection.origH;
        src.getContext("2d").putImageData(selection.imageData, 0, 0);
        const outCanvas = fn(src, selection.origW, selection.origH);
        if (!outCanvas) return false;
        selection.origW = outCanvas.width;
        selection.origH = outCanvas.height;
        selection.w = outCanvas.width;
        selection.h = outCanvas.height;
        selection.imageData = outCanvas.getContext("2d").getImageData(0, 0, outCanvas.width, outCanvas.height);
        selection.mask = null;
        renderSelectionOverlay();
        emitState();
        return true;
      }

      const snap = captureSnapshot();
      const outCanvas = fn(mainCanvas, state.width, state.height);
      if (!outCanvas) return false;
      const nw = clamp(outCanvas.width, MIN_CANVAS_DIM, MAX_CANVAS_DIM);
      const nh = clamp(outCanvas.height, MIN_CANVAS_DIM, MAX_CANVAS_DIM);
      state.width = nw;
      state.height = nh;
      mainCanvas.width = nw;
      mainCanvas.height = nh;
      overlayCanvas.width = nw;
      overlayCanvas.height = nh;
      configureCrispCtx(mainCtx);
      configureCrispCtx(overlayCtx);
      mainCtx.fillStyle = state.bgColor;
      mainCtx.fillRect(0, 0, nw, nh);
      mainCtx.drawImage(outCanvas, 0, 0);
      clearOverlay();
      pushUndoSnapshot(snap);
      return true;
    }

    function flipHorizontal() {
      return transformTarget((src, w, h) => {
        const c = document.createElement("canvas");
        c.width = w; c.height = h;
        const g = c.getContext("2d");
        g.imageSmoothingEnabled = false;
        g.translate(w, 0);
        g.scale(-1, 1);
        g.drawImage(src, 0, 0);
        return c;
      });
    }

    function flipVertical() {
      return transformTarget((src, w, h) => {
        const c = document.createElement("canvas");
        c.width = w; c.height = h;
        const g = c.getContext("2d");
        g.imageSmoothingEnabled = false;
        g.translate(0, h);
        g.scale(1, -1);
        g.drawImage(src, 0, 0);
        return c;
      });
    }

    function rotate(degrees) {
      const deg = ((degrees % 360) + 360) % 360;
      if (![90, 180, 270].includes(deg)) return false;
      return transformTarget((src, w, h) => {
        const c = document.createElement("canvas");
        c.width = deg === 180 ? w : h;
        c.height = deg === 180 ? h : w;
        const g = c.getContext("2d");
        g.imageSmoothingEnabled = false;
        g.translate(c.width / 2, c.height / 2);
        g.rotate((deg * Math.PI) / 180);
        g.drawImage(src, -w / 2, -h / 2);
        return c;
      });
    }

    function stretchAndSkew({ scaleX = 100, scaleY = 100, skewX = 0, skewY = 0 } = {}) {
      const sx = clamp(Number(scaleX) || 100, 10, 500) / 100;
      const sy = clamp(Number(scaleY) || 100, 10, 500) / 100;
      const kx = clamp(Number(skewX) || 0, -80, 80);
      const ky = clamp(Number(skewY) || 0, -80, 80);
      const tanX = Math.tan((kx * Math.PI) / 180);
      const tanY = Math.tan((ky * Math.PI) / 180);

      return transformTarget((src, w, h) => {
        const scaledW = Math.max(1, Math.round(w * sx));
        const scaledH = Math.max(1, Math.round(h * sy));
        const outW = clamp(Math.round(scaledW + Math.abs(tanX) * scaledH), 1, MAX_CANVAS_DIM);
        const outH = clamp(Math.round(scaledH + Math.abs(tanY) * scaledW), 1, MAX_CANVAS_DIM);
        const c = document.createElement("canvas");
        c.width = outW; c.height = outH;
        const g = c.getContext("2d");
        g.fillStyle = state.bgColor;
        g.fillRect(0, 0, outW, outH);
        const offX = tanX < 0 ? -tanX * scaledH : 0;
        const offY = tanY < 0 ? -tanY * scaledW : 0;
        g.save();
        g.translate(offX, offY);
        g.transform(1, tanY, tanX, 1, 0, 0);
        g.drawImage(src, 0, 0, scaledW, scaledH);
        g.restore();
        return c;
      });
    }

    function invertColors() {
      return transformTarget((src, w, h) => {
        const c = document.createElement("canvas");
        c.width = w; c.height = h;
        const g = c.getContext("2d");
        g.drawImage(src, 0, 0);
        const img = g.getImageData(0, 0, w, h);
        const d = img.data;
        for (let i = 0; i < d.length; i += 4) {
          d[i] = 255 - d[i];
          d[i + 1] = 255 - d[i + 1];
          d[i + 2] = 255 - d[i + 2];
        }
        g.putImageData(img, 0, 0);
        return c;
      });
    }

    function resizeCanvas(newWidth, newHeight) {
      cancelTransientSessions();
      if (selection) commitSelection();
      const nw = clamp(Math.round(newWidth), MIN_CANVAS_DIM, MAX_CANVAS_DIM);
      const nh = clamp(Math.round(newHeight), MIN_CANVAS_DIM, MAX_CANVAS_DIM);
      if (nw === state.width && nh === state.height) return false;
      const snap = captureSnapshot();
      const prev = document.createElement("canvas");
      prev.width = state.width; prev.height = state.height;
      prev.getContext("2d").drawImage(mainCanvas, 0, 0);

      state.width = nw;
      state.height = nh;
      mainCanvas.width = nw;
      mainCanvas.height = nh;
      overlayCanvas.width = nw;
      overlayCanvas.height = nh;
      configureCrispCtx(mainCtx);
      configureCrispCtx(overlayCtx);
      mainCtx.fillStyle = state.bgColor;
      mainCtx.fillRect(0, 0, nw, nh);
      mainCtx.drawImage(prev, 0, 0);
      clearOverlay();
      pushUndoSnapshot(snap);
      return true;
    }

    function clearImage() {
      cancelTransientSessions();
      selection = null;
      const snap = captureSnapshot();
      clearCanvasSolid(state.bgColor);
      pushUndoSnapshot(snap);
      return true;
    }

    function newDocument({ width = 640, height = 400 } = {}) {
      cancelTransientSessions();
      selection = null;
      clipboard = clipboard || null;
      undoStack = [];
      redoStack = [];
      state.width = clamp(width, MIN_CANVAS_DIM, MAX_CANVAS_DIM);
      state.height = clamp(height, MIN_CANVAS_DIM, MAX_CANVAS_DIM);
      state.documentName = "untitled";
      state.documentFormat = "png";
      state.dirty = false;
      clearCanvasSolid("#ffffff");
      emitState();
    }

    function loadImageElement(imgEl, fileName = "image", format = "png") {
      if (!imgEl || !imgEl.naturalWidth || !imgEl.naturalHeight) {
        throw new Error("Invalid or empty image");
      }
      cancelTransientSessions();
      selection = null;
      undoStack = [];
      redoStack = [];
      const w = clamp(imgEl.naturalWidth, MIN_CANVAS_DIM, MAX_CANVAS_DIM);
      const h = clamp(imgEl.naturalHeight, MIN_CANVAS_DIM, MAX_CANVAS_DIM);
      state.width = w;
      state.height = h;
      mainCanvas.width = w;
      mainCanvas.height = h;
      overlayCanvas.width = w;
      overlayCanvas.height = h;
      configureCrispCtx(mainCtx);
      configureCrispCtx(overlayCtx);
      mainCtx.fillStyle = "#ffffff";
      mainCtx.fillRect(0, 0, w, h);
      mainCtx.drawImage(imgEl, 0, 0, w, h);
      clearOverlay();
      state.documentName = String(fileName || "image").replace(/\.(png|jpe?g|bmp|webp|gif)$/i, "") || "image";
      state.documentFormat = ["png", "jpeg", "bmp"].includes(format) ? format : "png";
      state.dirty = false;
      emitState();
    }

    async function exportFile(format = state.documentFormat, quality = 0.92) {
      cancelTransientSessions();
      if (selection) commitSelection();
      const fmt = String(format || "png").toLowerCase() === "jpg" ? "jpeg" : String(format || "png").toLowerCase();
      if (!["png", "jpeg", "bmp"].includes(fmt)) {
        throw new Error(`Unsupported export format: ${format}`);
      }

      let blob;
      if (fmt === "bmp") {
        const imgData = mainCtx.getImageData(0, 0, state.width, state.height);
        blob = encodeBmpBlob(imgData);
      } else {
        const mime = fmt === "jpeg" ? "image/jpeg" : "image/png";
        blob = await new Promise((resolve, reject) => {
          mainCanvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Failed to encode image"))), mime, quality);
        });
      }

      state.documentFormat = fmt;
      state.dirty = false;
      emitState();
      return {
        blob,
        format: fmt,
        extension: fmt === "jpeg" ? "jpg" : fmt,
        filename: `${state.documentName}.${fmt === "jpeg" ? "jpg" : fmt}`
      };
    }

    // Initialize clean white canvas
    clearCanvasSolid("#ffffff");

    return {
      XP_PALETTE,
      getState: getPublicState,
      setTool: (toolId) => {
        if (toolId === state.tool) return;
        cancelTransientSessions();
        if (selection && toolId !== "select" && toolId !== "freeform") {
          commitSelection();
        }
        if (!["picker", "magnifier", "select", "freeform"].includes(state.tool)) {
          state.prevDrawTool = state.tool;
        }
        state.tool = toolId;
        emitState();
      },
      setFgColor: (hex) => { state.fgColor = hex; emitState(); },
      setBgColor: (hex) => { state.bgColor = hex; emitState(); },
      swapColors: () => { const t = state.fgColor; state.fgColor = state.bgColor; state.bgColor = t; emitState(); },
      setBrushVariant: (v) => { state.brushVariant = v; emitState(); },
      setEraserSize: (s) => { state.eraserSize = clamp(Number(s) || 8, 2, 24); emitState(); },
      setAirbrushSize: (s) => { state.airbrushSize = clamp(Number(s) || 12, 4, 30); emitState(); },
      setStrokeWidth: (w) => { state.strokeWidth = clamp(Number(w) || 2, 1, 10); emitState(); },
      setShapeFillMode: (m) => { if (["outline", "fill-outline", "solid-fill"].includes(m)) { state.shapeFillMode = m; emitState(); } },
      setTransparentSelection: (b) => { state.transparentSelection = Boolean(b); if (selection) renderSelectionOverlay(); emitState(); },
      setZoom: (z) => { state.zoom = clamp(Number(z) || 1, 1, 8); emitState(); },
      setShowGrid: (b) => { state.showGrid = Boolean(b); emitState(); },
      setTextStyle: (opts) => { Object.assign(state, opts); emitState(); },
      setDocumentMeta: (name, format) => {
        if (name) state.documentName = name;
        if (format) state.documentFormat = format;
        emitState();
      },
      onPointerDown,
      onPointerMove,
      onPointerUp,
      commitText,
      commitSelection,
      moveSelection,
      resizeSelection,
      selectAll,
      copySelection,
      cutSelection,
      pasteSelection,
      clearSelection,
      undo,
      redo,
      flipHorizontal,
      flipVertical,
      rotate,
      stretchAndSkew,
      invertColors,
      resizeCanvas,
      clearImage,
      newDocument,
      loadImageElement,
      exportFile,
      cancelTransientSessions,
      dispose: () => {
        cancelTransientSessions();
        undoStack = [];
        redoStack = [];
        selection = null;
        clipboard = null;
      }
    };
  }

  globalScope.fosCorePaintEngine = Object.freeze({
    XP_PALETTE,
    encodeBmpBlob,
    createEngine
  });
})(window);
