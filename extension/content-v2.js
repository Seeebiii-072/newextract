/**
 * FormGenius AI - Content Script v2
 * Smart form detection and auto-filling for any website
 */

console.log("✅ FormGenius AI content script loaded");

// ─── CONFIGURATION ──────────────────────────────────────────────────────────

const CONFIG = {
  // Field type mapping - maps common label/placeholder patterns to profile fields
  FIELD_PATTERNS: {
    fullName: /^(full\s*name|name|full name|your name|نام|নাম|नाम)$/i,
    firstName: /^(first\s*name|first name|given name)$/i,
    lastName: /^(last\s*name|surname|family name|last name)$/i,
    email: /^(email|e-mail|email address|your email)$/i,
    phone: /^(phone|phone number|mobile|contact number|telephone)$/i,
    address: /^(address|street address|full address)$/i,
    city: /^(city|city\/town)$/i,
    linkedin: /^(linkedin|linkedin url|linkedin profile)$/i,
    github: /^(github|github url|github profile)$/i,
    website: /^(website|portfolio|personal website|web link)$/i,
    company: /^(company|company name|employer|organization)$/i,
    jobTitle: /^(job title|title|position|role|designation)$/i,
    skills: /^(skills|technical skills|expertise)$/i,
    experience: /^(experience|work experience|professional summary|bio|about)$/i,
    cgpa: /^(cgpa|gpa|grade|percentage)$/i,
    university: /^(university|college|school|institute)$/i,
    degree: /^(degree|qualification|course)$/i
  },

  // Profile field mapping to HTML input patterns
  PROFILE_TO_HTML: {
    fullName: ["name", "full_name", "fullname"],
    firstName: ["first_name", "firstname", "fname"],
    lastName: ["last_name", "lastname", "lname"],
    email: ["email"],
    phone: ["phone", "mobile", "phone_number"],
    address: ["address", "street_address"],
    city: ["city"],
    linkedin: ["linkedin", "linkedin_url"],
    github: ["github", "github_url"],
    website: ["website", "portfolio"],
    company: ["company", "employer"],
    jobTitle: ["job_title", "position", "role"],
    skills: ["skills"],
    experience: ["experience", "bio", "about"],
    cgpa: ["cgpa", "gpa"],
    university: ["university", "college"],
    degree: ["degree"]
  }
};

// ─── FIELD DETECTION ────────────────────────────────────────────────────────

function getVisibleInputs() {
  const selector = "input:not([type=hidden]):not([type=submit]):not([type=button]):not([type=reset]):not([type=file]):not([type=image]), textarea, select";
  return [...document.querySelectorAll(selector)].filter(el => {
    const rect = el.getBoundingClientRect();
    const style = window.getComputedStyle(el);
    return rect.width > 0 && rect.height > 0 &&
      style.visibility !== "hidden" &&
      style.display !== "none" &&
      style.opacity !== "0";
  });
}

function getLabelText(el) {
  // Try explicit label
  if (el.id) {
    const label = document.querySelector(`label[for="${el.id}"]`);
    if (label) return label.innerText.trim();
  }
  // Try wrapping label
  const parent = el.closest("label");
  if (parent) return parent.innerText.trim();
  // Try aria-label
  const ariaLabel = el.getAttribute("aria-label");
  if (ariaLabel) return ariaLabel.trim();
  // Try aria-labelledby
  const labelledBy = el.getAttribute("aria-labelledby");
  if (labelledBy) {
    const labelEl = document.getElementById(labelledBy);
    if (labelEl) return labelEl.innerText.trim();
  }
  // Try placeholder
  if (el.placeholder) return el.placeholder.trim();
  // Try name attribute
  if (el.name) return el.name.replace(/[_\-]/g, " ").trim();
  // Try preceding text
  const preceding = getPrecedingText(el);
  if (preceding) return preceding;

  return "unknown";
}

