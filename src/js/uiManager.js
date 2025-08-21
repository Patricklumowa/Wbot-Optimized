/**
 * WPlace Auto-Image UI Manager - Original UI Recreation
 * Recreates the exact original Auto-Image UI with all features and styling
 */

class UIManager {
  constructor() {
    this.isInitialized = false;
    this.eventListeners = new Map();
  }

  async initialize() {
    if (this.isInitialized) return;

    await this.detectLanguage();
    this.loadThemePreference();
    this.loadLanguagePreference();
    
    // Clean up existing UI
    this.cleanup();
    
    // Create original-style UI
    await this.createOriginalUI();
    
    this.isInitialized = true;
    console.log("✅ UI Manager initialized with original UI");
  }

  async createOriginalUI() {
    await this.detectLanguage();

    // Clean up any existing containers
    const existingContainer = document.getElementById("wplace-image-bot-container");
    const existingStats = document.getElementById("wplace-stats-container");
    const existingSettings = document.getElementById("wplace-settings-container");
    const existingResizeContainer = document.querySelector(".resize-container");
    const existingResizeOverlay = document.querySelector(".resize-overlay");

    if (existingContainer) existingContainer.remove();
    if (existingStats) existingStats.remove();
    if (existingSettings) existingSettings.remove();
    if (existingResizeContainer) existingResizeContainer.remove();
    if (existingResizeOverlay) existingResizeOverlay.remove();

    this.loadThemePreference();
    this.loadLanguagePreference();

    const theme = this.getCurrentTheme();

    // Load Font Awesome
    const fontAwesome = document.createElement("link");
    fontAwesome.rel = "stylesheet";
    fontAwesome.href = "https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css";
    document.head.appendChild(fontAwesome);

    // Load Google Fonts if needed
    if (theme.fontFamily.includes("Press Start 2P")) {
      const googleFonts = document.createElement("link");
      googleFonts.rel = "stylesheet";
      googleFonts.href = "https://fonts.googleapis.com/css2?family=Press+Start+2P&display=swap";
      document.head.appendChild(googleFonts);
    }

    // Apply original theme styles
    this.applyOriginalStyles(theme);
    
    // Create main container
    this.createMainContainer();
    
    // Create stats container
    this.createStatsContainer();
    
    // Setup event listeners and drag functionality
    this.setupEventListeners();
    this.setupDragFunctionality();
  }

  applyOriginalStyles(theme) {
    // Remove any existing theme styles
    const existingStyle = document.querySelector('[data-wplace-theme]');
    if (existingStyle) existingStyle.remove();

    const style = document.createElement("style");
    style.setAttribute("data-wplace-theme", "true");

    style.textContent = `
      ${theme.animations.glow
        ? `
      @keyframes neonGlow {
        0%, 100% {
          text-shadow: 0 0 5px currentColor, 0 0 10px currentColor, 0 0 15px currentColor;
        }
        50% {
          text-shadow: 0 0 2px currentColor, 0 0 5px currentColor, 0 0 8px currentColor;
        }
      }`
        : ""
      }

      ${theme.animations.pixelBlink
        ? `
      @keyframes pixelBlink {
        0%, 50% { opacity: 1; }
        51%, 100% { opacity: 0.7; }
      }`
        : ""
      }

      ${theme.animations.scanline
        ? `
      @keyframes scanline {
        0% { transform: translateY(-100%); }
        100% { transform: translateY(400px); }
      }`
        : ""
      }

      @keyframes pulse {
        0% { box-shadow: 0 0 0 0 rgba(0, 255, 0, 0.7); }
        70% { box-shadow: 0 0 0 10px rgba(0, 255, 0, 0); }
        100% { box-shadow: 0 0 0 0 rgba(0, 255, 0, 0); }
      }
      @keyframes slideIn {
        from { transform: translateY(-10px); opacity: 0; }
        to { transform: translateY(0); opacity: 1; }
      }
      @keyframes shimmer {
        0% { transform: translateX(-100%); }
        100% { transform: translateX(100%); }
      }
      @keyframes settingsSlideIn {
        from { transform: translate(-50%, -60%) scale(0.8); opacity: 0; }
        to { transform: translate(-50%, -50%) scale(1); opacity: 1; }
      }

      #wplace-image-bot-container {
        position: fixed;
        top: 20px;
        left: 20px;
        width: ${window.CONFIG.currentTheme === "Neon Retro" ? "280px" : "280px"};
        max-height: calc(100vh - 40px);
        background: ${window.CONFIG.currentTheme === "Classic Autobot"
          ? `linear-gradient(135deg, ${theme.primary} 0%, #1a1a1a 100%)`
          : theme.primary
        };
        border: ${theme.borderWidth} ${theme.borderStyle} ${window.CONFIG.currentTheme === "Classic Autobot" ? theme.accent : theme.text};
        border-radius: ${theme.borderRadius};
        padding: 0;
        box-shadow: ${theme.boxShadow};
        z-index: 9998;
        font-family: ${theme.fontFamily};
        color: ${theme.text};
        animation: slideIn 0.4s ease-out;
        overflow-y: auto;
        overflow-x: hidden;
        ${theme.backdropFilter ? `backdrop-filter: ${theme.backdropFilter};` : ""}
        transition: all 0.3s ease;
        user-select: none;
        ${window.CONFIG.currentTheme === "Neon Retro" ? "image-rendering: pixelated;" : ""}
      }

      ${theme.animations.scanline
        ? `
      #wplace-image-bot-container::before {
        content: '';
        position: absolute;
        top: 0;
        left: 0;
        right: 0;
        height: 2px;
        background: linear-gradient(90deg, transparent, ${theme.neon}, transparent);
        animation: scanline 3s linear infinite;
        z-index: 1;
        pointer-events: none;
      }`
        : ""
      }

      ${window.CONFIG.currentTheme === "Neon Retro"
        ? `
      #wplace-image-bot-container::after {
        content: '';
        position: absolute;
        top: 0;
        left: 0;
        right: 0;
        bottom: 0;
        background:
          repeating-linear-gradient(
            0deg,
            transparent,
            transparent 2px,
            rgba(0, 255, 65, 0.03) 2px,
            rgba(0, 255, 65, 0.03) 4px
          );
        pointer-events: none;
        z-index: 1;
      }`
        : ""
      }

