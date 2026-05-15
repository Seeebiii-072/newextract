// FormGenius AI - Background Service Worker

chrome.runtime.onMessage.addListener((req, sender, sendResponse) => {
  if (req.type === "GET_PROFILE") {
    chrome.storage.local.get(["profile"], (res) => {
      sendResponse(res.profile || null);
    });
    return true;
  }

  if (req.type === "GET_SETTINGS") {
    chrome.storage.local.get(["settings"], (res) => {
      sendResponse(res.settings || { reviewMode: false, apiKey: "", model: "openai/gpt-4o-mini" });
    });
    return true;
  }

  if (req.type === "GET_SITE_CONTEXT") {
    chrome.storage.local.get(["siteContexts"], (res) => {
      const contexts = res.siteContexts || {};
      const hostname = req.hostname;
      sendResponse(contexts[hostname] || "");
    });
    return true;
  }

  if (req.type === "AI_MAP_FIELDS") {
    handleAIMapping(req.payload).then(sendResponse).catch(err => {
      sendResponse({ error: err.message });
    });
    return true;
  }

  return true;
});

const BACKEND_URL = "http://127.0.0.1:5000";

async function callLocalBackend(path, body) {
  const response = await fetch(`${BACKEND_URL}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });

  if (!response.ok) {
    const errBody = await response.json().catch(() => ({}));
    throw new Error(errBody.error || `Backend request failed: ${response.status}`);
  }

  return response.json();
}

async function handleAIMapping({ profile, fields, siteContext, apiKey, model }) {
  if (!apiKey) {
    throw new Error("No API key configured. Please add your OpenRouter API key in the extension settings.");
  }

  const result = await callLocalBackend("/ai/map", {
    profile,
    fields,
    siteContext,
    apiKey,
    model: model || "openai/gpt-4o-mini"
  });

  if (!result.success) {
    throw new Error(result.error || "AI mapping failed.");
  }

  return result;
}
