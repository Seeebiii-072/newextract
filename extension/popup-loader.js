console.log("🚀 FormGenius AI Extension Popup Loading");

// Try multiple common Vite dev ports so popup can connect when Vite picks another port
const vitePorts = [5173, 5174, 5175, 5176];
let tried = 0;

function tryLoadFromPort(index) {
  if (index >= vitePorts.length) {
    console.error("❌ Development server not detected on tried ports");
    showError(
      "Cannot connect to development server",
      "Make sure to start the frontend development server:\n\ncd frontend\nnpm run dev"
    );
    return;
  }

  const port = vitePorts[index];
  const src = `http://127.0.0.1:${port}/src/main.jsx`;
  console.log(`Trying Vite port ${port} -> ${src}`);

  // Create module script. If it fails to load, try next port.
  const script = document.createElement('script');
  script.type = 'module';
  script.src = src;
  script.onload = () => {
    console.log(`✅ Loaded app from port ${port}`);
  };
  script.onerror = () => {
    console.warn(`Failed to load from port ${port}, trying next`);
    script.remove();
    tryLoadFromPort(index + 1);
  };
  document.body.appendChild(script);
}

// Start attempting to load
tryLoadFromPort(0);
    
    function showError(title, message) {
      document.getElementById('root').innerHTML = `
        <div class="connection-error">
          <h2>⚠️ ${title}</h2>
          <p>${message || 'Please ensure the development server is running.'}</p>
          ${message ? `<code>${message}</code>` : ''}
          <p style="margin-top: 20px; font-size: 12px; color: #999;">
            Extension runs in development mode only. For production, build and package the extension.
          </p>
        </div>
      `;
    }