      #wplace-image-bot-container.wplace-dragging {
        transition: none;
        box-shadow: 0 12px 40px rgba(0,0,0,0.8), 0 0 0 2px rgba(255,255,255,0.2);
        transform: scale(1.02);
        z-index: 9999;
      }
      #wplace-image-bot-container.wplace-minimized {
        width: 200px;
        height: auto;
        overflow: hidden;
      }
      #wplace-image-bot-container.wplace-compact {
        width: 240px;
      }

      /* Stats Container */
      #wplace-stats-container {
        position: fixed;
        top: 20px;
        left: 330px;
        width: ${window.CONFIG.currentTheme === "Neon Retro" ? "280px" : "280px"};
        max-height: calc(100vh - 40px);
        background: ${window.CONFIG.currentTheme === "Classic Autobot"
          ? `linear-gradient(135deg, ${theme.primary} 0%, #1a1a1a 100%)`
          : theme.primary
        };
        border: ${theme.borderWidth} ${theme.borderStyle} ${window.CONFIG.currentTheme === "Classic Autobot" ? theme.accent : theme.text};
        border-radius: ${theme.borderRadius};
        padding: 0;
        box-shadow: ${theme.boxShadow};
        z-index: 9997;
        font-family: ${theme.fontFamily};
        color: ${theme.text};
        animation: slideIn 0.4s ease-out;
        overflow-y: auto;
        ${theme.backdropFilter ? `backdrop-filter: ${theme.backdropFilter};` : ""}
        transition: all 0.3s ease;
        user-select: none;
        ${window.CONFIG.currentTheme === "Neon Retro" ? "image-rendering: pixelated;" : ""}
      }

      #wplace-stats-container.wplace-dragging {
        transition: none;
      }

      .wplace-header {
        padding: ${window.CONFIG.currentTheme === "Neon Retro" ? "8px 12px" : "8px 12px"};
        background: ${window.CONFIG.currentTheme === "Classic Autobot"
          ? `linear-gradient(135deg, ${theme.secondary} 0%, #2a2a2a 100%)`
          : theme.secondary
        };
        color: ${theme.highlight};
        font-size: ${window.CONFIG.currentTheme === "Neon Retro" ? "11px" : "13px"};
        font-weight: ${window.CONFIG.currentTheme === "Neon Retro" ? "normal" : "700"};
        display: flex;
        justify-content: space-between;
        align-items: center;
        cursor: move;
        user-select: none;
        border-bottom: ${window.CONFIG.currentTheme === "Neon Retro" ? "2px" : "1px"} solid ${window.CONFIG.currentTheme === "Classic Autobot" ? "rgba(255,255,255,0.1)" : theme.text};
        ${window.CONFIG.currentTheme === "Classic Autobot" ? "text-shadow: 0 1px 2px rgba(0,0,0,0.5);" : "text-transform: uppercase; letter-spacing: 1px;"}
        transition: background 0.2s ease;
        position: relative;
        z-index: 2;
        ${theme.animations.glow ? "animation: neonGlow 2s ease-in-out infinite alternate;" : ""}
      }

      .wplace-header-title {
        display: flex;
        align-items: center;
        gap: ${window.CONFIG.currentTheme === "Neon Retro" ? "6px" : "6px"};
      }

      .wplace-header-controls {
        display: flex;
        gap: ${window.CONFIG.currentTheme === "Neon Retro" ? "6px" : "6px"};
      }

      .wplace-header-btn {
        background: ${window.CONFIG.currentTheme === "Classic Autobot" ? "rgba(255,255,255,0.1)" : theme.accent};
        border: ${window.CONFIG.currentTheme === "Neon Retro" ? `2px solid ${theme.text}` : "none"};
        color: ${theme.text};
        cursor: pointer;
        border-radius: ${window.CONFIG.currentTheme === "Classic Autobot" ? "4px" : "0"};
        width: ${window.CONFIG.currentTheme === "Classic Autobot" ? "18px" : "auto"};
        height: ${window.CONFIG.currentTheme === "Classic Autobot" ? "18px" : "auto"};
        padding: ${window.CONFIG.currentTheme === "Neon Retro" ? "4px 6px" : "0"};
        font-size: ${window.CONFIG.currentTheme === "Neon Retro" ? "8px" : "10px"};
        display: flex;
        align-items: center;
        justify-content: center;
        transition: all 0.2s;
        font-family: ${theme.fontFamily};
        ${window.CONFIG.currentTheme === "Neon Retro" ? "image-rendering: pixelated;" : ""}
      }
      .wplace-header-btn:hover {
        background: ${window.CONFIG.currentTheme === "Classic Autobot" ? theme.accent : theme.text};
        color: ${window.CONFIG.currentTheme === "Classic Autobot" ? theme.text : theme.primary};
        transform: ${window.CONFIG.currentTheme === "Classic Autobot" ? "scale(1.1)" : "none"};
        ${window.CONFIG.currentTheme === "Neon Retro" ? `box-shadow: 0 0 10px ${theme.text};` : ""}
      }

      .wplace-content {
        padding: ${window.CONFIG.currentTheme === "Neon Retro" ? "12px" : "12px"};
        display: block;
        position: relative;
        z-index: 2;
      }
      .wplace-content.wplace-hidden {
        display: none;
      }

      .wplace-status-section {
        margin-bottom: 12px;
        padding: 8px;
        background: rgba(255,255,255,0.03);
        border-radius: ${theme.borderRadius};
        border: 1px solid rgba(255,255,255,0.1);
      }

      .wplace-section {
        margin-bottom: ${window.CONFIG.currentTheme === "Neon Retro" ? "12px" : "12px"};
        padding: 12px;
        background: rgba(255,255,255,0.03);
        border-radius: ${theme.borderRadius};
        border: 1px solid rgba(255,255,255,0.1);
      }

      .wplace-section-title {
        font-size: 11px;
        font-weight: 600;
        margin-bottom: 8px;
        color: ${theme.highlight};
        display: flex;
        align-items: center;
        gap: 6px;
        text-transform: uppercase;
        letter-spacing: 0.5px;
      }

      .wplace-controls {
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      .wplace-row {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 8px;
      }
      .wplace-row.single {
        grid-template-columns: 1fr;
      }

      .wplace-btn {
        padding: ${window.CONFIG.currentTheme === "Neon Retro" ? "12px 8px" : "8px 12px"};
        border: ${window.CONFIG.currentTheme === "Neon Retro" ? "2px solid" : "none"};
        border-radius: ${theme.borderRadius};
        font-weight: ${window.CONFIG.currentTheme === "Neon Retro" ? "normal" : "500"};
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: ${window.CONFIG.currentTheme === "Neon Retro" ? "8px" : "6px"};
        font-size: ${window.CONFIG.currentTheme === "Neon Retro" ? "8px" : "11px"};
        transition: all 0.3s ease;
        position: relative;
        overflow: hidden;
        font-family: ${theme.fontFamily};
        ${window.CONFIG.currentTheme === "Neon Retro" ? "text-transform: uppercase; letter-spacing: 1px; image-rendering: pixelated;" : ""}
        background: ${window.CONFIG.currentTheme === "Classic Autobot"
          ? `linear-gradient(135deg, ${theme.accent} 0%, #4a4a4a 100%)`
          : theme.accent
        };
        ${window.CONFIG.currentTheme === "Classic Autobot" ? "border: 1px solid rgba(255,255,255,0.1);" : ""}
      }

      ${window.CONFIG.currentTheme === "Classic Autobot"
        ? `
      .wplace-btn::before {
        content: '';
        position: absolute;
        top: 0;
        left: -100%;
        width: 100%;
        height: 100%;
        background: linear-gradient(90deg, transparent, rgba(255,255,255,0.1), transparent);
        transition: left 0.5s ease;
      }
      .wplace-btn:hover:not(:disabled)::before {
        left: 100%;
      }`
        : `
      .wplace-btn::before {
        content: '';
        position: absolute;
        top: 0;
        left: -100%;
        width: 100%;
        height: 100%;
        background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.2), transparent);
        transition: left 0.5s;
      }
      .wplace-btn:hover::before {
        left: 100%;
      }`
      }

      .wplace-btn:hover:not(:disabled) {
        transform: ${window.CONFIG.currentTheme === "Classic Autobot" ? "translateY(-1px)" : "none"};
        box-shadow: ${window.CONFIG.currentTheme === "Classic Autobot" ? "0 4px 12px rgba(0,0,0,0.4)" : "0 0 15px currentColor"};
        ${theme.animations.pixelBlink ? "animation: pixelBlink 0.5s infinite;" : ""}
      }
      .wplace-btn:active:not(:disabled) {
        transform: translateY(0);
      }

      .wplace-btn-primary {
        background: ${window.CONFIG.currentTheme === "Classic Autobot"
          ? `linear-gradient(135deg, ${theme.accent} 0%, #6a5acd 100%)`
          : theme.accent
        };
        color: ${theme.text};
        ${window.CONFIG.currentTheme === "Neon Retro" ? `border-color: ${theme.text};` : ""}
      }
      .wplace-btn-upload {
        background: ${window.CONFIG.currentTheme === "Classic Autobot"
          ? `linear-gradient(135deg, ${theme.secondary} 0%, #4a4a4a 100%)`
          : theme.purple || theme.secondary
        };
        color: ${theme.text};
        ${window.CONFIG.currentTheme === "Classic Autobot"
          ? `border: 1px dashed ${theme.highlight};`
          : `border-color: ${theme.text}; border-style: dashed;`
        }
      }
      .wplace-btn-start {
        background: ${window.CONFIG.currentTheme === "Classic Autobot"
          ? `linear-gradient(135deg, ${theme.success} 0%, #228b22 100%)`
          : theme.success
        };
        color: ${window.CONFIG.currentTheme === "Classic Autobot" ? "white" : theme.primary};
        ${window.CONFIG.currentTheme === "Neon Retro" ? `border-color: ${theme.success};` : ""}
      }
      .wplace-btn-stop {
        background: ${window.CONFIG.currentTheme === "Classic Autobot"
          ? `linear-gradient(135deg, ${theme.error} 0%, #dc143c 100%)`
          : theme.error
        };
        color: ${window.CONFIG.currentTheme === "Classic Autobot" ? "white" : theme.text};
        ${window.CONFIG.currentTheme === "Neon Retro" ? `border-color: ${theme.error};` : ""}
      }
      .wplace-btn-select {
        background: ${window.CONFIG.currentTheme === "Classic Autobot"
          ? `linear-gradient(135deg, ${theme.highlight} 0%, #9370db 100%)`
          : theme.highlight
        };
        color: ${window.CONFIG.currentTheme === "Classic Autobot" ? "white" : theme.primary};
        ${window.CONFIG.currentTheme === "Neon Retro" ? `border-color: ${theme.highlight};` : ""}
      }
      .wplace-btn-file {
        background: ${window.CONFIG.currentTheme === "Classic Autobot"
          ? "linear-gradient(135deg, #ff8c00 0%, #ff7f50 100%)"
          : theme.warning
        };
        color: ${window.CONFIG.currentTheme === "Classic Autobot" ? "white" : theme.primary};
        ${window.CONFIG.currentTheme === "Neon Retro" ? `border-color: ${theme.warning};` : ""}
      }
      .wplace-btn-overlay {
        background: ${window.CONFIG.currentTheme === "Classic Autobot"
          ? `linear-gradient(135deg, ${theme.accent} 0%, #4a4a4a 100%)`
          : theme.accent
        };
        color: ${theme.text};
        ${window.CONFIG.currentTheme === "Neon Retro" ? `border-color: ${theme.text};` : ""}
      }
      .wplace-btn-overlay.active {
        background: linear-gradient(135deg, #29b6f6 0%, #8e2de2 100%);
        box-shadow: 0 0 15px #8e2de2;
      }
      .wplace-btn:disabled {
        opacity: ${window.CONFIG.currentTheme === "Classic Autobot" ? "0.5" : "0.3"};
        cursor: not-allowed;
        transform: none !important;
        ${theme.animations.pixelBlink ? "animation: none !important;" : ""}
        box-shadow: none !important;
      }
      .wplace-btn:disabled::before {
        display: none;
      }

      .wplace-stats {
        background: ${window.CONFIG.currentTheme === "Classic Autobot" ? "rgba(255,255,255,0.03)" : theme.secondary};
        padding: ${window.CONFIG.currentTheme === "Neon Retro" ? "12px" : "8px"};
        border: ${window.CONFIG.currentTheme === "Neon Retro" ? `2px solid ${theme.text}` : "1px solid rgba(255,255,255,0.1)"};
        border-radius: ${theme.borderRadius};
        margin-bottom: ${window.CONFIG.currentTheme === "Neon Retro" ? "15px" : "8px"};
        ${window.CONFIG.currentTheme === "Neon Retro" ? "box-shadow: inset 0 0 10px rgba(0, 255, 65, 0.1);" : ""}
      }

      .wplace-stat-item {
        display: flex;
        justify-content: space-between;
        padding: ${window.CONFIG.currentTheme === "Neon Retro" ? "6px 0" : "4px 0"};
        font-size: ${window.CONFIG.currentTheme === "Neon Retro" ? "8px" : "11px"};
        border-bottom: 1px solid rgba(255,255,255,0.05);
        ${window.CONFIG.currentTheme === "Neon Retro" ? "text-transform: uppercase; letter-spacing: 1px;" : ""}
      }
      .wplace-stat-item:last-child {
        border-bottom: none;
      }
      .wplace-stat-label {
        display: flex;
        align-items: center;
        gap: 6px;
        opacity: 0.9;
        font-size: ${window.CONFIG.currentTheme === "Neon Retro" ? "8px" : "10px"};
      }
      .wplace-stat-value {
        font-weight: 600;
        color: ${theme.highlight};
      }

      .wplace-colors-section {
        margin-top: 10px;
        padding-top: 8px;
        border-top: 1px solid rgba(255,255,255,0.05);
      }

      .wplace-stat-colors-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(16px, 1fr));
        gap: 4px;
        margin-top: 8px;
        padding: 4px;
        background: rgba(0,0,0,0.2);
        border-radius: 4px;
        max-height: 80px;
        overflow-y: auto;
      }
      
      .wplace-stat-color-swatch {
        width: 16px;
        height: 16px;
        border-radius: 3px;
        border: 1px solid rgba(255,255,255,0.1);
        box-shadow: inset 0 0 2px rgba(0,0,0,0.5);
      }

      .wplace-progress {
        width: 100%;
        background: ${window.CONFIG.currentTheme === "Classic Autobot" ? "rgba(0,0,0,0.3)" : theme.secondary};
        border: ${window.CONFIG.currentTheme === "Neon Retro" ? `2px solid ${theme.text}` : "1px solid rgba(255,255,255,0.1)"};
        border-radius: ${theme.borderRadius};
        margin: ${window.CONFIG.currentTheme === "Neon Retro" ? "10px 0" : "8px 0"};
        overflow: hidden;
        height: ${window.CONFIG.currentTheme === "Neon Retro" ? "16px" : "6px"};
        position: relative;
      }

      ${window.CONFIG.currentTheme === "Neon Retro"
        ? `
      .wplace-progress::before {
        content: '';
        position: absolute;
        top: 0;
        left: 0;
        right: 0;
        bottom: 0;
        background:
          repeating-linear-gradient(
            45deg,
            transparent,
            transparent 2px,
            rgba(0, 255, 65, 0.1) 2px,
            rgba(0, 255, 65, 0.1) 4px
          );
        pointer-events: none;
      }`
        : ""
      }

      .wplace-progress-bar {
        height: ${window.CONFIG.currentTheme === "Neon Retro" ? "100%" : "6px"};
        background: ${window.CONFIG.currentTheme === "Classic Autobot"
          ? `linear-gradient(135deg, ${theme.highlight} 0%, #9370db 100%)`
          : `linear-gradient(90deg, ${theme.success}, ${theme.neon || theme.highlight})`
        };
        transition: width ${window.CONFIG.currentTheme === "Neon Retro" ? "0.3s" : "0.5s"} ease;
        position: relative;
        ${window.CONFIG.currentTheme === "Neon Retro" ? `box-shadow: 0 0 10px ${theme.success};` : ""}
      }

      .wplace-status {
        font-size: 11px;
        padding: 4px 0;
        text-align: center;
        border-radius: 4px;
        margin-bottom: 8px;
      }
      .status-default { color: ${theme.text}; }
      .status-loading { color: ${theme.warning}; }
      .status-success { color: ${theme.success}; }
      .status-error { color: ${theme.error}; }
      .status-painting { color: ${theme.highlight}; }

      .wplace-cooldown-control {
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      .wplace-slider-container {
        display: flex;
        align-items: center;
        gap: 8px;
      }
      .wplace-slider {
        flex: 1;
        height: 6px;
        background: rgba(255,255,255,0.2);
        border-radius: 3px;
        outline: none;
        -webkit-appearance: none;
      }
      .wplace-slider::-webkit-slider-thumb {
        -webkit-appearance: none;
        width: 16px;
        height: 16px;
        background: ${theme.highlight};
        border-radius: 50%;
        cursor: pointer;
        border: 2px solid ${theme.primary};
      }
      .wplace-slider::-moz-range-thumb {
        width: 16px;
        height: 16px;
        background: ${theme.highlight};
        border-radius: 50%;
        cursor: pointer;
        border: 2px solid ${theme.primary};
      }
    `;

    document.head.appendChild(style);
  }

  createMainContainer() {
    const container = document.createElement("div");
    container.id = "wplace-image-bot-container";
    container.innerHTML = `
      <div class="wplace-header">
        <div class="wplace-header-title">
          <i class="fas fa-image"></i>
          <span>${window.Utils.t("title")}</span>
        </div>
        <div class="wplace-header-controls">
          <button id="settingsBtn" class="wplace-header-btn" title="${window.Utils.t("settings")}">
            <i class="fas fa-cog"></i>
          </button>
          <button id="statsBtn" class="wplace-header-btn" title="Show Stats">
            <i class="fas fa-chart-bar"></i>
          </button>
          <button id="compactBtn" class="wplace-header-btn" title="Compact Mode">
            <i class="fas fa-compress"></i>
          </button>
          <button id="minimizeBtn" class="wplace-header-btn" title="${window.Utils.t("minimize")}">
            <i class="fas fa-minus"></i>
          </button>
        </div>
      </div>
      <div class="wplace-content">
        <!-- Status Section - Always visible -->
        <div class="wplace-status-section">
          <div id="statusText" class="wplace-status status-default">
            ${window.Utils.t("initMessage")}
          </div>
          <div class="wplace-progress">
            <div id="progressBar" class="wplace-progress-bar" style="width: 0%"></div>
          </div>
        </div>

        <!-- Image Section -->
        <div class="wplace-section">
          <div class="wplace-section-title">🖼️ Image Management</div>
          <div class="wplace-controls">
            <div class="wplace-row">
              <button id="uploadBtn" class="wplace-btn wplace-btn-upload">
                <i class="fas fa-upload"></i>
                <span>${window.Utils.t("uploadImage")}</span>
              </button>
              <button id="resizeBtn" class="wplace-btn wplace-btn-primary" disabled>
                <i class="fas fa-expand"></i>
                <span>${window.Utils.t("resizeImage")}</span>
              </button>
            </div>
            <div class="wplace-row single">
              <button id="selectPosBtn" class="wplace-btn wplace-btn-select" disabled>
                <i class="fas fa-crosshairs"></i>
                <span>${window.Utils.t("selectPosition")}</span>
              </button>
            </div>
          </div>
        </div>

        <!-- Control Section -->
        <div class="wplace-section">
          <div class="wplace-section-title">🎮 Painting Control</div>
          <div class="wplace-controls">
            <div class="wplace-row">
              <button id="startBtn" class="wplace-btn wplace-btn-start" disabled>
                <i class="fas fa-play"></i>
                <span>${window.Utils.t("startPainting")}</span>
              </button>
              <button id="stopBtn" class="wplace-btn wplace-btn-stop" disabled>
                <i class="fas fa-stop"></i>
                <span>${window.Utils.t("stopPainting")}</span>
              </button>
            </div>
            <div class="wplace-row single">
                <button id="toggleOverlayBtn" class="wplace-btn wplace-btn-overlay" disabled>
                    <i class="fas fa-eye"></i>
                    <span>${window.Utils.t("toggleOverlay")}</span>
                </button>
            </div>
          </div>
        </div>

        <!-- Cooldown Section -->
        <div class="wplace-section">
            <div class="wplace-section-title">⏱️ ${window.Utils.t("cooldownSettings")}</div>
            <div class="wplace-cooldown-control">
                <label id="cooldownLabel">${window.Utils.t("waitCharges")}:</label>
                <div class="wplace-slider-container">
                    <input type="range" id="cooldownSlider" class="wplace-slider" min="1" max="1" value="${window.state.cooldownChargeThreshold}">
                    <span id="cooldownValue" style="font-weight:bold; min-width: 20px; text-align: center;">${window.state.cooldownChargeThreshold}</span>
                </div>
            </div>
        </div>

        <!-- Data Section -->
        <div class="wplace-section">
          <div class="wplace-section-title">💾 Data Management</div>
          <div class="wplace-controls">
            <div class="wplace-row">
              <button id="saveBtn" class="wplace-btn wplace-btn-primary" disabled>
                <i class="fas fa-save"></i>
                <span>${window.Utils.t("saveData")}</span>
              </button>
              <button id="loadBtn" class="wplace-btn wplace-btn-primary">
                <i class="fas fa-folder-open"></i>
                <span>${window.Utils.t("loadData")}</span>
              </button>
            </div>
            <div class="wplace-row">
              <button id="saveToFileBtn" class="wplace-btn wplace-btn-file" disabled>
                <i class="fas fa-download"></i>
                <span>${window.Utils.t("saveToFile")}</span>
              </button>
              <button id="loadFromFileBtn" class="wplace-btn wplace-btn-file">
                <i class="fas fa-upload"></i>
                <span>${window.Utils.t("loadFromFile")}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    `;

    document.body.appendChild(container);
  }

  createStatsContainer() {
    const statsContainer = document.createElement("div");
    statsContainer.id = "wplace-stats-container";
    statsContainer.style.display = "none";
    statsContainer.innerHTML = `
      <div class="wplace-header">
        <div class="wplace-header-title">
          <i class="fas fa-chart-bar"></i>
          <span>Painting Stats</span>
        </div>
        <div class="wplace-header-controls">
          <button id="refreshChargesBtn" class="wplace-header-btn" title="Refresh Charges">
            <i class="fas fa-sync"></i>
          </button>
          <button id="closeStatsBtn" class="wplace-header-btn" title="Close Stats">
            <i class="fas fa-times"></i>
          </button>
        </div>
      </div>
      <div class="wplace-content">
        <div class="wplace-stats">
          <div id="statsArea">
            <div class="wplace-stat-item">
              <div class="wplace-stat-label"><i class="fas fa-info-circle"></i> ${window.Utils.t("initMessage")}</div>
            </div>
          </div>
        </div>
      </div>
    `;

    document.body.appendChild(statsContainer);
  }

  setupEventListeners() {
    // Main UI buttons - using original IDs
    this.addEventListeners({
      '#uploadBtn': () => this.handleUpload(),
      '#resizeBtn': () => this.handleResize(),
      '#toggleOverlayBtn': () => this.handleOverlay(),
      '#selectPosBtn': () => this.handleSelectPosition(),
      '#startBtn': () => this.handleStart(),
      '#stopBtn': () => this.handleStop(),
      '#saveBtn': () => this.handleSave(),
      '#loadBtn': () => this.handleLoad(),
      '#saveToFileBtn': () => this.handleSaveToFile(),
      '#loadFromFileBtn': () => this.handleLoadFromFile(),
      '#settingsBtn': () => this.showSettings(),
      '#statsBtn': () => this.toggleStats(),
      '#compactBtn': () => this.toggleCompact(),
      '#minimizeBtn': () => this.toggleMinimize(),
      '#closeStatsBtn': () => this.hideStats(),
      '#refreshChargesBtn': () => this.refreshCharges(),
      '#cooldownSlider': (e) => this.handleCooldownChange(e)
    });
  }

  addEventListeners(listeners) {
    Object.entries(listeners).forEach(([selector, handler]) => {
      const element = document.querySelector(selector);
      if (element) {
        const eventType = selector === '#cooldownSlider' ? 'input' : 'click';
        element.addEventListener(eventType, handler);
        this.eventListeners.set(selector, { element, handler, event: eventType });
      }
    });
  }

  // Original event handlers
  async handleUpload() {
    try {
      this.updateStatus("loadingImage", "loading");
      const imageDataUrl = await window.Utils.createImageUploader();
      
      if (imageDataUrl) {
        await this.processImage(imageDataUrl);
        this.updateButtons({ 
          resize: true, 
          selectPos: true,
          overlay: true 
        });
        this.updateStatus("imageUploaded", "success");
      }
    } catch (error) {
      console.error("Upload failed:", error);
      this.updateStatus("imageError", "error");
    }
  }

  handleResize() {
    if (!window.state.imageLoaded) return;
    this.showResizeModal();
  }

  handleOverlay() {
    if (window.overlayManager) {
      window.overlayManager.toggle();
      this.updateOverlayButton();
    }
  }

  handleSelectPosition() {
    if (!window.state.imageLoaded) return;
    this.startPositionSelection();
  }

  async handleStart() {
    if (!window.state.imageLoaded || !window.state.startPosition) {
      window.Utils.showAlert(window.Utils.t("missingRequirements"), "error");
      return;
    }
    
    await this.startPainting();
  }

  handleStop() {
    this.stopPainting();
  }

  handleSave() {
    if (window.Utils.saveProgress()) {
      window.Utils.showAlert(window.Utils.t("autoSaved"), "success");
    }
  }

  handleLoad() {
    const data = window.Utils.loadProgress();
    if (data) {
      window.Utils.restoreProgress(data);
      this.updateUI();
      window.Utils.showAlert(window.Utils.t("dataLoaded"), "success");
    } else {
      window.Utils.showAlert(window.Utils.t("noSavedData"), "warning");
    }
  }

  handleSaveToFile() {
    window.Utils.saveProgressToFile();
  }

  async handleLoadFromFile() {
    await window.Utils.loadProgressFromFile();
    this.updateUI();
  }

  handleCooldownChange(e) {
    const value = parseInt(e.target.value);
    window.state.cooldownChargeThreshold = value;
    document.getElementById('cooldownValue').textContent = value;
    
    // Save to localStorage
    try {
      localStorage.setItem('wplace-cooldown-threshold', value.toString());
    } catch (error) {
      console.warn('Failed to save cooldown threshold:', error);
    }
  }

  refreshCharges() {
    // Refresh charge count from WPlace
    if (window.wplaceService) {
      window.wplaceService.getCharges().then(charges => {
        window.state.currentCharges = charges;
        this.updateStats();
      });
    }
  }

  toggleCompact() {
    const container = document.querySelector('#wplace-image-bot-container');
    if (container) {
      container.classList.toggle('wplace-compact');
    }
  }

  toggleStats() {
    const statsContainer = document.querySelector('#wplace-stats-container');
    if (statsContainer) {
      const isVisible = statsContainer.style.display !== 'none';
      statsContainer.style.display = isVisible ? 'none' : 'block';
      
      if (!isVisible) {
        this.updateStats();
      }
    }
  }

  hideStats() {
    const statsContainer = document.querySelector('#wplace-stats-container');
    if (statsContainer) {
      statsContainer.style.display = 'none';
    }
  }

  toggleMinimize() {
    const container = document.querySelector('#wplace-image-bot-container');
    if (container) {
      container.classList.toggle('wplace-minimized');
      
      // Hide/show content
      const content = container.querySelector('.wplace-content');
      if (content) {
        if (container.classList.contains('wplace-minimized')) {
          content.classList.add('wplace-hidden');
        } else {
          content.classList.remove('wplace-hidden');
        }
      }
    }
  }

  // UI Update Methods
  updateStatus(messageKey, type = "default") {
    const statusElement = document.getElementById('statusText');
    if (statusElement) {
      statusElement.textContent = window.Utils.t(messageKey);
      statusElement.className = `wplace-status status-${type}`;
    }
  }

  updateButtons(states = {}) {
    const buttonMap = {
      resize: '#resizeBtn',
      overlay: '#toggleOverlayBtn', 
      selectPos: '#selectPosBtn',
      start: '#startBtn',
      stop: '#stopBtn',
      save: '#saveBtn',
      saveToFile: '#saveToFileBtn'
    };

    Object.entries(buttonMap).forEach(([key, selector]) => {
      const button = document.querySelector(selector);
      if (button && states[key] !== undefined) {
        button.disabled = !states[key];
      }
    });

    // Special handling for start/stop buttons
    if (states.running !== undefined) {
      const startBtn = document.querySelector('#startBtn');
      const stopBtn = document.querySelector('#stopBtn');
      
      if (startBtn && stopBtn) {
        startBtn.disabled = states.running;
        stopBtn.disabled = !states.running;
      }
    }
  }

  updateStats() {
    const statsArea = document.getElementById('statsArea');
    if (!statsArea) return;

    // Clear existing stats
    statsArea.innerHTML = '';

    // Add current stats
    const stats = [
      {
        icon: 'fas fa-image',
        label: 'Pixels Painted',
        value: `${window.state.paintedPixels || 0}/${window.state.totalPixels || 0}`
      },
      {
        icon: 'fas fa-battery-half',
        label: 'Current Charges',
        value: window.state.currentCharges?.toString() || '0'
      },
      {
        icon: 'fas fa-clock',
        label: 'Estimated Time',
        value: window.state.estimatedTime > 0 ? 
          window.Utils.formatTime(window.state.estimatedTime) : '--'
      },
      {
        icon: 'fas fa-tachometer-alt',
        label: 'Painting Speed',
        value: `${window.state.paintingSpeed || 5} px/s`
      }
    ];

    stats.forEach(stat => {
      const statItem = document.createElement('div');
      statItem.className = 'wplace-stat-item';
      statItem.innerHTML = `
        <div class="wplace-stat-label">
          <i class="${stat.icon}"></i> ${stat.label}
        </div>
        <div class="wplace-stat-value">${stat.value}</div>
      `;
      statsArea.appendChild(statItem);
    });

    // Update progress bar
    const progressBar = document.getElementById('progressBar');
    if (progressBar && window.state.totalPixels > 0) {
      const percentage = (window.state.paintedPixels / window.state.totalPixels) * 100;
      progressBar.style.width = `${percentage}%`;
    }

    // Update available colors if they exist
    this.updateAvailableColors();
  }

  updateAvailableColors() {
    // Find or create colors section in stats
    let colorsSection = document.querySelector('.wplace-colors-section');
    if (!colorsSection && window.state.availableColors) {
      const statsArea = document.getElementById('statsArea');
      if (statsArea) {
        colorsSection = document.createElement('div');
        colorsSection.className = 'wplace-colors-section';
        colorsSection.innerHTML = `
          <div class="wplace-section-title">
            <i class="fas fa-palette"></i>
            Available Colors
          </div>
          <div class="wplace-stat-colors-grid" id="availableColorsGrid">
          </div>
        `;
        statsArea.appendChild(colorsSection);
      }
    }

    const grid = document.getElementById('availableColorsGrid');
    if (!grid || !window.state.availableColors) return;

    grid.innerHTML = '';
    window.state.availableColors.forEach(color => {
      if (color.rgb) {
        const swatch = document.createElement('div');
        swatch.className = 'wplace-stat-color-swatch';
        swatch.style.backgroundColor = `rgb(${color.rgb.r}, ${color.rgb.g}, ${color.rgb.b})`;
        swatch.title = color.name;
        grid.appendChild(swatch);
      }
    });
  }

  updateOverlayButton() {
    const overlayBtn = document.querySelector('#toggleOverlayBtn');
    if (overlayBtn && window.overlayManager) {
      if (window.overlayManager.enabled) {
        overlayBtn.classList.add('active');
      } else {
        overlayBtn.classList.remove('active');
      }
    }
  }

  cleanup() {
    // Remove existing containers
    const existingElements = [
      "#wplace-image-bot-container",
      "#wplace-stats-container", 
      "#wplace-settings-container",
      ".resize-container",
      ".resize-overlay",
      "[data-wplace-theme]"
    ];

    existingElements.forEach(selector => {
      const element = document.querySelector(selector);
      if (element) element.remove();
    });

    // Clear event listeners
    this.eventListeners.clear();
  }

  setupDragFunctionality() {
    this.makeDraggable('#wplace-image-bot-container');
    this.makeDraggable('#wplace-stats-container');
  }

  makeDraggable(selector) {
    const element = document.querySelector(selector);
    if (!element) return;

    const header = element.querySelector('.wplace-header');
    if (!header) return;

    let isDragging = false;
    let startX, startY, startLeft, startTop;

    header.addEventListener('mousedown', (e) => {
      isDragging = true;
      element.classList.add('wplace-dragging');
      
      startX = e.clientX;
      startY = e.clientY;
      const rect = element.getBoundingClientRect();
      startLeft = rect.left;
      startTop = rect.top;
      
      e.preventDefault();
    });

    document.addEventListener('mousemove', (e) => {
      if (!isDragging) return;
      
      const newLeft = startLeft + (e.clientX - startX);
      const newTop = startTop + (e.clientY - startY);
      
      element.style.left = `${Math.max(0, Math.min(newLeft, window.innerWidth - element.offsetWidth))}px`;
      element.style.top = `${Math.max(0, Math.min(newTop, window.innerHeight - element.offsetHeight))}px`;
    });

    document.addEventListener('mouseup', () => {
      isDragging = false;
      element.classList.remove('wplace-dragging');
    });
  }

  // Modal and Settings Methods
  showSettings() {
    // Create settings modal with original styling
    this.createSettingsModal();
  }

  createSettingsModal() {
    // Remove existing modal if present
    const existing = document.getElementById('wplace-settings-container');
    if (existing) existing.remove();

    const settingsContainer = document.createElement("div");
    settingsContainer.id = "wplace-settings-container";
    settingsContainer.style.cssText = `
      position: fixed;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      border: none;
      border-radius: 16px;
      padding: 0;
      z-index: 10002;
      display: block;
      min-width: 420px;
      max-width: 480px;
      color: white;
      font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
      box-shadow: 0 20px 40px rgba(0,0,0,0.3), 0 0 0 1px rgba(255,255,255,0.1);
      backdrop-filter: blur(10px);
      overflow: hidden;
      animation: settingsSlideIn 0.4s ease-out;
    `;

    settingsContainer.innerHTML = `
      <div style="padding: 24px; border-bottom: 1px solid rgba(255,255,255,0.1);">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
          <h2 style="margin: 0; font-size: 20px; font-weight: 600;">${window.Utils.t("botSettings")}</h2>
          <button id="closeSettingsBtn" style="background: rgba(255,255,255,0.1); border: none; color: white; width: 32px; height: 32px; border-radius: 50%; cursor: pointer; display: flex; align-items: center; justify-content: center; font-size: 16px;">
            <i class="fas fa-times"></i>
          </button>
        </div>
        <p style="margin: 0; opacity: 0.8; font-size: 14px;">Configure bot behavior and appearance settings</p>
      </div>

      <div style="padding: 24px; max-height: 60vh; overflow-y: auto;">
        <div style="margin-bottom: 24px;">
          <h3 style="margin: 0 0 8px 0; font-size: 16px; font-weight: 600;">${window.Utils.t("themeSettings")}</h3>
          <p style="margin: 0 0 12px 0; opacity: 0.8; font-size: 13px;">${window.Utils.t("themeSettingsDesc")}</p>
          <select id="themeSelect" style="width: 100%; padding: 8px 12px; border: 1px solid rgba(255,255,255,0.2); border-radius: 6px; background: rgba(255,255,255,0.1); color: white; font-size: 14px;">
            <option value="Classic Autobot">Classic Autobot</option>
            <option value="Neon Retro">Neon Retro</option>
          </select>
        </div>

        <div style="margin-bottom: 24px;">
          <h3 style="margin: 0 0 8px 0; font-size: 16px; font-weight: 600;">${window.Utils.t("language")}</h3>
          <p style="margin: 0 0 12px 0; opacity: 0.8; font-size: 13px;">${window.Utils.t("languageSelectDesc")}</p>
          <select id="languageSelect" style="width: 100%; padding: 8px 12px; border: 1px solid rgba(255,255,255,0.2); border-radius: 6px; background: rgba(255,255,255,0.1); color: white; font-size: 14px;">
            <option value="en">English</option>
            <option value="ru">Русский</option>
            <option value="pt">Português</option>
            <option value="vi">Tiếng Việt</option>
            <option value="fr">Français</option>
            <option value="id">Bahasa Indonesia</option>
            <option value="tr">Türkçe</option>
          </select>
        </div>

        <div style="margin-bottom: 24px;">
          <h3 style="margin: 0 0 8px 0; font-size: 16px; font-weight: 600;">${window.Utils.t("paintingSpeed")}</h3>
          <div style="display: flex; align-items: center; gap: 10px; margin-top: 12px;">
            <input type="range" id="speedSlider" min="1" max="100" value="5" style="flex: 1; height: 6px; background: rgba(255,255,255,0.2); border-radius: 3px; outline: none; -webkit-appearance: none;">
            <span id="speedDisplay" style="min-width: 60px; text-align: center; font-weight: 600;">5 px/s</span>
          </div>
        </div>

        <div style="margin-bottom: 24px;">
          <h3 style="margin: 0 0 8px 0; font-size: 16px; font-weight: 600;">${window.Utils.t("autoCaptcha")}</h3>
          <p style="margin: 0 0 12px 0; opacity: 0.8; font-size: 13px;">${window.Utils.t("autoCaptchaDesc")}</p>
          <label style="display: flex; align-items: center; gap: 8px; cursor: pointer;">
            <input type="checkbox" id="autoCaptchaToggle" checked style="width: 16px; height: 16px;">
            <span>Enable Auto-CAPTCHA</span>
          </label>
        </div>
      </div>

      <div style="padding: 24px; border-top: 1px solid rgba(255,255,255,0.1); display: flex; gap: 12px; justify-content: flex-end;">
        <button id="applySettingsBtn" style="background: rgba(255,255,255,0.2); border: none; color: white; padding: 10px 20px; border-radius: 6px; cursor: pointer; font-weight: 600; display: flex; align-items: center; gap: 8px;">
          <i class="fas fa-check"></i>
          ${window.Utils.t("applySettings")}
        </button>
      </div>
    `;

    document.body.appendChild(settingsContainer);

    // Setup settings event listeners
    this.setupSettingsEventListeners();
    this.populateSettingsValues();
  }

  setupSettingsEventListeners() {
    const settingsListeners = {
      '#closeSettingsBtn': () => this.hideSettings(),
      '#applySettingsBtn': () => this.applySettings(),
      '#themeSelect': (e) => this.handleThemeChange(e),
      '#languageSelect': (e) => this.handleLanguageChange(e),
      '#speedSlider': (e) => this.handleSpeedChange(e)
    };

    Object.entries(settingsListeners).forEach(([selector, handler]) => {
      const element = document.querySelector(selector);
      if (element) {
        const eventType = selector.includes('Select') || selector.includes('Slider') ? 'input' : 'click';
        element.addEventListener(eventType, handler);
      }
    });
  }

  populateSettingsValues() {
    // Set current theme
    const themeSelect = document.getElementById('themeSelect');
    if (themeSelect) {
      themeSelect.value = window.CONFIG.currentTheme;
    }

    // Set current language
    const languageSelect = document.getElementById('languageSelect');
    if (languageSelect) {
      languageSelect.value = window.state.language;
    }

    // Set current speed
    const speedSlider = document.getElementById('speedSlider');
    const speedDisplay = document.getElementById('speedDisplay');
    if (speedSlider && speedDisplay) {
      speedSlider.value = window.state.paintingSpeed || 5;
      speedDisplay.textContent = `${speedSlider.value} px/s`;
    }
  }

  handleThemeChange(e) {
    const newTheme = e.target.value;
    if (window.CONFIG.THEMES[newTheme]) {
      window.CONFIG.currentTheme = newTheme;
      this.saveThemePreference();
      
      // Recreate UI with new theme
      this.hideSettings();
      setTimeout(() => {
        this.cleanup();
        this.initialize();
      }, 100);
    }
  }

  handleLanguageChange(e) {
    const newLanguage = e.target.value;
    if (window.TEXT[newLanguage]) {
      window.state.language = newLanguage;
      this.saveLanguagePreference();
      
      // Update UI text
      this.updateAllTranslations();
    }
  }

  handleSpeedChange(e) {
    const speed = parseInt(e.target.value);
    window.state.paintingSpeed = speed;
    const speedDisplay = document.getElementById('speedDisplay');
    if (speedDisplay) {
      speedDisplay.textContent = `${speed} px/s`;
    }
  }

  applySettings() {
    // Settings are applied in real-time, just close modal
    this.hideSettings();
    window.Utils.showAlert("Settings applied successfully", "success");
  }

  hideSettings() {
    const settingsContainer = document.getElementById('wplace-settings-container');
    if (settingsContainer) {
      settingsContainer.remove();
    }
  }

  showResizeModal() {
    // TODO: Implement resize modal (reuse original resize functionality)
    console.log("Resize modal - to be implemented");
  }

  // Helper Methods
  getCurrentTheme() {
    return window.CONFIG.THEMES[window.CONFIG.currentTheme];
  }

  saveThemePreference() {
    try {
      localStorage.setItem('wplace-theme', window.CONFIG.currentTheme);
    } catch (e) {
      console.warn('Failed to save theme preference:', e);
    }
  }

  loadThemePreference() {
    try {
      const saved = localStorage.getItem('wplace-theme');
      if (saved && window.CONFIG.THEMES[saved]) {
        window.CONFIG.currentTheme = saved;
      }
    } catch (e) {
      console.warn('Failed to load theme preference:', e);
    }
  }

  saveLanguagePreference() {
    try {
      localStorage.setItem('wplace-language', window.state.language);
    } catch (e) {
      console.warn('Failed to save language preference:', e);
    }
  }

  loadLanguagePreference() {
    try {
      const saved = localStorage.getItem('wplace-language');
      if (saved && window.TEXT[saved]) {
        window.state.language = saved;
      }
    } catch (e) {
      console.warn('Failed to load language preference:', e);
    }
  }

  async detectLanguage() {
    try {
      const browserLang = navigator.language.split('-')[0];
      if (window.TEXT[browserLang]) {
        window.state.language = browserLang;
      }
    } catch {
      window.state.language = 'en';
    }
  }

  updateAllTranslations() {
    // Update all text in the UI
    const elements = document.querySelectorAll('[data-i18n]');
    elements.forEach(element => {
      const key = element.getAttribute('data-i18n');
      element.textContent = window.Utils.t(key);
    });

    const titleElements = document.querySelectorAll('[data-i18n-title]');
    titleElements.forEach(element => {
      const key = element.getAttribute('data-i18n-title');
      element.title = window.Utils.t(key);
    });
  }

  // Placeholder methods for integration with main controller
  async processImage(imageDataUrl) {
    if (window.autoImageController) {
      return await window.autoImageController.processImage(imageDataUrl);
    }
    console.log("Processing image:", imageDataUrl);
  }

  startPositionSelection() {
    if (window.autoImageController) {
      return window.autoImageController.startPositionSelection();
    }
    console.log("Starting position selection");
  }

  async startPainting() {
    if (window.autoImageController) {
      return await window.autoImageController.startPainting();
    }
    console.log("Starting painting");
  }

  stopPainting() {
    if (window.autoImageController) {
      return window.autoImageController.stopPainting();
    }
    console.log("Stopping painting");
  }

  updateUI() {
    this.updateStats();
    this.updateButtons({
      resize: window.state.imageLoaded,
      overlay: window.state.imageLoaded,
      selectPos: window.state.imageLoaded,
      start: window.state.imageLoaded && window.state.startPosition,
      save: window.state.imageLoaded,
      saveToFile: window.state.imageLoaded,
      running: window.state.running
    });
  }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { UIManager };
} else if (typeof window !== 'undefined') {
  window.UIManager = UIManager;
}
