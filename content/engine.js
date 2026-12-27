(() => {
  "use strict";

  const IGG = (window.__IGGhost = window.__IGGhost || {});

  const STORAGE_KEY = "igg_state_v1";
  const CHECKPOINT_KEY = "igg_scan_v1";
  const LAST_SCAN_KEY = "igg_last_scan_v1";
  const PREV_GHOSTS_KEY = "igg_prev_ghosts_v1";
  const FOLLOWING_CACHE_KEY = "igg_following_cache_v1";
  const DAILY_REMOVAL_KEY = "igg_daily_removals_v1";
  const CHECKPOINT_TTL = 24 * 60 * 60 * 1000;

  const IG_APP_ID = "936619743392459";
  const MAX_COMMENT_PAGES_PER_POST = 20;

  const PRESETS = {
    safe: {
      scanDelayMin: 1000,
      scanDelayMax: 1400,
      scanPauseEveryPages: 7,
      scanPauseMs: 10000,
      usersPerRequest: 200,
      removeDelayMin: 4000,
      removeDelayMax: 4800,
      removePauseEvery: 5,
      removePauseMs: 300000,
      dailyRemoveLimit: 40
    },
    balanced: {
      scanDelayMin: 700,
      scanDelayMax: 1050,
      scanPauseEveryPages: 10,
      scanPauseMs: 7500,
      usersPerRequest: 200,
      removeDelayMin: 3500,
      removeDelayMax: 4400,
      removePauseEvery: 8,
      removePauseMs: 240000,
      dailyRemoveLimit: 50
    }
  };

  const DEFAULT_TIMINGS = { ...PRESETS.safe };
  const SCAN_MICRO_DELAY_MIN = 450;
  const SCAN_MICRO_DELAY_MAX = 1600;
  const SCAN_PAUSE_JITTER_MS = 4500;
  const MAX_RETRIES = 3;
  const MAX_EMPTY_PAGES = 10;
  const HTML_REPLY_WAITS = [30000, 60000, 90000];
  const HTML_SIGN_IN_WAITS = [2000, 4000, 8000];
  const COOLDOWN_MS = {
    gap: 3 * 60 * 60 * 1000,
    blocked: 3 * 60 * 60 * 1000,
    html: 3 * 60 * 60 * 1000,
    rate: 60 * 60 * 1000
  };

  // --- MAIN World Bridge Client ---
  const CHANNEL_OUT = "IGG_ISOLATED";
  const CHANNEL_IN = "IGG_MAIN";
  let rpcSeq = 0;
  const pendingRpc = new Map();
  let activeFetchId = null;

  window.addEventListener("message", (event) => {
    if (event.source !== window || event.origin !== window.location.origin) return;
    const msg = event.data;
    if (!msg || msg.source !== CHANNEL_IN) return;

    // Live notification when bridge passively learns a GraphQL/REST blueprint
    if (msg.event === "QUERY_LEARNED") {
      if (msg.kind === "likers") {
        state.learnedStatus.likers = true;
        emit("toast", t("calibrateLearnedToast"));
        if (state.mode === "calibrating") {
          state.mode = "setup";
          startAnalysis({ resume: Boolean(state.checkpoint) });
        } else {
          emit("render");
        }
      } else if (msg.kind === "comments") {
        state.learnedStatus.comments = true;
        emit("toast", t("calibrateCommentsLearnedToast"));
        emit("render");
      }
      return;
    }

    if (msg.event === "PAGE_NAVIGATED") {
      state.pageProfileUsername = msg.pageUsername || "";
      emit("render");
      return;
    }

    if (!msg.id) return;
    const resolver = pendingRpc.get(msg.id);
    if (!resolver) return;
    pendingRpc.delete(msg.id);
    resolver(msg);
  });

  function bridgeCall(action, data = {}, trackFetch = false) {
    return new Promise((resolve, reject) => {
      const id = `igg_${++rpcSeq}_${Date.now()}`;
      const timeout = setTimeout(() => {
        if (pendingRpc.has(id)) {
          pendingRpc.delete(id);
          if (activeFetchId === id) activeFetchId = null;
          reject(new Error("Instagram bridge timeout"));
        }
      }, 65000);

      if (trackFetch) activeFetchId = id;

      pendingRpc.set(id, (msg) => {
        clearTimeout(timeout);
        if (activeFetchId === id) activeFetchId = null;
        if (msg.ok) resolve(msg.result);
        else {
          const err = new Error(msg.error || "Bridge error");
          err.aborted = Boolean(msg.aborted);
          reject(err);
        }
      });

      window.postMessage({ source: CHANNEL_OUT, id, action, data }, window.location.origin);
    });
  }

  function abortActiveRequest() {
    if (!activeFetchId) return;
    const target = activeFetchId;
    activeFetchId = null;
    bridgeCall("ABORT", { requestId: target }).catch(() => {});
  }

  // --- Persistence Helpers ---
  function loadStored() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  }

  function loadTimings(saved = {}) {
    const timings = { ...DEFAULT_TIMINGS };
    for (const key of Object.keys(timings)) {
      if (Number.isFinite(saved?.[key]) && saved[key] >= 0) timings[key] = saved[key];
    }
    timings.usersPerRequest = Math.min(200, Math.max(1, Math.round(timings.usersPerRequest)));
    return timings;
  }

  function detectPreset(timings) {
    for (const [name, preset] of Object.entries(PRESETS)) {
      if (Object.keys(preset).every((k) => Number(timings[k]) === Number(preset[k]))) return name;
    }
    return "custom";
  }

  function checkpointKeyFor(targetId, isOwn = true) {
    return isOwn ? CHECKPOINT_KEY : `igg_scan_v2_${targetId}`;
  }

  function lastScanKeyFor(targetId, isOwn = true) {
    return isOwn ? LAST_SCAN_KEY : `igg_last_scan_v2_${targetId}`;
  }

  function prevGhostsKeyFor(targetId, isOwn = true) {
    return isOwn ? PREV_GHOSTS_KEY : `igg_prev_ghosts_v2_${targetId}`;
  }

  function isOwnTarget() {
    if (state.targetMode !== "external") return true;
    const viewerId = getCookie("ds_user_id");
    if (state.targetProfile?.id && viewerId && String(state.targetProfile.id) === String(viewerId)) return true;
    return false;
  }

  function activeTargetId() {
    if (!isOwnTarget() && state.targetProfile?.id) return String(state.targetProfile.id);
    return String(getCookie("ds_user_id") || "local");
  }

  function activeTargetUsername() {
    if (!isOwnTarget() && state.targetProfile?.username) return String(state.targetProfile.username);
    return String(state.viewerUsername || "");
  }

  function createCheckpoint(viewerId, targetInfo, selectedPosts, includeComments, hybridFollowers = null) {
    const isOwn = Boolean(targetInfo?.isOwnAccount ?? true);
    const targetId = String(targetInfo?.id || viewerId);
    const targetUsername = String(targetInfo?.username || "");
    const useHybrid = isOwn && Boolean(hybridFollowers && hybridFollowers.length);
    return {
      viewerId: String(viewerId),
      targetId,
      targetUsername,
      isOwnAccount: isOwn,
      savedAt: Date.now(),
      selectedPosts: selectedPosts.map((p) => ({
        pk: p.pk,
        code: p.code,
        taken_at: p.taken_at,
        like_count: p.like_count,
        comment_count: p.comment_count,
        product_type: p.product_type || ""
      })),
      includeComments: Boolean(includeComments),
      hybridMode: useHybrid,
      postLikers: {}, // { [pk]: { ids: [], usernames: [], truncated: bool, done: bool } }
      postCommenters: {}, // { [pk]: { ids: [], usernames: [], done: bool } }
      truncatedPosts: [],
      likersDone: false,
      commentsDone: !includeComments,
      followers: useHybrid ? [...hybridFollowers] : [],
      followersCursor: "",
      followersDone: useHybrid,
      followersGap: false,
      followersSampled: false,
      followersTotal: useHybrid ? hybridFollowers.length : targetInfo?.follower_count || null,
      retryAfter: 0,
      signedOutAt: 0,
      autoResume: false,
      stopReason: "",
      stopDetail: ""
    };
  }

  function loadCheckpoint(targetId = null, isOwn = true) {
    try {
      const key = checkpointKeyFor(targetId || getCookie("ds_user_id") || "local", isOwn);
      const raw = localStorage.getItem(key);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object" || !parsed.viewerId) return null;
      if (!Array.isArray(parsed.selectedPosts) || !parsed.selectedPosts.length) return null;
      if (Date.now() - Number(parsed.savedAt || 0) > CHECKPOINT_TTL) return null;
      if (parsed.likersDone && parsed.commentsDone && parsed.followersDone) return null;
      return {
        targetId: String(parsed.targetId || parsed.viewerId),
        targetUsername: String(parsed.targetUsername || ""),
        isOwnAccount: parsed.isOwnAccount ?? true,
        followersSampled: Boolean(parsed.followersSampled),
        ...parsed
      };
    } catch {
      return null;
    }
  }

  function storedFollower({ profile_pic_url, ...u }) {
    return isDefaultAvatar({ profile_pic_url }) ? { ...u, default_avatar: true } : u;
  }

  function saveCheckpoint(cp) {
    if (!cp) return;
    cp.savedAt = Date.now();
    const key = checkpointKeyFor(cp.targetId || cp.viewerId, cp.isOwnAccount !== false);
    try {
      localStorage.setItem(
        key,
        JSON.stringify({
          ...cp,
          followers: (cp.followers || []).map(storedFollower)
        })
      );
    } catch (err) {
      console.warn("[IGGhost] could not save checkpoint:", err);
    }
  }

  function clearCheckpoint(cpOverride = null) {
    const cp = cpOverride || state.checkpoint;
    const isOwn = cp ? cp.isOwnAccount !== false : isOwnTarget();
    const tid = cp ? cp.targetId || cp.viewerId : activeTargetId();
    state.checkpoint = null;
    state.partial = false;
    try {
      localStorage.removeItem(checkpointKeyFor(tid, isOwn));
    } catch {
      // ignore
    }
  }

  function loadPrevGhostSet(targetId, isOwn = true) {
    try {
      const raw = JSON.parse(localStorage.getItem(prevGhostsKeyFor(targetId, isOwn)) || "null");
      if (!raw || String(raw.targetId || raw.viewerId) !== String(targetId) || !Array.isArray(raw.usernames)) return null;
      return new Set(raw.usernames.map((u) => String(u).toLowerCase()));
    } catch {
      return null;
    }
  }

  function savePrevGhostSet(targetId, users, isOwn = true) {
    try {
      const usernames = users.filter((u) => u.tier === "ghost").map((u) => String(u.username).toLowerCase());
      localStorage.setItem(
        prevGhostsKeyFor(targetId, isOwn),
        JSON.stringify({ viewerId: String(targetId || ""), targetId: String(targetId || ""), savedAt: Date.now(), usernames })
      );
    } catch {
      // ignore
    }
  }

  function syncExtensionSummary(summary) {
    try {
      if (typeof chrome !== "undefined" && chrome.storage?.local) {
        chrome.storage.local.set({ igg_last_summary: summary }).catch?.(() => {});
      }
      if (typeof chrome !== "undefined" && chrome.runtime?.sendMessage) {
        const badgeText = summary?.ghostCount > 0 ? String(Math.min(999, summary.ghostCount)) : "";
        chrome.runtime
          .sendMessage({
            type: "IGG_UPDATE_BADGE",
            text: badgeText,
            color: "#962fbf"
          })
          .catch?.(() => {});
      }
    } catch {
      // ignore
    }
  }

  function saveLastScan(savedAt = Date.now(), users = state.users, meta = {}) {
    const viewerId = getCookie("ds_user_id") || "local";
    const isOwn = meta.isOwnAccount ?? isOwnTarget();
    const targetId = String(meta.targetId ?? activeTargetId());
    const targetUsername = String(meta.targetUsername ?? activeTargetUsername());
    const ghosts = users.filter((u) => u.tier === "ghost");
    const payload = {
      viewerId,
      targetId,
      targetUsername,
      isOwnAccount: isOwn,
      savedAt,
      users,
      analyzedPostCount: meta.analyzedPostCount ?? state.analyzedPostCount,
      includeComments: meta.includeComments ?? state.includeComments,
      hybridMode: Boolean(meta.hybridMode ?? state.hybridMode),
      unverified: Boolean(meta.unverified ?? state.unverified),
      truncatedPosts: meta.truncatedPosts ?? state.truncatedPosts ?? [],
      followersGap: Boolean(meta.followersGap ?? state.followersGap),
      followersSampled: Boolean(meta.followersSampled ?? state.followersSampled)
    };

    const key = lastScanKeyFor(targetId, isOwn);
    const write = (list) => localStorage.setItem(key, JSON.stringify({ ...payload, users: list }));
    try {
      write(users);
    } catch {
      try {
        write(users.map(storedFollower));
      } catch {
        try {
          write(ghosts.map(storedFollower));
        } catch {
          // ignore
        }
      }
    }

    if (isOwn) {
      syncExtensionSummary({
        ghostCount: ghosts.length,
        followersCount: users.length,
        analyzedPostCount: payload.analyzedPostCount,
        targetUsername,
        savedAt
      });
    }
  }

  function loadLastScan(targetId = null, isOwn = null) {
    try {
      const own = isOwn === null ? isOwnTarget() : Boolean(isOwn);
      const tid = targetId || activeTargetId();
      const saved = JSON.parse(localStorage.getItem(lastScanKeyFor(tid, own)) || "null");
      if (!saved || !Array.isArray(saved.users) || !saved.viewerId) return null;
      const currentViewer = getCookie("ds_user_id");
      if (own && saved.viewerId !== "local" && currentViewer && String(saved.viewerId) !== String(currentViewer)) {
        return null;
      }
      if (Date.now() - Number(saved.savedAt || 0) > CHECKPOINT_TTL * 7) return null;
      return saved;
    } catch {
      return null;
    }
  }

  function clearSavedHistory() {
    clearCheckpoint();
    try {
      localStorage.removeItem(LAST_SCAN_KEY);
      localStorage.removeItem(PREV_GHOSTS_KEY);
    } catch {
      // ignore
    }
    syncExtensionSummary({ ghostCount: 0, followersCount: 0, savedAt: 0 });
  }

  // --- Shared State ---
  const persisted = loadStored();

  const state = {
    open: true,
    minimized: true,
    layout: persisted.layout === "wide" ? "wide" : "drawer",
    theme: persisted.theme === "light" ? "light" : "dark",
    language: persisted.language === "en" ? "en" : "tr",
    mode: "setup", // setup | scanning | results | removing | removeDone
    activeTab: "ghost", // ghost | low | active | whitelist

    // Target account state (v2.0)
    targetMode: "own", // own | external
    targetInput: "",
    targetLoading: false,
    targetProfile: null,
    pageProfileUsername: "",

    // Post selection state
    posts: [],
    postsLoading: false,
    postsCursor: "",
    postsHasMore: false,
    postsFeedMode: "username", // username | numeric | profile
    viewerUsername: "",
    selectedPostIds: new Set(),
    includeComments: persisted.includeComments ?? true,
    hybridFollowers: null, // array of normalized follower objects from JSON

    // Scan / Remove execution state
    scanPaused: false,
    scanCancelled: false,
    removePaused: false,
    removeCancelled: false,
    removeBlocked: 0,
    removeStartedAt: 0,
    removeEndedAt: 0,
    removeRequestMs: 0,
    progress: { current: 0, total: 0, label: "", note: "", stage: "likes", subText: "" },
    waitUntil: 0,
    waitReason: "",

    // Results state
    users: [], // followers with { tier, touchedPosts, likesCount, commentsCount, isNewGhost }
    analyzedPostCount: 3,
    analyzedTargetUsername: "",
    analyzedIsOwn: true,
    hybridMode: false,
    truncatedPosts: [],
    followersGap: false,
    followersSampled: false,
    unverified: false,
    partial: false,
    coverage: "",
    selected: new Set(),
    whitelist: new Set(persisted.whitelist || []),
    whitelistsByTarget: persisted.whitelistsByTarget || {},
    protectFollowing: Boolean(persisted.protectFollowing ?? false),
    followingLoading: false,
    followingLoadedCount: 0,
    followingIds: new Set(),
    followingUsernames: new Set(),
    learnedStatus: { likers: false, comments: false },
    log: [],
    search: "",
    sort: persisted.sort || "scoreAsc",
    filters: {
      verified: persisted.filters?.verified ?? true,
      private: persisted.filters?.private ?? true,
      noAvatar: persisted.filters?.noAvatar ?? true,
      newOnly: false
    },
    timings: loadTimings(persisted.timings),
    error: "",
    errorDetail: "",
    checkpoint: loadCheckpoint()
  };

  let wakeSleep = null;
  const listeners = new Set();

  function emit(event = "render", detail = null) {
    for (const fn of listeners) {
      try {
        fn(event, detail);
      } catch (e) {
        console.error("[IGGhost] listener error:", e);
      }
    }
  }

  function subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  }

  function syncWhitelistForTarget() {
    if (isOwnTarget()) {
      const stored = loadStored();
      state.whitelist = new Set(stored.whitelist || []);
    } else {
      const tid = activeTargetId();
      state.whitelist = new Set(state.whitelistsByTarget?.[tid] || []);
    }
  }

  function persist() {
    try {
      if (!isOwnTarget() && state.targetProfile?.id) {
        state.whitelistsByTarget[String(state.targetProfile.id)] = [...state.whitelist];
      }
      const ownWhitelist = isOwnTarget() ? [...state.whitelist] : loadStored().whitelist || [];
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          whitelist: ownWhitelist,
          whitelistsByTarget: state.whitelistsByTarget,
          protectFollowing: state.protectFollowing,
          timings: state.timings,
          includeComments: state.includeComments,
          filters: {
            verified: state.filters.verified,
            private: state.filters.private,
            noAvatar: state.filters.noAvatar
          },
          sort: state.sort,
          layout: state.layout,
          theme: state.theme,
          language: state.language
        })
      );
    } catch {
      // ignore
    }
  }

  function t(key, vars) {
    const dict = IGG.I18N[state.language] || IGG.I18N.tr;
    const template = dict[key] ?? IGG.I18N.en[key] ?? key;
    if (!vars) return template;
    return template.replace(/\{(\w+)\}/g, (_, name) => vars[name] ?? "");
  }

  // --- Utilities ---
  function getCookie(name) {
    const match = document.cookie.match(
      new RegExp("(^|; )" + name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "=([^;]*)")
    );
    return match ? decodeURIComponent(match[2]) : null;
  }

  function formatCount(val) {
    const n = Number(val) || 0;
    try {
      return n.toLocaleString(state.language === "tr" ? "tr-TR" : "en-US");
    } catch {
      return String(n);
    }
  }

  function formatDateShort(unixSec) {
    if (!unixSec) return "";
    try {
      return new Date(unixSec * 1000).toLocaleDateString(state.language === "tr" ? "tr-TR" : "en-US", {
        day: "numeric",
        month: "short"
      });
    } catch {
      return "";
    }
  }

  function clockTime(ts) {
    return new Date(ts).toLocaleTimeString(state.language === "tr" ? "tr-TR" : "en-US", {
      hour: "2-digit",
      minute: "2-digit"
    });
  }

  function timeAgo(ts) {
    const mins = Math.max(1, Math.round((Date.now() - Number(ts)) / 60000));
    const fmt = new Intl.RelativeTimeFormat(state.language, { numeric: "auto" });
    if (mins < 60) return fmt.format(-mins, "minute");
    const hours = Math.round(mins / 60);
    if (hours < 24) return fmt.format(-hours, "hour");
    return fmt.format(-Math.round(hours / 24), "day");
  }

  function formatDuration(ms) {
    const seconds = Math.max(0, Math.round(ms / 1000));
    if (seconds < 60) return t("durationSeconds", { seconds });
    const minutes = Math.round(seconds / 60);
    if (minutes < 60) return t("durationMinutes", { minutes });
    return t("durationHours", {
      hours: Math.floor(minutes / 60),
      minutes: String(minutes % 60).padStart(2, "0")
    });
  }

  function normalizeUser(raw) {
    return {
      id: String(raw.id || raw.pk || raw.pk_id || ""),
      username: String(raw.username || ""),
      full_name: String(raw.full_name || ""),
      profile_pic_url: String(raw.profile_pic_url || raw.profile_pic_url_hd || ""),
      is_verified: Boolean(raw.is_verified),
      is_private: Boolean(raw.is_private),
      default_avatar: Boolean(raw.default_avatar),
      fromJson: Boolean(raw.fromJson)
    };
  }

  function dedupeUsers(list) {
    const seen = new Set();
    return list.filter((u) => {
      const key = u.id || "@" + String(u.username || "").toLowerCase();
      if (!key || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }

  function isDefaultAvatar(user) {
    const url = user?.profile_pic_url || "";
    return Boolean(user?.default_avatar) || /44884218_345707102882519|464760996_1254146839119862/.test(url);
  }

  function randomBetween(min, max) {
    const lo = Math.min(min, max);
    const hi = Math.max(min, max);
    return Math.floor(Math.random() * (hi - lo)) + lo;
  }

  function interruptibleSleep(ms) {
    return new Promise((resolve) => {
      let timer = null;
      let settled = false;
      const finish = (expired) => {
        if (settled) return;
        settled = true;
        if (timer) clearTimeout(timer);
        if (wakeSleep === finish) wakeSleep = null;
        resolve(expired);
      };
      wakeSleep = finish;
      timer = setTimeout(() => finish(true), Math.max(0, ms));
    });
  }

  function wakeUp() {
    if (typeof wakeSleep === "function") wakeSleep(false);
  }

  async function waitWhile(predicate, interval = 1000) {
    while (predicate()) await interruptibleSleep(interval);
  }

  async function sleepWithCountdown(ms, reasonKey) {
    state.waitReason = reasonKey;
    let remaining = Math.max(0, ms);
    while (remaining > 0) {
      if (state.scanCancelled || state.removeCancelled) break;
      if (state.scanPaused || state.removePaused) {
        state.waitUntil = 0;
        emit("countdown");
        await waitWhile(
          () => (state.scanPaused || state.removePaused) && !state.scanCancelled && !state.removeCancelled
        );
        continue;
      }
      state.waitUntil = Date.now() + remaining;
      emit("countdown");
      const before = Date.now();
      const expired = await interruptibleSleep(remaining);
      remaining = expired ? 0 : Math.max(0, remaining - (Date.now() - before));
    }
    state.waitUntil = 0;
    state.waitReason = "";
    emit("countdown");
  }

  function visibilityNote() {
    return typeof document !== "undefined" && document.hidden ? t("keepTabVisible") : "";
  }

  document.addEventListener("visibilitychange", () => {
    if (state.mode !== "scanning") return;
    state.progress.note = visibilityNote();
    emit("progress");
  });

  // --- Instagram API Layer ---
  function baseIgHeaders() {
    const headers = {
      "x-ig-app-id": IG_APP_ID,
      "x-requested-with": "XMLHttpRequest"
    };
    const csrf = getCookie("csrftoken");
    if (csrf) headers["x-csrftoken"] = csrf;
    return headers;
  }

  function scanError(kind, message, status, detail = "") {
    const error = new Error(message);
    error.kind = kind;
    error.status = status;
    error.detail = detail;
    return error;
  }

  function responsePath(url) {
    const raw = String(url || "").trim();
    if (!raw) return "";
    const withoutOrigin = raw.replace(/^https?:\/\/[^/?#]+/i, "");
    const path = withoutOrigin.split(/[?#]/)[0];
    return path.startsWith("/") ? path : "";
  }

  function classifyHtmlReply(response, body) {
    const path = responsePath(response?.url);
    const sample = String(body || "").slice(0, 24000);
    const onApi = path.startsWith("/api/");
    const loggedInShell = /\blogged-in\b/i.test(sample) && !/not-logged-in/i.test(sample);
    const temporaryShell = onApi && loggedInShell;
    const loginPath = /^\/accounts\/login(?:\/|$)/i.test(path);
    const challengePath = /^\/(?:challenge|checkpoint)(?:\/|$)/i.test(path);
    const loginMarkers =
      /not-logged-in/i.test(sample) ||
      /id=["']loginForm["']/i.test(sample) ||
      /<title>[^<]{0,40}login[^<]{0,40}instagram/i.test(sample);
    const challengeMarkers =
      /checkpoint_required|challenge_required/i.test(sample) ||
      /help us confirm it.?s you/i.test(sample) ||
      /suspicious login/i.test(sample);
    const rateText = /please wait a few minutes|try again later/i.test(sample);

    let label = "HTML page";
    if (loginPath || (loginMarkers && !temporaryShell)) label = "HTML login";
    else if (challengePath || (challengeMarkers && !temporaryShell)) label = "HTML challenge";
    else if (rateText) label = "HTML rate";

    const where = path && path !== "/" ? path.slice(0, 90) : "";
    return [label, where].filter(Boolean).join(" ");
  }

  function htmlReplyError(response, body) {
    const detail = classifyHtmlReply(response, body);
    if (detail.startsWith("HTML login")) return scanError("session", t("sessionExpired"), response.status, detail);
    return scanError("html", t("htmlInterrupted"), response.status, detail);
  }

  function parseRetryAfter(value) {
    if (!value) return 0;
    const seconds = Number(value);
    if (Number.isFinite(seconds)) return Math.max(0, seconds * 1000);
    const date = Date.parse(value);
    if (!Number.isNaN(date)) return Math.max(0, date - Date.now());
    return 0;
  }

  async function igFetch(url, init = {}) {
    let attempt = 0;
    let htmlReplies = 0;

    while (true) {
      if (state.scanCancelled || state.removeCancelled) throw scanError("cancelled", "Cancelled");

      let response;
      try {
        response = await bridgeCall(
          "FETCH",
          {
            url,
            method: init.method || "GET",
            headers: { ...baseIgHeaders(), ...(init.headers || {}) },
            body: init.body,
            attachIgContext: true
          },
          true
        );
      } catch (error) {
        if (error?.aborted || state.scanCancelled) throw scanError("cancelled", "Cancelled");
        if (attempt >= MAX_RETRIES) throw scanError("network", t("networkError"), 0);
        await sleepWithCountdown(Math.min(30000, 3000 * Math.pow(2, attempt)), "cooldownIn");
        attempt += 1;
        continue;
      }

      if (state.scanCancelled) throw scanError("cancelled", "Cancelled");

      const body = response.text || "";
      let json = null;
      try {
        json = JSON.parse(body);
      } catch {
        // non-JSON
      }

      const message = json ? String(json.message || json.error_type || "") : "";
      const said = json ? message.slice(0, 120) : "";

      if (response.status === 429 || /rate_limit|too many requests|please wait a few minutes/i.test(message)) {
        throw scanError("rate", t("tooManyRequests"), response.status, said);
      }
      if (response.status === 401 || json?.require_login || /login_required/i.test(message)) {
        throw scanError("session", t("sessionExpired"), response.status, said);
      }
      if (
        response.status === 403 ||
        json?.spam ||
        json?.challenge ||
        json?.checkpoint_url ||
        json?.feedback_required ||
        /feedback_required|checkpoint_required|challenge_required/i.test(message)
      ) {
        throw scanError("blocked", t("scanBlocked"), response.status, said);
      }

      if (response.status >= 500 && response.status < 600) {
        if (attempt >= MAX_RETRIES) {
          throw scanError("http", t("requestFailed", { status: response.status }), response.status);
        }
        const retryAfter = parseRetryAfter(response.retryAfter);
        const wait = retryAfter || Math.min(60000, 5000 * Math.pow(2, attempt));
        await sleepWithCountdown(wait, "cooldownIn");
        attempt += 1;
        continue;
      }

      if (response.ok) {
        if (!json || typeof json !== "object") {
          const htmlError = htmlReplyError(response, body);
          const waits = /^HTML (login|challenge)/.test(htmlError.detail) ? HTML_SIGN_IN_WAITS : HTML_REPLY_WAITS;
          if (htmlReplies >= waits.length) throw htmlError;
          await sleepWithCountdown(waits[htmlReplies], "cooldownIn");
          htmlReplies += 1;
          continue;
        }
        if (json.status && json.status !== "ok") {
          throw scanError("http", t("scanFailed"), response.status, message.slice(0, 120));
        }
        return json;
      }

      const fallbackSnippet = json
        ? message || JSON.stringify(json).slice(0, 140)
        : body.replace(/\s+/g, " ").trim().slice(0, 140);

      throw scanError(
        "http",
        t("requestFailed", { status: response.status }),
        response.status,
        [responsePath(url), fallbackSnippet].filter(Boolean).join(" · ")
      );
    }
  }

  async function waitBeforeNextRequest(stepIndex) {
    await sleepWithCountdown(randomBetween(SCAN_MICRO_DELAY_MIN, SCAN_MICRO_DELAY_MAX), "scanPause");
    await sleepWithCountdown(randomBetween(state.timings.scanDelayMin, state.timings.scanDelayMax), "scanPause");
    if (state.timings.scanPauseEveryPages > 0 && stepIndex % state.timings.scanPauseEveryPages === 0) {
      await sleepWithCountdown(
        Math.max(0, state.timings.scanPauseMs + (Math.random() * SCAN_PAUSE_JITTER_MS * 2 - SCAN_PAUSE_JITTER_MS)),
        "scanPause"
      );
    }
  }

  // --- Post Loader (Multi-Strategy Resilient) ---
  function shortcodeToPk(code) {
    const clean = String(code || "").trim().slice(0, 11);
    if (!clean) return "";
    const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
    let id = 0n;
    for (const ch of clean) {
      const idx = alphabet.indexOf(ch);
      if (idx === -1) return "";
      id = id * 64n + BigInt(idx);
    }
    return id.toString();
  }

  async function resolveViewerUsername(viewerId) {
    if (state.viewerUsername) return state.viewerUsername;
    try {
      const ctx = await bridgeCall("GET_CONTEXT", { viewerId });
      if (ctx?.viewerUsername) {
        state.viewerUsername = ctx.viewerUsername;
        return state.viewerUsername;
      }
    } catch {
      // continue
    }
    // Fallback 1: Instagram's own account edit form data endpoint
    try {
      const json = await igFetch("/api/v1/accounts/edit/web_form_data/");
      const uname = json?.form_data?.username;
      if (uname) {
        state.viewerUsername = String(uname);
        return state.viewerUsername;
      }
    } catch {
      // continue
    }
    // Fallback 2: Fetch /accounts/edit/ HTML and extract PolarisViewer username
    try {
      const res = await bridgeCall("FETCH", { url: "/accounts/edit/", method: "GET" });
      if (res?.ok && res.text) {
        const at = res.text.indexOf('"PolarisViewer"');
        if (at !== -1) {
          const chunk = res.text.slice(at, at + 8000);
          const m = /"username"\s*:\s*"([A-Za-z0-9._]{1,30})"/.exec(chunk);
          if (m) {
            state.viewerUsername = m[1];
            return state.viewerUsername;
          }
        }
      }
    } catch {
      // continue
    }
    // Fallback 3: User info endpoint
    try {
      const json = await igFetch(`/api/v1/users/${encodeURIComponent(viewerId)}/info/`);
      const uname = json?.user?.username;
      if (uname) {
        state.viewerUsername = String(uname);
        return state.viewerUsername;
      }
    } catch {
      // continue
    }
    return "";
  }

  function jazoest(token) {
    let sum = 0;
    for (let i = 0; i < token.length; i += 1) sum += token.charCodeAt(i);
    return `2${sum}`;
  }

  function findTimelineConnection(obj, depth = 0) {
    if (!obj || typeof obj !== "object" || depth > 14) return null;
    if (obj.xdt_api__v1__feed__user_timeline_graphql_connection?.edges) {
      return obj.xdt_api__v1__feed__user_timeline_graphql_connection;
    }
    if (obj.edge_owner_to_timeline_media?.edges) {
      return obj.edge_owner_to_timeline_media;
    }
    if (Array.isArray(obj)) {
      for (const item of obj) {
        const found = findTimelineConnection(item, depth + 1);
        if (found) return found;
      }
      return null;
    }
    for (const val of Object.values(obj)) {
      const found = findTimelineConnection(val, depth + 1);
      if (found) return found;
    }
    return null;
  }

  function extractPostsFromHtml(html) {
    const scriptRegex = /<script[^>]*type=["']application\/json["'][^>]*>([\s\S]*?)<\/script>/gi;
    let match;
    while ((match = scriptRegex.exec(html)) !== null) {
      const raw = match[1];
      if (
        !raw ||
        (!raw.includes("xdt_api__v1__feed__user_timeline_graphql_connection") &&
          !raw.includes("edge_owner_to_timeline_media"))
      ) {
        continue;
      }
      try {
        const parsed = JSON.parse(raw);
        const conn = findTimelineConnection(parsed);
        if (conn && Array.isArray(conn.edges) && conn.edges.length) {
          const items = conn.edges
            .map((edge) => {
              const node = edge?.node || edge;
              if (!node) return null;
              if (node.pk || node.image_versions2) return normalizePost(node);
              return normalizeGraphEdgePost(edge);
            })
            .filter((p) => p && p.pk);
          const pageInfo = conn.page_info || {};
          return {
            items,
            nextCursor: pageInfo.has_next_page && pageInfo.end_cursor ? String(pageInfo.end_cursor) : "",
            hasMore: Boolean(pageInfo.has_next_page && pageInfo.end_cursor)
          };
        }
      } catch {
        // continue
      }
    }
    return null;
  }

  async function fetchPostsViaRelayGraphql(username, cursor = "") {
    const tokens = await bridgeCall("GET_WEB_TOKENS");
    if (!tokens?.fbDtsg || !tokens?.lsd) return null;
    const csrf = getCookie("csrftoken") || "";
    const viewerId = getCookie("ds_user_id") || "";

    // 1. First try our self-learned live profilePosts GraphQL blueprint (always matches current Instagram version!)
    try {
      const blueprints = (await bridgeCall("GET_LEARNED_BLUEPRINTS").catch(() => ({}))) || {};
      const bp = cursor ? blueprints.profilePostsPage || blueprints.profilePosts : blueprints.profilePosts;
      if (bp?.transport === "graphql" && bp.docId && bp.variablesTemplate) {
        const vars = JSON.parse(JSON.stringify(bp.variablesTemplate));
        for (const slot of bp.slots || []) {
          if (slot.type === "username") setNestedPath(vars, slot.path, String(username));
          else if (slot.type === "cursor") setNestedPath(vars, slot.path, cursor || null);
        }
        if (!cursor && "after" in vars) vars.after = null;

        const params = {
          av: viewerId,
          __d: "www",
          __user: "0",
          __a: "1",
          __comet_req: "7",
          fb_dtsg: tokens.fbDtsg,
          jazoest: jazoest(tokens.fbDtsg),
          lsd: tokens.lsd,
          fb_api_caller_class: "RelayModern",
          fb_api_req_friendly_name: bp.friendlyName || "PolarisProfilePostsQuery",
          variables: JSON.stringify(vars),
          server_timestamps: "true",
          doc_id: bp.docId
        };
        if (tokens.revision) {
          params.__rev = tokens.revision;
          params.__spin_r = tokens.revision;
        }

        const res = await bridgeCall("FETCH", {
          url: bp.url || "/graphql/query",
          method: "POST",
          headers: {
            "content-type": "application/x-www-form-urlencoded",
            "x-csrftoken": csrf,
            "x-fb-friendly-name": bp.friendlyName || "PolarisProfilePostsQuery",
            "x-fb-lsd": tokens.lsd,
            "x-ig-app-id": IG_APP_ID
          },
          body: new URLSearchParams(params).toString(),
          attachIgContext: true
        });
        if (res?.ok && res.text) {
          const json = JSON.parse(res.text.replace(/^for \(;;\);/, ""));
          const conn = findTimelineConnection(json?.data);
          if (conn && Array.isArray(conn.edges)) {
            const items = conn.edges
              .map((edge) => {
                const node = edge?.node || edge;
                if (!node) return null;
                if (node.pk || node.image_versions2) return normalizePost(node);
                return normalizeGraphEdgePost(edge);
              })
              .filter((p) => p && p.pk);
            const pageInfo = conn.page_info || {};
            return {
              items,
              nextCursor: pageInfo.has_next_page && pageInfo.end_cursor ? String(pageInfo.end_cursor) : "",
              hasMore: Boolean(pageInfo.has_next_page && pageInfo.end_cursor)
            };
          }
        }
      }
    } catch {
      // fall through to window.require docIds
    }

    // 2. Fallback: docIds from window.require
    const ctx = await bridgeCall("GET_CONTEXT", { viewerId });
    const docIds = ctx?.relayDocIds || {};
    const candidates = [
      ["PolarisProfilePostsQuery", docIds.PolarisProfilePostsQuery_instagramRelayOperation],
      ["PolarisProfilePostsTabContentQuery_connection", docIds.PolarisProfilePostsTabContentQuery_connection_instagramRelayOperation],
      ["PolarisProfilePostsDirectQuery", docIds.PolarisProfilePostsDirectQuery_instagramRelayOperation]
    ].filter(([, id]) => Boolean(id));

    for (const [friendlyName, docId] of candidates) {
      const variables = cursor
        ? {
            after: cursor,
            before: null,
            data: { count: 12, include_reel_media_seen_timestamp: false, include_relationship_info: false, latest_besties_reel_media: false, latest_reel_media: false },
            first: 12,
            last: null,
            username,
            __relay_internal__pv__PolarisIsLoggedInrelayprovider: true
          }
        : {
            data: { count: 12, include_reel_media_seen_timestamp: false, include_relationship_info: false, latest_besties_reel_media: false, latest_reel_media: false },
            username,
            __relay_internal__pv__PolarisIsLoggedInrelayprovider: true
          };

      const params = {
        av: getCookie("ds_user_id") || "",
        __d: "www",
        __user: "0",
        __a: "1",
        __comet_req: "7",
        fb_dtsg: tokens.fbDtsg,
        jazoest: jazoest(tokens.fbDtsg),
        lsd: tokens.lsd,
        fb_api_caller_class: "RelayModern",
        fb_api_req_friendly_name: friendlyName,
        variables: JSON.stringify(variables),
        server_timestamps: "true",
        doc_id: docId
      };
      if (tokens.revision) {
        params.__rev = tokens.revision;
        params.__spin_r = tokens.revision;
      }

      try {
        const res = await bridgeCall("FETCH", {
          url: "/graphql/query",
          method: "POST",
          headers: {
            "content-type": "application/x-www-form-urlencoded",
            "x-csrftoken": csrf,
            "x-fb-friendly-name": friendlyName,
            "x-fb-lsd": tokens.lsd,
            "x-ig-app-id": IG_APP_ID
          },
          body: new URLSearchParams(params).toString(),
          attachIgContext: true
        });
        if (!res?.ok) continue;
        const json = JSON.parse((res.text || "").replace(/^for \(;;\);/, ""));
        const conn = findTimelineConnection(json?.data);
        if (conn && Array.isArray(conn.edges)) {
          const items = conn.edges
            .map((edge) => {
              const node = edge?.node || edge;
              if (!node) return null;
              if (node.pk || node.image_versions2) return normalizePost(node);
              return normalizeGraphEdgePost(edge);
            })
            .filter((p) => p && p.pk);
          const pageInfo = conn.page_info || {};
          return {
            items,
            nextCursor: pageInfo.has_next_page && pageInfo.end_cursor ? String(pageInfo.end_cursor) : "",
            hasMore: Boolean(pageInfo.has_next_page && pageInfo.end_cursor)
          };
        }
      } catch {
        // try next docId
      }
    }
    return null;
  }

  function normalizePost(item) {
    const pk = String(item.pk || (item.id ? String(item.id).split("_")[0] : ""));
    const thumb =
      item.image_versions2?.candidates?.[0]?.url ||
      item.carousel_media?.[0]?.image_versions2?.candidates?.[0]?.url ||
      "";
    return {
      pk,
      code: String(item.code || ""),
      taken_at: Number(item.taken_at || 0),
      like_count: Number(item.like_count ?? 0),
      comment_count: Number(item.comment_count ?? 0),
      like_disabled: Boolean(item.like_and_view_counts_disabled),
      media_type: Number(item.media_type || 1),
      product_type: String(item.product_type || ""),
      is_pinned: Array.isArray(item.timeline_pinned_user_ids) && item.timeline_pinned_user_ids.length > 0,
      thumbnail: thumb,
      caption: String(item.caption?.text || "").replace(/\s+/g, " ").trim().slice(0, 90)
    };
  }

  function normalizeGraphEdgePost(edge) {
    const node = edge?.node || edge;
    if (!node) return null;
    const pk = String(node.id || shortcodeToPk(node.shortcode) || "");
    if (!pk) return null;
    const typeName = String(node.__typename || "");
    return {
      pk,
      code: String(node.shortcode || ""),
      taken_at: Number(node.taken_at_timestamp || 0),
      like_count: Number(node.edge_liked_by?.count ?? node.edge_media_preview_like?.count ?? 0),
      comment_count: Number(node.edge_media_to_comment?.count ?? 0),
      like_disabled: Boolean(node.like_and_view_counts_disabled),
      media_type: typeName === "GraphSidecar" ? 8 : node.is_video ? 2 : 1,
      product_type: node.product_type === "clips" ? "clips" : "",
      is_pinned: Array.isArray(node.pinned_for_users) && node.pinned_for_users.length > 0,
      thumbnail: String(node.thumbnail_src || node.display_url || ""),
      caption: String(node.edge_media_to_caption?.edges?.[0]?.node?.text || "")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 90)
    };
  }

  function addPostsFromUrls(rawText) {
    const matches = [...String(rawText || "").matchAll(/instagram\.com\/(?:[^/\s]+\/)?(?:p|reel|reels|tv)\/([A-Za-z0-9_-]{5,15})/gi)];
    const codes = [...new Set(matches.map((m) => m[1]))];
    if (!codes.length) {
      emit("toast", t("pastePostsEmpty"));
      return false;
    }

    let added = 0;
    const existing = new Set(state.posts.map((p) => p.pk));
    for (const code of codes) {
      const pk = shortcodeToPk(code);
      if (!pk) continue;
      if (!existing.has(pk)) {
        state.posts.push({
          pk,
          code,
          taken_at: 0,
          like_count: 0,
          comment_count: 0,
          like_disabled: false,
          media_type: 1,
          product_type: "",
          is_pinned: false,
          thumbnail: "",
          caption: `/${code}/`
        });
        existing.add(pk);
        added += 1;
      }
      state.selectedPostIds.add(pk);
    }

    state.error = "";
    state.errorDetail = "";
    emit("toast", t("pastePostsAdded", { count: added || codes.length }));
    emit("render");
    return true;
  }

  function selectQuickPosts(limit) {
    if (!state.posts.length) return;
    state.selectedPostIds.clear();
    if (limit === "all") {
      state.posts.forEach((p) => state.selectedPostIds.add(p.pk));
    } else {
      const sorted = [...state.posts].sort((a, b) => b.taken_at - a.taken_at);
      sorted.slice(0, Number(limit) || 3).forEach((p) => state.selectedPostIds.add(p.pk));
    }
    emit("render");
  }

  // --- Target Account Resolution (v2.0) ---
  function parseTargetUsernameInput(raw) {
    const str = String(raw || "").trim();
    if (!str) return "";
    const urlMatch = /instagram\.com\/([A-Za-z0-9._]{1,30})(?:\/|$|\?)/i.exec(str);
    const cleaned = (urlMatch ? urlMatch[1] : str).replace(/^@/, "").trim();
    return /^[A-Za-z0-9._]{1,30}$/.test(cleaned) ? cleaned : "";
  }

  async function detectCurrentPageProfile() {
    try {
      const info = await bridgeCall("GET_PAGE_PROFILE");
      state.pageProfileUsername = info?.pageUsername || "";
      if (!state.viewerUsername) {
        const viewerId = getCookie("ds_user_id");
        if (viewerId) {
          const ctx = await bridgeCall("GET_CONTEXT", { viewerId }).catch(() => null);
          if (ctx?.viewerUsername) state.viewerUsername = ctx.viewerUsername;
        }
      }
      emit("render");
    } catch {
      // ignore
    }
  }

  function switchTargetMode(mode) {
    const next = mode === "external" ? "external" : "own";
    if (state.targetMode === next) return;
    state.targetMode = next;
    state.error = "";
    state.errorDetail = "";
    state.posts = [];
    state.selectedPostIds.clear();
    state.postsCursor = "";
    state.postsHasMore = false;
    state.selected.clear();
    if (next === "own") {
      state.targetProfile = null;
    }
    syncWhitelistForTarget();
    state.checkpoint = loadCheckpoint(activeTargetId(), isOwnTarget());
    state.mode = "setup";
    emit("render");
  }

  async function selectExternalTarget(rawInput) {
    const username = parseTargetUsernameInput(rawInput);
    if (!username) {
      emit("toast", t("targetInvalidInput"));
      return;
    }

    const viewerId = getCookie("ds_user_id");
    if (!viewerId) {
      state.error = t("cookieMissing");
      emit("render");
      return;
    }

    state.targetMode = "external";
    state.targetInput = username;
    state.targetLoading = true;
    state.error = "";
    state.errorDetail = "";
    state.posts = [];
    state.selectedPostIds.clear();
    state.mode = "setup";
    emit("render");

    try {
      const viewerUname = await resolveViewerUsername(viewerId);
      let profile = null;

      try {
        const cached = await bridgeCall("GET_CAPTURED_PROFILE", { username });
        if (cached?.id) profile = cached;
      } catch {
        // continue
      }

      let preloadedPosts = [];
      if (!profile || profile.is_private === null || !profile.id) {
        try {
          const json = await igFetch(`/api/v1/users/web_profile_info/?username=${encodeURIComponent(username)}`);
          const u = json?.data?.user;
          if (u?.id) {
            profile = {
              id: String(u.id),
              username: String(u.username || username),
              full_name: String(u.full_name || ""),
              profile_pic_url: String(u.profile_pic_url_hd || u.profile_pic_url || ""),
              is_private: Boolean(u.is_private),
              is_verified: Boolean(u.is_verified),
              followed_by_viewer: Boolean(u.followed_by_viewer),
              follower_count: Number(u.edge_followed_by?.count ?? 0),
              media_count: Number(u.edge_owner_to_timeline_media?.count ?? 0)
            };
            const edges = u.edge_owner_to_timeline_media?.edges;
            if (Array.isArray(edges) && edges.length) {
              preloadedPosts = edges.map(normalizeGraphEdgePost).filter(Boolean);
            }
          }
        } catch (err) {
          if (err?.kind !== "http") throw err;
        }
      }

      if (!profile?.id) {
        const res = await bridgeCall("FETCH", { url: `/${encodeURIComponent(username)}/?hl=en`, method: "GET" });
        if (res?.ok && res.text) {
          const html = res.text;
          const escU = username.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
          const idMatch =
            /"profilePage_(\d{4,20})"/.exec(html) ||
            new RegExp(`"username"\\s*:\\s*"${escU}"[^]{0,1200}?"id"\\s*:\\s*"(\\d{4,20})"`, "i").exec(html) ||
            new RegExp(`"id"\\s*:\\s*"(\\d{4,20})"[^]{0,1200}?"username"\\s*:\\s*"${escU}"`, "i").exec(html);
          if (idMatch && idMatch[1]) {
            const privMatch = /"is_private"\s*:\s*(true|false)/.exec(html);
            const folMatch = /"followed_by_viewer"\s*:\s*(true|false)/.exec(html);
            const verMatch = /"is_verified"\s*:\s*(true|false)/.exec(html);
            const fcMatch = /([\d.,]+)([KMB]?) Followers,/.exec(html);
            const scale = { "": 1, K: 1e3, M: 1e6, B: 1e9 };
            const fc = fcMatch ? Math.round(Number(fcMatch[1].replace(/,/g, "")) * scale[fcMatch[2]]) : null;
            profile = {
              id: idMatch[1],
              username,
              full_name: "",
              profile_pic_url: "",
              is_private: privMatch ? privMatch[1] === "true" : false,
              is_verified: verMatch ? verMatch[1] === "true" : false,
              followed_by_viewer: folMatch ? folMatch[1] === "true" : false,
              follower_count: Number.isFinite(fc) ? fc : null,
              media_count: null
            };
          }
        }
      }

      if (!profile?.id) {
        state.targetProfile = null;
        state.error = t("targetNotFound", { username });
        state.targetLoading = false;
        emit("render");
        return;
      }

      const own =
        String(profile.id) === String(viewerId) ||
        (viewerUname && profile.username.toLowerCase() === viewerUname.toLowerCase());

      if (own) {
        state.targetMode = "own";
        state.targetProfile = null;
        state.targetLoading = false;
        syncWhitelistForTarget();
        state.checkpoint = loadCheckpoint(viewerId, true);
        await loadRecentPosts(false);
        return;
      }

      state.targetProfile = { ...profile, isOwnAccount: false };
      syncWhitelistForTarget();
      state.checkpoint = loadCheckpoint(profile.id, false);

      if (profile.is_private === true && profile.followed_by_viewer !== true) {
        state.error = t("targetPrivateBlocked", { username: profile.username });
        state.targetLoading = false;
        emit("render");
        return;
      }

      state.targetLoading = false;
      if (preloadedPosts.length) {
        state.posts = preloadedPosts;
        selectQuickPosts(Math.min(3, preloadedPosts.length));
        emit("render");
      } else {
        await loadRecentPosts(false);
      }
    } catch (error) {
      console.error("[IGGhost] failed to resolve target profile:", error);
      state.error = error?.message || t("targetNotFound", { username });
      state.errorDetail = error?.detail || "";
      state.targetLoading = false;
      emit("render");
    }
  }

  async function loadRecentPosts(append = false) {
    if (state.postsLoading) return;
    const viewerId = getCookie("ds_user_id");
    if (!viewerId) {
      state.error = t("cookieMissing");
      emit("render");
      return;
    }

    const own = isOwnTarget();
    if (!own && !state.targetProfile?.username) {
      if (state.targetInput) return selectExternalTarget(state.targetInput);
      emit("toast", t("targetInvalidInput"));
      return;
    }
    if (!own && state.targetProfile.is_private === true && state.targetProfile.followed_by_viewer !== true) {
      state.error = t("targetPrivateBlocked", { username: state.targetProfile.username });
      emit("render");
      return;
    }

    state.postsLoading = true;
    state.error = "";
    state.errorDetail = "";
    state.scanCancelled = false;
    emit("render");

    const tried = [];
    try {
      const username = own ? await resolveViewerUsername(viewerId) : state.targetProfile.username;
      const cursorParam = append && state.postsCursor ? `&max_id=${encodeURIComponent(state.postsCursor)}` : "";

      let items = [];
      let nextCursor = "";
      let hasMore = false;
      let lastErr = null;

      // Strategy 0: Passively captured live posts from Instagram's own profile GraphQL / embedded JSON (exact real counts!)
      if (!append && username) {
        try {
          const captured = await bridgeCall("GET_CAPTURED_POSTS", { username });
          if (Array.isArray(captured) && captured.length) {
            items = captured.sort((a, b) => Number(b.taken_at || 0) - Number(a.taken_at || 0));
            state.postsFeedMode = "captured";
          } else {
            tried.push("captured:0");
          }
        } catch {
          tried.push("captured:err");
        }
      }

      // Strategy 1: RelayModern GraphQL using Instagram's OWN live doc_id
      if (!items.length && username && (!append || state.postsFeedMode === "relay")) {
        try {
          const relayRes = await fetchPostsViaRelayGraphql(username, append ? state.postsCursor : "");
          if (relayRes?.items?.length) {
            items = relayRes.items;
            nextCursor = relayRes.nextCursor;
            hasMore = relayRes.hasMore;
            state.postsFeedMode = "relay";
          } else {
            tried.push("relay:empty");
          }
        } catch (err) {
          tried.push(`relay:${err?.status || "err"}`);
        }
      }

      // Strategy 2: Profile SSR HTML (extracts embedded xdt_api__v1__feed__user_timeline_graphql_connection)
      if (!items.length && !append && username) {
        try {
          const htmlRes = await bridgeCall("FETCH", {
            url: `/${encodeURIComponent(username)}/`,
            method: "GET"
          });
          if (htmlRes?.ok && htmlRes.text) {
            const parsed = extractPostsFromHtml(htmlRes.text);
            if (parsed?.items?.length) {
              items = parsed.items;
              nextCursor = parsed.nextCursor;
              hasMore = parsed.hasMore;
              state.postsFeedMode = "relay";
            } else {
              tried.push("ssr:no-data");
            }
          } else {
            tried.push(`ssr:${htmlRes?.status || "err"}`);
          }
        } catch {
          tried.push("ssr:err");
        }
      }

      // Strategy 3: Web Profile Info endpoint
      if (!items.length && !append && username) {
        try {
          const json = await igFetch(`/api/v1/users/web_profile_info/?username=${encodeURIComponent(username)}`);
          const timeline = json?.data?.user?.edge_owner_to_timeline_media;
          if (Array.isArray(timeline?.edges) && timeline.edges.length) {
            items = timeline.edges.map(normalizeGraphEdgePost).filter(Boolean);
            nextCursor = "";
            hasMore = false;
            state.postsFeedMode = "profile";
            lastErr = null;
          } else {
            tried.push("web_profile_info:empty");
          }
        } catch (err) {
          lastErr = err;
          tried.push(`web_profile_info:${err?.status || "err"}`);
          if (err?.kind !== "http") throw err;
        }
      }

      // Strategy 4: Username REST feed endpoint
      if (!items.length && username && (!append || state.postsFeedMode === "username")) {
        try {
          const json = await igFetch(
            `/api/v1/feed/user/${encodeURIComponent(username)}/username/?count=12${cursorParam}`
          );
          if (Array.isArray(json?.items) && json.items.length) {
            items = json.items.map(normalizePost).filter((p) => p.pk);
            nextCursor = json.next_max_id ? String(json.next_max_id) : "";
            hasMore = Boolean(json.more_available && nextCursor);
            state.postsFeedMode = "username";
            lastErr = null;
          }
        } catch (err) {
          lastErr = err;
          tried.push(`feed_username:${err?.status || "err"}`);
          if (err?.kind !== "http") throw err;
        }
      }

      // Strategy 5: Live DOM scrape if currently on user's own profile page (+ enrich via /media/{pk}/info/)
      if (!items.length && !append && username) {
        try {
          const domPosts = await bridgeCall("SCRAPE_DOM_POSTS", { username });
          if (Array.isArray(domPosts) && domPosts.length) {
            items = domPosts
              .map((dp) => ({
                pk: shortcodeToPk(dp.code),
                code: dp.code,
                taken_at: 0,
                like_count: 0,
                comment_count: 0,
                like_disabled: false,
                media_type: dp.product_type === "clips" ? 2 : 1,
                product_type: dp.product_type || "",
                is_pinned: false,
                thumbnail: dp.thumbnail || "",
                caption: dp.caption || ""
              }))
              .filter((p) => p.pk);
            // Enrich top 6 posts with real like/comment counts & verified media pk via /api/v1/media/{pk}/info/
            for (const p of items.slice(0, 6)) {
              await resolveTruePostMeta(p);
            }
            state.postsFeedMode = "dom";
            lastErr = null;
          } else {
            tried.push("dom:none");
          }
        } catch {
          tried.push("dom:err");
        }
      }

      if (!items.length) {
        if (!own) {
          state.error = t("targetOpenProfileHint", { username });
          state.errorDetail = `user=${username || "?"} · ${tried.join(", ")}`;
        } else if (lastErr) {
          lastErr.detail = `user=${username || "?"} · ${tried.join(", ")}`;
          throw lastErr;
        }
      }

      if (append) {
        const seen = new Set(state.posts.map((p) => p.pk));
        for (const p of items) {
          if (!seen.has(p.pk)) state.posts.push(p);
        }
      } else if (items.length) {
        state.posts = items;
        selectQuickPosts(Math.min(3, items.length));
      } else if (!state.error) {
        state.error = t("noPostsFound");
        state.errorDetail = `user=${username || "?"} · ${tried.join(", ")}`;
      }

      state.postsCursor = nextCursor;
      state.postsHasMore = hasMore;
    } catch (error) {
      console.error("[IGGhost] failed to load posts:", error);
      state.error = error?.message || t("scanFailed");
      state.errorDetail = error?.detail || `tried: ${tried.join(", ")}`;
    } finally {
      state.postsLoading = false;
      emit("render");
    }
  }

  // --- Hybrid Offline Follower JSON Loader ---
  function extractFollowersFromJson(parsed) {
    const out = new Map();
    const visit = (entry) => {
      if (!entry || typeof entry !== "object") return;
      const list = Array.isArray(entry.string_list_data) ? entry.string_list_data : [];
      let username = "";
      if (list[0]?.value) username = String(list[0].value).trim().toLowerCase();
      else if (entry.title && typeof entry.title === "string") username = entry.title.trim().toLowerCase();
      else if (list[0]?.href) {
        const m = /instagram\.com\/(?:_u\/)?([^/?#]+)/i.exec(list[0].href);
        if (m) username = m[1].toLowerCase();
      }
      username = username.replace(/^@/, "");
      if (username && /^[a-z0-9._]{1,30}$/.test(username)) {
        out.set(username, {
          id: "@" + username,
          username,
          full_name: "",
          profile_pic_url: "",
          is_verified: false,
          is_private: false,
          default_avatar: false,
          fromJson: true
        });
      }
    };

    if (Array.isArray(parsed)) parsed.forEach(visit);
    else if (parsed && typeof parsed === "object") {
      for (const val of Object.values(parsed)) {
        if (Array.isArray(val)) val.forEach(visit);
      }
    }
    return [...out.values()];
  }

  async function loadHybridFollowerFiles(files) {
    const merged = new Map();
    for (const file of files) {
      const parsed = JSON.parse(await file.text());
      for (const user of extractFollowersFromJson(parsed)) {
        merged.set(user.username, user);
      }
    }
    if (!merged.size) throw new Error(t("hybridParseError"));
    state.hybridFollowers = [...merged.values()];
    emit("toast", t("hybridLoadedToast", { count: formatCount(state.hybridFollowers.length) }));
    emit("render");
  }

  function clearHybridFollowers() {
    state.hybridFollowers = null;
    emit("render");
  }

  // --- Profile Count Helper ---
  async function fetchProfileFollowerCount(viewerId) {
    try {
      const ctx = await bridgeCall("GET_CONTEXT", { viewerId });
      const username = ctx?.viewerUsername;
      if (!username) return null;
      const res = await bridgeCall("FETCH", { url: `/${encodeURIComponent(username)}/?hl=en`, method: "GET" });
      if (!res?.ok) return null;
      const match = /([\d.,]+)([KMB]?) Followers,/.exec(res.text || "");
      if (!match) return null;
      const scale = { "": 1, K: 1e3, M: 1e6, B: 1e9 };
      const val = Math.round(Number(match[1].replace(/,/g, "")) * scale[match[2]]);
      return Number.isFinite(val) ? val : null;
    } catch {
      return null;
    }
  }

  // --- Engagers & Followers Collectors ---
  function countUniqueEngagers(cp) {
    const set = new Set();
    for (const data of Object.values(cp.postLikers || {})) {
      for (const u of data.usernames || []) set.add(u);
    }
    for (const data of Object.values(cp.postCommenters || {})) {
      for (const u of data.usernames || []) set.add(u);
    }
    return set.size;
  }

  async function resolveTruePostMeta(post) {
    if (!post) return post;
    // 1. Try /api/v1/media/{pk}/info/ first (exact official media metadata, never confuses viewerId!)
    if (post.pk && /^\d{15,25}$/.test(String(post.pk))) {
      try {
        const json = await igFetch(`/api/v1/media/${encodeURIComponent(post.pk)}/info/`);
        const item = Array.isArray(json?.items) ? json.items[0] : null;
        if (item && item.pk) {
          post.pk = String(item.pk);
          if (item.code) post.code = String(item.code);
          if (item.taken_at) post.taken_at = Number(item.taken_at);
          if (item.like_count != null) post.like_count = Number(item.like_count) || 0;
          if (item.comment_count != null) post.comment_count = Number(item.comment_count) || 0;
          return post;
        }
      } catch {
        // continue to HTML lookup
      }
    }

    // 2. Fallback: parse /p/{code}/ HTML anchored strictly to post.code and 15+ digit media pk
    if (!post.code) return post;
    try {
      const path =
        post.product_type === "clips"
          ? `/reel/${encodeURIComponent(post.code)}/`
          : `/p/${encodeURIComponent(post.code)}/`;
      const res = await bridgeCall("FETCH", { url: path, method: "GET" });
      if (!res?.ok || !res.text) return post;
      const html = res.text;
      const escapedCode = post.code.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const mediaMatch =
        /instagram:\/\/media\?id=(\d{15,25})/.exec(html) ||
        new RegExp(`"code"\\s*:\\s*"${escapedCode}"[^]{0,1200}?"pk"\\s*:\\s*"(\\d{15,25})"`).exec(html) ||
        new RegExp(`"pk"\\s*:\\s*"(\\d{15,25})"[^]{0,1200}?"code"\\s*:\\s*"${escapedCode}"`).exec(html);
      if (mediaMatch && mediaMatch[1]) post.pk = mediaMatch[1];

      const codeIdx = html.indexOf(`"${post.code}"`);
      const slice = codeIdx !== -1 ? html.slice(Math.max(0, codeIdx - 1500), codeIdx + 3000) : "";
      const likeMatch = /"like_count"\s*:\s*(\d+)/.exec(slice);
      const commentMatch = /"comment_count"\s*:\s*(\d+)/.exec(slice);
      if (likeMatch && !post.like_count) post.like_count = Number(likeMatch[1]) || 0;
      if (commentMatch && !post.comment_count) post.comment_count = Number(commentMatch[1]) || 0;
    } catch {
      // ignore
    }
    return post;
  }

  function setNestedPath(obj, path, value) {
    let cur = obj;
    for (let i = 0; i < path.length - 1; i += 1) {
      if (!cur[path[i]] || typeof cur[path[i]] !== "object") cur[path[i]] = {};
      cur = cur[path[i]];
    }
    cur[path[path.length - 1]] = value;
  }

  function extractUsersAndCursorFromJson(obj, kind, depth = 0) {
    if (!obj || typeof obj !== "object" || depth > 12) return null;

    const extractList = (container) => {
      const users = [];
      const push = (raw) => {
        if (!raw || typeof raw !== "object") return;
        const u = normalizeUser(raw);
        if (u.username) users.push(u);
      };
      if (Array.isArray(container.users)) container.users.forEach(push);
      if (Array.isArray(container.edges)) {
        container.edges.forEach((e) => {
          const n = e?.node || e;
          if (n?.username) push(n);
          else if (n?.user?.username) push(n.user);
          else if (n?.owner?.username) push(n.owner);
        });
      }
      if (Array.isArray(container.comments)) {
        container.comments.forEach((c) => {
          if (c?.user?.username) push(c.user);
          if (Array.isArray(c?.preview_child_comments)) {
            c.preview_child_comments.forEach((ch) => ch?.user?.username && push(ch.user));
          }
        });
      }
      const pi = container.page_info;
      const nextCursor =
        (pi?.has_next_page && pi?.end_cursor ? String(pi.end_cursor) : "") ||
        (container.next_max_id ? String(container.next_max_id) : "") ||
        (container.next_min_id ? String(container.next_min_id) : "");
      return { users, nextCursor };
    };

    for (const [k, v] of Object.entries(obj)) {
      if (!v || typeof v !== "object") continue;
      const kl = k.toLowerCase();
      if (
        kind === "likers" &&
        (kl.includes("liker") || kl === "edge_liked_by" || (kl.includes("likes") && (Array.isArray(v.users) || Array.isArray(v.edges))))
      ) {
        return extractList(v);
      }
      if (kind === "comments" && kl.includes("comment") && (Array.isArray(v.comments) || Array.isArray(v.edges))) {
        return extractList(v);
      }
    }

    if (Array.isArray(obj)) {
      for (const item of obj) {
        const found = extractUsersAndCursorFromJson(item, kind, depth + 1);
        if (found) return found;
      }
      return null;
    }
    for (const val of Object.values(obj)) {
      if (val && typeof val === "object") {
        const found = extractUsersAndCursorFromJson(val, kind, depth + 1);
        if (found) return found;
      }
    }
    return null;
  }

  async function replayLearnedEngagementQuery(kind, blueprint, post, viewerId, targetId, cursor = "") {
    if (!blueprint) return null;
    const ownerId = String(targetId || viewerId || "");

    if (blueprint.transport === "rest" && blueprint.urlTemplate) {
      let url = blueprint.urlTemplate
        .replace("{full_id}", `${post.pk}_${ownerId}`)
        .replace("{pk}", String(post.pk));
      if (cursor) url += (url.includes("?") ? "&" : "?") + `max_id=${encodeURIComponent(cursor)}`;
      const json = await igFetch(url);
      if (Array.isArray(json?.users)) {
        return {
          users: json.users.map(normalizeUser).filter((u) => u.username),
          nextCursor: json.next_max_id ? String(json.next_max_id) : ""
        };
      }
      return extractUsersAndCursorFromJson(json, kind) || { users: [], nextCursor: "" };
    }

    if (blueprint.transport === "graphql" && blueprint.docId && blueprint.variablesTemplate) {
      const tokens = await bridgeCall("GET_WEB_TOKENS");
      if (!tokens?.fbDtsg || !tokens?.lsd) return null;
      const csrf = getCookie("csrftoken") || "";

      const vars = JSON.parse(JSON.stringify(blueprint.variablesTemplate));
      for (const slot of blueprint.slots || []) {
        if (slot.type === "pk") setNestedPath(vars, slot.path, String(post.pk));
        else if (slot.type === "full_id") setNestedPath(vars, slot.path, `${post.pk}_${ownerId}`);
        else if (slot.type === "code") setNestedPath(vars, slot.path, String(post.code || ""));
        else if (slot.type === "cursor") setNestedPath(vars, slot.path, cursor || null);
      }

      const params = {
        av: String(viewerId || ""),
        __d: "www",
        __user: "0",
        __a: "1",
        __comet_req: "7",
        fb_dtsg: tokens.fbDtsg,
        jazoest: jazoest(tokens.fbDtsg),
        lsd: tokens.lsd,
        fb_api_caller_class: "RelayModern",
        fb_api_req_friendly_name: blueprint.friendlyName || "",
        variables: JSON.stringify(vars),
        server_timestamps: "true",
        doc_id: blueprint.docId
      };
      if (tokens.revision) {
        params.__rev = tokens.revision;
        params.__spin_r = tokens.revision;
      }

      const json = await igFetch(blueprint.url || "/graphql/query", {
        method: "POST",
        headers: {
          "content-type": "application/x-www-form-urlencoded",
          "x-csrftoken": csrf,
          "x-fb-friendly-name": blueprint.friendlyName || "",
          "x-fb-lsd": tokens.lsd,
          "x-ig-app-id": IG_APP_ID
        },
        body: new URLSearchParams(params).toString()
      });

      return extractUsersAndCursorFromJson(json?.data || json, kind) || { users: [], nextCursor: "" };
    }

    return null;
  }

  async function collectPostLikers(cp) {
    const posts = cp.selectedPosts;
    const viewerId = cp.viewerId || getCookie("ds_user_id") || "";
    const targetId = cp.targetId || viewerId;
    const blueprints = (await bridgeCall("GET_LEARNED_BLUEPRINTS").catch(() => ({}))) || {};
    let reqCount = 0;

    for (let i = 0; i < posts.length; i += 1) {
      const post = posts[i];
      if (cp.postLikers[post.pk]?.done) continue;

      if (state.scanPaused) await waitWhile(() => state.scanPaused && !state.scanCancelled);
      if (state.scanCancelled) return;
      if (reqCount > 0) await waitBeforeNextRequest(reqCount);
      if (state.scanCancelled) return;

      state.progress = {
        current: i + 1,
        total: posts.length,
        label: t("scanningLikers", { post: i + 1, total: posts.length }),
        note: visibilityNote(),
        stage: "likes",
        subText: t("engagersCollected", { count: formatCount(countUniqueEngagers(cp)) })
      };
      emit("progress");

      const ids = new Set();
      const usernames = new Set();

      const preCaptured = await bridgeCall("GET_CAPTURED_ENGAGERS", {
        kind: "likers",
        pk: post.pk,
        code: post.code
      }).catch(() => []);
      if (Array.isArray(preCaptured) && preCaptured.length) {
        for (const u of preCaptured) {
          if (u.id) ids.add(String(u.id));
          if (u.username) usernames.add(String(u.username).toLowerCase());
        }
      }

      if (!ids.size && !usernames.size) {
        let cursor = "";
        const seenCursors = new Set();
        let pages = 0;
        const learned = blueprints.likers;

        while (true) {
          if (state.scanPaused) await waitWhile(() => state.scanPaused && !state.scanCancelled);
          if (state.scanCancelled) return;

          if (learned) {
            let result;
            try {
              result = await replayLearnedEngagementQuery("likers", learned, post, viewerId, targetId, cursor);
            } catch (err) {
              if (err?.status === 400 || err?.status === 404) {
                await bridgeCall("CLEAR_LEARNED_BLUEPRINTS", { kind: "likers" }).catch(() => {});
                throw scanError("calibrate", t("calibrateTitle"), err.status, err.detail);
              }
              throw err;
            }
            reqCount += 1;
            pages += 1;
            for (const u of result?.users || []) {
              if (u.id) ids.add(u.id);
              if (u.username) usernames.add(u.username.toLowerCase());
            }
            const nextCursor = result?.nextCursor || "";
            if (!nextCursor || seenCursors.has(nextCursor) || pages >= 20) break;
            seenCursors.add(nextCursor);
            cursor = nextCursor;
            await waitBeforeNextRequest(reqCount);
          } else {
            const url = cursor
              ? `/api/v1/media/${encodeURIComponent(post.pk)}/likers/?max_id=${encodeURIComponent(cursor)}`
              : `/api/v1/media/${encodeURIComponent(post.pk)}/likers/`;
            let json;
            try {
              json = await igFetch(url);
            } catch (err) {
              if ((err?.status === 404 || err?.status === 400) && !cursor) {
                throw scanError("calibrate", t("calibrateTitle"), err.status, err.detail);
              }
              throw err;
            }
            reqCount += 1;
            pages += 1;
            for (const raw of Array.isArray(json?.users) ? json.users : []) {
              const u = normalizeUser(raw);
              if (u.id) ids.add(u.id);
              if (u.username) usernames.add(u.username.toLowerCase());
            }
            const nextCursor = json?.next_max_id ? String(json.next_max_id) : "";
            if (!nextCursor || seenCursors.has(nextCursor) || pages >= 15) break;
            seenCursors.add(nextCursor);
            cursor = nextCursor;
            await waitBeforeNextRequest(reqCount);
          }
        }
      }

      const returnedCount = Math.max(ids.size, usernames.size);
      const expected = Number(post.like_count || 0);
      const truncated =
        (expected > 30 && returnedCount < expected * 0.85 && expected - returnedCount >= 15) ||
        (expected > 0 && returnedCount === 0);

      cp.postLikers[post.pk] = {
        ids: [...ids],
        usernames: [...usernames],
        truncated,
        done: true
      };
      if (truncated) {
        const label = formatDateShort(post.taken_at) || post.code || post.pk;
        if (!cp.truncatedPosts.includes(label)) cp.truncatedPosts.push(label);
      }

      saveCheckpoint(cp);
      state.progress.subText = t("engagersCollected", { count: formatCount(countUniqueEngagers(cp)) });
      emit("progress");
    }

    cp.likersDone = true;
    saveCheckpoint(cp);
  }

  async function collectPostComments(cp) {
    if (!cp.includeComments) {
      cp.commentsDone = true;
      saveCheckpoint(cp);
      return;
    }

    const posts = cp.selectedPosts;
    const viewerId = cp.viewerId || getCookie("ds_user_id") || "";
    const targetId = cp.targetId || viewerId;
    const blueprints = (await bridgeCall("GET_LEARNED_BLUEPRINTS").catch(() => ({}))) || {};
    let reqCount = 0;

    for (let i = 0; i < posts.length; i += 1) {
      const post = posts[i];
      if (cp.postCommenters[post.pk]?.done) continue;

      if (Number(post.comment_count || 0) === 0 && post.taken_at) {
        cp.postCommenters[post.pk] = { ids: [], usernames: [], done: true };
        saveCheckpoint(cp);
        continue;
      }

      if (state.scanPaused) await waitWhile(() => state.scanPaused && !state.scanCancelled);
      if (state.scanCancelled) return;
      if (reqCount > 0) await waitBeforeNextRequest(reqCount);
      if (state.scanCancelled) return;

      state.progress = {
        current: i + 1,
        total: posts.length,
        label: t("scanningComments", { post: i + 1, total: posts.length }),
        note: visibilityNote(),
        stage: "comments",
        subText: t("engagersCollected", { count: formatCount(countUniqueEngagers(cp)) })
      };
      emit("progress");

      const ids = new Set();
      const usernames = new Set();

      const preCaptured = await bridgeCall("GET_CAPTURED_ENGAGERS", {
        kind: "comments",
        pk: post.pk,
        code: post.code
      }).catch(() => []);
      if (Array.isArray(preCaptured) && preCaptured.length) {
        for (const u of preCaptured) {
          if (u.id) ids.add(String(u.id));
          if (u.username) usernames.add(String(u.username).toLowerCase());
        }
      }

      if (!ids.size && !usernames.size) {
        let minId = "";
        const seenCursors = new Set();
        let page = 0;
        const learned = blueprints.comments;

        while (true) {
          if (state.scanPaused) await waitWhile(() => state.scanPaused && !state.scanCancelled);
          if (state.scanCancelled) return;

          if (learned) {
            let result;
            try {
              result = await replayLearnedEngagementQuery("comments", learned, post, viewerId, targetId, minId);
            } catch (err) {
              if (err?.status === 400 || err?.status === 404) break;
              throw err;
            }
            reqCount += 1;
            page += 1;
            for (const u of result?.users || []) {
              if (u.id) ids.add(u.id);
              if (u.username) usernames.add(u.username.toLowerCase());
            }
            const nextCursor = result?.nextCursor || "";
            if (!nextCursor || seenCursors.has(nextCursor) || page >= MAX_COMMENT_PAGES_PER_POST) break;
            seenCursors.add(nextCursor);
            minId = nextCursor;
            await waitBeforeNextRequest(reqCount);
          } else {
            const base = `/api/v1/media/${encodeURIComponent(post.pk)}/comments/?can_support_threading=true&permalink_enabled=false`;
            const url = minId ? `${base}&min_id=${encodeURIComponent(minId)}` : base;
            let json;
            try {
              json = await igFetch(url);
            } catch (err) {
              if (err?.status === 400 || err?.status === 404) break;
              throw err;
            }
            reqCount += 1;
            page += 1;

            const comments = Array.isArray(json?.comments) ? json.comments : [];
            for (const c of comments) {
              const addAuthor = (author) => {
                if (!author) return;
                const u = normalizeUser(author);
                if (u.id) ids.add(u.id);
                if (u.username) usernames.add(u.username.toLowerCase());
              };
              addAuthor(c.user);
              if (Array.isArray(c.preview_child_comments)) {
                c.preview_child_comments.forEach((child) => addAuthor(child.user));
              }
            }

            const nextMin = json?.next_min_id ? String(json.next_min_id) : "";
            if (!nextMin || seenCursors.has(nextMin) || page >= MAX_COMMENT_PAGES_PER_POST) break;
            seenCursors.add(nextMin);
            minId = nextMin;
            await waitBeforeNextRequest(reqCount);
          }
        }
      }

      cp.postCommenters[post.pk] = {
        ids: [...ids],
        usernames: [...usernames],
        done: true
      };
      saveCheckpoint(cp);
      state.progress.subText = t("engagersCollected", { count: formatCount(countUniqueEngagers(cp)) });
      emit("progress");
    }

    cp.commentsDone = true;
    saveCheckpoint(cp);
  }

  function classifyFollowers(cp, prevGhostSet = null) {
    const posts = cp.selectedPosts || [];
    const totalPosts = posts.length;
    const activeMin = totalPosts <= 1 ? 1 : totalPosts <= 3 ? 2 : Math.ceil(totalPosts * 0.5);

    const postSets = posts.map((post) => {
      const l = cp.postLikers?.[post.pk] || { ids: [], usernames: [] };
      const c = cp.includeComments ? cp.postCommenters?.[post.pk] || { ids: [], usernames: [] } : { ids: [], usernames: [] };
      const likeKeys = new Set([...(l.ids || []), ...(l.usernames || []).map((u) => "@" + u)]);
      const commentKeys = new Set([...(c.ids || []), ...(c.usernames || []).map((u) => "@" + u)]);
      return { likeKeys, commentKeys };
    });

    const targetIdStr = String(cp.targetId || cp.viewerId || "");

    return dedupeUsers(cp.followers || [])
      .filter((u) => String(u.id) !== targetIdStr)
      .map((user) => {
        const idKey = String(user.id || "");
        const nameKey = "@" + String(user.username || "").toLowerCase();
        let likesCount = 0;
        let commentsCount = 0;
        let touchedPosts = 0;

        for (const ps of postSets) {
          const liked = (idKey && ps.likeKeys.has(idKey)) || ps.likeKeys.has(nameKey);
          const commented = (idKey && ps.commentKeys.has(idKey)) || ps.commentKeys.has(nameKey);
          if (liked) likesCount += 1;
          if (commented) commentsCount += 1;
          if (liked || commented) touchedPosts += 1;
        }

        let tier = "active";
        if (touchedPosts === 0) tier = "ghost";
        else if (touchedPosts < activeMin) tier = "low";

        const isNewGhost =
          tier === "ghost" && Boolean(prevGhostSet && !prevGhostSet.has(String(user.username).toLowerCase()));

        return {
          ...user,
          likesCount,
          commentsCount,
          touchedPosts,
          totalPosts,
          tier,
          isNewGhost
        };
      });
  }

  async function collectFollowers(cp) {
    if (cp.followersDone) return;

    const targetId = String(cp.targetId || cp.viewerId);
    const isOwn = cp.isOwnAccount !== false;

    if (!cp.followersTotal && isOwn) {
      cp.followersTotal = await fetchProfileFollowerCount(targetId);
      saveCheckpoint(cp);
    }

    const fetchLoop = async () => {
      const results = Array.isArray(cp.followers) ? [...cp.followers] : [];
      let cursor = cp.followersCursor || "";
      let page = 0;
      const seenCursors = new Set(cursor ? [cursor] : []);
      let emptyRun = 0;

      const pushProgress = () => {
        const currentClassified = classifyFollowers(cp);
        const liveGhostCount = currentClassified.filter((u) => u.tier === "ghost" && !state.whitelist.has(u.id)).length;
        state.progress = {
          current: results.length,
          total: cp.followersTotal || 0,
          label: t("scanningFollowers"),
          note: visibilityNote(),
          stage: "followers",
          subText: t("liveGhostsSoFar", { count: formatCount(liveGhostCount) })
        };
        emit("progress");
      };

      pushProgress();

      while (true) {
        if (state.scanPaused) await waitWhile(() => state.scanPaused && !state.scanCancelled);
        if (state.scanCancelled) return;

        const safeCount = Math.min(200, Math.max(1, Math.round(state.timings.usersPerRequest)));
        const base = `/api/v1/friendships/${encodeURIComponent(targetId)}/followers/?count=${safeCount}&search_surface=follow_list_page`;
        const url = cursor ? `${base}&max_id=${encodeURIComponent(cursor)}` : base;

        const json = await igFetch(url);
        if (state.scanCancelled) return;

        if (!Array.isArray(json?.users)) {
          throw scanError("format", t("scanFailed"), 200, "no users in followers reply");
        }

        const batch = json.users.map(normalizeUser).filter((u) => u.id && u.username);

        if (json.should_limit_list_of_followers === true) {
          if (batch.length) results.push(...batch);
          if (!isOwn && results.length > 0) {
            cp.followers = dedupeUsers(results);
            cp.followersSampled = true;
            cp.followersCursor = "";
            cp.followersDone = true;
            saveCheckpoint(cp);
            pushProgress();
            return;
          }
          throw scanError("incomplete", t("limitedList"));
        }

        results.push(...batch);

        const nextCursor = json.next_max_id == null ? "" : String(json.next_max_id);
        const noCursor = json.has_more === true && !nextCursor;
        const looped = Boolean(nextCursor) && seenCursors.has(nextCursor);
        const finished = json.has_more === false || !nextCursor || looped;
        const empty = !finished && !batch.length;

        if (noCursor || looped || empty) {
          if (empty && ++emptyRun > MAX_EMPTY_PAGES) {
            throw scanError("gap", t("emptyPages"), 200, `${MAX_EMPTY_PAGES} empty pages in a row`);
          }
          cp.followersGap = true;
        }
        if (!empty) emptyRun = 0;

        cp.followers = dedupeUsers(results);
        cp.followersCursor = finished ? "" : nextCursor;
        saveCheckpoint(cp);
        pushProgress();

        if (finished) break;
        seenCursors.add(nextCursor);
        cursor = nextCursor;
        page += 1;
        await waitBeforeNextRequest(page);
      }

      cp.followersCursor = "";
      cp.followersDone = true;
      saveCheckpoint(cp);
    };

    try {
      await fetchLoop();
    } catch (error) {
      if (error?.kind === "http" && error?.status === 400 && cp.followersCursor) {
        cp.followersCursor = "";
        cp.followers = [];
        cp.followersGap = false;
        await fetchLoop();
      } else {
        throw error;
      }
    }
  }

  function showResultsFromCheckpoint(cp, complete) {
    const isOwn = cp.isOwnAccount !== false;
    const targetId = String(cp.targetId || cp.viewerId);
    const prevSet = complete ? loadPrevGhostSet(targetId, isOwn) : null;
    const classified = classifyFollowers(cp, prevSet);
    if (complete) savePrevGhostSet(targetId, classified, isOwn);

    state.users = classified;
    state.analyzedPostCount = cp.selectedPosts.length;
    state.analyzedTargetUsername = String(cp.targetUsername || activeTargetUsername() || "");
    state.analyzedIsOwn = isOwn;
    state.includeComments = Boolean(cp.includeComments);
    state.hybridMode = Boolean(cp.hybridMode);
    state.truncatedPosts = [...(cp.truncatedPosts || [])];
    state.followersGap = Boolean(cp.followersGap);
    state.followersSampled = Boolean(cp.followersSampled);
    state.unverified = !isOwn || state.truncatedPosts.length > 0 || state.followersGap || state.followersSampled;
    state.partial = !complete;
    state.coverage = "";
    state.selected.clear();
    state.activeTab = "ghost";
    state.mode = "results";

    if (complete) {
      saveLastScan(Date.now(), classified, {
        isOwnAccount: isOwn,
        targetId,
        targetUsername: state.analyzedTargetUsername,
        analyzedPostCount: state.analyzedPostCount,
        includeComments: state.includeComments,
        hybridMode: state.hybridMode,
        unverified: state.unverified,
        truncatedPosts: state.truncatedPosts,
        followersGap: state.followersGap,
        followersSampled: state.followersSampled
      });
      const ghosts = classified.filter((u) => u.tier === "ghost" && !state.whitelist.has(u.id)).length;
      emit("toast", t("scanCompletedToast", { ghosts: formatCount(ghosts) }));
    }
    emit("render");
  }

  function stopScan(cp) {
    state.scanCancelled = false;
    if (cp && cp.likersDone && cp.commentsDone && cp.followers?.length > 0) {
      showResultsFromCheckpoint(cp, false);
      return;
    }
    state.mode = "setup";
    state.error = "";
    emit("render");
  }

  async function startAnalysis(options = {}) {
    if (state.mode === "scanning" || state.mode === "removing") return;

    if (options.resume && state.checkpoint?.retryAfter > Date.now()) {
      state.error = t("resumeAfter", { time: clockTime(state.checkpoint.retryAfter) });
      state.mode = "setup";
      emit("render");
      return;
    }

    const viewerId = getCookie("ds_user_id");
    if (!viewerId) {
      state.error = t("cookieMissing");
      emit("render");
      return;
    }

    let cp = null;
    const own = isOwnTarget();
    const targetId = activeTargetId();
    if (
      options.resume &&
      state.checkpoint &&
      state.checkpoint.viewerId === String(viewerId) &&
      String(state.checkpoint.targetId || state.checkpoint.viewerId) === String(targetId)
    ) {
      cp = state.checkpoint;
    } else {
      if (!own && state.targetProfile?.is_private === true && state.targetProfile?.followed_by_viewer !== true) {
        state.error = t("targetPrivateBlocked", { username: state.targetProfile.username });
        emit("render");
        return;
      }
      const selectedPosts = state.posts.filter((p) => state.selectedPostIds.has(p.pk));
      if (!selectedPosts.length) {
        emit("toast", t("selectAtLeastOnePost"));
        return;
      }
      const targetInfo = own
        ? { id: viewerId, username: await resolveViewerUsername(viewerId), isOwnAccount: true }
        : { ...state.targetProfile, isOwnAccount: false };
      cp = createCheckpoint(viewerId, targetInfo, selectedPosts, state.includeComments, own ? state.hybridFollowers : null);
    }

    cp.stopReason = "";
    cp.stopDetail = "";
    cp.retryAfter = 0;

    state.checkpoint = cp;
    state.error = "";
    state.errorDetail = "";
    state.scanPaused = false;
    state.scanCancelled = false;
    state.removeCancelled = false;
    state.partial = false;
    state.mode = "scanning";
    state.progress = {
      current: 0,
      total: cp.selectedPosts.length,
      label: t("scanningLikers", { post: 1, total: cp.selectedPosts.length }),
      note: visibilityNote(),
      stage: cp.likersDone ? (cp.commentsDone ? "followers" : "comments") : "likes",
      subText: ""
    };
    emit("render");

    try {
      if (!cp.likersDone) {
        await collectPostLikers(cp);
        if (state.scanCancelled) return stopScan(cp);
      }

      if (!cp.commentsDone) {
        await collectPostComments(cp);
        if (state.scanCancelled) return stopScan(cp);
      }

      if (!cp.followersDone) {
        await collectFollowers(cp);
        if (state.scanCancelled) return stopScan(cp);
      }

      clearCheckpoint(cp);
      showResultsFromCheckpoint(cp, true);
    } catch (error) {
      if (state.scanCancelled) return stopScan(cp);

      if (error?.kind === "calibrate") {
        saveCheckpoint(cp);
        state.mode = "calibrating";
        state.error = "";
        state.errorDetail = "";
        emit("render");
        return;
      }

      console.error("[IGGhost] analysis failed:", error);

      const signedOutAgain = error?.kind === "session" && cp?.signedOutAt > Date.now() - COOLDOWN_MS.rate;
      const wait = signedOutAgain ? COOLDOWN_MS.html : COOLDOWN_MS[error?.kind];
      const retryAfter = wait ? Date.now() + wait : 0;
      const message =
        (signedOutAgain ? t("signedOutAgain") : error?.message || String(error) || t("scanFailed")) +
        (retryAfter ? " " + t("resumeAfter", { time: clockTime(retryAfter) }) : "");

      const detail = [`v${IGG.VERSION}`, error?.status ? `HTTP ${error.status}` : "", error?.detail || ""]
        .filter(Boolean)
        .join(" · ");

      state.errorDetail = detail;
      cp.stopReason = message;
      cp.stopDetail = detail;
      cp.retryAfter = retryAfter;
      if (error?.kind === "session") cp.signedOutAt = Date.now();
      cp.autoResume = error?.kind === "rate";
      saveCheckpoint(cp);

      if (cp.likersDone && cp.commentsDone && cp.followers?.length > 0) {
        showResultsFromCheckpoint(cp, false);
        return;
      }

      state.error = message;
      state.mode = "setup";
      emit("render");
    }
  }

  function showLastScan() {
    const saved = loadLastScan();
    if (!saved) return;
    state.users = saved.users;
    state.analyzedPostCount = saved.analyzedPostCount || 3;
    state.analyzedTargetUsername = String(saved.targetUsername || activeTargetUsername() || "");
    state.analyzedIsOwn = saved.isOwnAccount !== false;
    state.includeComments = Boolean(saved.includeComments);
    state.hybridMode = Boolean(saved.hybridMode);
    state.truncatedPosts = saved.truncatedPosts || [];
    state.followersGap = Boolean(saved.followersGap);
    state.followersSampled = Boolean(saved.followersSampled);
    state.unverified = !state.analyzedIsOwn || Boolean(saved.unverified);
    state.partial = false;
    state.selected.clear();
    state.activeTab = "ghost";
    state.coverage = t("lastScanNotice", {
      age: timeAgo(saved.savedAt),
      posts: state.analyzedPostCount,
      comments: state.includeComments ? t("commentsOn") : t("commentsOff")
    });
    state.mode = "results";
    emit("render");
  }

  // --- Safe Remove Follower Engine ---
  function evaluateRemoveResponse(status, bodyText) {
    const text = typeof bodyText === "string" ? bodyText : "";
    let payload = null;
    try {
      payload = JSON.parse(text);
    } catch {
      payload = null;
    }

    const message = [payload?.message, payload?.error_type, payload?.feedback_message].filter(Boolean).join(" ");
    const blockedByPayload =
      payload?.feedback_required === true ||
      payload?.spam === true ||
      payload?.require_login === true ||
      /feedback_required|checkpoint_required|challenge_required|login_required|action_blocked|try again later|rate_limit/i.test(
        message
      );

    if (status === 401 || status === 403 || status === 429 || blockedByPayload) {
      return { ok: false, blocked: true, reason: message || `HTTP ${status}` };
    }
    if (status < 200 || status >= 300) {
      return { ok: false, blocked: false, reason: message || `HTTP ${status}` };
    }
    if (!payload) {
      return { ok: false, blocked: false, reason: "unexpected response" };
    }
    if (payload.status !== "ok") {
      return { ok: false, blocked: false, reason: message || String(payload.status || "rejected") };
    }
    if (payload.friendship_status && payload.friendship_status.followed_by === true) {
      return { ok: false, blocked: false, reason: "Instagram still shows this user following you" };
    }
    return { ok: true, blocked: false, reason: "" };
  }

  async function resolveFollowerId(user) {
    if (!user.fromJson && /^\d+$/.test(String(user.id))) return String(user.id);
    const viewerId = getCookie("ds_user_id");
    if (!viewerId) return null;
    const url = `/api/v1/friendships/${encodeURIComponent(viewerId)}/followers/?count=12&query=${encodeURIComponent(
      user.username
    )}&search_surface=follow_list_page`;
    const json = await igFetch(url);
    const found = Array.isArray(json?.users) ? json.users.map(normalizeUser) : [];
    const match = found.find((u) => u.username.toLowerCase() === user.username.toLowerCase());
    return match?.id || null;
  }

  let preferredRemovePath = "web";

  async function removeSingleFollower(user, csrf) {
    if (state.removeCancelled) return { ok: false, blocked: true, reason: "Cancelled" };

    let targetId = user.id;
    if (user.fromJson || !/^\d+$/.test(String(targetId))) {
      try {
        targetId = await resolveFollowerId(user);
      } catch (error) {
        return {
          ok: false,
          blocked: ["rate", "session", "blocked", "html"].includes(error?.kind),
          reason: error?.message || t("lookupFailed")
        };
      }
      if (!targetId) return { ok: false, blocked: false, reason: t("notFollowingYou") };
    }

    const endpoints =
      preferredRemovePath === "web"
        ? [
            ["web", `/api/v1/web/friendships/${encodeURIComponent(targetId)}/remove_follower/`],
            ["legacy", `/api/v1/friendships/remove_follower/${encodeURIComponent(targetId)}/`]
          ]
        : [
            ["legacy", `/api/v1/friendships/remove_follower/${encodeURIComponent(targetId)}/`],
            ["web", `/api/v1/web/friendships/${encodeURIComponent(targetId)}/remove_follower/`]
          ];

    let res = null;
    for (const [tag, url] of endpoints) {
      try {
        res = await bridgeCall("FETCH", {
          url,
          method: "POST",
          headers: {
            "content-type": "application/x-www-form-urlencoded",
            "x-csrftoken": csrf,
            "x-ig-app-id": IG_APP_ID,
            "x-requested-with": "XMLHttpRequest"
          },
          body: "",
          attachIgContext: true
        });
      } catch (error) {
        return { ok: false, blocked: false, reason: error?.message || "Network error" };
      }
      if (res.status !== 404) {
        preferredRemovePath = tag;
        break;
      }
    }

    return evaluateRemoveResponse(res?.status || 0, res?.text || "");
  }

  function estimateRemoveLeftMs({ done, total, timings, requestMs, waitLeftMs = 0, waitReason = "" }) {
    if (done >= total) return 0;
    const every = timings.removePauseEvery;
    const delay = (timings.removeDelayMin + timings.removeDelayMax) / 2;
    let ms = Math.max(0, waitLeftMs);
    if (waitReason === "nextActionIn" && every > 0 && done > 0 && done % every === 0) {
      ms += timings.removePauseMs;
    }
    for (let i = done; i < total; i += 1) {
      ms += requestMs;
      if (i < total - 1) {
        ms += delay;
        if (every > 0 && (i + 1) % every === 0) ms += timings.removePauseMs;
      }
    }
    return ms;
  }

  function removeTimeText(now = Date.now()) {
    if (!state.removeStartedAt) return "";
    const end = state.mode === "removeDone" ? state.removeEndedAt || now : now;
    const elapsed = end - state.removeStartedAt;
    if (state.mode === "removeDone") return t("removeTimeDone", { elapsed: formatDuration(elapsed) });
    const done = state.progress.current;
    const left = estimateRemoveLeftMs({
      done,
      total: state.progress.total,
      timings: state.timings,
      requestMs: done ? state.removeRequestMs / done : 1400,
      waitLeftMs: state.waitUntil ? state.waitUntil - now : 0,
      waitReason: state.waitReason
    });
    return t("removeTime", { elapsed: formatDuration(elapsed), left: formatDuration(left) });
  }

  async function startRemoveFollowers() {
    if (!state.analyzedIsOwn || !isOwnTarget() || state.unverified || state.mode === "scanning" || state.mode === "removing") return;
    const targets = state.users.filter((u) => state.selected.has(u.id) && !state.whitelist.has(u.id));
    if (!targets.length) return;

    const csrf = getCookie("csrftoken");
    if (!csrf) {
      emit("toast", t("csrfMissing"));
      return;
    }

    state.mode = "removing";
    state.removePaused = false;
    state.removeCancelled = false;
    state.removeBlocked = 0;
    state.removeStartedAt = Date.now();
    state.removeEndedAt = 0;
    state.removeRequestMs = 0;
    state.log = [];
    state.progress = { current: 0, total: targets.length, label: t("removing"), note: "", stage: "remove", subText: "" };
    emit("render");

    let processed = 0;
    for (let i = 0; i < targets.length; i += 1) {
      await waitWhile(() => state.removePaused && !state.removeCancelled);
      if (state.removeCancelled) break;

      const user = targets[i];
      let outcome = { ok: false, blocked: false, reason: "" };
      const started = Date.now();
      try {
        outcome = await removeSingleFollower(user, csrf);
      } catch (err) {
        outcome = { ok: false, blocked: false, reason: err?.message || "" };
      }

      state.removeRequestMs += Date.now() - started;
      state.log.push({ user, ok: outcome.ok, reason: outcome.reason, ts: Date.now() });

      if (outcome.ok) {
        recordDailyRemoval();
        state.selected.delete(user.id);
        const ref = state.users.find((u) => u.id === user.id);
        if (ref) ref.removed = true;
      }

      processed += 1;
      state.progress = {
        current: processed,
        total: targets.length,
        label: t("removing"),
        note: outcome.ok ? "" : outcome.reason,
        stage: "remove",
        subText: ""
      };
      emit("removeProgress");

      if (outcome.blocked) {
        state.removeBlocked = targets.length - processed;
        break;
      }

      const isLast = i === targets.length - 1;
      if (!isLast) {
        await sleepWithCountdown(
          randomBetween(state.timings.removeDelayMin, state.timings.removeDelayMax),
          "nextActionIn"
        );
        if (state.timings.removePauseEvery > 0 && (i + 1) % state.timings.removePauseEvery === 0) {
          await sleepWithCountdown(state.timings.removePauseMs, "cooldownIn");
        }
      }
    }

    const removedNames = new Set(state.users.filter((u) => u.removed).map((u) => u.username.toLowerCase()));
    const keep = (u) => !removedNames.has(String(u.username).toLowerCase());
    state.users = state.users.filter((u) => !u.removed);

    if (state.checkpoint) {
      state.checkpoint.followers = (state.checkpoint.followers || []).filter(keep);
      saveCheckpoint(state.checkpoint);
    }

    const last = loadLastScan();
    if (last) {
      saveLastScan(last.savedAt, last.users.filter(keep), {
        analyzedPostCount: last.analyzedPostCount,
        includeComments: last.includeComments,
        hybridMode: last.hybridMode,
        unverified: last.unverified,
        truncatedPosts: last.truncatedPosts,
        followersGap: last.followersGap
      });
    }

    state.mode = "removeDone";
    state.removeEndedAt = Date.now();
    state.waitUntil = 0;
    state.waitReason = "";
    emit("render");
  }

  // --- Daily Safe Removal Quota (24h rolling window) ---
  function loadDailyRemovalTimestamps() {
    const viewerId = getCookie("ds_user_id") || "local";
    const cutoff = Date.now() - CHECKPOINT_TTL;
    try {
      const raw = JSON.parse(localStorage.getItem(DAILY_REMOVAL_KEY) || "null");
      if (!raw || String(raw.viewerId) !== String(viewerId) || !Array.isArray(raw.timestamps)) return [];
      return raw.timestamps.filter((ts) => Number.isFinite(ts) && ts > cutoff);
    } catch {
      return [];
    }
  }

  function recordDailyRemoval() {
    const viewerId = getCookie("ds_user_id") || "local";
    const list = loadDailyRemovalTimestamps();
    list.push(Date.now());
    try {
      localStorage.setItem(DAILY_REMOVAL_KEY, JSON.stringify({ viewerId, timestamps: list }));
    } catch {
      // ignore
    }
  }

  function getDailyRemovalStats() {
    const used = loadDailyRemovalTimestamps().length;
    const limit = Math.max(1, Number(state.timings.dailyRemoveLimit) || 40);
    return { used, limit, remaining: Math.max(0, limit - used) };
  }

  // --- Protect Following ("Benim Takip Ettiklerimi Koru") ---
  function hydrateFollowingCache() {
    const viewerId = getCookie("ds_user_id");
    if (!viewerId) return;
    try {
      const raw = JSON.parse(localStorage.getItem(FOLLOWING_CACHE_KEY) || "null");
      if (!raw || String(raw.viewerId) !== String(viewerId)) return;
      if (Date.now() - Number(raw.savedAt || 0) > CHECKPOINT_TTL) return;
      state.followingIds = new Set((raw.ids || []).map(String));
      state.followingUsernames = new Set((raw.usernames || []).map((u) => String(u).toLowerCase()));
      state.followingLoadedCount = Math.max(state.followingIds.size, state.followingUsernames.size);
    } catch {
      // ignore
    }
  }

  function saveFollowingCache(viewerId) {
    try {
      localStorage.setItem(
        FOLLOWING_CACHE_KEY,
        JSON.stringify({
          viewerId: String(viewerId),
          savedAt: Date.now(),
          ids: [...state.followingIds],
          usernames: [...state.followingUsernames]
        })
      );
    } catch {
      // ignore
    }
  }

  function isUserFollowedByMe(user) {
    if (!user) return false;
    return (
      (user.id && state.followingIds.has(String(user.id))) ||
      (user.username && state.followingUsernames.has(String(user.username).toLowerCase()))
    );
  }

  async function toggleProtectFollowing() {
    if (state.followingLoading) return;

    const hasLoaded = state.followingIds.size > 0 || state.followingUsernames.size > 0;
    if (hasLoaded) {
      state.protectFollowing = !state.protectFollowing;
      if (state.protectFollowing) {
        state.users.forEach((u) => {
          if (isUserFollowedByMe(u)) state.selected.delete(u.id);
        });
      }
      persist();
      emit("render");
      return;
    }

    const viewerId = getCookie("ds_user_id");
    if (!viewerId) {
      emit("toast", t("cookieMissing"));
      return;
    }

    state.followingLoading = true;
    state.followingLoadedCount = 0;
    state.scanCancelled = false;
    emit("render");

    try {
      const ids = new Set();
      const usernames = new Set();
      let cursor = "";
      const seenCursors = new Set();
      let page = 0;
      const count = Math.min(200, Math.max(1, Math.round(state.timings.usersPerRequest)));

      while (true) {
        const base = `/api/v1/friendships/${encodeURIComponent(viewerId)}/following/?count=${count}&search_surface=follow_list_page`;
        const url = cursor ? `${base}&max_id=${encodeURIComponent(cursor)}` : base;
        const json = await igFetch(url);
        const batch = Array.isArray(json?.users) ? json.users : [];
        for (const raw of batch) {
          const u = normalizeUser(raw);
          if (u.id) ids.add(u.id);
          if (u.username) usernames.add(u.username.toLowerCase());
        }
        state.followingLoadedCount = Math.max(ids.size, usernames.size);
        emit("render");

        const nextCursor = json?.next_max_id == null ? "" : String(json.next_max_id);
        const finished = json?.has_more === false || !nextCursor || seenCursors.has(nextCursor);
        if (finished) break;
        seenCursors.add(nextCursor);
        cursor = nextCursor;
        page += 1;
        await waitBeforeNextRequest(page);
      }

      state.followingIds = ids;
      state.followingUsernames = usernames;
      state.protectFollowing = true;
      saveFollowingCache(viewerId);

      state.users.forEach((u) => {
        if (isUserFollowedByMe(u)) state.selected.delete(u.id);
      });
      persist();
      emit("toast", t("protectFollowingLoaded", { count: formatCount(Math.max(ids.size, usernames.size)) }));
    } catch (error) {
      console.error("[IGGhost] following load failed:", error);
      emit("toast", error?.message || t("scanFailed"));
    } finally {
      state.followingLoading = false;
      emit("render");
    }
  }

  async function refreshLearnedStatus() {
    try {
      const bp = (await bridgeCall("GET_LEARNED_BLUEPRINTS")) || {};
      state.learnedStatus = {
        likers: Boolean(bp.likers),
        comments: Boolean(bp.comments)
      };
      emit("render");
    } catch {
      // ignore
    }
  }

  // Hydrate 24h following cache, learned status & active page profile on init
  hydrateFollowingCache();
  setTimeout(refreshLearnedStatus, 400);
  setTimeout(detectCurrentPageProfile, 500);

  // --- Stats, Filtering, Sorting & Export ---
  function isProtectedByFollowing(u) {
    return state.protectFollowing && isUserFollowedByMe(u);
  }

  function getStats() {
    const total = state.users.length;
    const ghosts = state.users.filter(
      (u) => u.tier === "ghost" && !state.whitelist.has(u.id) && !isProtectedByFollowing(u)
    );
    const low = state.users.filter(
      (u) => u.tier === "low" && !state.whitelist.has(u.id) && !isProtectedByFollowing(u)
    );
    const active = state.users.filter((u) => u.tier === "active" && !state.whitelist.has(u.id));
    const whitelisted = state.users.filter((u) => state.whitelist.has(u.id));
    const protectedFollowingCount = state.users.filter(
      (u) => (u.tier === "ghost" || u.tier === "low") && !state.whitelist.has(u.id) && isUserFollowedByMe(u)
    ).length;
    const newGhosts = ghosts.filter((u) => u.isNewGhost).length;
    const ghostPct = total > 0 ? Math.round((ghosts.length / total) * 100) : 0;

    return {
      totalFollowers: total,
      ghostCount: ghosts.length,
      ghostPct,
      lowCount: low.length,
      activeCount: active.length,
      whitelistCount: whitelisted.length,
      protectedFollowingCount,
      newGhostCount: newGhosts
    };
  }

  function getDisplayUsers() {
    const query = state.search.trim().toLowerCase();
    let list;

    if (state.activeTab === "whitelist") {
      list = state.users.filter((u) => state.whitelist.has(u.id));
    } else if (state.activeTab === "low") {
      list = state.users.filter(
        (u) => u.tier === "low" && !state.whitelist.has(u.id) && !isProtectedByFollowing(u)
      );
    } else if (state.activeTab === "active") {
      list = state.users.filter((u) => u.tier === "active" && !state.whitelist.has(u.id));
    } else {
      list = state.users.filter(
        (u) => u.tier === "ghost" && !state.whitelist.has(u.id) && !isProtectedByFollowing(u)
      );
    }

    list = list
      .filter((u) => state.filters.verified || !u.is_verified)
      .filter((u) => state.filters.private || !u.is_private)
      .filter((u) => state.filters.noAvatar || !isDefaultAvatar(u))
      .filter((u) => !state.filters.newOnly || u.isNewGhost)
      .filter((u) => !query || (u.username + " " + (u.full_name || "")).toLowerCase().includes(query));

    const sort = state.sort;
    return [...list].sort((a, b) => {
      if (sort === "za") return b.username.localeCompare(a.username);
      if (sort === "scoreAsc") {
        return a.touchedPosts - b.touchedPosts || a.likesCount - b.likesCount || a.username.localeCompare(b.username);
      }
      if (sort === "scoreDesc") {
        return b.touchedPosts - a.touchedPosts || b.likesCount - a.likesCount || a.username.localeCompare(b.username);
      }
      if (sort === "newFirst") return Number(b.isNewGhost) - Number(a.isNewGhost) || a.username.localeCompare(b.username);
      if (sort === "noAvatarFirst") {
        return Number(isDefaultAvatar(b)) - Number(isDefaultAvatar(a)) || a.username.localeCompare(b.username);
      }
      return a.username.localeCompare(b.username);
    });
  }

  function pruneSelectionToDisplayed() {
    if (!state.selected.size) return;
    const visible = new Set(getDisplayUsers().map((u) => u.id));
    state.selected.forEach((id) => {
      if (!visible.has(id)) state.selected.delete(id);
    });
  }

  async function copyUsernames() {
    const display = getDisplayUsers();
    const target = state.selected.size ? display.filter((u) => state.selected.has(u.id)) : display;
    if (!target.length) return;
    const text = target.map((u) => u.username).join("\n");
    try {
      await navigator.clipboard.writeText(text);
      emit("toast", t("copiedToast", { count: target.length }));
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand("copy");
        emit("toast", t("copiedToast", { count: target.length }));
      } catch {
        // ignore
      }
      ta.remove();
    }
  }

  function downloadExport(format) {
    const display = getDisplayUsers();
    const target = state.selected.size ? display.filter((u) => state.selected.has(u.id)) : display;
    if (!target.length) return;

    const stamp = new Date().toISOString().slice(0, 10);
    let content = "";
    let mime = "text/plain;charset=utf-8";
    let ext = format;

    if (format === "csv") {
      mime = "text/csv;charset=utf-8";
      const csvEscape = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
      const header = [
        "username",
        "full_name",
        "tier",
        "touched_posts",
        "total_posts",
        "likes",
        "comments",
        "verified",
        "private",
        "no_avatar",
        "profile_url"
      ].join(",");
      const rows = target.map((u) =>
        [
          csvEscape(u.username),
          csvEscape(u.full_name || ""),
          csvEscape(u.tier),
          u.touchedPosts,
          u.totalPosts,
          u.likesCount,
          u.commentsCount,
          u.is_verified ? "yes" : "no",
          u.is_private ? "yes" : "no",
          isDefaultAvatar(u) ? "yes" : "no",
          csvEscape(`https://www.instagram.com/${u.username}/`)
        ].join(",")
      );
      content = "\uFEFF" + [header, ...rows].join("\n");
    } else if (format === "json") {
      mime = "application/json;charset=utf-8";
      content = JSON.stringify(
        target.map((u) => ({
          username: u.username,
          full_name: u.full_name || "",
          tier: u.tier,
          touched_posts: u.touchedPosts,
          total_posts: u.totalPosts,
          likes: u.likesCount,
          comments: u.commentsCount,
          is_verified: u.is_verified,
          is_private: u.is_private,
          default_avatar: isDefaultAvatar(u),
          profile_url: `https://www.instagram.com/${u.username}/`
        })),
        null,
        2
      );
    } else {
      content = target.map((u) => u.username).join("\n");
      ext = "txt";
    }

    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    const targetSlug = state.analyzedTargetUsername
      ? state.analyzedTargetUsername.replace(/[^a-z0-9._-]/gi, "") + "-"
      : "";
    a.download = `ig-ghost-${targetSlug}${state.activeTab}-${stamp}.${ext}`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    emit("toast", t("exportedToast", { format: ext.toUpperCase(), count: target.length }));
  }

  IGG.engine = {
    PRESETS,
    DEFAULT_TIMINGS,
    state,
    subscribe,
    emit,
    persist,
    t,
    formatCount,
    formatDateShort,
    clockTime,
    timeAgo,
    formatDuration,
    detectPreset,
    loadLastScan,
    clearCheckpoint,
    clearSavedHistory,
    clearLearnedQueries: async () => {
      await bridgeCall("CLEAR_LEARNED_BLUEPRINTS").catch(() => {});
      state.learnedStatus = { likers: false, comments: false };
      emit("render");
    },
    isOwnTarget,
    activeTargetUsername,
    switchTargetMode,
    selectExternalTarget,
    detectCurrentPageProfile,
    refreshLearnedStatus,
    toggleProtectFollowing,
    isUserFollowedByMe,
    getDailyRemovalStats,
    loadRecentPosts,
    addPostsFromUrls,
    selectQuickPosts,
    loadHybridFollowerFiles,
    clearHybridFollowers,
    startAnalysis,
    showLastScan,
    startRemoveFollowers,
    removeTimeText,
    getStats,
    getDisplayUsers,
    pruneSelectionToDisplayed,
    copyUsernames,
    downloadExport,
    wakeUp,
    abortActiveRequest,
    isDefaultAvatar
  };
})();