function getPrecedingText(el) {
  let node = el.previousSibling;
  while (node) {
    if (node.nodeType === Node.TEXT_NODE && node.textContent.trim()) {
      return node.textContent.trim();
    }
    if (node.nodeType === Node.ELEMENT_NODE) {
      const text = node.innerText?.trim();
      if (text && text.length < 100) return text;
    }
    node = node.previousSibling;
  }
  return "";
}

function getUniqueSelector(el, index) {
  if (el.id) return `#${CSS.escape(el.id)}`;
  if (el.getAttribute("aria-label")) return `[aria-label="${el.getAttribute("aria-label")}"]`;
  if (el.name) return `[name="${el.name}"]`;
  return `__fg_index_${index}`;
}

function detectAllFields() {
  const inputs = getVisibleInputs();
  return inputs.map((el, i) => ({
    index: i + 1,
    label: getLabelText(el),
    name: el.name || "",
    placeholder: el.placeholder || "",
    type: el.type || el.tagName.toLowerCase(),
    selector: getUniqueSelector(el, i),
    element: el
  }));
}

// ─── FIELD MATCHING ─────────────────────────────────────────────────────────

function guessProfileField(fieldLabel, fieldName) {
  const searchText = `${fieldLabel} ${fieldName}`.toLowerCase();

  // Try pattern matching
  for (const [profileKey, pattern] of Object.entries(CONFIG.FIELD_PATTERNS)) {
    if (pattern.test(fieldLabel) || pattern.test(fieldName)) {
      return profileKey;
    }
  }

  // Try exact name matching from CONFIG.PROFILE_TO_HTML
  for (const [profileKey, htmlNames] of Object.entries(CONFIG.PROFILE_TO_HTML)) {
    if (htmlNames.some(name => fieldName.toLowerCase().includes(name))) {
      return profileKey;
    }
  }

  return null;
}

// ─── FORM FILLING ───────────────────────────────────────────────────────────

function injectValue(el, value) {
  if (!el || value === undefined || value === null || value === "") return false;

  const tagName = el.tagName.toLowerCase();
  const valueStr = String(value);

  if (tagName === "select") {
    const options = [...el.options];
    const match = options.find(opt => 
      opt.value === valueStr || 
      opt.text.toLowerCase().includes(valueStr.toLowerCase())
    );
    if (match) {
      el.value = match.value;
      el.dispatchEvent(new Event("change", { bubbles: true }));
      return true;
    }
    return false;
  }

  if (tagName === "textarea" || (tagName === "input")) {
    el.value = valueStr;
    el.dispatchEvent(new Event("input", { bubbles: true }));
    el.dispatchEvent(new Event("change", { bubbles: true }));
    el.dispatchEvent(new Event("blur", { bubbles: true }));
    return true;
  }

  return false;
}

// ─── AUTO-FILL ORCHESTRATION ────────────────────────────────────────────────

async function autoFillForm(profile, fields) {
  let filled = 0;

  for (const field of fields) {
    const profileKey = guessProfileField(field.label, field.name);
    
    if (profileKey && profile[profileKey]) {
      const value = profile[profileKey];
      const success = injectValue(field.element, value);
      if (success) {
        filled++;
        console.log(`✅ Filled: ${field.label} = ${value}`);
      }
    }
  }

  return { filled, total: fields.length };
}

// ─── MESSAGE HANDLING ───────────────────────────────────────────────────────

chrome.runtime.onMessage.addListener((req, sender, sendResponse) => {
  console.log("📨 Content script received:", req.type);

  if (req.type === "DETECT_FIELDS") {
    const fields = detectAllFields();
    sendResponse({ success: true, fields });
    return true;
  }

  if (req.type === "AUTO_FILL") {
    const { profile } = req;
    const fields = detectAllFields();
    autoFillForm(profile, fields).then(result => {
      sendResponse({ success: true, result });
    }).catch(err => {
      sendResponse({ success: false, error: err.message });
    });
    return true;
  }

  return true;
});

console.log("✅ FormGenius AI content script ready for form detection and auto-fill");
