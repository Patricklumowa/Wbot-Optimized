/**
 * WPlace Auto-Image HTML Templates
 * Contains all HTML templates for UI components
 */

const HTML_TEMPLATES = {
  // Main container template
  mainContainer: `
    <div class="wplace-header">
      <div class="wplace-header-title">
        <i class="fas fa-image"></i>
        <span data-i18n="title">WPlace Auto-Image</span>
      </div>
      <div class="wplace-header-controls">
        <button id="settingsBtn" class="wplace-header-btn" data-i18n-title="settings">
          <i class="fas fa-cog"></i>
        </button>
        <button id="statsBtn" class="wplace-header-btn" title="Show Stats">
          <i class="fas fa-chart-bar"></i>
        </button>
        <button id="minimizeBtn" class="wplace-header-btn" title="Minimize">
          <i class="fas fa-minus"></i>
        </button>
      </div>
    </div>
    <div class="wplace-content" id="mainContent">
      <div class="wplace-status-section">
        <div id="statusMessage" data-i18n="initMessage">Click 'Upload Image' to begin</div>
      </div>
      
      <div class="wplace-section">
        <div class="wplace-section-title">
          <i class="fas fa-upload"></i>
          <span data-i18n="uploadImage">Upload Image</span>
        </div>
        <div class="wplace-controls">
          <div class="wplace-row single">
            <button id="uploadBtn" class="wplace-btn wplace-btn-upload">
              <i class="fas fa-upload"></i>
              <span data-i18n="uploadImage">Upload Image</span>
            </button>
          </div>
          <div class="wplace-row">
            <button id="resizeBtn" class="wplace-btn wplace-btn-primary" disabled>
              <i class="fas fa-expand-arrows-alt"></i>
              <span data-i18n="resizeImage">Resize</span>
            </button>
            <button id="overlayBtn" class="wplace-btn wplace-btn-primary" disabled>
              <i class="fas fa-layer-group"></i>
              <span data-i18n="toggleOverlay">Overlay</span>
            </button>
          </div>
        </div>
      </div>

      <div class="wplace-section">
        <div class="wplace-section-title">
          <i class="fas fa-crosshairs"></i>
          <span data-i18n="selectPosition">Position</span>
        </div>
        <div class="wplace-controls">
          <div class="wplace-row single">
            <button id="selectPositionBtn" class="wplace-btn wplace-btn-select" disabled>
              <i class="fas fa-crosshairs"></i>
              <span data-i18n="selectPosition">Select Position</span>
            </button>
          </div>
        </div>
      </div>

      <div class="wplace-section">
        <div class="wplace-section-title">
          <i class="fas fa-paint-brush"></i>
          <span data-i18n="automation">Painting</span>
        </div>
        <div class="wplace-controls">
          <div class="wplace-row">
            <button id="startBtn" class="wplace-btn wplace-btn-start" disabled>
              <i class="fas fa-play"></i>
              <span data-i18n="startPainting">Start</span>
            </button>
            <button id="stopBtn" class="wplace-btn wplace-btn-stop" disabled style="display: none;">
              <i class="fas fa-stop"></i>
              <span data-i18n="stopPainting">Stop</span>
            </button>
          </div>
        </div>
      </div>

      <div class="wplace-section">
        <div class="wplace-section-title">
          <i class="fas fa-save"></i>
          <span data-i18n="dataManager">Data Manager</span>
        </div>
        <div class="wplace-controls">
          <div class="wplace-row">
            <button id="saveBtn" class="wplace-btn wplace-btn-file">
              <i class="fas fa-save"></i>
              <span data-i18n="saveData">Save</span>
            </button>
            <button id="loadBtn" class="wplace-btn wplace-btn-file">
              <i class="fas fa-folder-open"></i>
              <span data-i18n="loadData">Load</span>
            </button>
          </div>
          <div class="wplace-row">
            <button id="saveToFileBtn" class="wplace-btn wplace-btn-file">
              <i class="fas fa-download"></i>
              <span data-i18n="saveToFile">Export</span>
            </button>
            <button id="loadFromFileBtn" class="wplace-btn wplace-btn-file">
              <i class="fas fa-upload"></i>
              <span data-i18n="loadFromFile">Import</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  `,

  // Stats container template
  statsContainer: `
    <div class="wplace-header">
      <div class="wplace-header-title">
        <i class="fas fa-chart-bar"></i>
        <span data-i18n="progress">Progress</span>
      </div>
      <div class="wplace-header-controls">
        <button id="statsCloseBtn" class="wplace-header-btn" title="Hide Stats">
          <i class="fas fa-times"></i>
        </button>
      </div>
    </div>
    <div class="wplace-content">
      <div class="wplace-stats">
        <div class="wplace-stat-item">
          <div class="wplace-stat-label">
            <i class="fas fa-image"></i>
            <span data-i18n="pixels">Pixels</span>
          </div>
          <div class="wplace-stat-value" id="pixelsCount">0/0</div>
        </div>
        <div class="wplace-stat-item">
          <div class="wplace-stat-label">
            <i class="fas fa-battery-half"></i>
            <span data-i18n="charges">Charges</span>
          </div>
          <div class="wplace-stat-value" id="chargesCount">0</div>
        </div>
        <div class="wplace-stat-item">
          <div class="wplace-stat-label">
            <i class="fas fa-clock"></i>
            <span data-i18n="estimatedTime">Est. Time</span>
          </div>
          <div class="wplace-stat-value" id="estimatedTimeValue">--</div>
        </div>
        <div class="wplace-stat-item">
          <div class="wplace-stat-label">
            <i class="fas fa-tachometer-alt"></i>
            <span data-i18n="paintingSpeed">Speed</span>
          </div>
          <div class="wplace-stat-value" id="speedValue">5 px/s</div>
        </div>
      </div>

      <div class="wplace-progress">
        <div class="wplace-progress-bar" id="progressBar" style="width: 0%"></div>
      </div>

      <div class="wplace-colors-section">
        <div class="wplace-section-title">
          <i class="fas fa-palette"></i>
          <span>Available Colors</span>
        </div>
        <div class="wplace-stat-colors-grid" id="availableColorsGrid">
          <!-- Colors will be populated here -->
        </div>
      </div>
    </div>
  `,

  // Settings modal template
  settingsModal: `
    <div class="wplace-settings-overlay" id="settingsOverlay">
      <div class="wplace-settings-modal">
        <div class="wplace-settings-header">
          <h2 data-i18n="botSettings">Bot Settings</h2>
          <button class="wplace-settings-close" id="settingsCloseBtn">
            <i class="fas fa-times"></i>
          </button>
        </div>

        <div class="wplace-settings-section">
          <h3 data-i18n="themeSettings">Theme Settings</h3>
          <p data-i18n="themeSettingsDesc">Choose your preferred color theme for the interface.</p>
          <select id="themeSelect" class="wplace-select">
            <option value="Classic Autobot">Classic Autobot</option>
            <option value="Neon Retro">Neon Retro</option>
          </select>
        </div>

        <div class="wplace-settings-section">
          <h3 data-i18n="language">Language</h3>
          <p data-i18n="languageSelectDesc">Select your preferred language. Changes will take effect immediately.</p>
          <select id="languageSelect" class="wplace-select">
            <option value="en">English</option>
            <option value="ru">Русский</option>
            <option value="pt">Português</option>
            <option value="vi">Tiếng Việt</option>
            <option value="fr">Français</option>
            <option value="id">Bahasa Indonesia</option>
            <option value="tr">Türkçe</option>
          </select>
        </div>

        <div class="wplace-settings-section">
          <h3 data-i18n="paintingSpeed">Painting Speed</h3>
          <div style="display: flex; align-items: center; gap: 10px;">
            <input type="range" id="speedSlider" min="1" max="100" value="5" class="wplace-input" style="flex: 1;">
            <span id="speedDisplay">5 px/s</span>
          </div>
        </div>

        <div class="wplace-settings-section">
          <h3 data-i18n="cooldownSettings">Cooldown Settings</h3>
          <label class="wplace-label">
            <span data-i18n="waitCharges">Wait until charges reach:</span>
            <input type="number" id="chargeThreshold" min="1" max="10" value="1" class="wplace-input" style="width: 60px; margin-left: 10px;">
          </label>
        </div>

        <div class="wplace-settings-section">
          <h3 data-i18n="autoCaptcha">Auto-CAPTCHA Solver</h3>
          <p data-i18n="autoCaptchaDesc">Automatically generates Turnstile tokens using integrated generator.</p>
          <label class="wplace-label">
            <input type="checkbox" id="autoCaptchaToggle" checked class="wplace-checkbox">
            <span>Enable Auto-CAPTCHA</span>
          </label>
        </div>

        <div class="wplace-controls" style="margin-top: 20px;">
          <button id="applySettingsBtn" class="wplace-btn wplace-btn-primary">
            <i class="fas fa-check"></i>
            <span data-i18n="applySettings">Apply Settings</span>
          </button>
        </div>
      </div>
    </div>
  `,

  // Resize modal template
  resizeModal: `
    <div class="resize-overlay" id="resizeOverlay">
      <div class="resize-container">
        <h3 data-i18n="resizeImage">Resize Image</h3>
        <div class="resize-controls">
          <label>
            Width: <input type="number" id="resizeWidth" value="100" min="1" max="2000" class="wplace-input" style="width: 80px;">
          </label>
          <label>
            Height: <input type="number" id="resizeHeight" value="100" min="1" max="2000" class="wplace-input" style="width: 80px;">
          </label>
          <label class="wplace-label">
            <input type="checkbox" id="maintainAspectRatio" checked class="wplace-checkbox">
            Maintain Aspect Ratio
          </label>
        </div>
        
        <div style="margin-bottom: 15px;">
          <canvas id="resizePreview" class="resize-preview"></canvas>
        </div>

        <div class="wplace-section">
          <div class="wplace-section-title">
            <i class="fas fa-palette"></i>
            <span>Color Selection</span>
          </div>
          <div style="margin-bottom: 10px;">
            <label class="wplace-label">
              <input type="checkbox" id="showAllColorsToggle" class="wplace-checkbox">
              Show unavailable colors
            </label>
          </div>
          <div style="margin-bottom: 10px;">
            <button id="selectAllBtn" class="wplace-btn wplace-btn-primary" style="margin-right: 5px;">Select All</button>
            <button id="unselectAllBtn" class="wplace-btn wplace-btn-primary">Unselect All</button>
          </div>
          <div id="colors-container" style="max-height: 200px; overflow-y: auto;">
            <!-- Colors will be populated here -->
          </div>
        </div>

        <div class="wplace-controls">
          <button id="applyResizeBtn" class="wplace-btn wplace-btn-primary">
            <i class="fas fa-check"></i>
            Apply Resize
          </button>
          <button id="cancelResizeBtn" class="wplace-btn wplace-btn-stop">
            <i class="fas fa-times"></i>
            Cancel
          </button>
        </div>
      </div>
    </div>
  `,

  // Color item template (for color picker)
  colorItem: (colorInfo, isUnavailable = false) => {
    const rgb = `rgb(${colorInfo.rgb.r}, ${colorInfo.rgb.g}, ${colorInfo.rgb.b})`;
    const unavailableClass = isUnavailable ? 'unavailable' : '';
    const disabledAttr = isUnavailable ? 'disabled' : '';
    
    return `
      <div class="wplace-color-item">
        <button class="wplace-color-swatch ${unavailableClass}" 
                data-color-id="${colorInfo.id}" 
                data-color-name="${colorInfo.name}"
                style="background-color: ${rgb}"
                ${disabledAttr}>
        </button>
        <span class="wplace-color-name">${colorInfo.name}</span>
      </div>
    `;
  },

  // Alert template (for notifications)
  alert: (message, type = 'info') => {
    const icons = {
      info: 'fas fa-info-circle',
      success: 'fas fa-check-circle',
      warning: 'fas fa-exclamation-triangle',
      error: 'fas fa-times-circle'
    };
    
    const iconClass = icons[type] || icons.info;
    
    return `
      <div class="wplace-alert wplace-alert-${type}">
        <i class="${iconClass}"></i>
        <span>${message}</span>
      </div>
    `;
  }
};

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { HTML_TEMPLATES };
} else if (typeof window !== 'undefined') {
  window.HTML_TEMPLATES = HTML_TEMPLATES;
}
