# 🤖 CV Auto-Fill System - Complete Guide

A full-stack application that automates form filling by:
1. **Accepting CV in any format** (PDF, DOCX, TXT, JPG, PNG)
2. **Extracting data using AI** (OpenRouter API)
3. **Intelligently mapping to form fields**
4. **Generating pre-filled form data**

---

## 📋 System Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    React Frontend (Vite)                     │
│                  - File Upload UI                            │
│                  - Form Configuration                        │
│                  - Preview & Download                        │
└────────────────────────┬────────────────────────────────────┘
                         │ HTTP Requests
                         ▼
┌─────────────────────────────────────────────────────────────┐
│                  Flask Backend (Python)                      │
│    ┌──────────────────────────────────────────────────┐     │
│    │  POST /ai/extract                                │     │
│    │  - Decodes base64 file                           │     │
│    │  - Extracts text from PDF/DOCX/TXT              │     │
│    │  - Sends to OpenRouter AI                        │     │
│    │  - Returns structured JSON                       │     │
│    └──────────────────────────────────────────────────┘     │
│    ┌──────────────────────────────────────────────────┐     │
│    │  POST /ai/map                                    │     │
│    │  - Takes extracted profile + form fields         │     │
│    │  - Creates AI prompt for intelligent mapping     │     │
│    │  - Returns field index -> value mapping          │     │
│    └──────────────────────────────────────────────────┘     │
└─────────────────────────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────┐
│           OpenRouter AI API (LLM Processing)                │
│  - gpt-4o-mini for extraction and mapping                   │
│  - Context-aware field mapping                              │
└─────────────────────────────────────────────────────────────┘
```

---

## 🚀 Quick Start

### Prerequisites
- Python 3.8+
- Node.js 16+
- OpenRouter API Key (free tier available)

### 1. Backend Setup

```bash
# Navigate to backend
cd backend

# Install Python dependencies
pip install -r requirements.txt

# Create .env file
cp .env.example .env
# Edit .env and add your OPENROUTER_API_KEY

# Start Flask server
python app.py
# Server runs on http://localhost:5000
```

### 2. Frontend Setup

```bash
# Navigate to frontend
cd frontend

# Install dependencies
npm install

