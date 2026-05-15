import { useState } from "react";
import CVAutofillWorkflow from "./CVAutofillWorkflow";
import AutoFillForm from "./AutoFillForm";
import "./App.css";

export default function App() {
  const [activeTab, setActiveTab] = useState("setup"); // "setup" or "autofill"

  return (
    <div className="app-container">
      {/* Tab Navigation */}
      <div className="tab-navigation">
        <button
          className={`tab-btn ${activeTab === "setup" ? "active" : ""}`}
          onClick={() => setActiveTab("setup")}
        >
          📋 Profile Setup
        </button>
        <button
          className={`tab-btn ${activeTab === "autofill" ? "active" : ""}`}
          onClick={() => setActiveTab("autofill")}
        >
          ⚡ Auto-Fill Forms
        </button>
      </div>

      {/* Tab Content */}
      <div className="tab-content">
        {activeTab === "setup" && <CVAutofillWorkflow />}
        {activeTab === "autofill" && <AutoFillForm />}
      </div>
    </div>
  );
}