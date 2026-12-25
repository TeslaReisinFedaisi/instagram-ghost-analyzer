"use strict";

(async () => {
  const statusBadge = document.getElementById("statusBadge");
  const statsGrid = document.getElementById("statsGrid");
  const statGhosts = document.getElementById("statGhosts");
  const statRatio = document.getElementById("statRatio");
  const statFollowers = document.getElementById("statFollowers");
  const hintText = document.getElementById("hintText");
  const primaryBtn = document.getElementById("primaryBtn");
  const secondaryBtn = document.getElementById("secondaryBtn");
  const lastScanMeta = document.getElementById("lastScanMeta");

  let activeTab = null;
  let onInstagram = false;

  const fmt = (n) => (Number(n) || 0).toLocaleString("tr-TR");

  function fmtAge(ts) {
    if (!ts) return "Henüz analiz yapılmadı";
    const mins = Math.max(1, Math.round((Date.now() - Number(ts)) / 60000));
    if (mins < 60) return `Son analiz: ${mins} dk önce`;
    const hours = Math.round(mins / 60);
    if (hours < 24) return `Son analiz: ${hours} sa önce`;
    return `Son analiz: ${Math.round(hours / 24)} gün önce`;
  }

  function renderSummary(s) {
    if (!s || typeof s.ghostCount !== "number") return;
    statsGrid.hidden = false;
    statGhosts.textContent = fmt(s.ghostCount);
    statFollowers.textContent = fmt(s.followersCount || 0);
    const pct = s.followersCount > 0 ? Math.round((s.ghostCount / s.followersCount) * 100) : 0;
    statRatio.textContent = `%${pct}`;
    if (s.savedAt) lastScanMeta.textContent = fmtAge(s.savedAt);
  }

  try {
    const stored = await chrome.storage.local.get("igg_last_summary");
    if (stored?.igg_last_summary) renderSummary(stored.igg_last_summary);
  } catch {
    // ignore
  }

  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    activeTab = tab || null;
    onInstagram = Boolean(tab?.url && /^https:\/\/www\.instagram\.com\//i.test(tab.url));
  } catch {
    onInstagram = false;
  }

  if (!onInstagram) {
    statusBadge.textContent = "Instagram Kapalı";
    statusBadge.className = "status-badge is-off";
    hintText.textContent = "Hayalet takipçi analizini başlatmak için önce Instagram'ı açıp hesabına giriş yap.";
    primaryBtn.textContent = "Instagram'ı Aç";
    secondaryBtn.hidden = true;
  } else {
    try {
      const res = await chrome.tabs.sendMessage(activeTab.id, { type: "IGG_GET_STATUS" });
      if (res?.ok) {
        if (res.mode === "scanning") {
          statusBadge.textContent = "Analiz Sürüyor";
          statusBadge.className = "status-badge is-active";
          primaryBtn.textContent = res.open ? "Paneli Gizle" : "Canlı Analizi Göster";
          secondaryBtn.hidden = true;
        } else if (res.mode === "removing") {
          statusBadge.textContent = "Çıkarılıyor";
          statusBadge.className = "status-badge is-active";
          primaryBtn.textContent = res.open ? "Paneli Gizle" : "İlerlemeyi Göster";
          secondaryBtn.hidden = true;
        } else {
          statusBadge.textContent = "Bağlı";
          statusBadge.className = "status-badge is-ready";
          primaryBtn.textContent = res.open ? "Paneli Gizle" : "Analiz Panelini Aç";
          secondaryBtn.hidden = false;
          secondaryBtn.textContent = res.hasCheckpoint ? "Yarım Kalan Analize Devam Et" : "Gönderileri Yükle & Başla";
        }
        if (res.summary) renderSummary(res.summary);
      }
    } catch {
      statusBadge.textContent = "Yenileme Gerekli";
      statusBadge.className = "status-badge is-off";
      hintText.textContent = "Eklenti yeni yüklendiyse açık Instagram sekmesini bir kez yenileyip paneli açabilirsin.";
      primaryBtn.textContent = "Instagram Sekmesini Yenile";
      primaryBtn.dataset.action = "reload";
      secondaryBtn.hidden = true;
    }
  }

  primaryBtn.addEventListener("click", async () => {
    if (!onInstagram) {
      await chrome.runtime.sendMessage({ type: "IGG_OPEN_INSTAGRAM" });
      window.close();
      return;
    }
    if (primaryBtn.dataset.action === "reload" && activeTab?.id) {
      await chrome.tabs.reload(activeTab.id);
      window.close();
      return;
    }
    if (activeTab?.id) {
      await chrome.tabs.sendMessage(activeTab.id, { type: "IGG_TOGGLE_PANEL" }).catch(() => {});
      window.close();
    }
  });

  secondaryBtn.addEventListener("click", async () => {
    if (activeTab?.id) {
      await chrome.tabs.sendMessage(activeTab.id, { type: "IGG_OPEN_AND_LOAD" }).catch(() => {});
      window.close();
    }
  });
})();
