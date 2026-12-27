(() => {
  "use strict";

  if (window.__IGG_BRIDGE_READY__) return;
  window.__IGG_BRIDGE_READY__ = true;

  const IG_ASBD_ID = "359341";
  const WWW_CLAIM_KEY = "www-claim-v2";
  const LEARNED_KEY = "igg_learned_queries_v1";
  const CHANNEL_IN = "IGG_ISOLATED";
  const CHANNEL_OUT = "IGG_MAIN";

  let cachedWwwClaim = "0";
  let fallbackSessionId = "";
  let cachedWebTokens = null;
  const controllers = new Map();

  // Passively captured live data from Instagram's own official requests
  const capturedPostsByOwner = new Map(); // ownerUsername(lower) -> Map(pk -> post)
  const capturedAllPosts = new Map(); // pk -> post
  const capturedCodeToPk = new Map(); // shortcode -> pk
  const capturedProfiles = new Map(); // username(lower) -> profile summary
  const capturedLikersByKey = new Map(); // pk or code -> Map(key -> user)
  const capturedCommentsByKey = new Map(); // pk or code -> Map(key -> user)

  const RESERVED_PATHS = new Set([
    "explore", "reels", "direct", "accounts", "stories", "create",
    "notifications", "p", "reel", "tv", "about", "developer", "legal",
    "challenge", "checkpoint", "session", "graphql", "api", "your_activity",
    "archive", "saved", "nametag", "directory", "web"
  ]);

  function recordProfileNode(raw) {
    if (!raw || typeof raw !== "object") return;
    const username = String(raw.username || "").trim();
    const id = String(raw.pk || raw.id || raw.pk_id || "");
    if (!username || !/^[A-Za-z0-9._]{1,30}$/.test(username)) return;
    if (id && !/^\d{4,20}$/.test(id)) return;

    const key = username.toLowerCase();
    const prev = capturedProfiles.get(key) || {};
    const followerCount =
      typeof raw.follower_count === "number"
        ? raw.follower_count
        : typeof raw.edge_followed_by?.count === "number"
        ? raw.edge_followed_by.count
        : prev.follower_count ?? null;
    const mediaCount =
      typeof raw.media_count === "number"
        ? raw.media_count
        : typeof raw.edge_owner_to_timeline_media?.count === "number"
        ? raw.edge_owner_to_timeline_media.count
        : prev.media_count ?? null;
    const followedByViewer =
      typeof raw.friendship_status?.following === "boolean"
        ? raw.friendship_status.following
        : typeof raw.followed_by_viewer === "boolean"
        ? raw.followed_by_viewer
        : prev.followed_by_viewer ?? null;

    capturedProfiles.set(key, {
      id: id || prev.id || "",
      username,
      full_name: String(raw.full_name ?? prev.full_name ?? ""),
      profile_pic_url: String(raw.profile_pic_url_hd || raw.profile_pic_url || prev.profile_pic_url || ""),
      is_private: typeof raw.is_private === "boolean" ? raw.is_private : prev.is_private ?? null,
      is_verified: typeof raw.is_verified === "boolean" ? raw.is_verified : Boolean(prev.is_verified),
      followed_by_viewer: followedByViewer,
      follower_count: followerCount,
      media_count: mediaCount
    });
  }

  function scanPayloadForProfiles(obj, depth = 0) {
    if (!obj || typeof obj !== "object" || depth > 10) return;
    if (
      typeof obj.username === "string" &&
      (obj.follower_count != null ||
        obj.edge_followed_by != null ||
        typeof obj.is_private === "boolean" ||
        obj.friendship_status != null)
    ) {
      recordProfileNode(obj);
    }
    if (Array.isArray(obj)) {
      for (let i = 0; i < Math.min(obj.length, 25); i += 1) {
        scanPayloadForProfiles(obj[i], depth + 1);
      }
      return;
    }
    for (const [k, v] of Object.entries(obj)) {
      if (!v || typeof v !== "object") continue;
      if (k === "users" || k === "likers" || k === "comments") continue;
      scanPayloadForProfiles(v, depth + 1);
    }
  }

  function loadLearnedBlueprints() {
    try {
      const raw = localStorage.getItem(LEARNED_KEY);
      const parsed = raw ? JSON.parse(raw) : {};
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch {
      return {};
    }
  }

  let learnedBlueprints = loadLearnedBlueprints();

  function saveLearnedBlueprint(kind, blueprint) {
    learnedBlueprints[kind] = { ...blueprint, learnedAt: Date.now() };
    try {
      localStorage.setItem(LEARNED_KEY, JSON.stringify(learnedBlueprints));
    } catch {
      // ignore
    }
    window.postMessage(
      {
        source: CHANNEL_OUT,
        event: "QUERY_LEARNED",
        kind,
        blueprint: learnedBlueprints[kind]
      },
      window.location.origin
    );
  }

  function clearLearnedBlueprints(kind) {
    if (kind) delete learnedBlueprints[kind];
    else learnedBlueprints = {};
    try {
      localStorage.setItem(LEARNED_KEY, JSON.stringify(learnedBlueprints));
    } catch {
      // ignore
    }
  }

  // --- Post Capture ---
  function recordPostNode(node, ownerHint = "") {
    if (!node || typeof node !== "object") return;
    const pk = String(node.pk || (node.id ? String(node.id).split("_")[0] : ""));
    const code = String(node.code || node.shortcode || "");
    if (!pk || !/^\d{15,25}$/.test(pk) || !code) return;

    const owner = String(node.user?.username || node.owner?.username || ownerHint || "").toLowerCase();
    const thumb =
      node.image_versions2?.candidates?.[0]?.url ||
      node.carousel_media?.[0]?.image_versions2?.candidates?.[0]?.url ||
      node.thumbnail_src ||
      node.display_url ||
      "";

    const normalized = {
      pk,
      code,
      owner,
      taken_at: Number(node.taken_at || node.taken_at_timestamp || 0),
      like_count: Number(
        node.like_count ?? node.edge_liked_by?.count ?? node.edge_media_preview_like?.count ?? 0
      ),
      comment_count: Number(node.comment_count ?? node.edge_media_to_comment?.count ?? 0),
      like_disabled: Boolean(node.like_and_view_counts_disabled),
      media_type: Number(node.media_type || (node.__typename === "GraphSidecar" ? 8 : node.is_video ? 2 : 1)),
      product_type: String(node.product_type || ""),
      is_pinned:
        (Array.isArray(node.timeline_pinned_user_ids) && node.timeline_pinned_user_ids.length > 0) ||
        (Array.isArray(node.pinned_for_users) && node.pinned_for_users.length > 0),
      thumbnail: thumb,
      caption: String(node.caption?.text || node.edge_media_to_caption?.edges?.[0]?.node?.text || "")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 90)
    };

    capturedCodeToPk.set(code, pk);
    if (node.user) recordProfileNode(node.user);
    else if (node.owner) recordProfileNode(node.owner);
    const existing = capturedAllPosts.get(pk);
    if (!existing || normalized.like_count > existing.like_count || (!existing.thumbnail && normalized.thumbnail)) {
      capturedAllPosts.set(pk, normalized);
    }
    if (owner) {
      if (!capturedPostsByOwner.has(owner)) capturedPostsByOwner.set(owner, new Map());
      capturedPostsByOwner.get(owner).set(pk, capturedAllPosts.get(pk));
    }
  }

  function scanPayloadForPosts(obj, ownerHint = "", depth = 0) {
    if (!obj || typeof obj !== "object" || depth > 12) return;
    if (obj.xdt_api__v1__feed__user_timeline_graphql_connection?.edges) {
      for (const edge of obj.xdt_api__v1__feed__user_timeline_graphql_connection.edges) {
        recordPostNode(edge?.node || edge, ownerHint);
      }
      return;
    }
    if (obj.edge_owner_to_timeline_media?.edges) {
      const owner = obj.username || ownerHint;
      for (const edge of obj.edge_owner_to_timeline_media.edges) {
        recordPostNode(edge?.node || edge, owner);
      }
      return;
    }
    if (Array.isArray(obj.items) && obj.items.length && obj.items[0]?.code && obj.items[0]?.pk) {
      for (const item of obj.items) recordPostNode(item, ownerHint);
      return;
    }
    if (Array.isArray(obj)) {
      for (const item of obj) scanPayloadForPosts(item, ownerHint, depth + 1);
      return;
    }
    for (const val of Object.values(obj)) {
      if (val && typeof val === "object") scanPayloadForPosts(val, ownerHint, depth + 1);
    }
  }

  // --- Likers & Comments Auto-Learning ---
  function extractUsersFromNode(container) {
    const out = [];
    if (!container || typeof container !== "object") return out;
    const pushUser = (raw) => {
      if (!raw || typeof raw !== "object") return;
      const username = String(raw.username || "");
      const id = String(raw.pk || raw.id || raw.pk_id || "");
      if (!username) return;
      out.push({ id, username: username.toLowerCase() });
    };

    if (Array.isArray(container.users)) {
      container.users.forEach(pushUser);
    }
    if (Array.isArray(container.edges)) {
      container.edges.forEach((e) => {
        const node = e?.node || e;
        if (node?.username) pushUser(node);
        else if (node?.user?.username) pushUser(node.user);
        else if (node?.owner?.username) pushUser(node.owner);
      });
    }
    if (Array.isArray(container.comments)) {
      container.comments.forEach((c) => {
        if (c?.user?.username) pushUser(c.user);
        if (Array.isArray(c?.preview_child_comments)) {
          c.preview_child_comments.forEach((ch) => ch?.user?.username && pushUser(ch.user));
        }
      });
    }
    return out;
  }

  function findEngagementInResponse(obj, depth = 0) {
    if (!obj || typeof obj !== "object" || depth > 10) return null;

    for (const [k, v] of Object.entries(obj)) {
      if (!v || typeof v !== "object") continue;
      const kl = k.toLowerCase();

      // Likers containers
      if (
        kl.includes("liker") ||
        kl === "edge_liked_by" ||
        (kl.includes("likes") && (Array.isArray(v.users) || Array.isArray(v.edges)))
      ) {
        const users = extractUsersFromNode(v);
        if (users.length || Array.isArray(v.users) || Array.isArray(v.edges)) {
          return { kind: "likers", key: k, users };
        }
      }

      // Comments containers
      if (
        kl.includes("comment") &&
        (Array.isArray(v.comments) || Array.isArray(v.edges))
      ) {
        const users = extractUsersFromNode(v);
        return { kind: "comments", key: k, users };
      }
    }

    if (Array.isArray(obj)) {
      for (const item of obj) {
        const found = findEngagementInResponse(item, depth + 1);
        if (found) return found;
      }
      return null;
    }

    for (const val of Object.values(obj)) {
      if (val && typeof val === "object") {
        const found = findEngagementInResponse(val, depth + 1);
        if (found) return found;
      }
    }
    return null;
  }

  function locateIdSlots(variables, prefix = []) {
    const slots = [];
    if (!variables || typeof variables !== "object") return slots;
    for (const [k, v] of Object.entries(variables)) {
      const path = [...prefix, k];
      const kl = k.toLowerCase();
      if (typeof v === "string") {
        if (/^\d{15,25}_\d{5,20}$/.test(v)) {
          slots.push({ path, type: "full_id", sample: v });
        } else if (/^\d{15,25}$/.test(v)) {
          slots.push({ path, type: "pk", sample: v });
        } else if (
          (kl.includes("shortcode") || kl === "code" || kl === "media_code" || capturedCodeToPk.has(v)) &&
          /^[A-Za-z0-9_-]{5,60}$/.test(v)
        ) {
          slots.push({ path, type: "code", sample: v });
        } else if (kl === "after" || kl === "max_id" || kl === "min_id" || kl.includes("cursor")) {
          slots.push({ path, type: "cursor", sample: v });
        }
      } else if (v === null && (kl === "after" || kl === "max_id" || kl === "min_id" || kl.includes("cursor"))) {
        slots.push({ path, type: "cursor", sample: null });
      } else if (v && typeof v === "object" && !Array.isArray(v)) {
        slots.push(...locateIdSlots(v, path));
      }
    }
    return slots;
  }

  function parseRequestMeta(method, urlStr, bodyStr) {
    const cleanPath = String(urlStr || "").replace(/^https?:\/\/[^/?#]+/i, "");
    const meta = {
      method: String(method || "GET").toUpperCase(),
      url: cleanPath.split("?")[0],
      fullPath: cleanPath,
      ownerHint: "",
      isGraphql: false,
      friendlyName: "",
      docId: "",
      variables: null
    };

    try {
      if (bodyStr && typeof bodyStr === "string" && (meta.url.includes("/graphql") || meta.url.includes("/api/graphql"))) {
        const params = new URLSearchParams(bodyStr);
        const friendlyName = params.get("fb_api_req_friendly_name") || "";
        const docId = params.get("doc_id") || "";
        const varsRaw = params.get("variables") || "";
        if (docId && /^\d+$/.test(docId)) {
          meta.isGraphql = true;
          meta.friendlyName = friendlyName;
          meta.docId = docId;
      if (varsRaw) {
        try {
          meta.variables = JSON.parse(varsRaw);
          if (typeof meta.variables?.username === "string") {
            meta.ownerHint = meta.variables.username.toLowerCase();
          } else if (typeof meta.variables?.data?.username === "string") {
            meta.ownerHint = meta.variables.data.username.toLowerCase();
          }
        } catch {
          // ignore
        }
      }
      if (!meta.ownerHint) {
        const pm = /^\/([A-Za-z0-9._]{1,30})(?:\/(?:reels|tagged)?)?\/?$/.exec(window.location.pathname || "");
        if (pm && !RESERVED_PATHS.has(pm[1].toLowerCase())) {
          meta.ownerHint = pm[1].toLowerCase();
        }
      }
        }
      }
    } catch {
      // ignore
    }
    return meta;
  }

  function cacheCapturedUsers(store, key, users) {
    if (!key || !users?.length) return;
    if (!store.has(key)) store.set(key, new Map());
    const map = store.get(key);
    for (const u of users) {
      map.set(u.id || "@" + u.username, u);
    }
  }

  function locateProfilePostSlots(variables, prefix = []) {
    const slots = [];
    if (!variables || typeof variables !== "object") return slots;
    for (const [k, v] of Object.entries(variables)) {
      const path = [...prefix, k];
      const kl = k.toLowerCase();
      if (kl === "username" && typeof v === "string") {
        slots.push({ path, type: "username", sample: v });
      } else if ((kl === "after" || kl === "max_id") && (typeof v === "string" || v === null)) {
        slots.push({ path, type: "cursor", sample: v });
      } else if (v && typeof v === "object" && !Array.isArray(v)) {
        slots.push(...locateProfilePostSlots(v, path));
      }
    }
    return slots;
  }

  function inspectResponse(meta, text) {
    try {
      if (!text || text.length < 20) return;
      const cleaned = text.replace(/^for \(;;\);/, "");
      const chunks = [];
      for (const line of cleaned.split("\n")) {
        const t = line.trim();
        if (!t.startsWith("{")) continue;
        try {
          chunks.push(JSON.parse(t));
        } catch {
          // ignore
        }
      }
      if (!chunks.length) return;

      for (const parsed of chunks) {
        // 0. Capture profile metadata (target user ID, privacy, follower count)
        if (
          text.includes("follower_count") ||
          text.includes("edge_followed_by") ||
          text.includes("is_private") ||
          meta.url.includes("web_profile_info")
        ) {
          scanPayloadForProfiles(parsed);
        }

        // 1. Capture profile posts + learn live profilePosts GraphQL blueprint!
        if (
          text.includes("xdt_api__v1__feed__user_timeline_graphql_connection") ||
          text.includes("edge_owner_to_timeline_media") ||
          meta.url.includes("/api/v1/feed/user/")
        ) {
          scanPayloadForPosts(parsed, meta.ownerHint);

          if (
            meta.isGraphql &&
            meta.docId &&
            meta.variables &&
            text.includes("xdt_api__v1__feed__user_timeline_graphql_connection")
          ) {
            const slots = locateProfilePostSlots(meta.variables);
            const hasUsername = slots.some((s) => s.type === "username");
            if (hasUsername) {
              const hasActiveCursor = slots.some((s) => s.type === "cursor" && Boolean(s.sample));
              const bpKind = hasActiveCursor ? "profilePostsPage" : "profilePosts";
              saveLearnedBlueprint(bpKind, {
                transport: "graphql",
                url: meta.url,
                friendlyName: meta.friendlyName,
                docId: meta.docId,
                variablesTemplate: meta.variables,
                slots
              });
              // Also populate primary profilePosts if we haven't seen page-1 yet
              if (hasActiveCursor && !learnedBlueprints.profilePosts) {
                saveLearnedBlueprint("profilePosts", {
                  transport: "graphql",
                  url: meta.url,
                  friendlyName: meta.friendlyName,
                  docId: meta.docId,
                  variablesTemplate: meta.variables,
                  slots
                });
              }
            }
          }
        }

        // 2. Capture likers / comments queries & live blueprints
        const eng = findEngagementInResponse(parsed);
        if (!eng) {
          // Also check REST /likers/ or /comments/ responses directly
          if (/\/likers\/?$/i.test(meta.url) && Array.isArray(parsed.users)) {
            const users = extractUsersFromNode(parsed);
            const idMatch = /(\d{15,25}(?:_\d+)?)/.exec(meta.fullPath);
            if (idMatch) {
              const pk = idMatch[1].split("_")[0];
              cacheCapturedUsers(capturedLikersByKey, pk, users);
              saveLearnedBlueprint("likers", {
                transport: "rest",
                urlTemplate: meta.fullPath.replace(idMatch[1], idMatch[1].includes("_") ? "{full_id}" : "{pk}")
              });
            }
          }
          continue;
        }

        if (meta.isGraphql && meta.docId && meta.variables) {
          const slots = locateIdSlots(meta.variables);
          const idSlot = slots.find((s) => s.type === "pk" || s.type === "full_id" || s.type === "code");
          if (idSlot) {
            saveLearnedBlueprint(eng.kind, {
              transport: "graphql",
              url: meta.url,
              friendlyName: meta.friendlyName,
              docId: meta.docId,
              variablesTemplate: meta.variables,
              slots
            });

            const sampleKey =
              idSlot.type === "full_id"
                ? idSlot.sample.split("_")[0]
                : idSlot.type === "code"
                ? capturedCodeToPk.get(idSlot.sample) || idSlot.sample
                : idSlot.sample;

            const store = eng.kind === "likers" ? capturedLikersByKey : capturedCommentsByKey;
            cacheCapturedUsers(store, sampleKey, eng.users);
            if (idSlot.type === "code") cacheCapturedUsers(store, idSlot.sample, eng.users);
          }
        }
      }
    } catch {
      // ignore
    }
  }

  function shouldInspectUrl(urlStr) {
    if (!urlStr) return false;
    return (
      urlStr.includes("/graphql") ||
      urlStr.includes("/api/graphql") ||
      urlStr.includes("/api/v1/feed/") ||
      urlStr.includes("/api/v1/media/") ||
      urlStr.includes("likers") ||
      urlStr.includes("comments") ||
      urlStr.includes("web_profile_info")
    );
  }

  // Passive fetch hook
  const nativeFetch = window.fetch;
  if (typeof nativeFetch === "function") {
    window.fetch = function (...args) {
      let urlStr = "";
      let method = "GET";
      let bodyStr = "";
      try {
        const input = args[0];
        const init = args[1];
        urlStr = typeof input === "string" ? input : input?.url || "";
        method = init?.method || input?.method || "GET";
        if (typeof init?.body === "string") bodyStr = init.body;
      } catch {
        // ignore
      }
      const promise = nativeFetch.apply(this, args);
      if (shouldInspectUrl(urlStr)) {
        const meta = parseRequestMeta(method, urlStr, bodyStr);
        promise
          .then((res) => {
            try {
              res
                .clone()
                .text()
                .then((txt) => inspectResponse(meta, txt))
                .catch(() => {});
            } catch {
              // ignore
            }
          })
          .catch(() => {});
      }
      return promise;
    };
  }

  // Passive XHR hook
  const nativeOpen = XMLHttpRequest.prototype.open;
  const nativeSend = XMLHttpRequest.prototype.send;
  XMLHttpRequest.prototype.open = function (method, url, ...rest) {
    this.__iggMethod = method;
    this.__iggUrl = typeof url === "string" ? url : "";
    return nativeOpen.call(this, method, url, ...rest);
  };
  XMLHttpRequest.prototype.send = function (body) {
    const urlStr = this.__iggUrl || "";
    if (shouldInspectUrl(urlStr)) {
      const meta = parseRequestMeta(this.__iggMethod, urlStr, typeof body === "string" ? body : "");
      this.addEventListener("load", () => {
        try {
          if (typeof this.responseText === "string") inspectResponse(meta, this.responseText);
        } catch {
          // ignore
        }
      });
    }
    return nativeSend.call(this, body);
  };

  function scanDocumentEmbeddedScripts(ownerHint = "") {
    try {
      for (const s of document.querySelectorAll('script[type="application/json"]')) {
        const txt = s.textContent || "";
        const hasPosts =
          txt.includes("xdt_api__v1__feed__user_timeline_graphql_connection") ||
          txt.includes("edge_owner_to_timeline_media");
        const hasProfile =
          txt.includes("follower_count") || txt.includes("edge_followed_by");
        if (!hasPosts && !hasProfile) continue;
        try {
          const parsed = JSON.parse(txt);
          if (hasPosts) scanPayloadForPosts(parsed, ownerHint);
          if (hasProfile) scanPayloadForProfiles(parsed);
        } catch {
          // ignore
        }
      }
    } catch {
      // ignore
    }
  }

  function getPageProfileInfo() {
    const m = /^\/([A-Za-z0-9._]{1,30})(?:\/(?:reels|tagged)?)?\/?$/.exec(window.location.pathname || "");
    if (!m) return { pageUsername: "", profile: null };
    const candidate = m[1];
    if (RESERVED_PATHS.has(candidate.toLowerCase())) return { pageUsername: "", profile: null };
    scanDocumentEmbeddedScripts(candidate.toLowerCase());
    return {
      pageUsername: candidate,
      profile: capturedProfiles.get(candidate.toLowerCase()) || null
    };
  }

  // Notify isolated UI on SPA route changes so active profile banner stays in sync
  let lastPath = window.location.pathname;
  function notifyIfNavigated() {
    if (window.location.pathname === lastPath) return;
    lastPath = window.location.pathname;
    setTimeout(() => {
      window.postMessage(
        { source: CHANNEL_OUT, event: "PAGE_NAVIGATED", ...getPageProfileInfo() },
        window.location.origin
      );
    }, 350);
  }
  const origPushState = history.pushState;
  const origReplaceState = history.replaceState;
  history.pushState = function (...args) {
    const r = origPushState.apply(this, args);
    notifyIfNavigated();
    return r;
  };
  history.replaceState = function (...args) {
    const r = origReplaceState.apply(this, args);
    notifyIfNavigated();
    return r;
  };
  window.addEventListener("popstate", notifyIfNavigated);

  // --- Instagram Context Helpers ---
  function pageModule(name) {
    try {
      return typeof window.require === "function" ? window.require(name) || null : null;
    } catch {
      return null;
    }
  }

  function getAsbdId() {
    const id = String(pageModule("BDHeaderConfig")?.ASBD_ID || "");
    return /^\d+$/.test(id) ? id : IG_ASBD_ID;
  }

  function getWwwClaim() {
    try {
      return sessionStorage.getItem(WWW_CLAIM_KEY) || cachedWwwClaim;
    } catch {
      return cachedWwwClaim;
    }
  }

  function rememberWwwClaim(response) {
    const claim = response?.headers?.get?.("x-ig-set-www-claim");
    if (!claim) return;
    cachedWwwClaim = claim;
    try {
      sessionStorage.setItem(WWW_CLAIM_KEY, claim);
    } catch {
      // ignore
    }
  }

  function getWebSessionId() {
    try {
      const id = pageModule("WebSession")?.getId?.();
      if (typeof id === "string" && id) return id;
    } catch {
      // ignore
    }
    if (!fallbackSessionId) {
      const group = () => Math.random().toString(36).slice(2, 8).padEnd(6, "0");
      fallbackSessionId = [group(), group(), group()].join(":");
    }
    return fallbackSessionId;
  }

  function extractUsernameFromScripts(viewerId) {
    const idStr = String(viewerId || "");
    for (const script of document.querySelectorAll('script[type="application/json"]')) {
      const text = script.textContent || "";
      const at = text.indexOf('"PolarisViewer"');
      if (at === -1) continue;
      const chunk = text.slice(at, at + 8000);
      const m1 = /"id"\s*:\s*"(\d+)"[^]{0,1500}?"username"\s*:\s*"([A-Za-z0-9._]{1,30})"/.exec(chunk);
      if (m1 && (!idStr || m1[1] === idStr)) return m1[2];
      const m2 = /"username"\s*:\s*"([A-Za-z0-9._]{1,30})"[^]{0,1500}?"id"\s*:\s*"(\d+)"/.exec(chunk);
      if (m2 && (!idStr || m2[2] === idStr)) return m2[1];
      const m3 = /"username"\s*:\s*"([A-Za-z0-9._]{1,30})"/.exec(chunk);
      if (m3) return m3[1];
    }
    return null;
  }

  function extractUsernameFromNavDom() {
    try {
      const reserved = new Set([
        "explore", "reels", "direct", "accounts", "stories", "create",
        "notifications", "p", "reel", "tv", "about", "developer", "legal"
      ]);
      for (const a of document.querySelectorAll('a[href^="/"]')) {
        const href = a.getAttribute("href") || "";
        const m = /^\/([A-Za-z0-9._]{1,30})\/?$/.exec(href);
        if (!m || reserved.has(m[1].toLowerCase())) continue;
        const img = a.querySelector("img");
        if (img && img.alt && img.alt.toLowerCase().includes(m[1].toLowerCase())) return m[1];
      }
    } catch {
      // ignore
    }
    return null;
  }

  function getViewerUsername(viewerId) {
    try {
      const pv = pageModule("PolarisViewer");
      if (pv?.data?.username) return String(pv.data.username);
      if (pv?.username) return String(pv.username);
      const cu = pageModule("PolarisCurrentUser");
      if (cu?.username) return String(cu.username);
    } catch {
      // ignore
    }
    return extractUsernameFromScripts(viewerId) || extractUsernameFromNavDom() || null;
  }

  function webTokensFromHtml(html) {
    const fbDtsg =
      /"DTSGInitialData",\[\],\{"token":"([^"]+)"/.exec(html)?.[1] ||
      /"dtsg":\{"token":"([^"]+)"/.exec(html)?.[1];
    const lsd = /"LSD",\[\],\{"token":"([^"]+)"/.exec(html)?.[1];
    if (!fbDtsg || !lsd) return null;
    return {
      fbDtsg,
      lsd,
      revision: /"client_revision":(\d+)/.exec(html)?.[1] || ""
    };
  }

  async function getWebTokens() {
    if (cachedWebTokens) return cachedWebTokens;
    try {
      if (typeof window.require === "function") {
        const fbDtsg = window.require("DTSGInitialData")?.token;
        const lsd = window.require("LSD")?.token;
        if (fbDtsg && lsd) {
          cachedWebTokens = {
            fbDtsg,
            lsd,
            revision: String(window.require("SiteData")?.client_revision || "")
          };
          return cachedWebTokens;
        }
      }
    } catch {
      // ignore
    }
    cachedWebTokens = webTokensFromHtml(document.documentElement?.innerHTML || "");
    if (!cachedWebTokens) {
      try {
        const res = await nativeFetch("/", { credentials: "include" });
        cachedWebTokens = webTokensFromHtml(await res.text());
      } catch {
        // ignore
      }
    }
    return cachedWebTokens;
  }

  function getRelayDocIds() {
    const names = [
      "PolarisProfilePostsQuery_instagramRelayOperation",
      "PolarisProfilePostsTabContentQuery_connection_instagramRelayOperation",
      "PolarisProfilePostsDirectQuery_instagramRelayOperation"
    ];
    const out = {};
    for (const name of names) {
      const mod = pageModule(name);
      if (typeof mod === "string" && /^\d+$/.test(mod)) out[name] = mod;
      else if (mod && typeof mod.default === "string" && /^\d+$/.test(mod.default)) out[name] = mod.default;
    }
    return out;
  }

  function scrapeProfileDomPosts(username) {
    const results = [];
    const seen = new Set();
    try {
      const pathMatch = /^\/([A-Za-z0-9._]{1,30})(?:\/|$)/.exec(window.location.pathname || "");
      const onOwnProfile =
        username && pathMatch && pathMatch[1].toLowerCase() === String(username).toLowerCase();
      if (!onOwnProfile) return [];

      const anchors = document.querySelectorAll(
        'main a[href*="/p/"], main a[href*="/reel/"], article a[href*="/p/"], article a[href*="/reel/"]'
      );
      for (const a of anchors) {
        const href = a.getAttribute("href") || "";
        const m = /\/(p|reel)\/([A-Za-z0-9_-]{5,60})(?:\/|$)/.exec(href);
        if (!m || seen.has(m[2])) continue;
        seen.add(m[2]);
        const img = a.querySelector("img");
        results.push({
          code: m[2],
          product_type: m[1] === "reel" ? "clips" : "",
          thumbnail: img?.src || "",
          caption: (img?.alt || "").slice(0, 90)
        });
      }
    } catch {
      // ignore
    }
    return results;
  }

  function getCapturedPosts(username) {
    const lower = String(username || "").toLowerCase();
    scanDocumentEmbeddedScripts(lower);
    if (lower && capturedPostsByOwner.has(lower)) {
      return [...capturedPostsByOwner.get(lower).values()];
    }
    return [];
  }

  function reply(id, payload) {
    window.postMessage({ source: CHANNEL_OUT, id, ...payload }, window.location.origin);
  }

  window.addEventListener("message", async (event) => {
    if (event.source !== window || event.origin !== window.location.origin) return;
    const msg = event.data;
    if (!msg || msg.source !== CHANNEL_IN || !msg.id) return;

    const { id, action, data } = msg;

    if (action === "GET_CONTEXT") {
      reply(id, {
        ok: true,
        result: {
          asbdId: getAsbdId(),
          wwwClaim: getWwwClaim(),
          webSessionId: getWebSessionId(),
          viewerUsername: getViewerUsername(data?.viewerId),
          relayDocIds: getRelayDocIds(),
          learnedBlueprints
        }
      });
      return;
    }

    if (action === "GET_CAPTURED_POSTS") {
      reply(id, { ok: true, result: getCapturedPosts(data?.username) });
      return;
    }

    if (action === "GET_CAPTURED_PROFILE") {
      const key = String(data?.username || "").toLowerCase();
      scanDocumentEmbeddedScripts(key);
      reply(id, { ok: true, result: key ? capturedProfiles.get(key) || null : null });
      return;
    }

    if (action === "GET_PAGE_PROFILE") {
      reply(id, { ok: true, result: getPageProfileInfo() });
      return;
    }

    if (action === "GET_CAPTURED_ENGAGERS") {
      const store = data?.kind === "comments" ? capturedCommentsByKey : capturedLikersByKey;
      const byPk = data?.pk && store.has(data.pk) ? [...store.get(data.pk).values()] : [];
      const byCode = data?.code && store.has(data.code) ? [...store.get(data.code).values()] : [];
      reply(id, { ok: true, result: byPk.length ? byPk : byCode });
      return;
    }

    if (action === "GET_LEARNED_BLUEPRINTS") {
      reply(id, { ok: true, result: learnedBlueprints });
      return;
    }

    if (action === "CLEAR_LEARNED_BLUEPRINTS") {
      clearLearnedBlueprints(data?.kind);
      reply(id, { ok: true });
      return;
    }

    if (action === "GET_WEB_TOKENS") {
      const tokens = await getWebTokens();
      reply(id, { ok: true, result: tokens });
      return;
    }

    if (action === "SCRAPE_DOM_POSTS") {
      reply(id, { ok: true, result: scrapeProfileDomPosts(data?.username) });
      return;
    }

    if (action === "ABORT") {
      const targetId = data?.requestId;
      if (targetId && controllers.has(targetId)) {
        try {
          controllers.get(targetId).abort();
        } catch {
          // ignore
        }
        controllers.delete(targetId);
      }
      reply(id, { ok: true });
      return;
    }

    if (action === "FETCH") {
      const url = String(data?.url || "");
      if (!url.startsWith("/") || url.startsWith("//")) {
        reply(id, { ok: false, error: "Invalid relative URL" });
        return;
      }

      const controller = new AbortController();
      controllers.set(id, controller);

      try {
        const headers = { ...(data.headers || {}) };
        if (data.attachIgContext) {
          headers["x-asbd-id"] = getAsbdId();
          headers["x-ig-www-claim"] = getWwwClaim();
          headers["x-web-session-id"] = getWebSessionId();
        }

        const response = await nativeFetch(url, {
          method: data.method || "GET",
          credentials: "include",
          headers,
          body: data.body ?? undefined,
          signal: controller.signal
        });
        rememberWwwClaim(response);
        const text = await response.text();
        reply(id, {
          ok: true,
          result: {
            ok: response.ok,
            status: response.status,
            url: response.url,
            retryAfter: response.headers?.get?.("retry-after") || "",
            text
          }
        });
      } catch (err) {
        reply(id, {
          ok: false,
          aborted: err?.name === "AbortError",
          error: err?.message || "Network error"
        });
      } finally {
        controllers.delete(id);
      }
    }
  });
})();
