/**
 * WPlace Auto-Image Main Controller
 * Coordinates all modules and manages the application lifecycle
 */

class AutoImageController {
  constructor() {
    this.isInitialized = false;
    this.modules = {};
    this.version = "4.0.0";
    this.debugMode = false;
  }

  async initialize() {
    if (this.isInitialized) return;

    try {
      console.log(`🚀 Starting WPlace Auto-Image Bot v${this.version}`);
      
      // Initialize global state if not exists
      this.initializeGlobalState();
      
      // Initialize modules
      await this.initializeModules();
      
      // Setup global error handling
      this.setupErrorHandling();
      
      // Setup keyboard shortcuts
      this.setupKeyboardShortcuts();
      
      // Auto-save progress periodically
      this.setupAutoSave();
      
      this.isInitialized = true;
      console.log("✅ Auto-Image Bot initialization complete");
      
      // Show welcome message
      this.showWelcomeMessage();
      
    } catch (error) {
      console.error("❌ Failed to initialize Auto-Image Bot:", error);
      this.handleInitializationError(error);
    }
  }

  initializeGlobalState() {
    if (!window.state) {
      window.state = {
        // Image data
        imageLoaded: false,
        originalImage: null,
        processedImage: null,
        imagePixels: null,
        
        // Position and size
        startPosition: null,
        imageWidth: 0,
        imageHeight: 0,
        
        // Painting progress
        paintedPixels: 0,
        totalPixels: 0,
        currentPixelIndex: 0,
        paintingQueue: [],
        
        // Bot status
        running: false,
        paused: false,
        stopped: false,
        
        // Timing
        startTime: null,
        estimatedTime: 0,
        paintingSpeed: 1,
        lastPixelTime: 0,
        
        // Charges and cooldown
        currentCharges: 0,
        lastChargeCheck: 0,
        cooldownActive: false,
        
        // Colors
        availableColors: [],
        colorMap: new Map(),
        
        // Settings
        language: 'en',
        theme: 'Classic Autobot',
        paintingSpeedSetting: 3,
        aggressiveMode: false,
        
        // UI state
        minimized: false,
        statsVisible: false,
        overlayVisible: false,
        
        // Progress tracking
        sessionPixels: 0,
        sessionStartTime: null,
        lastSaveTime: 0
      };
    }

    // Ensure global objects exist
    if (!window.updateUI) {
      window.updateUI = () => {
        if (this.modules.ui) {
          this.modules.ui.updateUI();
        }
      };
    }
  }

  async initializeModules() {
    console.log("🔧 Initializing modules...");
    
    // Initialize Token Generator
    if (window.TokenGenerator) {
      this.modules.tokenGenerator = new window.TokenGenerator();
      await this.modules.tokenGenerator.initialize();
    }
    
    // Initialize UI Manager
    if (window.UIManager) {
      this.modules.ui = new window.UIManager();
      await this.modules.ui.initialize();
    }
    
    // Initialize Overlay Manager (placeholder)
    this.initializeOverlayManager();
    
    // Initialize other components
    this.initializeCanvasManager();
    this.initializePaintingEngine();
    this.initializeProgressManager();
    
    console.log("✅ All modules initialized");
  }

  initializeOverlayManager() {
    // Placeholder for overlay functionality
    window.overlayManager = {
      enabled: false,
      toggle() {
        this.enabled = !this.enabled;
        console.log(`Overlay ${this.enabled ? 'enabled' : 'disabled'}`);
      }
    };
  }

  initializeCanvasManager() {
    // Canvas management functionality
    this.modules.canvas = {
      getPixelColor: (x, y) => {
        // TODO: Implement pixel color detection
        return null;
      },
      
      placePixel: async (x, y, color) => {
        // TODO: Implement pixel placement
        console.log(`Placing pixel at (${x}, ${y}) with color ${color}`);
        return true;
      },
      
      getCharges: () => {
        // TODO: Implement charge detection
        return 0;
      }
    };
  }

