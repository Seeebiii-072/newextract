# ⚡ Quick Start Guide

## Get Running in 5 Minutes

### 1️⃣ **Start Backend (Python)**
```bash
cd backend
pip install -r requirements.txt
python app.py
```
✅ Server runs on `http://localhost:5000`

### 2️⃣ **Start Frontend (React)**
```bash
cd frontend
npm install
npm run dev
```
✅ App opens at `http://localhost:5173`

### 3️⃣ **Get OpenRouter API Key**
- Go to https://openrouter.ai
- Sign up (free)
- Copy your API key
- Paste in the app

### 4️⃣ **Test the System**
1. Click "📁 Choose File" and upload your CV (any format)
2. Click "🚀 Extract Data"
3. Review extracted information
4. Click "→ Next: Configure Form Fields"
5. Click "🔗 Map Profile to Form"
6. See your filled form preview!

---

## 📝 Example API Test (Postman)

### Extract CV
```
POST http://localhost:5000/ai/extract
Content-Type: application/json

{
  "apiKey": "sk-or-v1-YOUR-KEY",
  "fileName": "resume.pdf",
  "fileType": "application/pdf",
  "fileData": "base64-encoded-cv"
}
```

### Map to Form
```
POST http://localhost:5000/ai/map
Content-Type: application/json

{
  "apiKey": "sk-or-v1-YOUR-KEY",
  "profile": {
    "fullName": "John Doe",
    "email": "john@example.com"
  },
  "fields": [
    {"label": "Full Name", "name": "fullName", "type": "text"},
    {"label": "Email", "name": "email", "type": "email"}
  ]
}
```

---

## 🐛 Troubleshooting

| Problem | Solution |
|---------|----------|
| Backend won't start | Make sure port 5000 is free: `lsof -i :5000` |
| Frontend won't start | Try `npm install` again, check Node version |
| "API key invalid" | Get new key from openrouter.ai |
| File extraction fails | Try a smaller file first, check format |

---

## 🎯 What's Happening Behind the Scenes

1. **Frontend** (React) → Reads your CV file
2. **Encodes** file as base64
3. **Sends** to **Backend** (Flask)
4. **Backend** → Decodes file, extracts text
5. **Sends** to **OpenRouter AI** for smart extraction
6. **Returns** structured profile data
7. **Maps** profile fields to form fields using AI
8. **Shows** preview with auto-filled values

---

## 💾 Your API Key is Safe

- Stored only in your browser's localStorage
- Never sent to our servers
- Only used to call OpenRouter API directly
- You can clear it anytime

---

## 🚀 Next Steps

- [ ] Test with your real CV
- [ ] Customize form fields for your needs
- [ ] Download mapping as JSON
- [ ] Use in browser extension (coming soon)
- [ ] Set up batch processing for multiple forms

---

**Questions?** Check `README_COMPLETE_SYSTEM.md` for detailed documentation
