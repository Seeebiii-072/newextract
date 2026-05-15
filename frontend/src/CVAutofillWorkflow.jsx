import React, { useState } from "react";
import { extractProfileFromResume } from "./api";
import "./CVAutofillWorkflow.css";

export default function CVAutofillWorkflow() {
  const [step, setStep] = useState(1); // 1: Upload, 2: Review & Edit, 3: Save Complete
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // File upload state
  const [file, setFile] = useState(null);
  const [apiKey, setApiKey] = useState(localStorage.getItem("openrouter_api_key") || "");

  // Extracted profile
  const [profile, setProfile] = useState({});
  const [editingProfile, setEditingProfile] = useState(false);
  const [profileImage, setProfileImage] = useState("");

  // File handler
  const handleFileUpload = (e) => {
    const uploadedFile = e.target.files[0];
    if (uploadedFile) {
      setFile(uploadedFile);
      setError("");
      setSuccess("");
    }
  };

  // Extract CV data
  const handleExtract = async () => {
    if (!file) {
      setError("❌ Please select a resume file");
      return;
    }
    if (!apiKey) {
      setError("❌ Please enter your OpenRouter API key");
      return;
    }

    setLoading(true);
    setError("");
    setSuccess("");

    try {
      const reader = new FileReader();
      reader.onload = async (e) => {
        try {
          const fileData = e.target.result.split(",")[1]; // base64
          const fileName = file.name;
          const fileType = file.type || "application/octet-stream";

          console.log("📤 Sending to backend:", { fileName, fileType, apiKey: apiKey.substring(0, 10) + "..." });

          const response = await extractProfileFromResume({
            fileName,
            fileType,
            fileData,
            apiKey,
            model: "openai/gpt-4o-mini",
          });

          console.log("📥 Backend response:", response);

          if (response.success) {
            setProfile(response.profile);
            // Extract and set profile image if available
            if (response.images && response.images.length > 0) {
              setProfileImage(`data:image/png;base64,${response.images[0].data}`);
            }
            setSuccess("✅ Resume parsed successfully!");
            setStep(2);
          } else {
            const errorMsg = response.error || "Extraction failed";
            console.error("❌ Backend error:", errorMsg);
            setError(`❌ ${errorMsg}`);
          }
        } catch (readerErr) {
          console.error("❌ File reading error:", readerErr);
          setError(`❌ File reading error: ${readerErr.message}`);
        }
      };
      reader.readAsDataURL(file);
    } catch (err) {
      console.error("❌ Error:", err);
      setError(`❌ Error: ${err.message || "An error occurred"}`);
    } finally {
      setLoading(false);
    }
  };

  // Update profile field
  const updateProfileField = (key, value) => {
    setProfile({ ...profile, [key]: value });
  };

  // Save Profile
  const handleSaveProfile = () => {
    if (!profile || Object.keys(profile).length === 0) {
      setError("No profile data to save");
      return;
    }

    const profileToSave = {
      ...profile,
      image: profileImage,
      savedAt: new Date().toISOString(),
    };

    chrome.storage.local.set({ userProfile: profileToSave }, () => {
      setSuccess("✅ Profile saved successfully!");
      setStep(3);
      // Also save to localStorage as backup
      localStorage.setItem("userProfile", JSON.stringify(profileToSave));
    });
  };

  // Save API key
  const saveApiKey = () => {
    const trimmedKey = apiKey.trim();
    setApiKey(trimmedKey);
    localStorage.setItem("openrouter_api_key", trimmedKey);
    setSuccess("✅ API key saved!");
  };

  return (
    <div className="cv-workflow-container">
      <h1>👤 Profile Setup</h1>
      <p className="subtitle">Parse your resume to auto-fill your profile</p>

      {/* Error & Success Messages */}
      {error && <div className="error-box">{error}</div>}
      {success && <div className="success-box">{success}</div>}

      {/* Step 1: Upload & Parse Resume */}
      {step === 1 && (
        <div className="step-card active">
          <h2>📄 Step 1: Parse Your Resume</h2>

          {/* API Key Input */}
          <div className="form-group">
            <label>OpenRouter API Key:</label>
            <div className="api-key-input">
              <input
                type="password"
                placeholder="sk-or-v1-..."
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value.trim())}
              />
              <button onClick={saveApiKey} className="btn-secondary">
                Save Key
              </button>
            </div>
            <p className="hint">
              Get your free API key at{" "}
              <a href="https://openrouter.ai" target="_blank" rel="noopener noreferrer">
                openrouter.ai
              </a>
            </p>
          </div>

          {/* File Upload */}
          <div className="form-group">
            <label>Select Resume File (PDF, DOCX, TXT, JPG, PNG):</label>
            <div className="file-input-wrapper">
              <input
                type="file"
                id="cv-file"
                onChange={handleFileUpload}
                accept=".pdf,.docx,.txt,.doc,.jpg,.jpeg,.png"
              />
              <label htmlFor="cv-file" className="file-label">
                {file ? `✓ ${file.name}` : "📁 Choose File"}
              </label>
            </div>
          </div>

          <button
            onClick={handleExtract}
            disabled={loading || !file || !apiKey}
            className="btn-primary"
          >
            {loading ? "⏳ Parsing Resume..." : "🚀 Parse Resume"}
          </button>
        </div>
      )}

      {/* Step 2: Review & Edit Profile */}
      {step === 2 && Object.keys(profile).length > 0 && (
        <div className="step-card active">
          <h2>👤 Step 2: Review Your Profile</h2>

          {/* Profile Image */}
          {profileImage && (
            <div className="profile-image-section">
              <img src={profileImage} alt="Profile" className="profile-image-preview" />
              <p className="image-label">Profile Photo</p>
            </div>
          )}

          {editingProfile ? (
            <div className="edit-form">
              {Object.entries(profile).map(([key, value]) => (
                <div key={key} className="form-group">
                  <label>{key === "github" || key === "linkedin" || key === "website" ? 
                    `${key.toUpperCase()} URL` : 
                    key.charAt(0).toUpperCase() + key.slice(1).replace(/([A-Z])/g, ' $1')}:
                  </label>
                  {key === "summary" || key === "experience" || key === "skills" ? (
                    <textarea
                      value={Array.isArray(value) ? value.join(", ") : value || ""}
                      onChange={(e) => updateProfileField(key, e.target.value)}
                      rows="4"
                      className="profile-textarea"
                    />
                  ) : (
                    <input
                      type={key === "email" ? "email" : key === "cgpa" || key === "yearsExp" ? "number" : "text"}
                      value={Array.isArray(value) ? value.join(", ") : value || ""}
                      onChange={(e) => updateProfileField(key, e.target.value)}
                      className="profile-input"
                    />
                  )}
                </div>
              ))}
              <button
                onClick={() => setEditingProfile(false)}
                className="btn-primary"
              >
                ✓ Done Editing
              </button>
            </div>
          ) : (
            <div className="profile-display">
              {Object.entries(profile).map(([key, value]) => (
                <div key={key} className="profile-item">
                  <strong>{key === "github" || key === "linkedin" || key === "website" ? 
                    `${key.toUpperCase()} URL` : 
                    key.charAt(0).toUpperCase() + key.slice(1).replace(/([A-Z])/g, ' $1')}:</strong>
                  {Array.isArray(value) ? (
                    <span>{value.join(", ") || "Not provided"}</span>
                  ) : key === "github" || key === "linkedin" || key === "website" ? (
                    <a href={value} target="_blank" rel="noopener noreferrer" className="profile-link">
                      {value || "Not provided"}
                    </a>
                  ) : (
                    <span>{value || "Not provided"}</span>
                  )}
                </div>
              ))}
              <button
                onClick={() => setEditingProfile(true)}
                className="btn-secondary"
              >
                ✎ Edit Profile
              </button>
            </div>
          )}

          <div className="step-actions">
            <button onClick={() => setStep(1)} className="btn-secondary">
              ← Upload Different Resume
            </button>
            <button
              onClick={handleSaveProfile}
              className="btn-primary"
            >
              💾 Save Profile
            </button>
          </div>
        </div>
      )}

      {/* Step 3: Success */}
      {step === 3 && (
        <div className="step-card active success-card">
          <h2>✅ Profile Saved Successfully!</h2>
          <p className="success-message">
            Your profile has been saved. You can now use the extension to auto-fill forms with your details.
          </p>
          <button
            onClick={() => {
              setStep(1);
              setFile(null);
              setProfile({});
              setProfileImage("");
              setSuccess("");
            }}
            className="btn-primary"
          >
            ➕ Parse Another Resume
          </button>
        </div>
      )}

      {/* Hint when no action */}
      {step === 1 && !file && (
        <div className="hint-box">
          💡 Select a resume file and click "Parse Resume" to get started
        </div>
      )}
    </div>
  );
}