  initializePaintingEngine() {
    // Painting logic
    this.modules.painter = {
      isRunning: false,
      paintingQueue: [],
      
      async start() {
        if (this.isRunning) return;
        
        this.isRunning = true;
        window.state.running = true;
        window.state.startTime = Date.now();
        
        console.log("🎨 Starting painting process");
        
        // Main painting loop
        while (this.isRunning && this.paintingQueue.length > 0) {
          await this.paintNextPixel();
          await this.waitForCooldown();
        }
        
        if (this.paintingQueue.length === 0) {
          console.log("🎉 Painting completed!");
          this.complete();
        }
      },
      
      stop() {
        this.isRunning = false;
        window.state.running = false;
        console.log("⏹️ Painting stopped");
        window.updateUI();
      },
      
      async paintNextPixel() {
        if (this.paintingQueue.length === 0) return;
        
        const pixel = this.paintingQueue.shift();
        const success = await window.autoImageController.modules.canvas.placePixel(
          pixel.x, 
          pixel.y, 
          pixel.color
        );
        
        if (success) {
          window.state.paintedPixels++;
          window.state.sessionPixels++;
          this.updateProgress();
        } else {
          // Re-queue failed pixel
          this.paintingQueue.unshift(pixel);
        }
        
        window.updateUI();
      },
      
      async waitForCooldown() {
        // TODO: Implement proper cooldown detection
        const baseDelay = Math.max(100, (11 - window.state.paintingSpeedSetting) * 500);
        const randomDelay = Math.random() * 200;
        await new Promise(resolve => setTimeout(resolve, baseDelay + randomDelay));
      },
      
      updateProgress() {
        const elapsed = Date.now() - window.state.startTime;
        const pixelsPerMs = window.state.paintedPixels / elapsed;
        const remainingPixels = window.state.totalPixels - window.state.paintedPixels;
        
        window.state.estimatedTime = remainingPixels / pixelsPerMs;
        window.state.paintingSpeed = Math.round(pixelsPerMs * 1000);
      },
      
      complete() {
        this.isRunning = false;
        window.state.running = false;
        console.log("✅ Painting process completed successfully");
        
        if (window.Utils) {
          window.Utils.showAlert(window.Utils.t("paintingComplete"), "success");
        }
        
        window.updateUI();
      }
    };
  }

  initializeProgressManager() {
    // Progress management
    this.modules.progress = {
      save() {
        const data = {
          version: window.autoImageController.version,
          timestamp: Date.now(),
          state: {
            imagePixels: window.state.imagePixels,
            paintingQueue: window.state.paintingQueue,
            paintedPixels: window.state.paintedPixels,
            totalPixels: window.state.totalPixels,
            startPosition: window.state.startPosition,
            imageWidth: window.state.imageWidth,
            imageHeight: window.state.imageHeight,
            settings: {
              paintingSpeedSetting: window.state.paintingSpeedSetting,
              aggressiveMode: window.state.aggressiveMode,
              language: window.state.language,
              theme: window.state.theme
            }
          }
        };
        
        try {
          localStorage.setItem('wplace-progress', JSON.stringify(data));
          window.state.lastSaveTime = Date.now();
          return true;
        } catch (error) {
          console.error("Failed to save progress:", error);
          return false;
        }
      },
      
      load() {
        try {
          const data = localStorage.getItem('wplace-progress');
          if (!data) return null;
          
          const parsed = JSON.parse(data);
          if (parsed.version !== window.autoImageController.version) {
            console.warn("Progress data version mismatch, migration may be needed");
          }
          
          return parsed;
        } catch (error) {
          console.error("Failed to load progress:", error);
          return null;
        }
      },
      
      restore(data) {
        if (!data || !data.state) return false;
        
        try {
          const state = data.state;
          
          // Restore core state
          window.state.imagePixels = state.imagePixels;
          window.state.paintingQueue = state.paintingQueue || [];
          window.state.paintedPixels = state.paintedPixels || 0;
          window.state.totalPixels = state.totalPixels || 0;
          window.state.startPosition = state.startPosition;
          window.state.imageWidth = state.imageWidth || 0;
          window.state.imageHeight = state.imageHeight || 0;
          
          // Restore settings
          if (state.settings) {
            window.state.paintingSpeedSetting = state.settings.paintingSpeedSetting || 3;
            window.state.aggressiveMode = state.settings.aggressiveMode || false;
            window.state.language = state.settings.language || 'en';
            window.state.theme = state.settings.theme || 'Classic Autobot';
          }
          
          // Update derived state
          window.state.imageLoaded = !!window.state.imagePixels;
          
          console.log("✅ Progress restored successfully");
          return true;
        } catch (error) {
          console.error("Failed to restore progress:", error);
          return false;
        }
      },
      
      exportToFile() {
        const data = this.save();
        if (!data) return;
        
        const blob = new Blob([JSON.stringify(data, null, 2)], { 
          type: 'application/json' 
        });
        
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `wplace-progress-${new Date().toISOString().split('T')[0]}.json`;
        a.click();
        
        URL.revokeObjectURL(url);
      },
      
      async importFromFile() {
        return new Promise((resolve) => {
          const input = document.createElement('input');
          input.type = 'file';
          input.accept = '.json';
          
          input.onchange = async (e) => {
            const file = e.target.files[0];
            if (!file) {
              resolve(false);
              return;
            }
            
            try {
              const text = await file.text();
              const data = JSON.parse(text);
              const success = this.restore(data);
              resolve(success);
            } catch (error) {
              console.error("Failed to import progress:", error);
              resolve(false);
            }
          };
          
          input.click();
        });
      }
    };
  }

  setupErrorHandling() {
    window.addEventListener('error', (event) => {
      console.error('Global error:', event.error);
      this.handleError(event.error);
    });

    window.addEventListener('unhandledrejection', (event) => {
      console.error('Unhandled promise rejection:', event.reason);
      this.handleError(event.reason);
    });
  }

