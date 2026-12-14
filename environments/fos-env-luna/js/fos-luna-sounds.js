// =============================
// LUNA (WINDOWS XP) — INTERACTION SOUNDS MODULE
// Isolated strictly to environments/fos-env-luna/. Uses luna.sounds storage key only.
// Self-contained audio controller with zero cross-environment dependencies.
// =============================

(function initLunaSounds(globalScope) {
  const SOUNDS_KEY = "luna.sounds";
  const VOLUME_KEY = "luna.volume";
  let enabled = true;
  let volume = 0.75; // 0..1
  let audioCtx = null;

  try {
    const saved = localStorage.getItem(SOUNDS_KEY);
    if (saved === "0" || saved === "false") enabled = false;
    const savedVol = Number(localStorage.getItem(VOLUME_KEY));
    if (!Number.isNaN(savedVol) && savedVol >= 0 && savedVol <= 1) {
      volume = savedVol;
    }
  } catch (_) {}

  function ensureCtx() {
    if (!enabled || volume <= 0) return null;
    try {
      const Ctx = globalScope.AudioContext || globalScope.webkitAudioContext;
      if (!Ctx) return null;
      if (!audioCtx) audioCtx = new Ctx();
      if (audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
      return audioCtx;
    } catch (_) {
      return null;
    }
  }

  function tone(freq, duration, type = "sine", gainVal = 0.04, delay = 0) {
    const ctx = ensureCtx();
    if (!ctx) return;
    try {
      const scaled = Math.max(0.0001, gainVal * volume);
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(scaled, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    } catch (_) {}
  }

  function play(kind) {
    if (!enabled) return;
    switch (kind) {
      case "click":
        tone(980, 0.045, "triangle", 0.032);
        break;
      case "open":
        tone(520, 0.06, "sine", 0.03);
        tone(760, 0.08, "sine", 0.03, 0.04);
        break;
      case "close":
        tone(640, 0.06, "sine", 0.028);
        tone(420, 0.08, "sine", 0.026, 0.04);
        break;
      case "balloon":
        tone(784, 0.08, "sine", 0.032);
        tone(1046, 0.12, "sine", 0.03, 0.07);
        break;
      case "error":
        tone(320, 0.11, "triangle", 0.04);
        tone(240, 0.14, "triangle", 0.04, 0.08);
        break;
      default:
        tone(720, 0.05, "sine", 0.028);
        break;
    }
  }

  function playShutdown(onEnded) {
    let finished = false;
    const done = () => {
      if (finished) return;
      finished = true;
      if (typeof onEnded === "function") onEnded();
    };
    if (!enabled) {
      setTimeout(done, 1100);
      return;
    }
    try {
      const el = document.getElementById("luna-shutdown-audio");
      if (el) {
        el.currentTime = 0;
        el.volume = Math.max(0, Math.min(1, 0.6 * volume));
        el.play().catch(() => {});
      } else {
        tone(784, 0.16, "sine", 0.04, 0);
        tone(659, 0.18, "sine", 0.04, 0.14);
        tone(523, 0.24, "sine", 0.04, 0.30);
      }
    } catch (_) {}
    setTimeout(done, 1600);
  }

  function setEnabled(nextVal) {
    enabled = Boolean(nextVal);
    try {
      localStorage.setItem(SOUNDS_KEY, enabled ? "1" : "0");
    } catch (_) {}
    document.dispatchEvent(new CustomEvent("luna:sounds-change", { detail: { enabled, volume } }));
    return enabled;
  }

  function setVolume(nextVol) {
    const clamped = Math.max(0, Math.min(1, Number(nextVol)));
    if (Number.isNaN(clamped)) return volume;
    volume = clamped;
    try {
      localStorage.setItem(VOLUME_KEY, String(volume));
    } catch (_) {}
    document.dispatchEvent(new CustomEvent("luna:sounds-change", { detail: { enabled, volume } }));
    return volume;
  }

  globalScope.lunaSounds = Object.freeze({
    isEnabled: () => enabled,
    setEnabled,
    getVolume: () => volume,
    setVolume,
    play,
    playShutdown
  });
})(window);
