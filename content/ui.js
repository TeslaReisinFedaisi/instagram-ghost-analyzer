(() => {
  "use strict";

  const IGG = (window.__IGGhost = window.__IGGhost || {});
  const E = IGG.engine;
  const { state, t } = E;

  if (window.__IGG_UI_MOUNTED__) return;
  window.__IGG_UI_MOUNTED__ = true;

  const HOST_ID = "ig-ghost-extension-host";

  const SVG = {
    ghost:
      '<svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor" aria-hidden="true"><path d="M12 2a8 8 0 0 0-8 8v10.5l2.6-2 2.7 2 2.7-2 2.7 2 2.7-2 2.6 2V10a8 8 0 0 0-8-8zm-2.5 9a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3zm5 0a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3z"/></svg>',
    ghostLg:
      '<svg viewBox="0 0 24 24" width="34" height="34" fill="currentColor" aria-hidden="true"><path d="M12 2a8 8 0 0 0-8 8v10.5l2.6-2 2.7 2 2.7-2 2.7 2 2.7-2 2.6 2V10a8 8 0 0 0-8-8zm-2.5 9a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3zm5 0a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3z"/></svg>',
    alert:
      '<svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>',
    layout:
      '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="15" y1="3" x2="15" y2="21"/></svg>',
    sun:
      '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>',
    moon:
      '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>',
    gear:
      '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>',
    min:
      '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><line x1="5" y1="12" x2="19" y2="12"/></svg>',
    close:
      '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><line x1="6" y1="6" x2="18" y2="18"/><line x1="18" y1="6" x2="6" y2="18"/></svg>',
    search:
      '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>',
    open:
      '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>',
    check:
      '<svg viewBox="0 0 16 16" width="12" height="12" fill="currentColor"><path d="M13.5 4.2L6.2 11.5 2.8 8.1l1.1-1.1 2.3 2.3 6.2-6.2z"/></svg>',
    verified:
      '<svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor"><path d="M12 2l2.4 2.2 3.2-.4.8 3.1 2.9 1.6-1.1 3.1 1.1 3.1-2.9 1.6-.8 3.1-3.2-.4L12 22l-2.4-2.2-3.2.4-.8-3.1-2.9-1.6L3.8 12l-1.1-3.1 2.9-1.6.8-3.1 3.2.4L12 2zm-1.2 13.4l5.4-5.4-1.3-1.3-4.1 4.1-1.9-1.9-1.3 1.3 3.2 3.2z"/></svg>',
    download:
      '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>'
  };

  let shadowRoot = null;
  let appRoot = null;
  let countdownTimer = null;
  let cooldownTimer = null;
  let toastTimer = null;
  let exportMenuOpen = false;

  function esc(val) {
    return String(val ?? "").replace(/[&<>"']/g, (ch) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    }[ch]));
  }

  function avatarBg(username) {
    const palette = [
      "linear-gradient(135deg,#9333ea,#ec4899)",
      "linear-gradient(135deg,#f59e0b,#ef4444)",
      "linear-gradient(135deg,#06b6d4,#3b82f6)",
      "linear-gradient(135deg,#10b981,#14b8a6)",
      "linear-gradient(135deg,#f97316,#db2777)",
      "linear-gradient(135deg,#6366f1,#a855f7)"
    ];
    let hash = 0;
    const s = String(username || "g");
    for (let i = 0; i < s.length; i += 1) hash = (hash * 31 + s.charCodeAt(i)) >>> 0;
    return palette[hash % palette.length];
  }

  function mountHost() {
    document.getElementById(HOST_ID)?.remove();
    const host = document.createElement("div");
    host.id = HOST_ID;
    shadowRoot = host.attachShadow({ mode: "open" });

    const style = document.createElement("style");
    style.textContent = IGG.CSS;
    shadowRoot.appendChild(style);

    appRoot = document.createElement("div");
    appRoot.className = "igg-root";
    appRoot.dataset.theme = state.theme;
    shadowRoot.appendChild(appRoot);

    document.body.appendChild(host);
  }

  function safetyBadgeInfo() {
    if (
      (state.mode === "results" && !state.analyzedIsOwn) ||
      (state.mode !== "results" && !E.isOwnTarget() && state.targetProfile)
    ) {
      const targetName =
        state.mode === "results" ? state.analyzedTargetUsername : state.targetProfile?.username || "";
      return {
        cls: "is-readonly",
        label: targetName ? `@${targetName} · ${t("safetyReadOnly")}` : t("safetyReadOnly")
      };
    }
    if (state.hybridMode || state.hybridFollowers?.length) return { cls: "is-hybrid", label: t("safetyHybrid") };
    if (state.removeBlocked || state.checkpoint?.retryAfter > Date.now()) {
      return { cls: "is-blocked", label: t("safetyBlocked") };
    }
    if (state.error) return { cls: "is-blocked", label: t("safetyError") };
    if (state.waitUntil > Date.now() && (state.waitReason === "cooldownIn" || state.waitReason === "scanPause")) {
      return { cls: "is-wait", label: t("safetyWait") };
    }
    return { cls: "", label: t("safetySafe") };
  }

  function pillText() {
    if (state.mode === "scanning") {
      return t("pillScanning", {
        current: E.formatCount(state.progress.current),
        total: state.progress.total ? E.formatCount(state.progress.total) : "?"
      });
    }
    if (state.mode === "removing") {
      return t("pillRemoving", { current: state.progress.current, total: state.progress.total });
    }
    if (state.mode === "results" && state.users.length) {
      return t("pillResults", { count: E.formatCount(E.getStats().ghostCount) });
    }
    return t("pillIdle");
  }

  function render() {
    if (!appRoot) return;
    appRoot.dataset.theme = state.theme;

    if (!state.open) {
      appRoot.innerHTML = "";
      stopCountdown();
      return;
    }

    if (state.minimized) {
      const dotCls =
        state.mode === "scanning" || state.mode === "removing" ? "is-active" : state.error ? "is-error" : "";
      appRoot.innerHTML = `
        <button type="button" class="igg-pill" data-action="expand" aria-label="${esc(t("expand"))}">
          <span class="igg-pill-dot ${dotCls}"></span>
          <span data-pill-label>${esc(pillText())}</span>
        </button>
      `;
      appRoot.querySelector("[data-action='expand']")?.addEventListener("click", () => {
        state.minimized = false;
        render();
      });
      return;
    }

    const prevList = appRoot.querySelector("[data-list]") || appRoot.querySelector("[data-post-scroll]");
    const prevScroll = prevList ? prevList.scrollTop : 0;

    const badge = safetyBadgeInfo();
    const isWide = state.layout === "wide";

    appRoot.innerHTML = `
      ${isWide ? '<div class="igg-backdrop" data-action="minimize-backdrop"></div>' : ""}
      <section class="igg-panel ${isWide ? "is-wide" : "is-drawer"}" role="dialog" aria-label="${esc(t("brandName"))}">
        <header class="igg-header">
          <div class="igg-brand">
            <div class="igg-logo">${SVG.ghost}</div>
            <div class="igg-brand-text">
              <div class="igg-brand-row">
                <strong>${esc(t("brandName"))}</strong>
                <span class="igg-safety-pill ${badge.cls}" data-safety-badge>
                  <span class="igg-safety-dot"></span>
                  <span>${esc(badge.label)}</span>
                </span>
              </div>
              <span class="igg-brand-sub">
                <span>${esc(t("subtitle"))}</span>
                <span class="igg-signature">bivol</span>
              </span>
            </div>
          </div>
          <div class="igg-header-actions">
            <button type="button" class="igg-icon-btn" data-action="toggle-layout" title="${esc(t("dockMode"))}">${SVG.layout}</button>
            <button type="button" class="igg-icon-btn" data-action="toggle-theme" title="${esc(t("themeSwitch"))}">${state.theme === "dark" ? SVG.sun : SVG.moon}</button>
            <button type="button" class="igg-icon-btn" data-action="toggle-lang" title="${esc(t("langSwitch"))}">${esc(t("langCode"))}</button>
            <button type="button" class="igg-icon-btn" data-action="settings" title="${esc(t("settings"))}">${SVG.gear}</button>
            <button type="button" class="igg-icon-btn" data-action="minimize" title="${esc(t("minimize"))}">${SVG.min}</button>
            <button type="button" class="igg-icon-btn" data-action="close" title="${esc(t("close"))}">${SVG.close}</button>
          </div>
        </header>
        <div class="igg-body" data-body>
          ${renderBodyHTML()}
        </div>
      </section>
    `;

    bindHeader();
    bindBody();

    const nextList = appRoot.querySelector("[data-list]") || appRoot.querySelector("[data-post-scroll]");
    if (nextList && prevScroll) nextList.scrollTop = prevScroll;

    if (state.mode === "scanning" || state.mode === "removing") startCountdown();
    else stopCountdown();
  }

  function renderBodyHTML() {
    if (state.mode === "calibrating") return renderCalibrateHTML();
    if (state.mode === "scanning") return renderScanHTML();
    if (state.mode === "results") return renderResultsHTML();
    if (state.mode === "removing" || state.mode === "removeDone") return renderRemoveHTML();
    return renderSetupHTML();
  }

  function renderCalibrationStatusHTML() {
    const likesReady = Boolean(state.learnedStatus?.likers);
    const commentsReady = Boolean(state.learnedStatus?.comments);
    return `
      <div class="igg-cal-strip">
        <span class="igg-cal-badge ${likesReady ? "is-ready" : "is-needed"}">
          ${likesReady ? "✓" : "○"} ${esc(t("calibrateStatusLikes"))}: ${esc(likesReady ? t("calibrateReady") : t("calibrateNeeded"))}
        </span>
        <span class="igg-cal-badge ${commentsReady ? "is-ready" : ""}">
          ${commentsReady ? "✓" : "○"} ${esc(t("calibrateStatusComments"))}: ${esc(commentsReady ? t("calibrateReady") : t("calibrateOptional"))}
        </span>
      </div>
    `;
  }

  function renderCalibrateHTML() {
    const firstPost = state.checkpoint?.selectedPosts?.[0] || state.posts?.[0];
    const postHref = firstPost?.code
      ? `/${firstPost.product_type === "clips" ? "reel" : "p"}/${encodeURIComponent(firstPost.code)}/`
      : "";
    return `
      <div class="igg-hero igg-scroll">
        <div class="igg-hero-icon">${SVG.ghostLg}</div>
        <h2>${esc(t("calibrateTitle"))}</h2>
        <p>${esc(t("calibrateBody"))}</p>
        <div class="igg-notice is-info" style="margin:4px 0;text-align:left;width:100%;max-width:390px;gap:8px;">
          <p><strong style="color:var(--text);">1.</strong> ${esc(t("calibrateStep1"))}</p>
          <p><strong style="color:var(--text);">2.</strong> ${esc(t("calibrateStep2"))}</p>
        </div>
        ${renderCalibrationStatusHTML()}
        <div class="igg-safety-pill is-wait" style="padding:6px 14px;font-size:12px;">
          <span class="igg-safety-dot"></span>
          <span>${esc(t("calibrateWaiting"))}</span>
        </div>
        <div class="igg-hero-actions">
          ${
            postHref
              ? `<a class="igg-btn igg-btn-primary" href="${esc(postHref)}" target="_blank" rel="noopener noreferrer">${esc(t("calibrateOpenFirstPost"))}</a>`
              : ""
          }
          <button type="button" class="igg-btn igg-btn-ghost" data-action="cancel-calibrate">
            ${esc(t("calibrateCancel"))}
          </button>
        </div>
      </div>
    `;
  }

  function renderTargetBarHTML() {
    const isExt = state.targetMode === "external";
    const pageU = state.pageProfileUsername || "";
    const viewerU = state.viewerUsername || "";
    const currentTargetU = state.targetProfile?.username || "";
    const showPageBanner =
      Boolean(pageU) &&
      pageU.toLowerCase() !== viewerU.toLowerCase() &&
      pageU.toLowerCase() !== currentTargetU.toLowerCase();

    let targetCardHTML = "";
    if (isExt && state.targetProfile) {
      const p = state.targetProfile;
      const locked = p.is_private === true && p.followed_by_viewer !== true;
      const badgeCls = locked ? "is-red" : p.is_private ? "" : "is-green";
      const badgeLabel = locked
        ? t("targetBadgePrivateLocked")
        : p.is_private
        ? t("targetBadgePrivateAccessible")
        : t("targetBadgePublic");
      const initial = (p.username || "?")[0].toUpperCase();
      targetCardHTML = `
        <div class="igg-target-card">
          <div class="igg-target-card-left">
            <div class="igg-avatar-wrap" style="width:34px;height:34px;font-size:13px;background:${avatarBg(p.username)}">
              <span>${esc(initial)}</span>
              ${
                p.profile_pic_url
                  ? `<img class="igg-avatar-img" src="${esc(p.profile_pic_url)}" alt="" onerror="this.remove()">`
                  : ""
              }
            </div>
            <div class="igg-target-card-meta">
              <strong>@${esc(p.username)}</strong>
              <span>${p.follower_count != null ? esc(t("targetFollowersCount", { count: E.formatCount(p.follower_count) })) : esc(p.full_name || "")}</span>
            </div>
          </div>
          <span class="igg-tag ${badgeCls}">${esc(badgeLabel)}</span>
        </div>
      `;
    }

    return `
      <div class="igg-target-bar">
        <div class="igg-mode-switch" role="tablist">
          <button type="button" class="igg-mode-btn ${!isExt ? "is-active" : ""}" data-target-mode="own">${esc(t("modeOwn"))}</button>
          <button type="button" class="igg-mode-btn ${isExt ? "is-active" : ""}" data-target-mode="external">${esc(t("modeExternal"))}</button>
        </div>

        ${
          showPageBanner
            ? `<div class="igg-detected-banner">
                 <strong>${esc(t("targetDetectedBanner", { username: pageU }))}</strong>
                 <button type="button" class="igg-btn igg-btn-primary igg-btn-xs" data-action="use-page-profile" ${state.targetLoading ? "disabled" : ""}>
                   ${esc(t("targetUseCurrentBtn"))}
                 </button>
               </div>`
            : ""
        }

        ${
          isExt
            ? `<div class="igg-target-input-row">
                 <input type="text" class="igg-target-input" data-target-input placeholder="${esc(t("targetInputPlaceholder"))}" value="${esc(state.targetInput)}" autocomplete="off" spellcheck="false">
                 <button type="button" class="igg-btn igg-btn-primary igg-btn-sm" data-action="load-target" ${state.targetLoading || state.postsLoading ? "disabled" : ""}>
                   ${esc(state.targetLoading ? t("targetLoading") : t("targetLoadBtn"))}
                 </button>
               </div>
               ${targetCardHTML}`
            : ""
        }
      </div>
    `;
  }

  // --- Setup & Post Picker View ---
  function renderSetupHTML() {
    const cp = state.checkpoint;
    const coolingDown = cp?.retryAfter > Date.now();
    const disabledAttr = coolingDown ? " disabled" : "";
    const autoLine =
      coolingDown && cp.autoResume ? `<p>${esc(t("autoResume", { time: E.clockTime(cp.retryAfter) }))}</p>` : "";
    const isOwn = E.isOwnTarget();

    if (state.error && !state.posts.length) {
      return `
        ${renderTargetBarHTML()}
        <div class="igg-hero igg-scroll">
          <div class="igg-hero-icon is-error">${SVG.alert}</div>
          <h2>${esc(t("scanFailed"))}</h2>
          <p>${esc(state.error)}</p>
          ${autoLine}
          ${state.errorDetail ? `<div class="igg-detail-code">${esc(t("detailLabel"))}: ${esc(state.errorDetail)}</div>` : ""}
          <div class="igg-hero-actions">
            ${
              cp
                ? `<button type="button" class="igg-btn igg-btn-primary igg-btn-lg" data-action="resume-scan"${disabledAttr}>
                     ${esc(coolingDown ? t("resumeScanAt", { time: E.clockTime(cp.retryAfter) }) : t("resumeScan"))}
                   </button>
                   <button type="button" class="igg-btn" data-action="restart-scan"${disabledAttr}>${esc(t("startOver"))}</button>`
                : isOwn
                ? `<button type="button" class="igg-btn igg-btn-primary igg-btn-lg" data-action="load-posts">${esc(t("retry"))}</button>
                   <button type="button" class="igg-btn" data-action="paste-posts">${esc(t("pastePostsBtn"))}</button>`
                : `<button type="button" class="igg-btn igg-btn-primary igg-btn-lg" data-action="load-target">${esc(t("retry"))}</button>
                   ${
                     state.targetProfile?.username
                       ? `<a class="igg-btn" href="/${encodeURIComponent(state.targetProfile.username)}/">${esc(t("targetOpenProfileBtn", { username: state.targetProfile.username }))}</a>`
                       : ""
                   }`
            }
          </div>
        </div>
      `;
    }

    if (!state.posts.length) {
      const last = E.loadLastScan();
      const lastGhosts = last ? last.users.filter((u) => u.tier === "ghost").length : 0;

      return `
        ${renderTargetBarHTML()}
        <div class="igg-hero igg-scroll">
          <div class="igg-hero-icon">${SVG.ghostLg}</div>
          <h2>${esc(t("setupTitle"))}</h2>
          <p>${esc(t("setupDesc"))}</p>
          ${
            cp
              ? `<div class="igg-notice" style="margin:4px 0;text-align:left;width:100%;max-width:360px;">
                   <strong>${esc(t("resumeHint"))}</strong>
                   ${cp.stopReason ? `<p>${esc(cp.stopReason)}</p>` : ""}
                   ${autoLine}
                   <div class="igg-notice-actions">
                     <button type="button" class="igg-btn igg-btn-primary igg-btn-xs" data-action="resume-scan"${disabledAttr}>
                       ${esc(coolingDown ? t("resumeScanAt", { time: E.clockTime(cp.retryAfter) }) : t("resumeScan"))}
                     </button>
                     <button type="button" class="igg-btn igg-btn-xs" data-action="restart-scan"${disabledAttr}>${esc(t("startOver"))}</button>
                   </div>
                 </div>`
              : ""
          }
          <div class="igg-hero-actions">
            ${
              isOwn
                ? `<button type="button" class="igg-btn igg-btn-primary igg-btn-lg" data-action="load-posts" ${state.postsLoading ? "disabled" : ""}>
                     ${esc(state.postsLoading ? t("loadingPosts") : t("loadPostsBtn"))}
                   </button>
                   <button type="button" class="igg-btn" data-action="paste-posts">
                     ${esc(t("pastePostsBtn"))}
                   </button>`
                : ""
            }
            ${
              last
                ? `<button type="button" class="igg-btn" data-action="show-last">
                     ${esc(t("showLastScan", { count: E.formatCount(lastGhosts), age: E.timeAgo(last.savedAt) }))}
                   </button>`
                : ""
            }
          </div>
        </div>
      `;
    }

    const selCount = state.selectedPostIds.size;

    return `
      <div class="igg-picker-wrap">
        ${renderTargetBarHTML()}
        ${
          state.error
            ? `<div class="igg-notice is-danger">
                 <p>${esc(state.error)}</p>
                 ${state.errorDetail ? `<div class="igg-detail-code">${esc(t("detailLabel"))}: ${esc(state.errorDetail)}</div>` : ""}
               </div>`
            : ""
        }

        <div class="igg-picker-top">
          <div class="igg-picker-head">
            <h3>${esc(t("setupTitle"))}</h3>
            <span class="igg-muted">${esc(t("selectedPostsCount", { count: selCount }))}</span>
          </div>
          <div class="igg-quick-row">
            <button type="button" class="igg-btn igg-btn-xs" data-quick="2">${esc(t("quickLast2"))}</button>
            <button type="button" class="igg-btn igg-btn-xs" data-quick="3">${esc(t("quickLast3"))}</button>
            <button type="button" class="igg-btn igg-btn-xs" data-quick="5">${esc(t("quickLast5"))}</button>
            <button type="button" class="igg-btn igg-btn-xs" data-quick="all">${esc(t("quickAll"))}</button>
            <button type="button" class="igg-btn igg-btn-ghost igg-btn-xs" data-action="paste-posts">+ ${esc(t("pastePostsBtn"))}</button>
          </div>
        </div>

        <div class="igg-post-scroll igg-scroll" data-post-scroll>
          <div class="igg-post-grid">
            ${state.posts.map(renderPostCard).join("")}
          </div>

          ${
            state.postsHasMore
              ? `<button type="button" class="igg-btn igg-btn-sm" data-action="load-more-posts" ${state.postsLoading ? "disabled" : ""}>
                   ${esc(state.postsLoading ? t("loadingPosts") : t("loadMorePosts"))}
                 </button>`
              : ""
          }

          <div class="igg-options-box">
            <div class="igg-toggle-row" data-action="toggle-comments" role="switch" aria-checked="${state.includeComments}">
              <div class="igg-toggle-text">
                <strong>${esc(t("includeCommentsLabel"))}</strong>
                <span>${esc(t("includeCommentsHint"))}</span>
              </div>
              <div class="igg-switch ${state.includeComments ? "is-on" : ""}"></div>
            </div>

            ${
              isOwn
                ? `<div class="igg-hybrid-row">
                     <div class="igg-hybrid-info">
                       <strong>${esc(t("hybridLabel"))}</strong>
                       <span>${esc(state.hybridFollowers?.length ? t("hybridLoaded", { count: E.formatCount(state.hybridFollowers.length) }) : t("hybridHint"))}</span>
                     </div>
                     <div style="display:flex;gap:6px;">
                       <input type="file" accept=".json,application/json" multiple hidden data-hybrid-input>
                       <button type="button" class="igg-btn igg-btn-xs" data-action="pick-hybrid">${esc(t("hybridUploadBtn"))}</button>
                       ${
                         state.hybridFollowers?.length
                           ? `<button type="button" class="igg-btn igg-btn-ghost igg-btn-xs" data-action="clear-hybrid">${esc(t("hybridClearBtn"))}</button>`
                           : ""
                       }
                     </div>
                   </div>`
                : ""
            }

            ${renderCalibrationStatusHTML()}
          </div>
        </div>

        <div class="igg-actionbar">
          <div class="igg-actionbar-left">
            ${
              E.loadLastScan()
                ? `<button type="button" class="igg-btn igg-btn-ghost igg-btn-sm" data-action="show-last">${esc(t("goBack"))}</button>`
                : ""
            }
          </div>
          <div class="igg-actionbar-right">
            <button type="button" class="igg-btn igg-btn-primary" data-action="start-analysis" ${selCount ? "" : "disabled"}>
              ${esc(t("startAnalysisBtn", { count: selCount }))}
            </button>
          </div>
        </div>
      </div>
    `;
  }

  function renderPostCard(post) {
    const selected = state.selectedPostIds.has(post.pk);
    const typeLabel = post.is_pinned
      ? `<span class="igg-post-badge is-pin">${esc(t("pinnedTag"))}</span>`
      : post.product_type === "clips"
      ? `<span class="igg-post-badge">${esc(t("reelTag"))}</span>`
      : post.media_type === 8
      ? `<span class="igg-post-badge">${esc(t("carouselTag"))}</span>`
      : "<span></span>";

    return `
      <div class="igg-post-card ${selected ? "is-selected" : ""}" data-post="${esc(post.pk)}" role="checkbox" aria-checked="${selected}" tabindex="0" title="${esc(post.caption || post.code)}">
        ${
          post.thumbnail
            ? `<img class="igg-post-img" src="${esc(post.thumbnail)}" alt="" loading="lazy">`
            : `<div class="igg-post-placeholder">${esc(post.code || "Post")}</div>`
        }
        <div class="igg-post-top-badges">
          ${typeLabel}
          <span class="igg-post-check">${selected ? SVG.check : ""}</span>
        </div>
        <div class="igg-post-overlay">
          <span class="igg-post-metrics">
            <span>♥ ${esc(E.formatCount(post.like_count))}</span>
            <span>💬 ${esc(E.formatCount(post.comment_count))}</span>
          </span>
          <span>${esc(E.formatDateShort(post.taken_at))}</span>
        </div>
      </div>
    `;
  }

  // --- Scanning View (3-Step Pipeline) ---
  function renderScanHTML() {
    const { current, total, label, note, stage, subText } = state.progress;
    const pct = total ? Math.min(100, Math.round((current / total) * 100)) : 0;
    const counter = total
      ? t("ofTotal", { current: E.formatCount(current), total: E.formatCount(total) })
      : t("countFollowers", { current: E.formatCount(current) });

    const likesCls = stage === "likes" ? "is-active" : "is-done";
    const commentsCls = !state.checkpoint?.includeComments
      ? "is-skipped"
      : stage === "comments"
      ? "is-active"
      : stage === "followers"
      ? "is-done"
      : "";
    const followersCls = stage === "followers" ? "is-active" : "";

    return `
      <div class="igg-progress-wrap">
        <div class="igg-stepper-3">
          <div class="igg-step ${likesCls}">
            <span class="igg-step-num">${likesCls === "is-done" ? "✓" : "1"}</span>
            <span>${esc(t("stepLikes"))}</span>
          </div>
          <div class="igg-step ${commentsCls}">
            <span class="igg-step-num">${commentsCls === "is-done" ? "✓" : "2"}</span>
            <span>${esc(t("stepComments"))}</span>
          </div>
          <div class="igg-step ${followersCls}">
            <span class="igg-step-num">3</span>
            <span>${esc(t("stepFollowers"))}</span>
          </div>
        </div>

        <div class="igg-progress-head">
          <h3 data-progress-label>${esc(state.scanPaused ? t("paused") : label)}</h3>
          <p data-progress-note>${esc(note || "")}</p>
        </div>

        <div class="igg-bar ${total ? "" : "is-indeterminate"}" data-bar>
          <span data-progress-bar style="width:${pct}%"></span>
        </div>

        <div class="igg-progress-meta">
          <span data-progress-counter>${esc(counter)}${total ? ` (${pct}%)` : ""}</span>
          <span class="igg-countdown" data-countdown></span>
        </div>

        <div style="display:flex;gap:8px;">
          <button type="button" class="igg-btn igg-btn-sm" data-action="pause-scan">
            ${esc(t(state.scanPaused ? "resume" : "pause"))}
          </button>
          <button type="button" class="igg-btn igg-btn-ghost igg-btn-sm" data-action="cancel-scan">
            ${esc(t("cancel"))}
          </button>
        </div>
      </div>

      <div class="igg-scan-subbox" data-scan-sub>
        <strong>${esc(subText || t("loadingPosts"))}</strong>
      </div>
    `;
  }

  // --- Results Studio View ---
  function renderResultsHTML() {
    const stats = E.getStats();
    const display = E.getDisplayUsers();
    const isOwn = state.analyzedIsOwn !== false;
    const canSelect = isOwn && (state.activeTab === "ghost" || state.activeTab === "low");
    const allSelected = canSelect && display.length > 0 && display.every((u) => state.selected.has(u.id));
    const cp = state.checkpoint;
    const coolingDown = cp?.retryAfter > Date.now();
    const disabledAttr = coolingDown ? " disabled" : "";

    const notices = [];
    if (!isOwn && state.analyzedTargetUsername) {
      notices.push(`
        <div class="igg-notice is-info">
          <p>${esc(t("targetReadOnlyNotice", { username: state.analyzedTargetUsername }))}</p>
        </div>
      `);
    }
    if (state.followersSampled) {
      notices.push(`
        <div class="igg-notice">
          <p>${esc(t("targetSampledNotice", { username: state.analyzedTargetUsername || "?", count: E.formatCount(stats.totalFollowers) }))}</p>
        </div>
      `);
    }
    if (state.partial && cp) {
      notices.push(`
        <div class="igg-notice">
          <strong>${esc(t("partialTitle"))}</strong>
          <p>${esc(t("partialBody", { loaded: E.formatCount(cp.followers?.length || 0) }))}</p>
          ${cp.stopReason ? `<p>${esc(cp.stopReason)}</p>` : ""}
          <div class="igg-notice-actions">
            <button type="button" class="igg-btn igg-btn-primary igg-btn-xs" data-action="resume-scan"${disabledAttr}>
              ${esc(coolingDown ? t("resumeScanAt", { time: E.clockTime(cp.retryAfter) }) : t("resumeScan"))}
            </button>
            <button type="button" class="igg-btn igg-btn-xs" data-action="restart-scan"${disabledAttr}>${esc(t("startOver"))}</button>
          </div>
        </div>
      `);
    }
    if (state.truncatedPosts.length) {
      notices.push(`
        <div class="igg-notice is-danger">
          <p>${esc(t("truncatedNotice", { posts: state.truncatedPosts.join(", ") }))}</p>
        </div>
      `);
    }
    if (state.followersGap) {
      notices.push(`<div class="igg-notice is-danger"><p>${esc(t("gapNotice"))}</p></div>`);
    }
    if (state.hybridMode) {
      notices.push(`<div class="igg-notice is-info"><p>${esc(t("hybridNotice"))}</p></div>`);
    }
    if (state.coverage) {
      notices.push(`<div class="igg-notice is-info"><p>${esc(state.coverage)}</p></div>`);
    }

    const emptyMsg =
      state.activeTab === "whitelist"
        ? t("noWhitelist")
        : state.activeTab === "ghost" && stats.ghostCount === 0 && !state.search
        ? t("noGhostsFound")
        : t("noMatches");

    return `
      ${notices.join("")}

      <div class="igg-kpis">
        <div class="igg-kpi">
          <span class="igg-kpi-label">${esc(t("kpiFollowers"))}</span>
          <span class="igg-kpi-val">${esc(E.formatCount(stats.totalFollowers))}</span>
        </div>
        <div class="igg-kpi">
          <span class="igg-kpi-label">${esc(t("kpiGhosts", { n: state.analyzedPostCount }))}</span>
          <span class="igg-kpi-val is-ghost">
            ${esc(E.formatCount(stats.ghostCount))}
            <span class="igg-kpi-sub">%${stats.ghostPct}</span>
            ${stats.newGhostCount > 0 ? `<span class="igg-kpi-badge">+${stats.newGhostCount}</span>` : ""}
          </span>
        </div>
        <div class="igg-kpi">
          <span class="igg-kpi-label">${esc(t("kpiLow"))}</span>
          <span class="igg-kpi-val is-low">${esc(E.formatCount(stats.lowCount))}</span>
        </div>
        <div class="igg-kpi">
          <span class="igg-kpi-label">${esc(t("kpiActive"))}</span>
          <span class="igg-kpi-val is-active">${esc(E.formatCount(stats.activeCount))}</span>
        </div>
      </div>

      <div class="igg-tabs" role="tablist">
        <button type="button" class="igg-tab ${state.activeTab === "ghost" ? "is-active" : ""}" data-tab="ghost">
          ${esc(t("tabGhosts"))} <span class="igg-tab-count">${E.formatCount(stats.ghostCount)}</span>
        </button>
        <button type="button" class="igg-tab ${state.activeTab === "low" ? "is-active" : ""}" data-tab="low">
          ${esc(t("tabLow"))} <span class="igg-tab-count">${E.formatCount(stats.lowCount)}</span>
        </button>
        <button type="button" class="igg-tab ${state.activeTab === "active" ? "is-active" : ""}" data-tab="active">
          ${esc(t("tabActive"))} <span class="igg-tab-count">${E.formatCount(stats.activeCount)}</span>
        </button>
        <button type="button" class="igg-tab ${state.activeTab === "whitelist" ? "is-active" : ""}" data-tab="whitelist">
          ${esc(t("tabWhitelist"))} <span class="igg-tab-count">${E.formatCount(stats.whitelistCount)}</span>
        </button>
      </div>

      <div class="igg-controls">
        <div class="igg-search-bar">
          <div class="igg-search-wrap">
            <span class="igg-search-icon">${SVG.search}</span>
            <input class="igg-search" type="search" data-search placeholder="${esc(t("search"))}" value="${esc(state.search)}" autocomplete="off" spellcheck="false">
          </div>
          <select class="igg-select" data-sort aria-label="${esc(t("sortLabel"))}">
            <option value="scoreAsc" ${state.sort === "scoreAsc" ? "selected" : ""}>${esc(t("sortScoreAsc"))}</option>
            <option value="scoreDesc" ${state.sort === "scoreDesc" ? "selected" : ""}>${esc(t("sortScoreDesc"))}</option>
            <option value="az" ${state.sort === "az" ? "selected" : ""}>${esc(t("sortAZ"))}</option>
            <option value="za" ${state.sort === "za" ? "selected" : ""}>${esc(t("sortZA"))}</option>
            <option value="newFirst" ${state.sort === "newFirst" ? "selected" : ""}>${esc(t("sortNewFirst"))}</option>
            <option value="noAvatarFirst" ${state.sort === "noAvatarFirst" ? "selected" : ""}>${esc(t("sortNoAvatarFirst"))}</option>
          </select>
        </div>

        <div class="igg-chips">
          <button type="button" class="igg-chip is-protect ${state.protectFollowing ? "is-on" : ""}" data-action="protect-following" ${state.followingLoading ? "disabled" : ""} aria-pressed="${state.protectFollowing}">
            ${state.protectFollowing ? SVG.check : "🛡"}
            <span>${esc(
              state.followingLoading
                ? t("protectFollowingLoading", { count: E.formatCount(state.followingLoadedCount) })
                : state.protectFollowing
                ? t("protectFollowingActive", { count: E.formatCount(stats.protectedFollowingCount) })
                : t("protectFollowingBtn")
            )}</span>
          </button>
          ${renderChip("verified", t("filterVerified"))}
          ${renderChip("private", t("filterPrivate"))}
          ${renderChip("noAvatar", t("filterNoAvatar"))}
          ${stats.newGhostCount > 0 && state.activeTab === "ghost" ? renderChip("newOnly", t("filterNewOnly", { count: stats.newGhostCount })) : ""}
        </div>
      </div>

      <div class="igg-batch-bar">
        <div class="igg-batch-left">
          ${
            canSelect
              ? `<button type="button" class="igg-btn igg-btn-xs" data-action="select-all" ${display.length ? "" : "disabled"}>
                   ${esc(allSelected ? t("selectNone") : t("selectAll"))}
                 </button>
                 <button type="button" class="igg-btn igg-btn-xs" data-action="select-10" ${display.length ? "" : "disabled"}>${esc(t("select10"))}</button>
                 <button type="button" class="igg-btn igg-btn-xs" data-action="select-25" ${display.length ? "" : "disabled"}>${esc(t("select25"))}</button>
                 <button type="button" class="igg-btn igg-btn-xs" data-action="select-invert" ${display.length ? "" : "disabled"}>${esc(t("invertSelection"))}</button>`
              : `<span class="igg-muted">${esc(E.formatCount(display.length))}</span>`
          }
        </div>

        <div class="igg-dropdown">
          <button type="button" class="igg-btn igg-btn-xs" data-action="toggle-export" ${display.length ? "" : "disabled"}>
            ${SVG.download} ${esc(t("exportBtn"))}
          </button>
          <div class="igg-menu" data-export-menu ${exportMenuOpen ? "" : "hidden"}>
            <button type="button" data-export="copy">${esc(t("copyUsernames"))}</button>
            <button type="button" data-export="csv">${esc(t("exportCSV"))}</button>
            <button type="button" data-export="txt">${esc(t("exportTXT"))}</button>
            <button type="button" data-export="json">${esc(t("exportJSON"))}</button>
          </div>
        </div>
      </div>

      <div class="igg-list igg-scroll" data-list>
        ${
          display.length
            ? display.map((u) => renderUserRow(u, canSelect)).join("")
            : `<div class="igg-list-empty">${esc(emptyMsg)}</div>`
        }
      </div>

      <div class="igg-actionbar">
        <div class="igg-actionbar-left">
          <button type="button" class="igg-btn igg-btn-sm" data-action="change-posts">${esc(isOwn ? t("changePosts") : t("switchTargetBtn"))}</button>
          ${
            isOwn
              ? (() => {
                  const q = E.getDailyRemovalStats();
                  const qCls = q.used >= q.limit ? "is-over" : q.used >= q.limit * 0.75 ? "is-warn" : "";
                  return `<span class="igg-quota-pill ${qCls}" data-daily-quota>${esc(t("dailyQuotaBadge", { used: q.used, limit: q.limit }))}</span>`;
                })()
              : ""
          }
        </div>
        <div class="igg-actionbar-right">
          <span class="igg-muted" data-selected-label>
            ${canSelect && state.selected.size ? esc(t("selectedCount", { count: state.selected.size })) : ""}
          </span>
          ${
            canSelect
              ? `<button type="button" class="igg-btn igg-btn-danger igg-btn-sm" data-action="remove-followers" ${state.selected.size && !state.unverified ? "" : "disabled"}>
                   ${esc(t("removeFollower"))}${state.selected.size ? ` (${state.selected.size})` : ""}
                 </button>`
              : ""
          }
        </div>
      </div>
    `;
  }

  function renderChip(key, label) {
    const active = Boolean(state.filters[key]);
    return `
      <button type="button" class="igg-chip ${active ? "is-on" : ""}" data-filter="${esc(key)}" aria-pressed="${active}">
        ${active ? SVG.check : ""}
        <span>${esc(label)}</span>
      </button>
    `;
  }

  function renderUserRow(user, selectable) {
    const isProtected = state.whitelist.has(user.id);
    const checked = selectable && state.selected.has(user.id);
    const initial = (user.username || "?")[0].toUpperCase();

    const scoreCls = user.tier === "ghost" ? "is-ghost" : user.tier === "low" ? "is-low" : "is-active";
    const parts = [`${user.touchedPosts}/${user.totalPosts}`];
    if (user.likesCount > 0) parts.push(`${user.likesCount}♥`);
    if (user.commentsCount > 0) parts.push(`${user.commentsCount}💬`);

    const tags = [];
    if (user.isNewGhost) tags.push(`<span class="igg-tag is-new">${esc(t("tagNew"))}</span>`);
    if (E.isUserFollowedByMe(user)) tags.push(`<span class="igg-tag is-green">${esc(t("tagFollowing"))}</span>`);
    if (user.is_verified) tags.push(`<span class="igg-tag is-verified" title="${esc(t("tagVerified"))}">${SVG.verified}</span>`);
    if (user.is_private) tags.push(`<span class="igg-tag">${esc(t("tagPrivate"))}</span>`);
    if (E.isDefaultAvatar(user)) tags.push(`<span class="igg-tag">${esc(t("tagNoAvatar"))}</span>`);

    return `
      <div class="igg-row ${checked ? "is-selected" : ""} ${selectable ? "" : "is-no-check"}" data-row="${esc(user.id)}" ${selectable ? 'role="button" tabindex="0"' : ""}>
        ${
          selectable
            ? `<input type="checkbox" class="igg-row-check" data-select="${esc(user.id)}" ${checked ? "checked" : ""} aria-label="${esc(user.username)}">`
            : ""
        }
        <div class="igg-avatar-wrap" style="background:${avatarBg(user.username)}">
          <span>${esc(initial)}</span>
          ${
            user.profile_pic_url
              ? `<img class="igg-avatar-img" src="${esc(user.profile_pic_url)}" alt="" loading="lazy" onerror="this.remove()">`
              : ""
          }
        </div>
        <div class="igg-row-info">
          <div class="igg-row-top">
            <a class="igg-username" href="/${encodeURIComponent(user.username)}/" target="_blank" rel="noopener noreferrer" data-stop>@${esc(user.username)}</a>
            ${tags.join("")}
          </div>
          <div class="igg-row-meta">
            <span class="igg-score ${scoreCls}">${esc(parts.join(" · "))}</span>
            <span class="igg-fullname">${esc(user.full_name || "")}</span>
          </div>
        </div>
        <div class="igg-row-actions">
          <a class="igg-row-btn" href="/${encodeURIComponent(user.username)}/" target="_blank" rel="noopener noreferrer" data-stop title="${esc(t("openProfile"))}">${SVG.open}</a>
          <button type="button" class="igg-row-btn" data-whitelist="${esc(user.id)}" data-stop title="${esc(isProtected ? t("whitelistRemoveTip") : t("whitelistAddTip"))}">
            ${esc(isProtected ? t("whitelistRemove") : t("whitelistAdd"))}
          </button>
        </div>
      </div>
    `;
  }

  // --- Remove Follower Progress View ---
  function removeSummaryText() {
    if (state.mode === "removeDone") {
      return t("removeDoneBody", {
        ok: state.log.filter((e) => e.ok).length,
        fail: state.log.filter((e) => !e.ok).length
      });
    }
    return t("ofTotal", { current: state.progress.current, total: state.progress.total });
  }

  function renderRemoveHTML() {
    const total = state.progress.total;
    const done = state.progress.current;
    const pct = total ? Math.round((done / total) * 100) : 0;
    const title =
      state.mode === "removeDone"
        ? t("removeDoneTitle")
        : state.removePaused
        ? t("paused")
        : t("removing");

    const logRows = [...state.log]
      .reverse()
      .map(
        (entry) => `
          <div class="igg-log-item">
            <div class="igg-log-left">
              <span class="igg-tag ${entry.ok ? "is-green" : "is-red"}">${entry.ok ? "✓" : "✕"}</span>
              <strong>@${esc(entry.user.username)}</strong>
              ${entry.reason ? `<span class="igg-log-reason" title="${esc(entry.reason)}">${esc(entry.reason)}</span>` : ""}
            </div>
            <span class="igg-muted">${esc(E.clockTime(entry.ts))}</span>
          </div>
        `
      )
      .join("");

    return `
      <div class="igg-progress-wrap">
        <div class="igg-progress-head">
          <h3 data-progress-label>${esc(title)}</h3>
          <p data-remove-time>${esc(E.removeTimeText())}</p>
        </div>

        <div class="igg-bar" data-bar>
          <span data-progress-bar style="width:${pct}%"></span>
        </div>

        <div class="igg-progress-meta">
          <span data-progress-counter>${esc(removeSummaryText())} (${pct}%)</span>
          <span class="igg-countdown" data-countdown></span>
        </div>

        ${
          state.removeBlocked
            ? `<div class="igg-notice is-danger" style="margin:0;"><p>${esc(t("removeBlocked", { count: state.removeBlocked }))}</p></div>`
            : ""
        }

        <div style="display:flex;gap:8px;">
          ${
            state.mode === "removing"
              ? `<button type="button" class="igg-btn igg-btn-sm" data-action="pause-remove">
                   ${esc(t(state.removePaused ? "resume" : "pause"))}
                 </button>
                 <button type="button" class="igg-btn igg-btn-ghost igg-btn-sm" data-action="cancel-remove">
                   ${esc(t("cancel"))}
                 </button>`
              : `<button type="button" class="igg-btn igg-btn-primary igg-btn-sm" data-action="back-results">
                   ${esc(t("goBack"))}
                 </button>`
          }
        </div>
      </div>

      <div class="igg-log-section">
        <span class="igg-log-title">${esc(t("activityLogTitle"))} (${state.log.length})</span>
        <div class="igg-log-list igg-scroll" data-log-list>
          ${logRows || `<div class="igg-list-empty">${esc(t("removing"))}...</div>`}
        </div>
      </div>
    `;
  }

  // --- Event Binding ---
  function bindHeader() {
    appRoot.querySelector("[data-action='minimize-backdrop']")?.addEventListener("click", () => {
      state.minimized = true;
      render();
    });
    appRoot.querySelector("[data-action='toggle-layout']")?.addEventListener("click", () => {
      state.layout = state.layout === "wide" ? "drawer" : "wide";
      E.persist();
      render();
    });
    appRoot.querySelector("[data-action='toggle-theme']")?.addEventListener("click", () => {
      state.theme = state.theme === "dark" ? "light" : "dark";
      E.persist();
      render();
    });
    appRoot.querySelector("[data-action='toggle-lang']")?.addEventListener("click", () => {
      state.language = state.language === "tr" ? "en" : "tr";
      E.persist();
      render();
    });
    appRoot.querySelector("[data-action='settings']")?.addEventListener("click", openSettingsModal);
    appRoot.querySelector("[data-action='minimize']")?.addEventListener("click", () => {
      state.minimized = true;
      render();
    });
    appRoot.querySelector("[data-action='close']")?.addEventListener("click", () => {
      state.open = false;
      render();
    });
  }

  function scheduleCooldownWake() {
    clearTimeout(cooldownTimer);
    const wait = Number(state.checkpoint?.retryAfter) - Date.now();
    if (wait > 0) {
      const mode = state.mode;
      cooldownTimer = setTimeout(() => {
        if (state.mode !== mode) return;
        if (state.checkpoint?.autoResume && !(state.checkpoint.retryAfter > Date.now())) {
          E.startAnalysis({ resume: true });
        } else {
          render();
        }
      }, wait + 1000);
    }
  }

  function bindBody() {
    const body = appRoot.querySelector("[data-body]");
    if (!body) return;

    scheduleCooldownWake();

    // Target Account Switcher (v2.0)
    body.querySelectorAll("[data-target-mode]").forEach((btn) => {
      btn.addEventListener("click", () => E.switchTargetMode(btn.getAttribute("data-target-mode")));
    });
    const targetInput = body.querySelector("[data-target-input]");
    if (targetInput) {
      targetInput.addEventListener("input", (e) => {
        state.targetInput = e.target.value;
      });
      targetInput.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          E.selectExternalTarget(targetInput.value);
        }
      });
    }
    body.querySelector("[data-action='load-target']")?.addEventListener("click", () => {
      const val = targetInput ? targetInput.value : state.targetInput;
      E.selectExternalTarget(val);
    });
    body.querySelector("[data-action='use-page-profile']")?.addEventListener("click", () => {
      if (state.pageProfileUsername) E.selectExternalTarget(state.pageProfileUsername);
    });

    // Setup / Post Picker
    body.querySelector("[data-action='cancel-calibrate']")?.addEventListener("click", () => {
      state.mode = "setup";
      render();
    });
    body.querySelector("[data-action='load-posts']")?.addEventListener("click", () => E.loadRecentPosts(false));
    body.querySelector("[data-action='load-more-posts']")?.addEventListener("click", () => E.loadRecentPosts(true));
    body.querySelector("[data-action='paste-posts']")?.addEventListener("click", openPastePostsModal);
    body.querySelector("[data-action='show-last']")?.addEventListener("click", () => E.showLastScan());
    body.querySelector("[data-action='start-analysis']")?.addEventListener("click", () => E.startAnalysis());
    body.querySelector("[data-action='resume-scan']")?.addEventListener("click", () => E.startAnalysis({ resume: true }));
    body.querySelector("[data-action='restart-scan']")?.addEventListener("click", () => {
      E.clearCheckpoint();
      state.mode = "setup";
      if (!state.posts.length) E.loadRecentPosts(false);
      else render();
    });
    body.querySelector("[data-action='change-posts']")?.addEventListener("click", () => {
      state.mode = "setup";
      if (!state.posts.length) E.loadRecentPosts(false);
      else render();
    });

    body.querySelectorAll("[data-quick]").forEach((btn) => {
      btn.addEventListener("click", () => E.selectQuickPosts(btn.getAttribute("data-quick")));
    });

    body.querySelectorAll("[data-post]").forEach((card) => {
      const toggle = () => {
        const pk = card.getAttribute("data-post");
        if (state.selectedPostIds.has(pk)) state.selectedPostIds.delete(pk);
        else state.selectedPostIds.add(pk);
        render();
      };
      card.addEventListener("click", toggle);
      card.addEventListener("keydown", (e) => {
        if (e.key === " " || e.key === "Enter") {
          e.preventDefault();
          toggle();
        }
      });
    });

    body.querySelector("[data-action='toggle-comments']")?.addEventListener("click", () => {
      state.includeComments = !state.includeComments;
      E.persist();
      render();
    });

    const hybridInput = body.querySelector("[data-hybrid-input]");
    body.querySelector("[data-action='pick-hybrid']")?.addEventListener("click", () => hybridInput?.click());
    hybridInput?.addEventListener("change", async (e) => {
      const files = Array.from(e.target.files || []);
      if (!files.length) return;
      try {
        await E.loadHybridFollowerFiles(files);
      } catch (err) {
        showToast(err?.message || t("hybridParseError"));
      }
      e.target.value = "";
    });
    body.querySelector("[data-action='clear-hybrid']")?.addEventListener("click", () => E.clearHybridFollowers());

    // Scan Controls
    body.querySelector("[data-action='pause-scan']")?.addEventListener("click", () => {
      state.scanPaused = !state.scanPaused;
      E.wakeUp();
      render();
    });
    body.querySelector("[data-action='cancel-scan']")?.addEventListener("click", () => {
      state.scanCancelled = true;
      state.scanPaused = false;
      E.abortActiveRequest();
      E.wakeUp();
    });

    // Remove Controls
    body.querySelector("[data-action='pause-remove']")?.addEventListener("click", () => {
      state.removePaused = !state.removePaused;
      E.wakeUp();
      render();
    });
    body.querySelector("[data-action='cancel-remove']")?.addEventListener("click", () => {
      state.removeCancelled = true;
      state.removePaused = false;
      E.wakeUp();
    });
    body.querySelector("[data-action='back-results']")?.addEventListener("click", () => {
      state.mode = "results";
      state.log = [];
      state.removeCancelled = false;
      render();
    });

    // Results Controls
    body.querySelectorAll("[data-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.activeTab = btn.getAttribute("data-tab");
        state.selected.clear();
        exportMenuOpen = false;
        render();
      });
    });

    const searchInput = body.querySelector("[data-search]");
    if (searchInput) {
      searchInput.addEventListener("input", (e) => {
        state.search = e.target.value;
        refreshListOnly(body);
      });
    }
    const sortSelect = body.querySelector("[data-sort]");
    if (sortSelect) {
      sortSelect.addEventListener("change", (e) => {
        state.sort = e.target.value;
        E.persist();
        refreshListOnly(body);
      });
    }

    body.querySelectorAll("[data-filter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const key = btn.getAttribute("data-filter");
        state.filters[key] = !state.filters[key];
        E.pruneSelectionToDisplayed();
        E.persist();
        render();
      });
    });

    body.querySelector("[data-action='select-all']")?.addEventListener("click", () => {
      const display = E.getDisplayUsers();
      const allSelected = display.length && display.every((u) => state.selected.has(u.id));
      if (allSelected) display.forEach((u) => state.selected.delete(u.id));
      else display.forEach((u) => state.selected.add(u.id));
      render();
    });
    body.querySelector("[data-action='select-10']")?.addEventListener("click", () => selectFirstN(10));
    body.querySelector("[data-action='select-25']")?.addEventListener("click", () => selectFirstN(25));
    body.querySelector("[data-action='select-invert']")?.addEventListener("click", () => {
      E.getDisplayUsers().forEach((u) => {
        if (state.selected.has(u.id)) state.selected.delete(u.id);
        else state.selected.add(u.id);
      });
      render();
    });

    body.querySelector("[data-action='toggle-export']")?.addEventListener("click", (e) => {
      e.stopPropagation();
      exportMenuOpen = !exportMenuOpen;
      const menu = body.querySelector("[data-export-menu]");
      if (menu) menu.hidden = !exportMenuOpen;
    });
    body.querySelectorAll("[data-export]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const fmt = btn.getAttribute("data-export");
        exportMenuOpen = false;
        const menu = body.querySelector("[data-export-menu]");
        if (menu) menu.hidden = true;
        if (fmt === "copy") E.copyUsernames();
        else E.downloadExport(fmt);
      });
    });
    body.addEventListener("click", (e) => {
      if (exportMenuOpen && !e.target.closest(".igg-dropdown")) {
        exportMenuOpen = false;
        const menu = body.querySelector("[data-export-menu]");
        if (menu) menu.hidden = true;
      }
    });

    body.querySelector("[data-action='protect-following']")?.addEventListener("click", () => E.toggleProtectFollowing());
    body.querySelector("[data-action='remove-followers']")?.addEventListener("click", openRemoveConfirmModal);

    bindRows(body);
  }

  function selectFirstN(n) {
    const display = E.getDisplayUsers();
    state.selected.clear();
    display.slice(0, n).forEach((u) => state.selected.add(u.id));
    render();
  }

  function refreshListOnly(body) {
    const listEl = body.querySelector("[data-list]");
    if (!listEl) return;
    const display = E.getDisplayUsers();
    const canSelect = state.analyzedIsOwn !== false && (state.activeTab === "ghost" || state.activeTab === "low");
    listEl.innerHTML = display.length
      ? display.map((u) => renderUserRow(u, canSelect)).join("")
      : `<div class="igg-list-empty">${esc(t("noMatches"))}</div>`;
    updateSelectionUI(body);
  }

  function bindRows(body) {
    body.addEventListener("change", (e) => {
      const cb = e.target.closest("[data-select]");
      if (!cb) return;
      const id = cb.getAttribute("data-select");
      if (cb.checked) state.selected.add(id);
      else state.selected.delete(id);
      cb.closest("[data-row]")?.classList.toggle("is-selected", cb.checked);
      updateSelectionUI(body);
    });

    body.addEventListener("click", (e) => {
      const wlBtn = e.target.closest("[data-whitelist]");
      if (wlBtn) {
        e.preventDefault();
        e.stopPropagation();
        const id = wlBtn.getAttribute("data-whitelist");
        if (state.whitelist.has(id)) state.whitelist.delete(id);
        else {
          state.whitelist.add(id);
          state.selected.delete(id);
        }
        E.persist();
        render();
        return;
      }
      if (e.target.closest("[data-stop]")) return;
      const row = e.target.closest("[data-row]");
      if (!row || e.target.closest(".igg-row-check")) return;
      const cb = row.querySelector("[data-select]");
      if (!cb) return;
      const id = row.getAttribute("data-row");
      if (state.selected.has(id)) {
        state.selected.delete(id);
        cb.checked = false;
      } else {
        state.selected.add(id);
        cb.checked = true;
      }
      row.classList.toggle("is-selected", cb.checked);
      updateSelectionUI(body);
    });

    body.addEventListener("keydown", (e) => {
      if (e.key !== " " && e.key !== "Enter") return;
      const row = e.target.closest("[data-row]");
      if (!row || ["INPUT", "A", "BUTTON"].includes(e.target.tagName)) return;
      e.preventDefault();
      row.click();
    });
  }

  function updateSelectionUI(body) {
    const canSelect = state.analyzedIsOwn !== false && (state.activeTab === "ghost" || state.activeTab === "low");
    const label = body.querySelector("[data-selected-label]");
    if (label && canSelect) {
      label.textContent = state.selected.size ? t("selectedCount", { count: state.selected.size }) : "";
    }
    const rmBtn = body.querySelector("[data-action='remove-followers']");
    if (rmBtn) {
      rmBtn.disabled = state.selected.size === 0 || state.unverified;
      rmBtn.textContent = t("removeFollower") + (state.selected.size ? ` (${state.selected.size})` : "");
    }
    const selectAllBtn = body.querySelector("[data-action='select-all']");
    if (selectAllBtn) {
      const display = E.getDisplayUsers();
      const allSelected = display.length > 0 && display.every((u) => state.selected.has(u.id));
      selectAllBtn.disabled = display.length === 0;
      selectAllBtn.textContent = allSelected ? t("selectNone") : t("selectAll");
    }
  }

  // --- Partial Live Updates ---
  function updateProgressDOM() {
    if (state.minimized) {
      const pill = appRoot?.querySelector("[data-pill-label]");
      if (pill) pill.textContent = pillText();
      return;
    }
    // Re-render cleanly when stage changes so 3-step stepper updates
    const body = appRoot?.querySelector("[data-body]");
    if (!body) return;
    render();
  }

  function updateCountdownDOM() {
    const badge = safetyBadgeInfo();
    const badgeEl = appRoot?.querySelector("[data-safety-badge]");
    if (badgeEl) {
      badgeEl.className = `igg-safety-pill ${badge.cls}`;
      const span = badgeEl.querySelector("span:last-child");
      if (span) span.textContent = badge.label;
    }

    if (state.mode === "removing") {
      const timeEl = appRoot?.querySelector("[data-remove-time]");
      if (timeEl) timeEl.textContent = E.removeTimeText();
    }

    const node = appRoot?.querySelector("[data-countdown]");
    if (!node) return;
    if (!state.waitUntil) {
      node.textContent = "";
      return;
    }
    const remaining = Math.max(0, Math.ceil((state.waitUntil - Date.now()) / 1000));
    node.textContent = t(state.waitReason || "nextActionIn", { seconds: remaining });
  }

  function startCountdown() {
    if (countdownTimer) return;
    countdownTimer = setInterval(updateCountdownDOM, 500);
  }

  function stopCountdown() {
    if (countdownTimer) {
      clearInterval(countdownTimer);
      countdownTimer = null;
    }
  }

  function showToast(msg) {
    if (!appRoot) return;
    appRoot.querySelector(".igg-toast")?.remove();
    clearTimeout(toastTimer);
    const node = document.createElement("div");
    node.className = "igg-toast";
    node.textContent = msg;
    appRoot.appendChild(node);
    toastTimer = setTimeout(() => node.remove(), 3600);
  }

  // --- Modals ---
  function openModal({ title, body, contentHTML, confirmLabel, destructive, extraLeft, onConfirm, onMount }) {
    appRoot.querySelector(".igg-modal-overlay")?.remove();
    const overlay = document.createElement("div");
    overlay.className = "igg-modal-overlay";
    overlay.innerHTML = `
      <div class="igg-modal igg-scroll" role="dialog" aria-modal="true">
        <h3>${esc(title)}</h3>
        ${body ? `<p>${esc(body)}</p>` : ""}
        ${contentHTML || ""}
        <div class="igg-modal-actions">
          ${extraLeft || ""}
          <button type="button" class="igg-btn igg-btn-sm" data-cancel>${esc(t("cancel"))}</button>
          <button type="button" class="igg-btn igg-btn-sm ${destructive ? "igg-btn-danger" : "igg-btn-primary"}" data-confirm>${esc(confirmLabel)}</button>
        </div>
      </div>
    `;

    const onKey = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        close();
      }
    };
    const close = () => {
      document.removeEventListener("keydown", onKey, true);
      overlay.remove();
    };
    document.addEventListener("keydown", onKey, true);

    overlay.addEventListener("click", (e) => {
      if (e.target === overlay) close();
    });
    overlay.querySelector("[data-cancel]")?.addEventListener("click", close);
    overlay.querySelector("[data-confirm]")?.addEventListener("click", async () => {
      const keep = await onConfirm?.(overlay);
      if (keep !== true) close();
    });

    appRoot.appendChild(overlay);
    onMount?.(overlay, close);
  }

  function openPastePostsModal() {
    openModal({
      title: t("pastePostsTitle"),
      body: t("pastePostsBody"),
      contentHTML: `<textarea class="igg-textarea" data-posts-input rows="6" spellcheck="false" placeholder="https://www.instagram.com/p/...\nhttps://www.instagram.com/reel/..."></textarea>`,
      confirmLabel: t("pastePostsAdd"),
      onConfirm: (modal) => {
        const val = modal.querySelector("[data-posts-input]")?.value || "";
        return !E.addPostsFromUrls(val);
      }
    });
  }

  function openRemoveConfirmModal() {
    if (!state.selected.size || state.unverified) return;
    const count = state.selected.size;
    const q = E.getDailyRemovalStats();
    const after = q.used + count;
    const overLimit = after > q.limit;

    openModal({
      title: t("removeConfirmTitle", { count }),
      body: t("removeConfirmBody"),
      contentHTML: `
        <div class="igg-notice ${overLimit ? "is-danger" : "is-info"}" style="margin:0;">
          <p>${esc(t("dailyQuotaSummary", { used: q.used, limit: q.limit, after }))}</p>
          ${overLimit ? `<p><strong style="color:var(--red);">${esc(t("dailyQuotaWarn", { limit: q.limit }))}</strong></p>` : ""}
        </div>
      `,
      confirmLabel: t("removeConfirmBtn", { count }),
      destructive: true,
      onConfirm: () => E.startRemoveFollowers()
    });
  }

  function openSettingsModal() {
    const fields = [
      ["scanDelayMin", "minScanDelay", 100, 0],
      ["scanDelayMax", "maxScanDelay", 100, 0],
      ["scanPauseEveryPages", "scanPauseEvery", 1, 0],
      ["scanPauseMs", "scanPauseLength", 1000, 0],
      ["usersPerRequest", "usersPerRequest", 1, 1, 200],
      ["removeDelayMin", "minRemoveDelay", 500, 0],
      ["removeDelayMax", "maxRemoveDelay", 500, 0],
      ["removePauseEvery", "removePauseEvery", 1, 0],
      ["removePauseMs", "removePauseLength", 1000, 0],
      ["dailyRemoveLimit", "dailyRemoveLimit", 5, 1, 500]
    ];

    const activePreset = E.detectPreset(state.timings);
    const formHTML = fields
      .map(
        ([key, label, step, min, max]) => `
          <label class="igg-field">
            <span>${esc(t(label))}</span>
            <input type="number" min="${min}" ${max ? `max="${max}"` : ""} step="${step}" data-setting="${esc(key)}" value="${Number(state.timings[key])}">
          </label>
        `
      )
      .join("");

    openModal({
      title: t("settingsTitle"),
      body: t("settingsBody"),
      contentHTML: `
        <div class="igg-preset-row">
          <button type="button" class="igg-preset-btn ${activePreset === "safe" ? "is-active" : ""}" data-preset="safe">${esc(t("presetSafe"))}</button>
          <button type="button" class="igg-preset-btn ${activePreset === "balanced" ? "is-active" : ""}" data-preset="balanced">${esc(t("presetBalanced"))}</button>
          <button type="button" class="igg-preset-btn ${activePreset === "custom" ? "is-active" : ""}" data-preset="custom">${esc(t("presetCustom"))}</button>
        </div>
        <div class="igg-form">${formHTML}</div>
      `,
      extraLeft: `<div style="display:flex;gap:6px;" class="is-push-left">
        <button type="button" class="igg-btn igg-btn-ghost igg-btn-xs" data-clear-history>${esc(t("clearHistory"))}</button>
        <button type="button" class="igg-btn igg-btn-ghost igg-btn-xs" data-clear-learned>${esc(t("resetLearned"))}</button>
      </div>`,
      confirmLabel: t("save"),
      onMount: (modal) => {
        const mark = (name) => {
          modal.querySelectorAll("[data-preset]").forEach((b) => {
            b.classList.toggle("is-active", b.getAttribute("data-preset") === name);
          });
        };
        modal.querySelectorAll("[data-preset]").forEach((btn) => {
          btn.addEventListener("click", () => {
            const p = btn.getAttribute("data-preset");
            if (E.PRESETS[p]) {
              const vals = E.PRESETS[p];
              modal.querySelectorAll("[data-setting]").forEach((inp) => {
                const k = inp.getAttribute("data-setting");
                if (vals[k] != null) inp.value = vals[k];
              });
              mark(p);
            }
          });
        });
        modal.querySelectorAll("[data-setting]").forEach((inp) => {
          inp.addEventListener("input", () => mark("custom"));
        });
        modal.querySelector("[data-clear-history]")?.addEventListener("click", () => {
          E.clearSavedHistory();
          showToast(t("historyCleared"));
          render();
        });
        modal.querySelector("[data-clear-learned]")?.addEventListener("click", () => {
          E.clearLearnedQueries();
          showToast(t("learnedCleared"));
        });
      },
      onConfirm: (modal) => {
        modal.querySelectorAll("[data-setting]").forEach((inp) => {
          const key = inp.getAttribute("data-setting");
          const val = Number(inp.value);
          const min = Number(inp.min || 0);
          const max = inp.max ? Number(inp.max) : Infinity;
          if (Number.isFinite(val) && val >= min && val <= max) state.timings[key] = val;
        });
        E.persist();
        showToast(t("saved"));
      }
    });
  }

  // --- Engine Subscription ---
  E.subscribe((event, detail) => {
    if (event === "render") render();
    else if (event === "progress") updateProgressDOM();
    else if (event === "removeProgress") render();
    else if (event === "countdown") updateCountdownDOM();
    else if (event === "toast" && detail) showToast(detail);
  });

  // --- Popup Messaging ---
  if (typeof chrome !== "undefined" && chrome.runtime?.onMessage) {
    chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
      if (!msg || typeof msg !== "object") return false;

      if (msg.type === "IGG_GET_STATUS") {
        const stats = state.users.length ? E.getStats() : null;
        const last = !stats ? E.loadLastScan() : null;
        sendResponse({
          ok: true,
          open: state.open && !state.minimized,
          mode: state.mode,
          hasCheckpoint: Boolean(state.checkpoint),
          summary: stats
            ? { ghostCount: stats.ghostCount, followersCount: stats.totalFollowers, savedAt: Date.now() }
            : last
            ? {
                ghostCount: last.users.filter((u) => u.tier === "ghost").length,
                followersCount: last.users.length,
                savedAt: last.savedAt
              }
            : null
        });
        return false;
      }

      if (msg.type === "IGG_TOGGLE_PANEL") {
        if (!state.open || state.minimized) {
          state.open = true;
          state.minimized = false;
        } else {
          state.minimized = true;
        }
        render();
        sendResponse({ ok: true });
        return false;
      }

      if (msg.type === "IGG_OPEN_AND_LOAD") {
        state.open = true;
        state.minimized = false;
        if (state.checkpoint) {
          render();
          E.startAnalysis({ resume: true });
        } else {
          state.mode = "setup";
          render();
          if (!state.posts.length) E.loadRecentPosts(false);
        }
        sendResponse({ ok: true });
        return false;
      }

      return false;
    });
  }

  // --- Boot ---
  mountHost();
  render();
})();
