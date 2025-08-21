/**
 * WPlace Auto-Image UI Manager
 * Handles all UI creation, updates, and interactions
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
    
    // Load external dependencies
    await this.loadExternalResources();
    
    // Apply theme styles
    this.applyThemeStyles();
    
    // Create main UI
    this.createMainUI();
    this.createStatsUI();
    
    // Setup event listeners
    this.setupEventListeners();
    
    // Setup drag functionality
    this.setupDragFunctionality();
    
    this.isInitialized = true;
    console.log("✅ UI Manager initialized");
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

  async loadExternalResources() {
    // Load Font Awesome
    if (!document.querySelector('link[href*="font-awesome"]')) {
      const fontAwesome = document.createElement("link");
      fontAwesome.rel = "stylesheet";
      fontAwesome.href = "https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css";
      document.head.appendChild(fontAwesome);
    }

    // Load Google Fonts if needed
    const theme = this.getCurrentTheme();
    if (theme.fontFamily.includes("Press Start 2P") && !document.querySelector('link[href*="Press+Start+2P"]')) {
      const googleFonts = document.createElement("link");
      googleFonts.rel = "stylesheet";
      googleFonts.href = "https://fonts.googleapis.com/css2?family=Press+Start+2P&display=swap";
      document.head.appendChild(googleFonts);
    }
  }

  applyThemeStyles() {
    const theme = this.getCurrentTheme();
    const themeClass = window.CONFIG.currentTheme === "Neon Retro" ? "theme-neon-retro" : "theme-classic";
    
    // Create dynamic styles
    const style = document.createElement("style");
    style.setAttribute("data-wplace-theme", "true");
    
    style.textContent = this.generateThemeCSS(theme);
    document.head.appendChild(style);
    
    // Apply theme class to body
    document.body.classList.remove("theme-neon-retro", "theme-classic");
    document.body.classList.add(themeClass);
  }

  generateThemeCSS(theme) {
    return `
      /* Dynamic theme variables */
      :root {
        --wplace-primary: ${theme.primary};
        --wplace-secondary: ${theme.secondary};
        --wplace-accent: ${theme.accent};
        --wplace-text: ${theme.text};
        --wplace-highlight: ${theme.highlight};
        --wplace-success: ${theme.success};
        --wplace-error: ${theme.error};
        --wplace-warning: ${theme.warning};
        --wplace-border-radius: ${theme.borderRadius};
        --wplace-font-family: ${theme.fontFamily};
      }

      /* Apply theme colors */
      #wplace-image-bot-container,
      #wplace-stats-container {
        background: ${window.CONFIG.currentTheme === "Classic Autobot" 
          ? `linear-gradient(135deg, ${theme.primary} 0%, #1a1a1a 100%)` 
          : theme.primary};
        border: ${theme.borderWidth} ${theme.borderStyle} ${window.CONFIG.currentTheme === "Classic Autobot" ? theme.accent : theme.text};
        border-radius: var(--wplace-border-radius);
        box-shadow: ${theme.boxShadow};
        font-family: var(--wplace-font-family);
        color: var(--wplace-text);
        ${theme.backdropFilter ? `backdrop-filter: ${theme.backdropFilter};` : ""}
      }

      .wplace-header {
        background: ${window.CONFIG.currentTheme === "Classic Autobot"
          ? `linear-gradient(135deg, ${theme.secondary} 0%, #2a2a2a 100%)`
          : theme.secondary};
        color: var(--wplace-highlight);
        border-bottom: ${window.CONFIG.currentTheme === "Neon Retro" ? "2px" : "1px"} solid ${window.CONFIG.currentTheme === "Classic Autobot" ? "rgba(255,255,255,0.1)" : theme.text};
        font-size: ${window.CONFIG.currentTheme === "Neon Retro" ? "11px" : "13px"};
        font-weight: ${window.CONFIG.currentTheme === "Neon Retro" ? "normal" : "700"};
        ${window.CONFIG.currentTheme === "Classic Autobot" ? "text-shadow: 0 1px 2px rgba(0,0,0,0.5);" : "text-transform: uppercase; letter-spacing: 1px;"}
        ${theme.animations.glow ? "animation: neonGlow 2s ease-in-out infinite alternate;" : ""}
      }

      .wplace-header-btn {
        background: ${window.CONFIG.currentTheme === "Classic Autobot" ? "rgba(255,255,255,0.1)" : theme.accent};
        border: ${window.CONFIG.currentTheme === "Neon Retro" ? `2px solid ${theme.text}` : "none"};
        color: var(--wplace-text);
        border-radius: ${window.CONFIG.currentTheme === "Classic Autobot" ? "4px" : "0"};
        width: ${window.CONFIG.currentTheme === "Classic Autobot" ? "18px" : "auto"};
        height: ${window.CONFIG.currentTheme === "Classic Autobot" ? "18px" : "auto"};
        padding: ${window.CONFIG.currentTheme === "Neon Retro" ? "4px 6px" : "0"};
        font-size: ${window.CONFIG.currentTheme === "Neon Retro" ? "8px" : "10px"};
      }

      .wplace-section, .wplace-stats {
        border-radius: var(--wplace-border-radius);
      }

      .wplace-section-title {
        color: var(--wplace-highlight);
      }

      .wplace-stat-value {
        color: var(--wplace-highlight);
      }

      ${theme.animations.scanline ? `
      #wplace-image-bot-container::before {
        content: '';
        position: absolute;
        top: 0;
        left: 0;
        right: 0;
        height: 2px;
        background: linear-gradient(90deg, transparent, ${theme.neon || theme.highlight}, transparent);
        animation: scanline 3s linear infinite;
        z-index: 1;
        pointer-events: none;
      }` : ""}

      ${window.CONFIG.currentTheme === "Neon Retro" ? `
      #wplace-image-bot-container::after {
        content: '';
        position: absolute;
        top: 0;
        left: 0;
        right: 0;
        bottom: 0;
        background: repeating-linear-gradient(
          0deg,
          transparent,
          transparent 2px,
          rgba(0, 255, 65, 0.03) 2px,
          rgba(0, 255, 65, 0.03) 4px
        );
        pointer-events: none;
        z-index: 1;
      }` : ""}
    `;
  }

  createMainUI() {
    const container = document.createElement("div");
    container.id = "wplace-image-bot-container";
    container.innerHTML = window.HTML_TEMPLATES.mainContainer;
    
    document.body.appendChild(container);
    this.updateTranslations(container);
  }

  createStatsUI() {
    const container = document.createElement("div");
    container.id = "wplace-stats-container";
    container.style.display = "none"; // Hidden by default
    container.innerHTML = window.HTML_TEMPLATES.statsContainer;
    
    document.body.appendChild(container);
    this.updateTranslations(container);
  }

  setupEventListeners() {
    // Main UI buttons
    this.addEventListeners({
      '#uploadBtn': () => this.handleUpload(),
      '#resizeBtn': () => this.handleResize(),
      '#overlayBtn': () => this.handleOverlay(),
      '#selectPositionBtn': () => this.handleSelectPosition(),
      '#startBtn': () => this.handleStart(),
      '#stopBtn': () => this.handleStop(),
      '#saveBtn': () => this.handleSave(),
      '#loadBtn': () => this.handleLoad(),
      '#saveToFileBtn': () => this.handleSaveToFile(),
      '#loadFromFileBtn': () => this.handleLoadFromFile(),
      '#settingsBtn': () => this.showSettings(),
      '#statsBtn': () => this.toggleStats(),
      '#minimizeBtn': () => this.toggleMinimize(),
      '#statsCloseBtn': () => this.hideStats()
    });
  }

  addEventListeners(listeners) {
    Object.entries(listeners).forEach(([selector, handler]) => {
      const element = document.querySelector(selector);
      if (element) {
        element.addEventListener('click', handler);
        this.eventListeners.set(selector, { element, handler, event: 'click' });
      }
    });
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

  // UI Event Handlers
  async handleUpload() {
    try {
      this.updateStatus("loadingImage", "default");
      const imageDataUrl = await window.Utils.createImageUploader();
      
      if (imageDataUrl) {
        await this.processImage(imageDataUrl);
        this.updateButtons({ upload: true });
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

  // UI Update Methods
  updateStatus(messageKey, type = "default") {
    const statusElement = document.getElementById('statusMessage');
    if (statusElement) {
      statusElement.textContent = window.Utils.t(messageKey);
      statusElement.className = `text-${type}`;
    }
  }

  updateButtons(states = {}) {
    const buttons = {
      resize: '#resizeBtn',
      overlay: '#overlayBtn', 
      selectPosition: '#selectPositionBtn',
      start: '#startBtn',
      stop: '#stopBtn'
    };

    Object.entries(buttons).forEach(([key, selector]) => {
      const button = document.querySelector(selector);
      if (button) {
        if (states[key] !== undefined) {
          button.disabled = !states[key];
        }
      }
    });

    // Special handling for start/stop buttons
    if (states.running !== undefined) {
      const startBtn = document.querySelector('#startBtn');
      const stopBtn = document.querySelector('#stopBtn');
      
      if (startBtn && stopBtn) {
        if (states.running) {
          startBtn.style.display = 'none';
          stopBtn.style.display = 'flex';
          stopBtn.disabled = false;
        } else {
          startBtn.style.display = 'flex';
          stopBtn.style.display = 'none';
          startBtn.disabled = false;
        }
      }
    }
  }

  updateStats() {
    const updates = {
      pixelsCount: `${window.state.paintedPixels}/${window.state.totalPixels}`,
      chargesCount: window.state.currentCharges?.toString() || '0',
      estimatedTimeValue: window.state.estimatedTime > 0 ? 
        window.Utils.formatTime(window.state.estimatedTime) : '--',
      speedValue: `${window.state.paintingSpeed} px/s`
    };

    Object.entries(updates).forEach(([id, value]) => {
      const element = document.getElementById(id);
      if (element) element.textContent = value;
    });

    // Update progress bar
    const progressBar = document.getElementById('progressBar');
    if (progressBar && window.state.totalPixels > 0) {
      const percentage = (window.state.paintedPixels / window.state.totalPixels) * 100;
      progressBar.style.width = `${percentage}%`;
    }

    // Update available colors
    this.updateAvailableColors();
  }

  updateAvailableColors() {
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
    const overlayBtn = document.querySelector('#overlayBtn');
    if (overlayBtn && window.overlayManager) {
      if (window.overlayManager.enabled) {
        overlayBtn.classList.add('active');
      } else {
        overlayBtn.classList.remove('active');
      }
    }
  }

  // Modal Methods
  showSettings() {
    // Create and show settings modal
    const overlay = document.createElement('div');
    overlay.innerHTML = window.HTML_TEMPLATES.settingsModal;
    document.body.appendChild(overlay.firstElementChild);
    
    this.updateTranslations();
    this.setupSettingsEventListeners();
    this.populateSettingsValues();
  }

  showResizeModal() {
    // Create and show resize modal
    const overlay = document.createElement('div');
    overlay.innerHTML = window.HTML_TEMPLATES.resizeModal;
    document.body.appendChild(overlay.firstElementChild);
    
    this.updateTranslations();
    this.setupResizeEventListeners();
    this.initializeColorPalette();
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
    }
  }

  // Translation and Theme Methods
  updateTranslations(container = document) {
    const elements = container.querySelectorAll('[data-i18n]');
    elements.forEach(element => {
      const key = element.getAttribute('data-i18n');
      element.textContent = window.Utils.t(key);
    });

    const titleElements = container.querySelectorAll('[data-i18n-title]');
    titleElements.forEach(element => {
      const key = element.getAttribute('data-i18n-title');
      element.title = window.Utils.t(key);
    });
  }

  getCurrentTheme() {
    return window.CONFIG.THEMES[window.CONFIG.currentTheme];
  }

  switchTheme(themeName) {
    if (window.CONFIG.THEMES[themeName]) {
      window.CONFIG.currentTheme = themeName;
      this.saveThemePreference();
      
      // Recreate UI with new theme
      this.cleanup();
      this.initialize();
    }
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

  // Placeholder methods (to be implemented based on original functionality)
  async processImage(imageDataUrl) {
    // TODO: Implement image processing logic
    console.log("Processing image:", imageDataUrl);
  }

  startPositionSelection() {
    // TODO: Implement position selection logic
    console.log("Starting position selection");
  }

  async startPainting() {
    // TODO: Implement painting logic
    console.log("Starting painting");
  }

  stopPainting() {
    // TODO: Implement stop painting logic
    console.log("Stopping painting");
  }

  setupSettingsEventListeners() {
    // TODO: Implement settings event listeners
    console.log("Setting up settings event listeners");
  }

  setupResizeEventListeners() {
    // TODO: Implement resize event listeners
    console.log("Setting up resize event listeners");
  }

  populateSettingsValues() {
    // TODO: Populate settings form with current values
    console.log("Populating settings values");
  }

  initializeColorPalette() {
    // TODO: Initialize color palette in resize modal
    console.log("Initializing color palette");
  }

  updateUI() {
    this.updateStats();
    this.updateButtons({
      resize: window.state.imageLoaded,
      overlay: window.state.imageLoaded,
      selectPosition: window.state.imageLoaded,
      start: window.state.imageLoaded && window.state.startPosition,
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
