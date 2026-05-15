# 🚀 Extension Setup Guide

## Issue Fixed ✅
The extension now properly connects to localhost backend through the development server.

---

## Setup Steps (Do This Each Time)

### 1️⃣ **Start Backend** (Terminal 1)
```bash
cd backend
python app.py
```
You should see:
```
 * Running on http://127.0.0.1:5000
```

### 2️⃣ **Start Frontend Dev Server** (Terminal 2)
```bash
cd frontend
npm run dev
```
You should see:
```
  VITE v4.x.x  ready in xxx ms

  ➜  Local:   http://127.0.0.1:5173/
```

### 3️⃣ **Load Extension in Chrome**
1. Open Chrome and go to: `chrome://extensions/`
2. Enable **Developer Mode** (top right toggle)
3. Click **"Load unpacked"**
4. Select the `extension/` folder from this project
5. Extension should appear in your toolbar

### 4️⃣ **Open Extension Popup**
- Click the FormGenius AI extension icon in Chrome toolbar
- It will load the React app from localhost:5173
- You should see the profile setup page

---

## 🔍 Debugging Checklist

| Issue | Solution |
|-------|----------|
| **Popup shows "Cannot connect"** | Make sure both backend AND frontend are running |
| **Button disabled** | Select a file and enter API key |
| **"Could not extract text"** | Try a different file format (PDF → DOCX) |
| **Blank popup** | Check browser console (F12) for errors |
| **Slow response** | Normal - first request can take 10-30 seconds |

---

## 🔑 Get API Key
1. Visit [openrouter.ai](https://openrouter.ai)
2. Sign up (free tier available)
3. Copy your API key (`sk-or-v1-...`)
4. Paste in the extension

---

## What's Working Now ✨
- ✅ Parse resume from extension popup
- ✅ Extract profile data (name, email, CGPA, GitHub, etc.)
- ✅ Display and edit profile
- ✅ Save profile to Chrome storage
- ✅ CORS properly configured
- ✅ Better error messages

---

## File Changes Made
- ✅ `extension/manifest.json` - Added localhost permissions
- ✅ `extension/popup-new.html` - New popup that loads React app
- ✅ `frontend/vite.config.js` - Added CORS headers
- ✅ `frontend/src/api.js` - Enhanced logging and error handling
- ✅ `backend/app.py` - Improved CORS configuration

---

## Next Steps
Once profile setup works in extension:
1. Create form detection logic
2. Add auto-fill functionality
3. Build for production

