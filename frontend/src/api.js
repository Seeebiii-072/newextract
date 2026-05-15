// Detect if running in extension context
const isExtension = typeof chrome !== 'undefined' && chrome.storage;

// Use proxy for backend calls when in dev server, direct URL for extension
const BACKEND_BASE_URL = isExtension 
  ? 'http://127.0.0.1:5000'
  : import.meta.env.VITE_BACKEND_URL || 'http://127.0.0.1:5000';

console.log(`🔗 API Backend: ${BACKEND_BASE_URL} (Extension: ${isExtension})`);

async function apiPost(path, body) {
  try {
    console.log(`📤 POST ${BACKEND_BASE_URL}${path}`, body);
    
    const response = await fetch(`${BACKEND_BASE_URL}${path}`, {
      method: "POST",
      headers: { 
        "Content-Type": "application/json",
        "Accept": "application/json"
      },
      body: JSON.stringify(body),
    });
    
    console.log(`📥 Response Status: ${response.status}`);
    
    const data = await response.json();
    console.log(`📥 Response Data:`, data);
    
    if (!response.ok) {
      throw new Error(data.error || `Backend request failed with status ${response.status}`);
    }
    return data;
  } catch (err) {
    console.error(`❌ API Error:`, err);
    throw err;
  }
}

export async function extractProfileFromResume({ fileName, fileType, fileData, apiKey, model }) {
  return apiPost("/ai/extract", { fileName, fileType, fileData, apiKey, model });
}

export async function mapProfileToFields({ profile, fields, siteContext, apiKey, model }) {
  return apiPost("/ai/map", { profile, fields, siteContext, apiKey, model });
}