  setupKeyboardShortcuts() {
    document.addEventListener('keydown', (e) => {
      // Only handle shortcuts when not typing in inputs
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      
      switch(e.key) {
        case 'F1':
          e.preventDefault();
          this.toggleDebugMode();
          break;
        case 'F2':
          e.preventDefault();
          if (this.modules.ui) this.modules.ui.toggleStats();
          break;
        case 'F3':
          e.preventDefault();
          if (this.modules.ui) this.modules.ui.toggleMinimize();
          break;
        case 'Escape':
          e.preventDefault();
          if (window.state.running && this.modules.painter) {
            this.modules.painter.stop();
          }
          break;
      }
    });
  }

  setupAutoSave() {
    // Auto-save every 30 seconds
    setInterval(() => {
      if (window.state.imageLoaded && this.modules.progress) {
        this.modules.progress.save();
      }
    }, 30000);
  }

  toggleDebugMode() {
    this.debugMode = !this.debugMode;
    console.log(`🔍 Debug mode ${this.debugMode ? 'enabled' : 'disabled'}`);
    
    if (this.debugMode) {
      this.showDebugInfo();
    }
  }

  showDebugInfo() {
    console.group("🔍 Debug Information");
    console.log("Version:", this.version);
    console.log("Initialized:", this.isInitialized);
    console.log("Modules:", Object.keys(this.modules));
    console.log("State:", window.state);
    console.groupEnd();
  }

  showWelcomeMessage() {
    if (window.Utils) {
      setTimeout(() => {
        window.Utils.showAlert(
          `Welcome to WPlace Auto-Image Bot v${this.version}! Press F1 for debug info.`,
          "success"
        );
      }, 1000);
    }
  }

  handleError(error) {
    console.error("🚨 Application error:", error);
    
    if (window.Utils) {
      window.Utils.showAlert(
        "An error occurred. Check console for details.",
        "error"
      );
    }
    
    // Try to save progress before potential crash
    if (this.modules.progress && window.state.imageLoaded) {
      try {
        this.modules.progress.save();
      } catch (saveError) {
        console.error("Failed to save progress during error handling:", saveError);
      }
    }
  }

  handleInitializationError(error) {
    const errorMessage = `Failed to initialize Auto-Image Bot: ${error.message}`;
    
    // Create minimal error UI
    const errorDiv = document.createElement('div');
    errorDiv.innerHTML = `
      <div style="
        position: fixed;
        top: 20px;
        right: 20px;
        background: #ff4444;
        color: white;
        padding: 15px;
        border-radius: 8px;
        font-family: Arial, sans-serif;
        font-size: 14px;
        z-index: 10000;
        max-width: 300px;
        box-shadow: 0 4px 8px rgba(0,0,0,0.3);
      ">
        <strong>Auto-Image Bot Error</strong><br>
        ${errorMessage}<br>
        <button onclick="this.parentElement.remove()" style="
          margin-top: 10px;
          background: rgba(255,255,255,0.2);
          border: none;
          color: white;
          padding: 5px 10px;
          border-radius: 4px;
          cursor: pointer;
        ">Close</button>
      </div>
    `;
    
    document.body.appendChild(errorDiv);
  }

  // Public API methods
  async start() {
    if (!this.isInitialized) {
      await this.initialize();
    }
    
    if (this.modules.painter && window.state.imageLoaded && window.state.startPosition) {
      await this.modules.painter.start();
    } else {
      console.warn("Cannot start: missing requirements");
    }
  }

  stop() {
    if (this.modules.painter) {
      this.modules.painter.stop();
    }
  }

  save() {
    return this.modules.progress ? this.modules.progress.save() : false;
  }

  load() {
    if (this.modules.progress) {
      const data = this.modules.progress.load();
      if (data) {
        this.modules.progress.restore(data);
        window.updateUI();
        return true;
      }
    }
    return false;
  }

  getStatus() {
    return {
      version: this.version,
      initialized: this.isInitialized,
      running: window.state.running,
      imageLoaded: window.state.imageLoaded,
      paintedPixels: window.state.paintedPixels,
      totalPixels: window.state.totalPixels,
      progress: window.state.totalPixels > 0 ? 
        (window.state.paintedPixels / window.state.totalPixels * 100).toFixed(1) + '%' : '0%'
    };
  }
}

// Initialize the application
window.autoImageController = new AutoImageController();

// Auto-start when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    window.autoImageController.initialize();
  });
} else {
  // DOM already loaded
  window.autoImageController.initialize();
}

// Expose global helper functions for backward compatibility
window.startPainting = () => window.autoImageController.start();
window.stopPainting = () => window.autoImageController.stop();
window.saveProgress = () => window.autoImageController.save();
window.loadProgress = () => window.autoImageController.load();

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { AutoImageController };
} else if (typeof window !== 'undefined') {
  window.AutoImageController = AutoImageController;
}
