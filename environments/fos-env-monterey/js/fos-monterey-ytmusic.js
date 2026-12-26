// =============================
// AF-OS MONTEREY — YOUTUBE MUSIC APPLICATION
// Official YouTube IFrame Player API integration, playlist validation,
// visible-player compliance enforcement, and Now Playing widget sync.
// =============================

(function initMontereyYtMusic(globalScope) {
  "use strict";

  const WIN_ID = "ytmusic-window";
  const APP_ID = "ytmusic";
  const YT_API_SRC = "https://www.youtube.com/iframe_api";
  const ALLOWED_HOSTS = new Set([
    "youtube.com",
    "www.youtube.com",
    "m.youtube.com",
    "music.youtube.com",
    "youtube-nocookie.com",
    "www.youtube-nocookie.com",
    "youtu.be"
  ]);

  const winEl = document.getElementById(WIN_ID);
  if (!winEl) return;

  const statusPillEl = document.getElementById("ytm-status-pill");
  const playlistFormEl = document.getElementById("ytm-playlist-form");
  const playlistInputEl = document.getElementById("ytm-playlist-input");
  const resetBtnEl = document.getElementById("ytm-reset-btn");
  const desktopModeBtnEl = document.getElementById("ytm-desktop-mode-btn");
  const externalLinkEl = document.getElementById("ytm-external-link");
  const bannerEl = document.getElementById("ytm-banner");
  const bannerMsgEl = document.getElementById("ytm-banner-msg");
  const bannerActionEl = document.getElementById("ytm-banner-action");

  const playerMountEl = document.getElementById("ytm-player-mount");
  const emptyOverlayEl = document.getElementById("ytm-empty-overlay");
  const emptyTitleEl = document.getElementById("ytm-empty-title");
  const emptyDescEl = document.getElementById("ytm-empty-desc");

  const trackTitleEl = document.getElementById("ytm-track-title");
  const trackMetaEl = document.getElementById("ytm-track-meta");
  const timeCurrentEl = document.getElementById("ytm-time-current");
  const timeDurationEl = document.getElementById("ytm-time-duration");
  const seekSliderEl = document.getElementById("ytm-seek-slider");

  const shuffleBtnEl = document.getElementById("ytm-shuffle-btn");
  const prevBtnEl = document.getElementById("ytm-prev-btn");
  const playPauseBtnEl = document.getElementById("ytm-playpause-btn");
  const nextBtnEl = document.getElementById("ytm-next-btn");
  const repeatBtnEl = document.getElementById("ytm-repeat-btn");
  const muteBtnEl = document.getElementById("ytm-mute-btn");
  const volumeSliderEl = document.getElementById("ytm-volume-slider");

  const queueCountEl = document.getElementById("ytm-queue-count");
  const reloadBtnEl = document.getElementById("ytm-reload-btn");
  const queueListEl = document.getElementById("ytm-queue-list");

  const cfg = globalScope.montereyYtMusicConfig || globalScope.fosMontereyConfig?.ytMusicConfig || {};
  const defaultConfiguredInput = typeof cfg.defaultPlaylistInput === "string" ? cfg.defaultPlaylistInput.trim() : "";

  let apiLoadPromise = null;
  let apiLoadFailed = false;
  let ytPlayer = null;
  let playerReady = false;
  let mountSeq = 0;
  let progressTimerId = null;
  let autoplayCheckTimerId = null;
  let queueSyncTimerId = null;
  let isSeeking = false;

  const trackMetaCache = new Map();
  const unavailableTracks = new Map();

  const state = {
    sourceInput: defaultConfiguredInput,
    sourceType: null,
    playlistId: null,
    videoId: null,
    videoTitle: "No track loaded",
    author: "",
    playlistIds: [],
    playlistIndex: -1,
    playerState: "idle",
    statusText: "Idle",
    complianceNotice: "",
    errorText: "",
    bannerTone: "info",
    currentTime: 0,
    duration: 0,
    volume: 80,
    muted: false,
    shuffle: false,
    repeatMode: "off",
    autoplayBlocked: false
  };

  function formatTime(sec) {
    const clean = Number.isFinite(sec) && sec > 0 ? Math.floor(sec) : 0;
    const h = Math.floor(clean / 3600);
    const m = Math.floor((clean % 3600) / 60);
    const s = clean % 60;
    if (h > 0) {
      return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
    }
    return `${m}:${String(s).padStart(2, "0")}`;
  }

  function isValidVideoId(id) {
    return typeof id === "string" && /^[A-Za-z0-9_-]{11}$/.test(id);
  }

  function isValidPlaylistId(id) {
    if (typeof id !== "string") return false;
    if (id.toUpperCase() === "WL" || id.toUpperCase() === "LL") return false;
    return /^(PL|UU|RD|OLAK5uy_|FL|EL)[A-Za-z0-9_-]{8,62}$/.test(id) || /^[A-Za-z0-9_-]{12,64}$/.test(id);
  }

  function parseYouTubeInput(rawInput) {
    const raw = typeof rawInput === "string" ? rawInput.trim() : "";
    if (!raw) {
      return { valid: false, empty: true, reason: "No playlist or video URL provided." };
    }

    const looksLikeUrl = /[:/?&=.]/.test(raw);
    if (looksLikeUrl) {
      let parsedUrl = null;
      try {
        const candidate = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
        parsedUrl = new URL(candidate);
      } catch (_) {
        return { valid: false, empty: false, reason: "Invalid YouTube URL format." };
      }

      const host = parsedUrl.hostname.toLowerCase();
      if (!ALLOWED_HOSTS.has(host)) {
        return { valid: false, empty: false, reason: "Please enter a valid youtube.com, music.youtube.com, or youtu.be URL." };
      }

      const listParam = parsedUrl.searchParams.get("list") || "";
      let vParam = parsedUrl.searchParams.get("v") || "";
      if (!vParam) {
        const segs = parsedUrl.pathname.split("/").filter(Boolean);
        if (host === "youtu.be" && segs[0]) {
          vParam = segs[0];
        } else if (segs[0] && ["embed", "shorts", "live", "v"].includes(segs[0]) && segs[1]) {
          vParam = segs[1];
        }
      }

      const validList = isValidPlaylistId(listParam) ? listParam : null;
      const validVideo = isValidVideoId(vParam) ? vParam : null;

      if (validList) {
        return {
          valid: true,
          kind: "playlist",
          playlistId: validList,
          videoId: validVideo,
          canonicalUrl: `https://www.youtube.com/playlist?list=${encodeURIComponent(validList)}`
        };
      }
      if (validVideo) {
        return {
          valid: true,
          kind: "video",
          playlistId: null,
          videoId: validVideo,
          canonicalUrl: `https://www.youtube.com/watch?v=${encodeURIComponent(validVideo)}`
        };
      }
      return { valid: false, empty: false, reason: "No valid YouTube playlist ID or 11-character video ID found in URL." };
    }

    if (isValidVideoId(raw)) {
      return {
        valid: true,
        kind: "video",
        playlistId: null,
        videoId: raw,
        canonicalUrl: `https://www.youtube.com/watch?v=${encodeURIComponent(raw)}`
      };
    }

    if (isValidPlaylistId(raw)) {
      return {
        valid: true,
        kind: "playlist",
        playlistId: raw,
        videoId: null,
        canonicalUrl: `https://www.youtube.com/playlist?list=${encodeURIComponent(raw)}`
      };
    }

    return {
      valid: false,
      empty: false,
      reason: "Enter a valid YouTube playlist URL/ID (e.g. PL...) or video URL/ID."
    };
  }

  function isWindowOpen() {
    if (globalScope.afosAppManager && typeof globalScope.afosAppManager.hasOpenWindow === "function") {
      return globalScope.afosAppManager.hasOpenWindow(APP_ID);
    }
    return !winEl.classList.contains("hidden");
  }

  function isWindowMinimized() {
    if (globalScope.afosAppManager && typeof globalScope.afosAppManager.isAppMinimized === "function") {
      return globalScope.afosAppManager.isAppMinimized(APP_ID);
    }
    return winEl.classList.contains("hidden") || winEl.classList.contains("minimizing");
  }

  function isWindowVisible() {
    return isWindowOpen() && !isWindowMinimized() && !winEl.classList.contains("hidden");
  }

  function isDesktopMusicModeActive() {
    const active = globalScope.afosWidgets?.getActiveWidgets?.() || [];
    return active.some(w => w.typeId === "now-playing");
  }

  function getThumbnailUrl(videoId) {
    return isValidVideoId(videoId) ? `https://i.ytimg.com/vi/${encodeURIComponent(videoId)}/mqdefault.jpg` : "";
  }

  function getExternalYouTubeUrl() {
    if (isValidVideoId(state.videoId) && state.playlistId) {
      return `https://www.youtube.com/watch?v=${encodeURIComponent(state.videoId)}&list=${encodeURIComponent(state.playlistId)}`;
    }
    if (state.playlistId) {
      return `https://www.youtube.com/playlist?list=${encodeURIComponent(state.playlistId)}`;
    }
    if (isValidVideoId(state.videoId)) {
      return `https://www.youtube.com/watch?v=${encodeURIComponent(state.videoId)}`;
    }
    return "https://music.youtube.com/";
  }

  function getSnapshot() {
    const activeId = state.videoId || (state.playlistIds[state.playlistIndex] || null);
    const trackCount = state.playlistIds.length;
    return {
      configured: Boolean(defaultConfiguredInput),
      hasSource: Boolean(state.playlistId || state.videoId),
      sourceType: state.sourceType,
      playlistId: state.playlistId,
      videoId: activeId,
      videoTitle: state.videoTitle,
      author: state.author,
      thumbnailUrl: getThumbnailUrl(activeId),
      playlistCount: trackCount,
      playlistIndex: state.playlistIndex,
      playerState: state.playerState,
      statusText: state.statusText,
      complianceNotice: state.complianceNotice,
      errorText: state.errorText,
      currentTime: state.currentTime,
      duration: state.duration,
      volume: state.volume,
      muted: state.muted,
      shuffle: state.shuffle,
      repeatMode: state.repeatMode,
      autoplayBlocked: state.autoplayBlocked,
      desktopMusicMode: isDesktopMusicModeActive(),
      windowOpen: isWindowOpen(),
      windowVisible: isWindowVisible(),
      externalUrl: getExternalYouTubeUrl()
    };
  }

  function emitState() {
    renderUI();
    document.dispatchEvent(new CustomEvent("afos:ytmusic-state", { detail: getSnapshot() }));
  }

  function renderBanner() {
    if (!bannerEl || !bannerMsgEl) return;
    const msg = state.errorText || state.complianceNotice;
    if (!msg) {
      bannerEl.classList.add("hidden");
      bannerEl.classList.remove("is-error", "is-warn");
      return;
    }
    bannerMsgEl.textContent = msg;
    bannerEl.classList.remove("hidden", "is-error", "is-warn");
    if (state.errorText) {
      bannerEl.classList.add("is-error");
    } else {
      bannerEl.classList.add("is-warn");
    }
    if (bannerActionEl) {
      if (apiLoadFailed && state.playlistId || apiLoadFailed && state.videoId) {
        bannerActionEl.textContent = "Retry API";
        bannerActionEl.classList.remove("hidden");
        bannerActionEl.onclick = () => {
          apiLoadFailed = false;
          state.errorText = "";
          mountAndLoadCurrentSource({ userInitiated: true });
        };
      } else {
        bannerActionEl.classList.add("hidden");
        bannerActionEl.onclick = null;
      }
    }
  }

  function renderQueue() {
    if (!queueListEl || !queueCountEl) return;
    const list = state.playlistIds;
    if (list.length > 0) {
      queueCountEl.textContent = `${list.length} track${list.length === 1 ? "" : "s"}`;
    } else if (state.videoId) {
      queueCountEl.textContent = "1 track";
    } else {
      queueCountEl.textContent = "0 tracks";
    }

    queueListEl.innerHTML = "";

    const displayIds = list.length > 0 ? list : (state.videoId ? [state.videoId] : []);
    if (displayIds.length === 0) {
      const empty = document.createElement("div");
      empty.className = "ytm-queue-empty";
      empty.textContent = state.playlistId
        ? "Queue items will populate once the YouTube playlist loads in the player."
        : "Paste a YouTube playlist URL/ID above (or configure defaultPlaylistInput in config/fos-monterey-config.js) to populate the queue.";
      queueListEl.appendChild(empty);
      return;
    }

    displayIds.forEach((vid, idx) => {
      const isActive = state.playlistIds.length > 0 ? idx === state.playlistIndex : vid === state.videoId;
      const cached = trackMetaCache.get(vid);
      const unavail = unavailableTracks.get(vid);

      const itemBtn = document.createElement("button");
      itemBtn.type = "button";
      itemBtn.className = "ytm-track-item" + (isActive ? " is-active" : "") + (unavail ? " is-unavailable" : "");
      itemBtn.setAttribute("role", "option");
      itemBtn.setAttribute("aria-selected", isActive ? "true" : "false");

      const num = document.createElement("span");
      num.className = "ytm-track-idx";
      num.textContent = String(idx + 1).padStart(2, "0");

      const thumb = document.createElement("img");
      thumb.className = "ytm-track-thumb";
      thumb.src = getThumbnailUrl(vid) || "assets/icons/ytmusic.svg";
      thumb.alt = "";
      thumb.loading = "lazy";

      const copy = document.createElement("span");
      copy.className = "ytm-track-copy";

      const title = document.createElement("span");
      title.className = "ytm-track-name";
      title.textContent = cached?.title || `Track ${idx + 1} (${vid})`;

      const sub = document.createElement("span");
      sub.className = "ytm-track-sub";
      sub.textContent = unavail || cached?.author || (isActive ? "Current video" : "Click to play via YouTube Player");

      copy.append(title, sub);
      itemBtn.append(num, thumb, copy);

      if (unavail) {
        const badge = document.createElement("span");
        badge.className = "ytm-track-badge";
        badge.textContent = "Unavailable";
        itemBtn.appendChild(badge);
      }

      itemBtn.addEventListener("click", () => {
        playTrackAt(idx);
      });

      queueListEl.appendChild(itemBtn);
    });
  }

  function renderUI() {
    const hasSource = Boolean(state.playlistId || state.videoId);
    const isPlaying = state.playerState === "playing";
    const desktopMode = isDesktopMusicModeActive();

    if (statusPillEl) {
      statusPillEl.textContent = state.errorText ? "Error" : state.statusText;
      statusPillEl.classList.toggle("is-playing", isPlaying && !state.errorText);
      statusPillEl.classList.toggle("is-error", Boolean(state.errorText));
    }

    if (externalLinkEl) {
      externalLinkEl.href = getExternalYouTubeUrl();
    }

    if (desktopModeBtnEl) {
      desktopModeBtnEl.classList.toggle("is-active", desktopMode);
      desktopModeBtnEl.setAttribute("aria-pressed", desktopMode ? "true" : "false");
      desktopModeBtnEl.textContent = desktopMode ? "Desktop Music: ON" : "Desktop Music Mode";
    }

    if (emptyOverlayEl) {
      emptyOverlayEl.classList.toggle("hidden", hasSource);
      if (emptyTitleEl && emptyDescEl) {
        if (!hasSource) {
          emptyTitleEl.textContent = defaultConfiguredInput
            ? "Ready to load YouTube Music"
            : "No Curated Playlist Configured Yet";
        }
      }
    }

    if (trackTitleEl) {
      trackTitleEl.textContent = state.videoTitle || (hasSource ? "Ready to play" : "No track loaded");
    }

    if (trackMetaEl) {
      if (!hasSource) {
        trackMetaEl.textContent = "Paste a YouTube playlist URL or ID above to begin.";
      } else {
        const parts = [];
        if (state.author) parts.push(state.author);
        if (state.playlistIds.length > 0 && state.playlistIndex >= 0) {
          parts.push(`Track ${state.playlistIndex + 1} of ${state.playlistIds.length}`);
        } else if (state.playlistId) {
          parts.push(`Playlist ${state.playlistId}`);
        }
        trackMetaEl.textContent = parts.join(" · ") || "Official YouTube IFrame Player";
      }
    }

    if (timeCurrentEl) timeCurrentEl.textContent = formatTime(state.currentTime);
    if (timeDurationEl) timeDurationEl.textContent = formatTime(state.duration);
    if (seekSliderEl && !isSeeking) {
      const dur = state.duration > 0 ? state.duration : 100;
      seekSliderEl.max = String(Math.max(1, Math.floor(dur)));
      seekSliderEl.value = String(Math.min(Math.floor(dur), Math.floor(state.currentTime)));
      seekSliderEl.disabled = !playerReady || !hasSource || state.duration <= 0;
    }

    if (playPauseBtnEl) {
      playPauseBtnEl.textContent = isPlaying ? "Pause" : "Play";
      playPauseBtnEl.disabled = !hasSource;
    }
    if (prevBtnEl) prevBtnEl.disabled = !hasSource;
    if (nextBtnEl) nextBtnEl.disabled = !hasSource;
    if (shuffleBtnEl) {
      shuffleBtnEl.disabled = !state.playlistId;
      shuffleBtnEl.classList.toggle("is-toggle-on", state.shuffle);
      shuffleBtnEl.setAttribute("aria-pressed", state.shuffle ? "true" : "false");
    }
    if (repeatBtnEl) {
      repeatBtnEl.disabled = !hasSource;
      const modeLabel = state.repeatMode === "playlist" ? "Playlist" : (state.repeatMode === "track" ? "Track" : "Off");
      repeatBtnEl.textContent = `Repeat: ${modeLabel}`;
      repeatBtnEl.classList.toggle("is-toggle-on", state.repeatMode !== "off");
    }
    if (muteBtnEl) {
      muteBtnEl.textContent = state.muted || state.volume === 0 ? "Unmute" : "Mute";
      muteBtnEl.disabled = !hasSource;
    }
    if (volumeSliderEl) {
      volumeSliderEl.value = String(state.volume);
      volumeSliderEl.disabled = !hasSource;
    }
    if (resetBtnEl) {
      resetBtnEl.disabled = !state.sourceInput && !hasSource;
    }

    renderBanner();
    renderQueue();
  }

  function clearTimers() {
    if (progressTimerId !== null) {
      clearInterval(progressTimerId);
      progressTimerId = null;
    }
    if (autoplayCheckTimerId !== null) {
      clearTimeout(autoplayCheckTimerId);
      autoplayCheckTimerId = null;
    }
    if (queueSyncTimerId !== null) {
      clearTimeout(queueSyncTimerId);
      queueSyncTimerId = null;
    }
  }

  function syncMetadataFromPlayer() {
    if (!ytPlayer || !playerReady) return;

    try {
      if (typeof ytPlayer.getPlaylist === "function") {
        const list = ytPlayer.getPlaylist();
        if (Array.isArray(list) && list.length > 0) {
          state.playlistIds = list.filter(isValidVideoId);
        }
      }
      if (typeof ytPlayer.getPlaylistIndex === "function") {
        const idx = ytPlayer.getPlaylistIndex();
        if (typeof idx === "number" && idx >= 0) {
          state.playlistIndex = idx;
        }
      }
      if (typeof ytPlayer.getVideoData === "function") {
        const vd = ytPlayer.getVideoData();
        if (vd && vd.video_id) {
          state.videoId = vd.video_id;
          if (vd.title) state.videoTitle = vd.title;
          state.author = vd.author || state.author || "";
          if (vd.title || vd.author) {
            trackMetaCache.set(vd.video_id, {
              title: vd.title || `Track (${vd.video_id})`,
              author: vd.author || ""
            });
          }
        }
      }
      if (typeof ytPlayer.getDuration === "function") {
        const d = ytPlayer.getDuration();
        if (Number.isFinite(d) && d >= 0) state.duration = d;
      }
      if (typeof ytPlayer.getCurrentTime === "function") {
        const t = ytPlayer.getCurrentTime();
        if (Number.isFinite(t) && t >= 0) state.currentTime = t;
      }
    } catch (_) {}
  }

  function startProgressPolling() {
    if (progressTimerId !== null) return;
    progressTimerId = setInterval(() => {
      if (!ytPlayer || !playerReady || !isWindowVisible()) return;
      try {
        const t = typeof ytPlayer.getCurrentTime === "function" ? ytPlayer.getCurrentTime() : 0;
        const d = typeof ytPlayer.getDuration === "function" ? ytPlayer.getDuration() : 0;
        state.currentTime = Number.isFinite(t) ? t : 0;
        if (Number.isFinite(d) && d > 0) state.duration = d;
        emitState();
      } catch (_) {}
    }, 500);
  }

  function stopProgressPolling() {
    if (progressTimerId !== null) {
      clearInterval(progressTimerId);
      progressTimerId = null;
    }
  }

  function ensureYouTubeApi() {
    if (globalScope.YT && typeof globalScope.YT.Player === "function") {
      return Promise.resolve(globalScope.YT);
    }
    if (apiLoadPromise) return apiLoadPromise;

    apiLoadPromise = new Promise((resolve, reject) => {
      if (typeof navigator !== "undefined" && navigator.onLine === false) {
        apiLoadPromise = null;
        apiLoadFailed = true;
        reject(new Error("You appear to be offline. Connect to the internet to load the YouTube player."));
        return;
      }

      let settled = false;
      const timer = setTimeout(() => {
        if (settled) return;
        settled = true;
        apiLoadPromise = null;
        apiLoadFailed = true;
        reject(new Error("Timed out loading the official YouTube IFrame Player API. Check network/blocker settings."));
      }, 12000);

      const prevReady = globalScope.onYouTubeIframeAPIReady;
      globalScope.onYouTubeIframeAPIReady = () => {
        if (typeof prevReady === "function") {
          try { prevReady(); } catch (_) {}
        }
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        apiLoadFailed = false;
        resolve(globalScope.YT);
      };

      const existing = document.querySelector(`script[src="${YT_API_SRC}"]`);
      if (!existing) {
        const tag = document.createElement("script");
        tag.src = YT_API_SRC;
        tag.async = true;
        tag.onerror = () => {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          apiLoadPromise = null;
          apiLoadFailed = true;
          reject(new Error("Unable to load YouTube IFrame Player API (blocked or offline)."));
        };
        document.head.appendChild(tag);
      }
    });

    return apiLoadPromise;
  }

  function destroyPlayer(reason = "closed") {
    clearTimers();
    if (ytPlayer) {
      try {
        if (typeof ytPlayer.pauseVideo === "function") ytPlayer.pauseVideo();
      } catch (_) {}
      try {
        if (typeof ytPlayer.destroy === "function") ytPlayer.destroy();
      } catch (_) {}
    }
    ytPlayer = null;
    playerReady = false;
    if (playerMountEl) playerMountEl.innerHTML = "";
    state.currentTime = 0;
    state.autoplayBlocked = false;
    if (reason === "closed") {
      state.playerState = "closed";
      state.statusText = "Closed";
      if (state.playlistId || state.videoId) {
        state.complianceNotice = "Playback stopped because YouTube Music was closed. Reopen to continue.";
      }
    }
  }

  function pausePlaybackForCompliance(reason) {
    stopProgressPolling();
    if (autoplayCheckTimerId !== null) {
      clearTimeout(autoplayCheckTimerId);
      autoplayCheckTimerId = null;
    }
    if (ytPlayer && playerReady) {
      try {
        const st = typeof ytPlayer.getPlayerState === "function" ? ytPlayer.getPlayerState() : -1;
        if (st === 1 || st === 3) {
          ytPlayer.pauseVideo();
        }
      } catch (_) {}
    }
    if (state.playerState === "playing" || state.playerState === "buffering") {
      state.playerState = "paused";
      state.statusText = reason === "minimized" ? "Paused (Minimized)" : "Paused";
    }
    if (reason === "minimized" && (state.playlistId || state.videoId)) {
      state.complianceNotice = "Playback paused while YouTube Music is minimized — the YouTube player must remain visible.";
    }
    emitState();
  }

  function scheduleAutoplayGuard() {
    if (autoplayCheckTimerId !== null) clearTimeout(autoplayCheckTimerId);
    autoplayCheckTimerId = setTimeout(() => {
      autoplayCheckTimerId = null;
      if (!ytPlayer || !playerReady || !isWindowVisible()) return;
      try {
        const st = ytPlayer.getPlayerState();
        if (st === -1 || st === 5) {
          state.autoplayBlocked = true;
          state.complianceNotice = "Browser requires direct interaction — click Play inside the YouTube player frame to start.";
          emitState();
        }
      } catch (_) {}
    }, 1800);
  }

  function handleYouTubeError(code) {
    const messages = {
      2: "Invalid video or playlist parameter.",
      5: "HTML5 player error while rendering this YouTube track.",
      100: "This video or playlist is private, deleted, or unavailable.",
      101: "Video owner disabled embedded playback. Use Open on YouTube to view directly.",
      150: "Video owner disabled embedded playback. Use Open on YouTube to view directly."
    };
    const msg = messages[code] || `YouTube player reported error code ${code}.`;
    state.errorText = msg;
    state.playerState = "error";
    state.statusText = "Unavailable";
    stopProgressPolling();
    if (ytPlayer && playerReady) {
      try {
        const st = typeof ytPlayer.getPlayerState === "function" ? ytPlayer.getPlayerState() : -1;
        if (st === 1 || st === 3) ytPlayer.pauseVideo();
      } catch (_) {}
    }
    if (state.videoId) {
      unavailableTracks.set(state.videoId, code === 101 || code === 150 ? "Embedding disabled" : "Unavailable");
    }
    emitState();
  }

  function handlePlayerStateChange(ev) {
    const YTState = globalScope.YT?.PlayerState || {
      UNSTARTED: -1,
      ENDED: 0,
      PLAYING: 1,
      PAUSED: 2,
      BUFFERING: 3,
      CUED: 5
    };
    const code = ev?.data;
    syncMetadataFromPlayer();

    if (code === YTState.PLAYING) {
      if (!isWindowVisible()) {
        pausePlaybackForCompliance("minimized");
        return;
      }
      state.playerState = "playing";
      state.statusText = "Playing";
      state.errorText = "";
      state.complianceNotice = "";
      state.autoplayBlocked = false;
      if (state.videoId) unavailableTracks.delete(state.videoId);
      startProgressPolling();
    } else if (code === YTState.PAUSED) {
      state.playerState = "paused";
      if (!state.complianceNotice) state.statusText = "Paused";
      stopProgressPolling();
    } else if (code === YTState.BUFFERING) {
      if (!isWindowVisible()) {
        pausePlaybackForCompliance("minimized");
        return;
      }
      state.playerState = "buffering";
      state.statusText = "Buffering...";
    } else if (code === YTState.CUED) {
      state.playerState = "cued";
      state.statusText = "Ready";
      stopProgressPolling();
    } else if (code === YTState.ENDED) {
      stopProgressPolling();
      state.playerState = "ended";
      state.statusText = "Ended";
      if (state.repeatMode === "track" && ytPlayer && playerReady && isWindowVisible()) {
        try {
          ytPlayer.seekTo(0, true);
          ytPlayer.playVideo();
        } catch (_) {}
      }
    } else if (code === YTState.UNSTARTED) {
      state.playerState = "unstarted";
      state.statusText = "Ready";
    }

    emitState();
  }

  function createPlayerWithSource(YT, { autoPlayRequested = false } = {}) {
    if (!playerMountEl || !isWindowOpen()) return;

    destroyPlayer("remount");
    state.errorText = "";
    state.complianceNotice = "";
    state.playerState = "loading";
    state.statusText = "Loading Player...";
    emitState();

    mountSeq += 1;
    const hostId = `ytm-player-host-${mountSeq}`;
    const host = document.createElement("div");
    host.id = hostId;
    playerMountEl.appendChild(host);

    const playerVars = {
      autoplay: 0,
      controls: 1,
      enablejsapi: 1,
      playsinline: 1,
      rel: 1
    };
    if (globalScope.location && (globalScope.location.protocol === "http:" || globalScope.location.protocol === "https:")) {
      playerVars.origin = globalScope.location.origin;
    }
    if (state.playlistId) {
      playerVars.listType = "playlist";
      playerVars.list = state.playlistId;
    }

    const options = {
      width: "100%",
      height: "100%",
      playerVars,
      events: {
        onReady: () => {
          if (!isWindowOpen()) {
            destroyPlayer("closed");
            return;
          }
          playerReady = true;
          try {
            ytPlayer.setVolume(state.volume);
            if (state.muted) ytPlayer.mute();
            else ytPlayer.unMute();
            ytPlayer.setLoop(state.repeatMode === "playlist");
            if (state.playlistId) {
              ytPlayer.setShuffle(state.shuffle);
            }
            if (autoPlayRequested && isWindowVisible()) {
              if (state.playlistId && state.videoId && isValidVideoId(state.videoId)) {
                ytPlayer.loadPlaylist({ list: state.playlistId, listType: "playlist", index: 0 });
              } else {
                ytPlayer.playVideo();
              }
              scheduleAutoplayGuard();
            } else if (state.playlistId) {
              ytPlayer.cuePlaylist({ list: state.playlistId, listType: "playlist", index: 0 });
            } else if (state.videoId) {
              ytPlayer.cueVideoById(state.videoId);
            }
          } catch (_) {}

          syncMetadataFromPlayer();
          if (queueSyncTimerId !== null) clearTimeout(queueSyncTimerId);
          queueSyncTimerId = setTimeout(() => {
            syncMetadataFromPlayer();
            emitState();
          }, 550);
          emitState();
        },
        onStateChange: handlePlayerStateChange,
        onError: (ev) => handleYouTubeError(ev?.data)
      }
    };

    if (!state.playlistId && state.videoId) {
      options.videoId = state.videoId;
    }

    ytPlayer = new YT.Player(hostId, options);
  }

  async function mountAndLoadCurrentSource({ userInitiated = false } = {}) {
    if (!state.playlistId && !state.videoId) {
      emitState();
      return false;
    }
    if (!isWindowOpen()) {
      return false;
    }

    state.playerState = "loading";
    state.statusText = "Connecting to YouTube...";
    state.errorText = "";
    emitState();

    try {
      const YT = await ensureYouTubeApi();
      if (!isWindowOpen()) return false;
      createPlayerWithSource(YT, { autoPlayRequested: Boolean(userInitiated) });
      return true;
    } catch (err) {
      state.errorText = err?.message || "Failed to initialize YouTube Player API.";
      state.playerState = "error";
      state.statusText = "Offline / Blocked";
      emitState();
      return false;
    }
  }

  function applyParsedSource(parsed, rawInput) {
    state.sourceInput = rawInput;
    state.sourceType = parsed.kind;
    state.playlistId = parsed.playlistId || null;
    state.videoId = parsed.videoId || null;
    state.playlistIds = [];
    state.playlistIndex = -1;
    state.videoTitle = parsed.kind === "playlist" ? `Playlist (${parsed.playlistId})` : `Video (${parsed.videoId})`;
    state.author = "";
    state.currentTime = 0;
    state.duration = 0;
    state.errorText = "";
    state.complianceNotice = "";
    state.autoplayBlocked = false;
    unavailableTracks.clear();
  }

  function loadInput(rawInput, { userInitiated = true } = {}) {
    const parsed = parseYouTubeInput(rawInput);
    if (!parsed.valid) {
      state.errorText = parsed.reason;
      state.statusText = "Invalid Input";
      emitState();
      return { ok: false, reason: parsed.reason };
    }

    if (playlistInputEl && playlistInputEl.value !== rawInput) {
      playlistInputEl.value = rawInput;
    }

    applyParsedSource(parsed, rawInput.trim());

    if (ytPlayer && playerReady && isWindowOpen()) {
      try {
        if (parsed.kind === "playlist") {
          state.statusText = "Loading Playlist...";
          if (userInitiated && isWindowVisible()) {
            ytPlayer.loadPlaylist({ list: parsed.playlistId, listType: "playlist", index: 0 });
            scheduleAutoplayGuard();
          } else {
            ytPlayer.cuePlaylist({ list: parsed.playlistId, listType: "playlist", index: 0 });
          }
        } else {
          state.statusText = "Loading Video...";
          if (userInitiated && isWindowVisible()) {
            ytPlayer.loadVideoById(parsed.videoId);
            scheduleAutoplayGuard();
          } else {
            ytPlayer.cueVideoById(parsed.videoId);
          }
        }
        if (queueSyncTimerId !== null) clearTimeout(queueSyncTimerId);
        queueSyncTimerId = setTimeout(() => {
          syncMetadataFromPlayer();
          emitState();
        }, 600);
        emitState();
        return { ok: true };
      } catch (_) {}
    }

    if (isWindowOpen()) {
      mountAndLoadCurrentSource({ userInitiated });
    } else {
      emitState();
    }
    return { ok: true };
  }

  function resetToDefault() {
    if (defaultConfiguredInput) {
      if (playlistInputEl) playlistInputEl.value = defaultConfiguredInput;
      return loadInput(defaultConfiguredInput, { userInitiated: false });
    }
    destroyPlayer("reset");
    state.sourceInput = "";
    state.sourceType = null;
    state.playlistId = null;
    state.videoId = null;
    state.playlistIds = [];
    state.playlistIndex = -1;
    state.videoTitle = "No track loaded";
    state.author = "";
    state.playerState = "idle";
    state.statusText = "Idle";
    state.errorText = "";
    state.complianceNotice = "";
    state.duration = 0;
    state.currentTime = 0;
    if (playlistInputEl) playlistInputEl.value = "";
    emitState();
    return { ok: true };
  }

  function openPlayerWindow() {
    if (typeof globalScope.launchApp === "function") {
      globalScope.launchApp(APP_ID);
    } else if (globalScope.afosAppManager) {
      globalScope.afosAppManager.launchApp(APP_ID);
    }
  }

  function togglePlayPause() {
    if (!state.playlistId && !state.videoId) {
      openPlayerWindow();
      return false;
    }

    if (!isWindowVisible()) {
      openPlayerWindow();
      state.complianceNotice = "Brought YouTube Music to front so the player stays visible. Click Play to resume.";
      emitState();
      return false;
    }

    if (!ytPlayer || !playerReady) {
      mountAndLoadCurrentSource({ userInitiated: true });
      return true;
    }

    try {
      const curr = ytPlayer.getPlayerState();
      if ((curr === 1 || curr === 3) && state.playerState !== "error") {
        ytPlayer.pauseVideo();
      } else {
        state.errorText = "";
        state.autoplayBlocked = false;
        state.complianceNotice = "";
        ytPlayer.playVideo();
        scheduleAutoplayGuard();
      }
      return true;
    } catch (_) {
      return false;
    }
  }

  function nextTrack() {
    if (!isWindowVisible()) {
      openPlayerWindow();
      state.complianceNotice = "Player must stay visible — opened YouTube Music to navigate tracks.";
      emitState();
      return false;
    }
    if (!ytPlayer || !playerReady) return false;
    try {
      state.errorText = "";
      state.complianceNotice = "";
      ytPlayer.nextVideo();
      return true;
    } catch (_) {
      return false;
    }
  }

  function prevTrack() {
    if (!isWindowVisible()) {
      openPlayerWindow();
      state.complianceNotice = "Player must stay visible — opened YouTube Music to navigate tracks.";
      emitState();
      return false;
    }
    if (!ytPlayer || !playerReady) return false;
    try {
      state.errorText = "";
      state.complianceNotice = "";
      ytPlayer.previousVideo();
      return true;
    } catch (_) {
      return false;
    }
  }

  function playTrackAt(index) {
    if (!isWindowVisible()) {
      openPlayerWindow();
      state.complianceNotice = "Player must stay visible — opened YouTube Music before starting track.";
      emitState();
      return false;
    }
    if (!ytPlayer || !playerReady) {
      mountAndLoadCurrentSource({ userInitiated: true });
      return false;
    }
    try {
      state.errorText = "";
      state.complianceNotice = "";
      if (state.playlistIds.length > 0 && typeof ytPlayer.playVideoAt === "function") {
        ytPlayer.playVideoAt(index);
      } else {
        ytPlayer.playVideo();
      }
      scheduleAutoplayGuard();
      return true;
    } catch (_) {
      return false;
    }
  }

  function toggleShuffle() {
    if (!state.playlistId) return false;
    state.shuffle = !state.shuffle;
    if (ytPlayer && playerReady && typeof ytPlayer.setShuffle === "function") {
      try {
        ytPlayer.setShuffle(state.shuffle);
        if (queueSyncTimerId !== null) clearTimeout(queueSyncTimerId);
        queueSyncTimerId = setTimeout(() => {
          syncMetadataFromPlayer();
          emitState();
        }, 450);
      } catch (_) {}
    }
    globalScope.afosSoundAndMotion?.play("toggle");
    emitState();
    return state.shuffle;
  }

  function cycleRepeat() {
    const order = ["off", "playlist", "track"];
    const next = order[(order.indexOf(state.repeatMode) + 1) % order.length];
    state.repeatMode = next;
    if (ytPlayer && playerReady && typeof ytPlayer.setLoop === "function") {
      try {
        ytPlayer.setLoop(next === "playlist");
      } catch (_) {}
    }
    globalScope.afosSoundAndMotion?.play("toggle");
    emitState();
    return state.repeatMode;
  }

  function setVolume(vol) {
    const clamped = Math.max(0, Math.min(100, Math.round(Number(vol) || 0)));
    state.volume = clamped;
    if (clamped > 0 && state.muted) {
      state.muted = false;
    }
    if (ytPlayer && playerReady) {
      try {
        ytPlayer.setVolume(clamped);
        if (clamped > 0 && ytPlayer.isMuted()) ytPlayer.unMute();
      } catch (_) {}
    }
    emitState();
  }

  function toggleMute() {
    state.muted = !state.muted;
    if (ytPlayer && playerReady) {
      try {
        if (state.muted) ytPlayer.mute();
        else ytPlayer.unMute();
      } catch (_) {}
    }
    emitState();
    return state.muted;
  }

  function seekTo(sec) {
    if (!ytPlayer || !playerReady || !isWindowVisible()) return false;
    const clamped = Math.max(0, Number(sec) || 0);
    state.currentTime = clamped;
    try {
      ytPlayer.seekTo(clamped, true);
      emitState();
      return true;
    } catch (_) {
      return false;
    }
  }

  function setDesktopMusicMode(enabled) {
    const widgets = globalScope.afosWidgets;
    if (!widgets) return false;
    const active = widgets.getActiveWidgets?.() || [];
    const existing = active.find(w => w.typeId === "now-playing");
    if (enabled) {
      if (!existing) {
        widgets.addWidget("now-playing");
      }
      if (!isWindowVisible() && (state.playlistId || state.videoId)) {
        state.complianceNotice = "Note: YouTube Music window must remain visible during playback.";
      }
    } else if (existing) {
      widgets.removeWidget(existing.instanceId);
    }
    emitState();
    return isDesktopMusicModeActive();
  }

  function toggleDesktopMusicMode() {
    return setDesktopMusicMode(!isDesktopMusicModeActive());
  }

  // Event wiring inside window
  playlistFormEl?.addEventListener("submit", (e) => {
    e.preventDefault();
    loadInput(playlistInputEl?.value || "", { userInitiated: true });
  });

  resetBtnEl?.addEventListener("click", resetToDefault);
  desktopModeBtnEl?.addEventListener("click", toggleDesktopMusicMode);
  playPauseBtnEl?.addEventListener("click", togglePlayPause);
  prevBtnEl?.addEventListener("click", prevTrack);
  nextBtnEl?.addEventListener("click", nextTrack);
  shuffleBtnEl?.addEventListener("click", toggleShuffle);
  repeatBtnEl?.addEventListener("click", cycleRepeat);
  muteBtnEl?.addEventListener("click", toggleMute);
  reloadBtnEl?.addEventListener("click", () => {
    if (state.playlistId || state.videoId) {
      mountAndLoadCurrentSource({ userInitiated: false });
    }
  });

  volumeSliderEl?.addEventListener("input", () => {
    setVolume(parseInt(volumeSliderEl.value, 10));
  });

  seekSliderEl?.addEventListener("pointerdown", () => { isSeeking = true; });
  seekSliderEl?.addEventListener("input", () => {
    const val = parseInt(seekSliderEl.value, 10);
    if (timeCurrentEl) timeCurrentEl.textContent = formatTime(val);
  });
  seekSliderEl?.addEventListener("change", () => {
    isSeeking = false;
    seekTo(parseInt(seekSliderEl.value, 10));
  });

  // Lifecycle & compliance sync with Monterey Window Manager
  document.addEventListener("afos:window-opened", (e) => {
    if (e.detail?.windowId !== WIN_ID) return;
    if (state.complianceNotice && state.complianceNotice.includes("minimized")) {
      state.complianceNotice = "";
    }
    if ((state.playlistId || state.videoId) && !ytPlayer) {
      mountAndLoadCurrentSource({ userInitiated: false });
    } else {
      emitState();
    }
  });

  document.addEventListener("afos:app-state-change", (e) => {
    const d = e.detail;
    if (!d || d.windowId !== WIN_ID) return;

    if (!d.open || d.closed) {
      destroyPlayer("closed");
      emitState();
      return;
    }

    if (d.minimized) {
      pausePlaybackForCompliance("minimized");
      return;
    }

    if (d.restored || d.focused) {
      if (state.complianceNotice && (state.complianceNotice.includes("minimized") || state.complianceNotice.includes("closed"))) {
        state.complianceNotice = "";
      }
      emitState();
    }
  });

  document.addEventListener("afos:widgets-change", () => {
    renderUI();
    document.dispatchEvent(new CustomEvent("afos:ytmusic-state", { detail: getSnapshot() }));
  });

  // Initialize curated playlist metadata cleanly WITHOUT loading external API script until opened
  if (defaultConfiguredInput) {
    const parsed = parseYouTubeInput(defaultConfiguredInput);
    if (parsed.valid) {
      applyParsedSource(parsed, defaultConfiguredInput);
      if (playlistInputEl) playlistInputEl.value = defaultConfiguredInput;
    } else {
      state.errorText = `Invalid configured playlist in fos-monterey-config.js: ${parsed.reason}`;
    }
  }
  renderUI();
  document.dispatchEvent(new CustomEvent("afos:ytmusic-state", { detail: getSnapshot() }));

  globalScope.afosYtMusic = Object.freeze({
    getState: getSnapshot,
    parseYouTubeInput,
    loadInput,
    resetToDefault,
    togglePlayPause,
    nextTrack,
    prevTrack,
    playTrackAt,
    toggleShuffle,
    cycleRepeat,
    setVolume,
    toggleMute,
    seekTo,
    setDesktopMusicMode,
    toggleDesktopMusicMode,
    openPlayerWindow
  });
})(window);
