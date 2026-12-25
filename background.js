"use strict";

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message || typeof message !== "object") return false;

  if (message.type === "IGG_UPDATE_BADGE") {
    const tabId = sender?.tab?.id;
    const text = message.text ? String(message.text) : "";
    const color = message.color || "#962fbf";
    if (tabId != null) {
      chrome.action.setBadgeText({ tabId, text }).catch(() => {});
      chrome.action.setBadgeBackgroundColor({ tabId, color }).catch(() => {});
    }
    sendResponse({ ok: true });
    return false;
  }

  if (message.type === "IGG_OPEN_INSTAGRAM") {
    chrome.tabs
      .create({ url: "https://www.instagram.com/" })
      .then(() => sendResponse({ ok: true }))
      .catch((err) => sendResponse({ ok: false, error: err?.message || String(err) }));
    return true;
  }

  return false;
});
