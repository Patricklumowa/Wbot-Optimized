/**
 * WPlace Auto-Image Bot - Module Loader
 * Loads all modules in the correct order and starts the application
 */

(function() {
  'use strict';

  const MODULES = [
    // Core configuration and internationalization
    { name: 'config', path: 'src/js/config.js', required: true },
    { name: 'i18n', path: 'src/js/i18n.js', required: true },
    
    // Utility modules
    { name: 'utils', path: 'src/js/utils.js', required: true },
    { name: 'tokenGenerator', path: 'src/js/tokenGenerator.js', required: true },
    
    // UI modules
    { name: 'templates', path: 'src/html/templates.js', required: true },
    { name: 'uiManager', path: 'src/js/uiManager.js', required: true },
    
    // Main controller
    { name: 'main', path: 'src/js/main.js', required: true }
  ];

  const CSS_FILES = [
    'src/css/styles.css'
  ];

  class ModuleLoader {
    constructor() {
      this.loadedModules = new Set();
      this.failedModules = new Set();
      this.baseUrl = this.getBaseUrl();
    }

    getBaseUrl() {
      // Try to determine the base URL from the current script location
      const scripts = document.querySelectorAll('script');
      const currentScript = scripts[scripts.length - 1];
      
      if (currentScript && currentScript.src) {
        return currentScript.src.replace(/\/[^/]*$/, '/');
      }
      
      // Fallback to relative path
      return '';
    }

    async loadCSS() {
      console.log('📁 Loading CSS files...');
      
      for (const cssFile of CSS_FILES) {
        try {
          await this.loadCSSFile(cssFile);
          console.log(`✅ CSS loaded: ${cssFile}`);
        } catch (error) {
          console.error(`❌ Failed to load CSS: ${cssFile}`, error);
        }
      }
    }

    loadCSSFile(path) {
      return new Promise((resolve, reject) => {
        const link = document.createElement('link');
        link.rel = 'stylesheet';
        link.type = 'text/css';
        link.href = this.baseUrl + path;
        
        link.onload = resolve;
        link.onerror = reject;
        
        document.head.appendChild(link);
      });
    }

    async loadModules() {
      console.log('📦 Loading JavaScript modules...');
      
      for (const module of MODULES) {
        try {
          await this.loadModule(module);
          this.loadedModules.add(module.name);
          console.log(`✅ Module loaded: ${module.name}`);
        } catch (error) {
          console.error(`❌ Failed to load module: ${module.name}`, error);
          this.failedModules.add(module.name);
          
          if (module.required) {
            throw new Error(`Required module ${module.name} failed to load`);
          }
        }
      }
    }

    loadModule(module) {
      return new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.type = 'text/javascript';
        script.src = this.baseUrl + module.path;
        
        script.onload = () => {
          // Verify module was loaded correctly
          if (this.verifyModule(module)) {
            resolve();
          } else {
            reject(new Error(`Module ${module.name} did not expose expected objects`));
          }
        };
        
        script.onerror = () => {
          reject(new Error(`Failed to load script: ${module.path}`));
        };
        
        document.head.appendChild(script);
      });
    }

    verifyModule(module) {
      // Basic verification that expected global objects exist
      switch (module.name) {
        case 'config':
          return typeof window.CONFIG === 'object';
        case 'i18n':
          return typeof window.TEXT === 'object';
        case 'utils':
          return typeof window.Utils === 'function';
        case 'tokenGenerator':
          return typeof window.TokenGenerator === 'function';
        case 'templates':
          return typeof window.HTML_TEMPLATES === 'object';
        case 'uiManager':
          return typeof window.UIManager === 'function';
        case 'main':
          return typeof window.AutoImageController === 'function';
        default:
          return true; // Assume success for unknown modules
      }
    }

    async initialize() {
      try {
        console.log('🚀 Starting WPlace Auto-Image Bot module loader...');
        
        // Load CSS first
        await this.loadCSS();
        
        // Load JavaScript modules
        await this.loadModules();
        
        // Verify critical components
        this.verifyCriticalComponents();
        
        console.log('✅ All modules loaded successfully');
        console.log(`📊 Loaded: ${this.loadedModules.size}, Failed: ${this.failedModules.size}`);
        
        // The main controller will auto-initialize itself
        return true;
        
      } catch (error) {
        console.error('❌ Module loading failed:', error);
        this.showLoadingError(error);
        return false;
      }
    }

    verifyCriticalComponents() {
      const critical = [
        { name: 'CONFIG', object: window.CONFIG },
        { name: 'TEXT', object: window.TEXT },
        { name: 'Utils', object: window.Utils },
        { name: 'TokenGenerator', object: window.TokenGenerator },
        { name: 'HTML_TEMPLATES', object: window.HTML_TEMPLATES },
        { name: 'UIManager', object: window.UIManager },
        { name: 'AutoImageController', object: window.AutoImageController }
      ];

      const missing = critical.filter(item => !item.object);
      
      if (missing.length > 0) {
        const missingNames = missing.map(item => item.name).join(', ');
        throw new Error(`Critical components missing: ${missingNames}`);
      }
    }

    showLoadingError(error) {
      // Create a simple error notification
      const errorDiv = document.createElement('div');
      errorDiv.innerHTML = `
        <div style="
          position: fixed;
          top: 20px;
          right: 20px;
          background: #ff4444;
          color: white;
          padding: 20px;
          border-radius: 8px;
          font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
          font-size: 14px;
          z-index: 999999;
          max-width: 400px;
          box-shadow: 0 4px 12px rgba(0,0,0,0.3);
          border: 1px solid #cc0000;
        ">
          <div style="font-weight: bold; margin-bottom: 10px; font-size: 16px;">
            ⚠️ WPlace Auto-Image Bot Failed to Load
          </div>
          <div style="margin-bottom: 10px;">
            ${error.message}
          </div>
          <div style="font-size: 12px; opacity: 0.9; margin-bottom: 15px;">
            Check the browser console for detailed error information.
          </div>
          <button onclick="this.parentElement.parentElement.remove()" style="
            background: rgba(255,255,255,0.2);
            border: none;
            color: white;
            padding: 8px 16px;
            border-radius: 4px;
            cursor: pointer;
            font-size: 12px;
            transition: background 0.2s;
          " onmouseover="this.style.background='rgba(255,255,255,0.3)'" 
             onmouseout="this.style.background='rgba(255,255,255,0.2)'">
            Close
          </button>
        </div>
      `;
      
      document.body.appendChild(errorDiv);
      
      // Auto-remove after 30 seconds
      setTimeout(() => {
        if (errorDiv.parentElement) {
          errorDiv.remove();
        }
      }, 30000);
    }

    getLoadingStatus() {
      return {
        loaded: Array.from(this.loadedModules),
        failed: Array.from(this.failedModules),
        total: MODULES.length,
        success: this.failedModules.size === 0
      };
    }
  }

  // Start loading when DOM is ready
  function startLoading() {
    const loader = new ModuleLoader();
    
    // Expose loader globally for debugging
    window.moduleLoader = loader;
    
    loader.initialize().then(success => {
      if (success) {
        console.log('🎉 WPlace Auto-Image Bot is ready!');
      } else {
        console.error('💥 WPlace Auto-Image Bot failed to start');
      }
    });
  }

  // Check if DOM is already loaded
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', startLoading);
  } else {
    // DOM already loaded, start immediately
    startLoading();
  }

})();
