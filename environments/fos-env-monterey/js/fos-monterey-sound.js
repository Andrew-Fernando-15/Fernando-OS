// =============================
// AF-OS MONTEREY — SOUND & ANIMATION SETTINGS MODULE
// Independent controls for UI Sounds (Web Audio), Transitions, Animations,
// and synchronization with Reduced Motion preferences.
// =============================

(function initMontereySoundAndMotion(globalScope) {
  const SOUNDS_KEY = "monterey.prefs.sounds";
  const TRANSITIONS_KEY = "monterey.prefs.transitions";
  const ANIMATIONS_KEY = "monterey.prefs.animations";

  const state = {
    soundsEnabled: true,
    transitionsEnabled: true,
    animationsEnabled: true
  };

  let audioCtx = null;

  function readBoolPref(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (raw === "1" || raw === "true") return true;
      if (raw === "0" || raw === "false") return false;
    } catch (_) {}
    return fallback;
  }

  function writeBoolPref(key, val) {
    try {
      localStorage.setItem(key, val ? "1" : "0");
    } catch (_) {}
  }

  function emitChange() {
    document.dispatchEvent(new CustomEvent("afos:sound-motion-change", {
      detail: getState()
    }));
  }

  function syncBodyClasses() {
    if (!document.body) return;
    document.body.classList.toggle("monterey-no-transitions", !state.transitionsEnabled);
    document.body.classList.toggle("monterey-no-animations", !state.animationsEnabled);
  }

  function setSoundsEnabled(enabled, persist = true) {
    state.soundsEnabled = Boolean(enabled);
    if (persist) writeBoolPref(SOUNDS_KEY, state.soundsEnabled);
    emitChange();
  }

  function setTransitionsEnabled(enabled, persist = true) {
    state.transitionsEnabled = Boolean(enabled);
    syncBodyClasses();
    if (persist) writeBoolPref(TRANSITIONS_KEY, state.transitionsEnabled);
    emitChange();
  }

  function setAnimationsEnabled(enabled, persist = true) {
    state.animationsEnabled = Boolean(enabled);
    syncBodyClasses();
    if (persist) writeBoolPref(ANIMATIONS_KEY, state.animationsEnabled);
    emitChange();
  }

  function getVolumeFactor() {
    if (globalScope.afosSystemBar && typeof globalScope.afosSystemBar.getVolumeLevel === "function") {
      return Math.max(0, Math.min(1, globalScope.afosSystemBar.getVolumeLevel() / 100));
    }
    return 0.65;
  }

  function ensureAudioContext() {
    const Ctx = globalScope.AudioContext || globalScope.webkitAudioContext;
    if (!Ctx) return null;
    if (!audioCtx) {
      try {
        audioCtx = new Ctx();
      } catch (_) {
        return null;
      }
    }
    if (audioCtx.state === "suspended" && typeof audioCtx.resume === "function") {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function playTone(freq, durationSec, gainPeak, type = "sine", delaySec = 0) {
    const ctx = ensureAudioContext();
    if (!ctx) return false;
    try {
      const now = ctx.currentTime + delaySec;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, gainPeak), now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + durationSec + 0.01);
      return true;
    } catch (_) {
      return false;
    }
  }

  function play(kind = "click") {
    if (!state.soundsEnabled) return false;
    const vol = getVolumeFactor();
    if (vol <= 0.01) return false;
    const baseGain = 0.06 * vol;

    switch (kind) {
      case "open":
        return playTone(520, 0.09, baseGain, "sine", 0) && playTone(680, 0.11, baseGain * 0.85, "sine", 0.05);
      case "close":
        return playTone(520, 0.08, baseGain * 0.85, "sine", 0) && playTone(380, 0.1, baseGain * 0.7, "sine", 0.04);
      case "toggle":
        return playTone(620, 0.07, baseGain * 0.8, "triangle", 0);
      case "notify":
        return playTone(660, 0.1, baseGain, "sine", 0) && playTone(880, 0.14, baseGain * 0.9, "sine", 0.07);
      case "error":
        return playTone(260, 0.12, baseGain, "triangle", 0) && playTone(210, 0.14, baseGain, "triangle", 0.08);
      case "click":
      default:
        return playTone(560, 0.045, baseGain * 0.65, "sine", 0);
    }
  }

  function getState() {
    return {
      soundsEnabled: state.soundsEnabled,
      transitionsEnabled: state.transitionsEnabled,
      animationsEnabled: state.animationsEnabled,
      reducedMotion: Boolean(document.body && document.body.classList.contains("reduce-motion"))
    };
  }

  function resetToDefaults() {
    setSoundsEnabled(true, true);
    setTransitionsEnabled(true, true);
    setAnimationsEnabled(true, true);
  }

  // Initialize persisted preferences
  state.soundsEnabled = readBoolPref(SOUNDS_KEY, true);
  state.transitionsEnabled = readBoolPref(TRANSITIONS_KEY, true);
  state.animationsEnabled = readBoolPref(ANIMATIONS_KEY, true);
  syncBodyClasses();

  // Subtle UI feedback on window open/close and notifications when sounds are ON
  document.addEventListener("afos:window-opened", () => play("open"));
  document.addEventListener("afos:app-state-change", (ev) => {
    if (ev.detail && ev.detail.closed) play("close");
  });

  globalScope.afosSoundAndMotion = Object.freeze({
    play,
    getState,
    isSoundsEnabled: () => state.soundsEnabled,
    isTransitionsEnabled: () => state.transitionsEnabled,
    isAnimationsEnabled: () => state.animationsEnabled,
    setSoundsEnabled,
    setTransitionsEnabled,
    setAnimationsEnabled,
    resetToDefaults
  });
})(window);