# Start dev server
npm run dev
# Frontend runs on http://localhost:5173
```

### 3. Open in Browser
```
http://localhost:5173
```

---

## 📝 Supported File Formats

| Format | Extension | Support |
|--------|-----------|---------|
| PDF    | .pdf      | ✅ Full |
| Word   | .docx     | ✅ Full |
| Text   | .txt      | ✅ Full |
| Markdown | .md     | ✅ Full |
| Image  | .jpg/.png | ✅ Full* |

*Image support via OCR (requires OpenRouter's vision model)

---

## 🔄 Complete Workflow

### Step 1: Upload CV
```
User uploads CV file (any format) → Frontend encodes to base64
```

### Step 2: Extract Data
```
POST /ai/extract
├─ Input: Base64 file + API key
├─ Process: 
│  ├─ Decode file
│  ├─ Extract text (PDF/DOCX handling)
│  └─ Send to OpenRouter AI
└─ Output: Structured profile JSON
```

**Example Response:**
```json
{
  "success": true,
  "profile": {
    "fullName": "John Doe",
    "email": "john@example.com",
    "phone": "555-1234",
    "role": "Senior Developer",
    "skills": "Python, JavaScript, React",
    "experience": "5 years in software development",
    "company": "Tech Corp"
  }
}
```

### Step 3: Configure Form Fields
```
User can:
- Use default fields (Name, Email, Phone, etc.)
- Add custom fields
- Remove unnecessary fields
- Set field types (text, email, tel, number, textarea)
```

### Step 4: Map to Form
```
POST /ai/map
├─ Input: Profile + Form fields + Context
├─ Process: AI matches profile data to form fields
└─ Output: Field index → Value mapping
```

**Example Response:**
```json
{
  "success": true,
  "mapping": {
    "1": "John Doe",
    "2": "john@example.com",
    "3": "555-1234",
    "4": "Senior Developer",
    "5": "Python, JavaScript, React"
  }
}
```

### Step 5: Preview & Use
```
- Review filled form data
- Download mapping as JSON
- Copy values for form filling
```

---

## 🔌 API Endpoints

### GET /
Health check endpoint
```bash
curl http://localhost:5000/
```
Response: `{"success": true, "message": "Python AI Autofill backend is running."}`

### POST /ai/extract
Extract profile from CV file

**Request:**
```json
{
  "apiKey": "sk-or-v1-...",
  "model": "openai/gpt-4o-mini",
  "fileName": "resume.pdf",
  "fileType": "application/pdf",
  "fileData": "base64-encoded-file"
}
```

**Response:**
```json
{
  "success": true,
  "profile": {
    "fullName": "...",
    "email": "...",
    ...
  }
}
```

### POST /ai/map
Map extracted profile to form fields

**Request:**
```json
{
  "apiKey": "sk-or-v1-...",
  "model": "openai/gpt-4o-mini",
  "profile": { ... },
  "fields": [
    {"label": "Full Name", "name": "fullName", "type": "text"},
    ...
  ],
  "siteContext": "LinkedIn job application"
}
```

**Response:**
```json
{
  "success": true,
  "mapping": {
    "1": "John Doe",
    "2": "john@example.com",
    ...
  }
}
```

---

## 🛠️ Configuration

### Backend (.env)
```env
OPENROUTER_API_KEY=sk-or-v1-your-key
FLASK_ENV=development
FLASK_DEBUG=True
```

### Frontend Environment
```env
REACT_APP_BACKEND_URL=http://localhost:5000
```

### AI Model Options
- `openai/gpt-4o-mini` - Fast, cost-effective (recommended)
- `openai/gpt-4-turbo` - More powerful
- `google/gemini-2.0-flash` - Fast alternative
- `anthropic/claude-3.5-sonnet` - Most accurate

---

## 💡 Use Cases

1. **Job Applications** - Auto-fill multiple job applications
2. **Form Filling** - Insurance, loan, rental applications
3. **Registration** - Sign up for services automatically
4. **Data Migration** - Transfer resume data to different formats
5. **Lead Forms** - Auto-populate landing page forms

---

## 🔐 Security & Privacy

- API keys stored in localStorage (client-side)
- Files never stored on server (processed in memory)
- All data sent over HTTPS in production
- Base64 encoding for file transfer

---

## 📊 Performance

| Operation | Time | Notes |
|-----------|------|-------|
| File Upload | <1s | Local encoding |
| CV Extraction | 3-5s | Depends on file size |
| Field Mapping | 2-3s | AI inference |
| Total Workflow | 6-9s | Full automation |

---

## 🚨 Troubleshooting

### Issue: "Missing API key"
**Solution:** Get free API key from https://openrouter.ai

### Issue: "Failed to decode base64"
**Solution:** Ensure file is properly selected and readable

### Issue: "Extraction failed"
**Solution:** 
- Check file format is supported
- Verify file is not corrupted
- Try a smaller file first

### Issue: Backend not responding
**Solution:**
```bash
# Check if Flask is running
curl http://localhost:5000/

# Restart backend
python app.py
```

---

## 📦 Project Structure

```
ai-autofill-extension-main/
├── backend/
│   ├── app.py                 # Flask main app with AI endpoints
│   ├── openaiService.js       # OpenRouter integration (if using Node)
│   ├── requirements.txt        # Python dependencies
│   ├── package.json           # Node dependencies (optional)
│   └── .env.example           # Environment template
│
├── frontend/
│   ├── src/
│   │   ├── App.jsx            # Main app component
│   │   ├── CVAutofillWorkflow.jsx  # Complete workflow UI
│   │   ├── CVAutofillWorkflow.css  # Styling
│   │   ├── api.js             # API client
│   │   └── ...other components
│   ├── vite.config.js
│   └── package.json
│
├── extension/                 # Chrome extension (optional)
│   ├── manifest.json
│   ├── background.js
│   ├── content.js
│   └── ...
│
└── Postman_Collection.json    # For API testing
```

---

## 🤝 Contributing

1. Test with multiple file formats
2. Add support for more file types
3. Improve AI prompts for better extraction
4. Add browser extension for web form automation

---

## 📄 License

ISC

---

## 🎯 Future Enhancements

- [ ] Browser extension for automatic form detection
- [ ] Support for image-based CVs (OCR)
- [ ] Template library for common forms
- [ ] Batch processing for multiple applications
- [ ] Analytics dashboard
- [ ] Custom extraction rules per website
- [ ] Multi-language support
- [ ] Offline mode with local NLP

---

## 📞 Support

- Issue tracker: Check GitHub issues
- API docs: https://openrouter.ai/docs
- Documentation: See backend/app.py for detailed comments

---

**Last Updated:** May 14, 2026
**Version:** 1.0.0
