import React, { useState, useEffect } from "react";

export default function AutoFillForm() {
  const [step, setStep] = useState(1); // 1: Profile setup, 2: Form detection, 3: Auto-fill preview
  const [profile, setProfile] = useState(null);
  const [detectedFields, setDetectedFields] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [fillResults, setFillResults] = useState(null);

  // Load saved profile on mount
  useEffect(() => {
    chrome.storage.local.get("userProfile", (data) => {
      if (data.userProfile) {
        setProfile(data.userProfile);
        setStep(2); // Move to form detection
      } else {
        setStep(1); // Show profile setup prompt
      }
    });
  }, []);

  // Detect form fields on current page
  const handleDetectFields = async () => {
    setLoading(true);
    setError("");
    setSuccess("");

    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      
      // helper: send message, inject content script if no receiver
      async function sendMessageWithInject(tabId, message) {
        return new Promise((resolve) => {
          chrome.tabs.sendMessage(tabId, message, async (response) => {
            if (chrome.runtime.lastError) {
              const errMsg = chrome.runtime.lastError.message || "";
              // If no receiver, try injecting content script then resend
              if (errMsg.includes("Receiving end does not exist") || errMsg.includes("Could not establish connection")) {
                try {
                  await new Promise((resExec) => {
                    chrome.scripting.executeScript({ target: { tabId }, files: ["content-v2.js"] }, () => resExec());
                  });
                } catch (injectErr) {
                  resolve({ success: false, error: "Failed to inject content script: " + injectErr.message });
                  return;
                }
                // resend
                chrome.tabs.sendMessage(tabId, message, (resp2) => {
                  if (chrome.runtime.lastError) {
                    resolve({ success: false, error: chrome.runtime.lastError.message });
                  } else {
                    resolve(resp2);
                  }
                });
              } else {
                resolve({ success: false, error: errMsg });
              }
            } else {
              resolve(response);
            }
          });
        });
      }

      const response = await sendMessageWithInject(tab.id, { type: "DETECT_FIELDS" });

      if (!response) {
        setError("No response from page - content script may not be loaded");
        return;
      }

      if (response.success) {
        setDetectedFields(response.fields);
        setSuccess(`Found ${response.fields.length} form fields`);
        setStep(3);
      } else {
        setError(response.error || "Failed to detect fields");
      }
    } catch (err) {
      setError(`❌ ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  // Auto-fill the detected form with profile data
  const handleAutoFill = async () => {
    setLoading(true);
    setError("");
    setSuccess("");

    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

      // Try send, injecting content script if needed
      async function sendMessageWithInject(tabId, message) {
        return new Promise((resolve) => {
          chrome.tabs.sendMessage(tabId, message, async (response) => {
            if (chrome.runtime.lastError) {
              const errMsg = chrome.runtime.lastError.message || "";
              if (errMsg.includes("Receiving end does not exist") || errMsg.includes("Could not establish connection")) {
                try {
                  await new Promise((resExec) => {
                    chrome.scripting.executeScript({ target: { tabId }, files: ["content-v2.js"] }, () => resExec());
                  });
                } catch (injectErr) {
                  resolve({ success: false, error: "Failed to inject content script: " + injectErr.message });
                  return;
                }
                chrome.tabs.sendMessage(tabId, message, (resp2) => {
                  if (chrome.runtime.lastError) {
                    resolve({ success: false, error: chrome.runtime.lastError.message });
                  } else {
                    resolve(resp2);
                  }
                });
              } else {
                resolve({ success: false, error: errMsg });
              }
            } else {
              resolve(response);
            }
          });
        });
      }

      const response = await sendMessageWithInject(tab.id, { type: "AUTO_FILL", profile });

      if (!response) {
        setError("No response from page - content script may not be loaded");
        return;
      }

      if (response.success) {
        const { filled, total } = response.result;
        setFillResults({ filled, total });
        setSuccess(`Filled ${filled}/${total} fields successfully!`);
      } else {
        setError(response.error || "Failed to auto-fill form");
      }
    } catch (err) {
      setError(`❌ ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const goBackToSetup = () => {
    setStep(1);
    setDetectedFields([]);
    setFillResults(null);
    setSuccess("");
    setError("");
  };

  return (
    <div style={styles.container}>
      {/* Header */}
      <div style={styles.header}>
        <h1 style={styles.title}>👤 FormGenius AI</h1>
        <p style={styles.subtitle}>Auto-fill forms with your profile</p>
      </div>

      {/* Error & Success Messages */}
      {error && <div style={styles.errorBox}>{error}</div>}
      {success && <div style={styles.successBox}>{success}</div>}

      {/* Step 1: Profile Setup */}
      {step === 1 && (
        <div style={styles.card}>
          <h2>📋 Set Up Your Profile First</h2>
          <p>
            Open the extension and save your profile from your resume. Once saved, you can auto-fill forms on any website!
          </p>
          <button 
            onClick={() => chrome.runtime.openOptionsPage?.()}
            style={styles.btnPrimary}
          >
            📝 Go to Profile Setup
          </button>
        </div>
      )}

      {/* Step 2: Form Detection */}
      {step === 2 && profile && (
        <div style={styles.card}>
          <h2>🔍 Detect Form Fields</h2>
          <p style={styles.infoText}>
            Profile: <strong>{profile.fullName || profile.firstName || "User"}</strong>
          </p>
          <button
            onClick={handleDetectFields}
            disabled={loading}
            style={{ ...styles.btnPrimary, opacity: loading ? 0.6 : 1 }}
          >
            {loading ? "⏳ Scanning..." : "🔎 Detect Form Fields"}
          </button>
        </div>
      )}

      {/* Step 3: Auto-fill Preview */}
      {step === 3 && (
        <div style={styles.card}>
          <h2>📝 Form Fields Detected</h2>
          <div style={styles.fieldsList}>
            <p><strong>Found {detectedFields.length} fillable fields:</strong></p>
            <ul style={styles.ul}>
              {detectedFields.slice(0, 5).map((field) => (
                <li key={field.index}>
                  {field.label || field.name || `Field ${field.index}`}
                </li>
              ))}
              {detectedFields.length > 5 && (
                <li style={styles.moreItems}>
                  +{detectedFields.length - 5} more fields
                </li>
              )}
            </ul>
          </div>

          <button
            onClick={handleAutoFill}
            disabled={loading}
            style={{ ...styles.btnPrimary, opacity: loading ? 0.6 : 1 }}
          >
            {loading ? "⏳ Filling..." : "⚡ Auto-Fill Form"}
          </button>

          <button
            onClick={handleDetectFields}
            disabled={loading}
            style={styles.btnSecondary}
          >
            🔄 Re-detect Fields
          </button>
        </div>
      )}

      {/* Results */}
      {fillResults && (
        <div style={styles.card}>
          <h2>✅ Form Filled!</h2>
          <div style={styles.resultBox}>
            <p style={styles.resultText}>
              Successfully filled <strong>{fillResults.filled}/{fillResults.total}</strong> fields
            </p>
          </div>
          <button onClick={handleDetectFields} style={styles.btnPrimary}>
            🔎 Detect Another Form
          </button>
          <button onClick={goBackToSetup} style={styles.btnSecondary}>
            ← Back to Setup
          </button>
        </div>
      )}
    </div>
  );
}

const styles = {
  container: {
    width: "800px",
    padding: "20px",
    fontFamily: '"Segoe UI", Tahoma, Geneva, Verdana, sans-serif',
    background: "#f5f5f5",
    minHeight: "400px",
  },
  header: {
    textAlign: "center",
    marginBottom: "20px",
    paddingBottom: "15px",
    borderBottom: "2px solid #667eea",
  },
  title: {
    margin: "0 0 5px 0",
    fontSize: "24px",
    color: "#333",
  },
  subtitle: {
    margin: "0",
    color: "#666",
    fontSize: "14px",
  },
  card: {
    background: "white",
    borderRadius: "8px",
    padding: "20px",
    marginBottom: "15px",
    boxShadow: "0 2px 8px rgba(0,0,0,0.1)",
  },
  errorBox: {
    background: "#ffe5e5",
    color: "#d32f2f",
    padding: "12px",
    borderRadius: "6px",
    marginBottom: "15px",
    border: "1px solid #d32f2f",
  },
  successBox: {
    background: "#e8f5e9",
    color: "#388e3c",
    padding: "12px",
    borderRadius: "6px",
    marginBottom: "15px",
    border: "1px solid #388e3c",
  },
  infoText: {
    color: "#666",
    marginBottom: "15px",
  },
  fieldsList: {
    background: "#f9f9f9",
    padding: "15px",
    borderRadius: "6px",
    marginBottom: "15px",
    border: "1px solid #ddd",
  },
  ul: {
    margin: "10px 0 0 20px",
    padding: 0,
  },
  moreItems: {
    color: "#999",
    fontStyle: "italic",
  },
  resultBox: {
    background: "#e8f5e9",
    padding: "15px",
    borderRadius: "6px",
    textAlign: "center",
    marginBottom: "15px",
  },
  resultText: {
    margin: 0,
    fontSize: "16px",
    color: "#388e3c",
  },
  btnPrimary: {
    width: "100%",
    padding: "12px",
    background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
    color: "white",
    border: "none",
    borderRadius: "6px",
    fontSize: "14px",
    fontWeight: "600",
    cursor: "pointer",
    marginBottom: "10px",
  },
  btnSecondary: {
    width: "100%",
    padding: "12px",
    background: "#f0f0f0",
    color: "#333",
    border: "1px solid #ddd",
    borderRadius: "6px",
    fontSize: "14px",
    fontWeight: "600",
    cursor: "pointer",
  },
};
